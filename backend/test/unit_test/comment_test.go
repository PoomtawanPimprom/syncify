package unit_test;

import (
	"testing"
	"time"

	"github.com/mumu3007/team02/entity"
	"github.com/asaskevich/govalidator"
	. "github.com/onsi/gomega"
)

func TestOK_Comment_SettingValidation(t *testing.T) {
	g := NewGomegaWithT(t)
	t.Run(`Comment OK`, func(t *testing.T) {
		comment := entity.Comment{
			CommentText:"test",
			EditDatetime: time.Now(),
		}
		ok, err := govalidator.ValidateStruct(comment)
		g.Expect(ok).To(BeTrue())
		g.Expect(err).To(BeNil())
	})
}

func TestComment_CommentTextOver500Characters_SettingValidation(t *testing.T) {
	g := NewGomegaWithT(t)
	t.Run(`Comment Text must not over 500 characters`, func(t *testing.T) {
		comment := entity.Comment{
			CommentText: "เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก",
			EditDatetime: time.Now(),
		}
		ok, err := govalidator.ValidateStruct(comment)
		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())
		g.Expect(err.Error()).To(Equal("Comment must not over 500 characters"))
	})
}
func TestComment_CommentTextInvalid_SettingValidation(t *testing.T) {
	g := NewGomegaWithT(t)
	t.Run(`Comment must be a valid`, func(t *testing.T) {
		comment := entity.Comment{
			CommentText: "",
			EditDatetime: time.Now(),
		}
		ok, err := govalidator.ValidateStruct(comment)
		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())
		g.Expect(err.Error()).To(Equal("Comment must be a valid"))
	})
}