package middleware

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	. "github.com/onsi/gomega"
)

const testSecret = "0123456789abcdef0123456789abcdef"

func request(header string) *httptest.ResponseRecorder {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.GET("/me", JWTAuthen(), func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"userId": c.MustGet("userId")})
	})
	req := httptest.NewRequest(http.MethodGet, "/me", nil)
	if header != "" {
		req.Header.Set("Authorization", header)
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

func sign(method jwt.SigningMethod, key interface{}, claims jwt.MapClaims) string {
	token, err := jwt.NewWithClaims(method, claims).SignedString(key)
	if err != nil {
		panic(err)
	}
	return token
}

func TestJWTAuthen_AcceptsIssuedToken(t *testing.T) {
	g := NewWithT(t)
	t.Setenv("JWT_SECRET_KEY", testSecret)

	token, err := CreateToken(7, time.Minute)
	g.Expect(err).To(BeNil())

	w := request("Bearer " + token)
	g.Expect(w.Code).To(Equal(http.StatusOK))
	g.Expect(w.Body.String()).To(ContainSubstring(`"userId":7`))
}

func TestJWTAuthen_RejectsInvalidTokens(t *testing.T) {
	t.Setenv("JWT_SECRET_KEY", testSecret)
	future := time.Now().Add(time.Hour).Unix()

	cases := map[string]string{
		"no header":      "",
		"not a token":    "Bearer null",
		"empty key":      "Bearer " + sign(jwt.SigningMethodHS256, []byte(""), jwt.MapClaims{"userId": 1, "exp": future}),
		"other key":      "Bearer " + sign(jwt.SigningMethodHS256, []byte(strings.Repeat("x", 32)), jwt.MapClaims{"userId": 1, "exp": future}),
		"alg none":       "Bearer " + sign(jwt.SigningMethodNone, jwt.UnsafeAllowNoneSignatureType, jwt.MapClaims{"userId": 1, "exp": future}),
		"expired":        "Bearer " + sign(jwt.SigningMethodHS256, []byte(testSecret), jwt.MapClaims{"userId": 1, "exp": time.Now().Add(-time.Minute).Unix()}),
		"no expiry":      "Bearer " + sign(jwt.SigningMethodHS256, []byte(testSecret), jwt.MapClaims{"userId": 1}),
		"no user":        "Bearer " + sign(jwt.SigningMethodHS256, []byte(testSecret), jwt.MapClaims{"exp": future}),
		"user not an id": "Bearer " + sign(jwt.SigningMethodHS256, []byte(testSecret), jwt.MapClaims{"userId": "1", "exp": future}),
	}
	for name, header := range cases {
		t.Run(name, func(t *testing.T) {
			g := NewWithT(t)
			g.Expect(request(header).Code).To(Equal(http.StatusUnauthorized))
		})
	}
}

func TestJWTAuthen_RefusesToStartWithoutStrongSecret(t *testing.T) {
	for _, secret := range []string{"", "short"} {
		g := NewWithT(t)
		t.Setenv("JWT_SECRET_KEY", secret)
		g.Expect(func() { JWTAuthen() }).To(Panic())
	}
}
