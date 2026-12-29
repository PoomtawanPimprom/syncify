package unit_test

import (
	"testing"
	"time"

	"github.com/asaskevich/govalidator"
	"github.com/mumu3007/team02/entity"
	. "github.com/onsi/gomega"
)

func TestProject_CaseSuccess_SettingValidation(t *testing.T) {
	uintWorkspaceID := uint(1)
	g := NewGomegaWithT(t)

	t.Run(`Create Success`, func(t *testing.T) {
		project := entity.Project{
			ProjectName:        "Software8_",
			ProjectCreatedDate: time.Now(),
			ProjectProgress:    6.5,
			ProjectDetail:      "hohohohohoho",
			WorkspaceID:        &uintWorkspaceID,
		}

		ok, err := govalidator.ValidateStruct(project)

		g.Expect(ok).To(BeTrue())
		g.Expect(err).To(BeNil())
	})
}

func TestProject_CaseProjectNameIsRequired_SettingValidation(t *testing.T) {
	uintWorkspaceID := uint(1)
	g := NewGomegaWithT(t)

	t.Run(`ProjectName is required`, func(t *testing.T) {
		project := entity.Project{
			ProjectName:        "",
			ProjectCreatedDate: time.Now(),
			ProjectProgress:    6.5,
			WorkspaceID:        &uintWorkspaceID,
			ProjectDetail:      "hohohohohoho",
		}

		ok, err := govalidator.ValidateStruct(project)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("ProjectName is required"))
	})
}

func TestProject_CaseLessThan3Characters_SettingValidation(t *testing.T) {
	uintWorkspaceID := uint(1)
	g := NewGomegaWithT(t)

	t.Run(`ProjectName is less than 3 characters`, func(t *testing.T) {
		project := entity.Project{
			ProjectName:        "se",
			ProjectCreatedDate: time.Now(),
			ProjectProgress:    6.5,
			WorkspaceID:        &uintWorkspaceID,
			ProjectDetail:      "hohohohohoho",
		}

		ok, err := govalidator.ValidateStruct(project)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("ProjectName is not in range(3|50)"))
	})
}
func TestProject_CaseMoreThan50Characters_SettingValidation(t *testing.T) {
	uintWorkspaceID := uint(1)
	g := NewGomegaWithT(t)

	t.Run(`ProjectName is more than 50 characters`, func(t *testing.T) {

		longProjectName := "Lorem ipsum dolor sit amet, consectetur adipiscing elit sed."

		project := entity.Project{
			ProjectName:        longProjectName,
			ProjectCreatedDate: time.Now(),
			ProjectProgress:    6.5,
			WorkspaceID:        &uintWorkspaceID,
			ProjectDetail:      "hohohohohoho",
		}

		ok, err := govalidator.ValidateStruct(project)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("ProjectName is not in range(3|50)"))
	})
}

func TestProject_CaseNotContainSpecialCharacters(t *testing.T) {
	uintWorkspaceID := uint(1)
	g := NewGomegaWithT(t)

	t.Run(`ProjectName must not contain special characters`, func(t *testing.T) {

		longProjectName := "Ben%@"

		project := entity.Project{
			ProjectName:        longProjectName,
			ProjectCreatedDate: time.Now(),
			ProjectProgress:    6.5,
			WorkspaceID:        &uintWorkspaceID,
			ProjectDetail:      "hohohohohoho",
		}

		ok, err := govalidator.ValidateStruct(project)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("ProjectName must not contain special characters"))
	})
}

func TestProject_CaseProjectCreateDateIsNotTheCurrentTime(t *testing.T) {
	uintWorkspaceID := uint(1)
	g := NewGomegaWithT(t)

	t.Run(`ProjectCreateDate is not the current time`, func(t *testing.T) {

		project := entity.Project{
			ProjectName:        "MachineLearning",
			ProjectCreatedDate: time.Now().Add(3 * 24 * time.Hour),
			ProjectProgress:    6.5,
			WorkspaceID:        &uintWorkspaceID,
			ProjectDetail:      "hohohohohoho",
		}

		ok, err := govalidator.ValidateStruct(project)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("ProjectCreateDate is not the current time"))
	})
}

func TestProject_CaseProjectProgressIsNegative(t *testing.T) {
	uintWorkspaceID := uint(1)
	g := NewGomegaWithT(t)

	t.Run(`ProjectProgress is negative`, func(t *testing.T) {

		project := entity.Project{
			ProjectName:        "MachineLearning",
			ProjectCreatedDate: time.Now(),
			ProjectProgress:    -6.5,
			WorkspaceID:        &uintWorkspaceID,
			ProjectDetail:      "hohohohohoho",
		}

		ok, err := govalidator.ValidateStruct(project)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("ProjectProgress is not in range 0 - 100"))
	})
}

func TestProject_CaseProjectProgressIsGreaterThan100(t *testing.T) {
	uintWorkspaceID := uint(1)
	g := NewGomegaWithT(t)

	t.Run(`ProjectProgress is greater than 100`, func(t *testing.T) {

		project := entity.Project{
			ProjectName:        "MachineLearning",
			ProjectCreatedDate: time.Now(),
			ProjectProgress:    120.45,
			WorkspaceID:        &uintWorkspaceID,
			ProjectDetail:      "hohohohohoho",
		}

		ok, err := govalidator.ValidateStruct(project)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("ProjectProgress is not in range 0 - 100"))
	})
}

func TestProject_CaseProjectDetailIsLongerThan100Characters(t *testing.T) {
	uintWorkspaceID := uint(1)
	g := NewGomegaWithT(t)

	t.Run("ProjectDetail is longer than 100 characters", func(t *testing.T) {
		project := entity.Project{
			ProjectName:        "MachineLearning",
			ProjectCreatedDate: time.Now(),
			ProjectProgress:    6.5,
			WorkspaceID:        &uintWorkspaceID,
			ProjectDetail:      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Fusce vitae lacus cursus, tristique tellus odio.",
		}

		ok, err := govalidator.ValidateStruct(project)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("ProjectDetail is longer than 100 characters"))
	})
}
