package auth

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/mumu3007/team02/entity"
	. "github.com/onsi/gomega"
)

func setup(t *testing.T) {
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
	gin.SetMode(gin.TestMode)
	entity.SetupDatabase()
}

func register(changes gin.H) *httptest.ResponseRecorder {
	body := gin.H{
		"UserName": "alice", "Password": "password-1", "FullName": "Alice Test",
		"Email": "alice@example.com", "PhoneNumber": "0812345678",
	}
	for key, value := range changes {
		body[key] = value
	}
	raw, _ := json.Marshal(body)
	r := gin.New()
	r.POST("/register", Register)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, httptest.NewRequest(http.MethodPost, "/register", strings.NewReader(string(raw))))
	return w
}

func count(model interface{}) int64 {
	var n int64
	entity.DB().Model(model).Count(&n)
	return n
}

func TestRegister_CreatesTeamAndWorkspace(t *testing.T) {
	g := NewWithT(t)
	setup(t)

	w := register(nil)

	g.Expect(w.Code).To(Equal(http.StatusOK), w.Body.String())
	g.Expect(count(&entity.Team{})).To(Equal(int64(1)))
	g.Expect(count(&entity.Teammate{})).To(Equal(int64(1)))
	g.Expect(count(&entity.Workspace{})).To(Equal(int64(1)))
}

func TestRegister_IgnoresTierFromClient(t *testing.T) {
	g := NewWithT(t)
	setup(t)

	register(gin.H{"TierID": 2})

	var user entity.User
	entity.DB().First(&user)
	g.Expect(*user.TierID).To(Equal(uint(1)))
}

func TestRegister_DuplicateLeavesNothingBehind(t *testing.T) {
	setup(t)
	register(nil)

	cases := map[string]gin.H{
		"username": {"Email": "other@example.com"},
		"email":    {"UserName": "other"},
	}
	for name, changes := range cases {
		t.Run(name, func(t *testing.T) {
			g := NewWithT(t)
			w := register(changes)
			g.Expect(w.Code).To(Equal(http.StatusConflict), w.Body.String())
			g.Expect(w.Body.String()).To(ContainSubstring(`"error"`))
			g.Expect(count(&entity.User{})).To(Equal(int64(1)))
			g.Expect(count(&entity.Team{})).To(Equal(int64(1)))
			g.Expect(count(&entity.Workspace{})).To(Equal(int64(1)))
		})
	}
}

func TestRegister_WorkspaceNameAlreadyTaken(t *testing.T) {
	g := NewWithT(t)
	setup(t)
	entity.DB().Create(&entity.Workspace{WorkspaceName: "aliceWorkspace"})

	w := register(nil)

	g.Expect(w.Code).To(Equal(http.StatusOK), w.Body.String())
	g.Expect(count(&entity.Workspace{})).To(Equal(int64(2)))
}

func TestRegister_RejectsUnusableInput(t *testing.T) {
	setup(t)
	cases := map[string]gin.H{
		"short password": {"Password": "1234567"},
		"long password":  {"Password": strings.Repeat("x", 73)},
		"no email":       {"Email": ""},
		"bad phone":      {"PhoneNumber": "12"},
	}
	for name, changes := range cases {
		t.Run(name, func(t *testing.T) {
			g := NewWithT(t)
			w := register(changes)
			g.Expect(w.Code).To(Equal(http.StatusBadRequest), w.Body.String())
			g.Expect(count(&entity.User{})).To(BeZero())
		})
	}
}

// registerTogether sends all requests at once and counts the status codes.
func registerTogether(bodies []gin.H) map[int]int {
	codes := map[int]int{}
	var mu sync.Mutex
	var wg sync.WaitGroup
	start := make(chan struct{})
	for _, body := range bodies {
		wg.Add(1)
		go func(body gin.H) {
			defer wg.Done()
			<-start
			code := register(body).Code
			mu.Lock()
			codes[code]++
			mu.Unlock()
		}(body)
	}
	close(start)
	wg.Wait()
	return codes
}

func TestRegister_DifferentUsersAtTheSameTime(t *testing.T) {
	g := NewWithT(t)
	setup(t)
	var bodies []gin.H
	for i := 0; i < 20; i++ {
		name := fmt.Sprintf("user%d", i)
		bodies = append(bodies, gin.H{"UserName": name, "Email": name + "@example.com"})
	}

	g.Expect(registerTogether(bodies)).To(Equal(map[int]int{http.StatusOK: 20}))
	g.Expect(count(&entity.Team{})).To(Equal(int64(20)))
}

func TestRegister_SameUserAtTheSameTime(t *testing.T) {
	g := NewWithT(t)
	setup(t)

	g.Expect(registerTogether(make([]gin.H, 10))).To(Equal(map[int]int{http.StatusOK: 1, http.StatusConflict: 9}))
	g.Expect(count(&entity.Team{})).To(Equal(int64(1)))
}
