package unit_test

import (
	"testing"
	"time"

	"github.com/asaskevich/govalidator"
	"github.com/mumu3007/team02/entity"
	. "github.com/onsi/gomega"
)

func TestProjectHistory_CaseSuccess_SettingValidation(t *testing.T) {
	uintProjectID := uint(1)
	uintUserID := uint(1)

	g := NewGomegaWithT(t)

	t.Run(`Create Success`, func(t *testing.T) {
		history := entity.ProjectHistory{
			RecentlyUse: time.Now(),
			ProjectID:   &uintProjectID,
			UserID:      &uintUserID,
		}
		ok, err := govalidator.ValidateStruct(history)

		g.Expect(ok).To(BeTrue())
		g.Expect(err).To(BeNil())
	})
}

func TestProjectHistory_CaseNotCurrentTime(t *testing.T) {
	uintProjectID := uint(1)
	uintUserID := uint(1)
	g := NewGomegaWithT(t)
	t.Run(`RecentlyUse is not the current time`, func(t *testing.T) {
		history := entity.ProjectHistory{
			RecentlyUse: time.Now().Add(3 * 24 * time.Hour),
			ProjectID:   &uintProjectID,
			UserID:      &uintUserID,
		}

		ok, err := govalidator.ValidateStruct(history)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("RecentlyUse is not the current time"))
	})
}
