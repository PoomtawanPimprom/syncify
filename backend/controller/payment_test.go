package controller

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/mumu3007/team02/entity"
	. "github.com/onsi/gomega"
)

const slip = "data:image/png;base64,AAAA"

// setupPayments creates user 1 and user 2, both on the free tier.
func setupPayments(t *testing.T) {
	t.Helper()
	previous, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	// SetupDatabase opens TaskManager.db in the working directory
	if err := os.Chdir(t.TempDir()); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if sql, err := entity.DB().DB(); err == nil {
			sql.Close()
		}
		os.Chdir(previous)
	})
	entity.SetupDatabase()
	free := uint(1)
	for _, name := range []string{"alice", "bob"} {
		user := entity.User{UserName: name, Email: name + "@example.com", TierID: &free}
		if err := entity.DB().Create(&user).Error; err != nil {
			t.Fatal(err)
		}
	}
}

func callAs(userID uint, method, path string, body interface{}) *httptest.ResponseRecorder {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(func(c *gin.Context) { c.Set("userId", float64(userID)) })
	r.GET("/payment/:userID", GetPaymentByUserID)
	r.GET("/payment/edit/:paymentID", GetPaymentByPaymentID)
	r.POST("/payment", CreatePayment)
	r.PATCH("/payment", UpdatePayment)
	r.DELETE("/payment/:paymentID", DeletePayment)
	r.POST("/teams", CreateTeam)
	r.POST("/leaders", CreateLeader)
	raw, _ := json.Marshal(body)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, httptest.NewRequest(method, path, strings.NewReader(string(raw))))
	return w
}

func pay(userID uint, changes gin.H) *httptest.ResponseRecorder {
	body := gin.H{"PaymentDate": time.Now(), "TotalPrice": 1000, "MoneySlip": slip, "BankID": 1}
	for key, value := range changes {
		body[key] = value
	}
	return callAs(userID, "POST", "/payment", body)
}

func tierOf(userID uint) uint {
	var user entity.User
	entity.DB().First(&user, userID)
	return *user.TierID
}

func TestCreatePayment_UpgradesOnlyTheCaller(t *testing.T) {
	g := NewWithT(t)
	setupPayments(t)

	w := pay(1, gin.H{"UserID": 2, "User": gin.H{"ID": 2}})

	g.Expect(w.Code).To(Equal(http.StatusOK), w.Body.String())
	g.Expect(tierOf(1)).To(Equal(uint(2)))
	g.Expect(tierOf(2)).To(Equal(uint(1)))
	var payment entity.Payment
	entity.DB().First(&payment)
	g.Expect(*payment.UserID).To(Equal(uint(1)))
}

func TestCreatePayment_RejectedPaymentIsNotSaved(t *testing.T) {
	setupPayments(t)
	cases := map[string]gin.H{
		"unknown price":     {"TotalPrice": 1},
		"nothing paid":      {"TotalPrice": 0},
		"slip not an image": {"MoneySlip": "anything"},
	}
	for name, changes := range cases {
		t.Run(name, func(t *testing.T) {
			g := NewWithT(t)
			g.Expect(pay(1, changes).Code).To(Equal(http.StatusBadRequest))
			var saved int64
			entity.DB().Model(&entity.Payment{}).Count(&saved)
			g.Expect(saved).To(BeZero())
			g.Expect(tierOf(1)).To(Equal(uint(1)))
		})
	}
}

func TestPayments_ArePrivate(t *testing.T) {
	g := NewWithT(t)
	setupPayments(t)
	pay(1, nil)

	g.Expect(callAs(2, "GET", "/payment/1", nil).Body.String()).To(Equal(`{"data":[]}`))
	g.Expect(callAs(2, "GET", "/payment/edit/1", nil).Code).To(Equal(http.StatusNotFound))
	g.Expect(callAs(2, "PATCH", "/payment", gin.H{"ID": 1, "Note": "x", "MoneySlip": slip}).Code).To(Equal(http.StatusNotFound))
	g.Expect(callAs(2, "DELETE", "/payment/1", nil).Code).To(Equal(http.StatusNotFound))

	g.Expect(callAs(1, "GET", "/payment/1", nil).Body.String()).To(ContainSubstring(slip))
	g.Expect(callAs(1, "GET", "/payment/edit/1", nil).Code).To(Equal(http.StatusOK))
	g.Expect(callAs(1, "PATCH", "/payment", gin.H{"ID": 1, "Note": "x", "MoneySlip": slip}).Code).To(Equal(http.StatusOK))
	g.Expect(callAs(1, "DELETE", "/payment/1", nil).Code).To(Equal(http.StatusOK))
}

func TestCreateTeam_FreeTierLimit(t *testing.T) {
	g := NewWithT(t)
	setupPayments(t)
	team := gin.H{"TeamName": "Team", "TeamStatusID": 1}
	for i := uint(1); i <= 3; i++ {
		w := callAs(1, "POST", "/teams", team)
		g.Expect(w.Code).To(Equal(http.StatusOK), fmt.Sprintf("team %d: %s", i, w.Body))
		w = callAs(1, "POST", "/leaders", gin.H{"UserID": 1, "TeamID": i, "RoleID": 1})
		g.Expect(w.Code).To(Equal(http.StatusOK), w.Body.String())
	}
	g.Expect(callAs(1, "POST", "/teams", team).Code).To(Equal(http.StatusForbidden))

	pay(1, nil)
	g.Expect(callAs(1, "POST", "/teams", team).Code).To(Equal(http.StatusOK))
}

func TestFreeTierLimit_CreateAllThenClaim(t *testing.T) {
	g := NewWithT(t)
	setupPayments(t)
	for i := 0; i < 5; i++ {
		callAs(1, "POST", "/teams", gin.H{"TeamName": "Team", "TeamStatusID": 1})
	}

	var codes []int
	for i := 1; i <= 5; i++ {
		codes = append(codes, callAs(1, "POST", "/leaders", gin.H{"UserID": 1, "TeamID": i, "RoleID": 1}).Code)
	}

	g.Expect(codes).To(Equal([]int{200, 200, 200, 403, 403}))

	asMember := gin.H{"UserID": 1, "TeamID": 5, "RoleID": 2}
	g.Expect(callAs(1, "POST", "/leaders", asMember).Code).To(Equal(http.StatusBadRequest))
}
