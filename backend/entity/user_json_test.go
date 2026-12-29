package entity

import (
	"encoding/json"
	"testing"

	. "github.com/onsi/gomega"
)

func TestUser_JSONNeverContainsPassword(t *testing.T) {
	g := NewWithT(t)

	body, err := json.Marshal(Comment{User: User{UserName: "ben", Password: "secret-hash", HashedPassword: "secret-hash"}})

	g.Expect(err).To(BeNil())
	g.Expect(string(body)).To(ContainSubstring("ben"))
	g.Expect(string(body)).NotTo(ContainSubstring("secret-hash"))
}
