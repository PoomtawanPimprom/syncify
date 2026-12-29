package middleware

import (
	"fmt"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

// minSecretLength is the HS256 key size: a shorter key can be brute-forced
// offline from any token the server has issued.
const minSecretLength = 32

func jwtSecret() ([]byte, error) {
	secret := os.Getenv("JWT_SECRET_KEY")
	if len(secret) < minSecretLength {
		return nil, fmt.Errorf("JWT_SECRET_KEY must be set to at least %d characters", minSecretLength)
	}
	return []byte(secret), nil
}

// CreateToken issues a signed token for the user, valid for the given duration.
func CreateToken(userID uint, validFor time.Duration) (string, error) {
	secret, err := jwtSecret()
	if err != nil {
		return "", err
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"userId": userID,
		"exp":    time.Now().Add(validFor).Unix(),
	})
	return token.SignedString(secret)
}

// JWTAuthen rejects requests without a valid token and stores the caller's ID
// under "userId". It panics when the secret is missing, so that a misconfigured
// server fails at startup instead of accepting tokens signed with an empty key.
func JWTAuthen() gin.HandlerFunc {
	secret, err := jwtSecret()
	if err != nil {
		panic(err)
	}
	keyFunc := func(*jwt.Token) (interface{}, error) { return secret, nil }

	return func(c *gin.Context) {
		tokenString, found := bearerToken(c.GetHeader("Authorization"))
		if !found {
			unauthorized(c)
			return
		}

		claims := jwt.MapClaims{}
		_, err := jwt.ParseWithClaims(tokenString, claims, keyFunc,
			jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}),
			jwt.WithExpirationRequired(),
		)
		if err != nil {
			unauthorized(c)
			return
		}

		userID, ok := claims["userId"].(float64)
		if !ok || userID < 1 {
			unauthorized(c)
			return
		}
		c.Set("userId", userID)
		c.Next()
	}
}

func unauthorized(c *gin.Context) {
	c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
		"status": "forbidden",
		"error":  "invalid or expired token",
	})
}

func bearerToken(header string) (string, bool) {
	const prefix = "Bearer "
	return strings.TrimPrefix(header, prefix), strings.HasPrefix(header, prefix)
}
