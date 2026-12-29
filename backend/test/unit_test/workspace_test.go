package unit_test;

import (
	"testing"
	"time"

	"github.com/mumu3007/team02/entity"
	"github.com/asaskevich/govalidator"
	. "github.com/onsi/gomega"
)

func TestWorkspaceName(t *testing.T) {
	TeamID := uint(1)
	WorkspaceStatusID := uint(1)
	g := NewGomegaWithT(t)

	t.Run(`WorkspaceName is required`, func(t *testing.T) {
		workspace := entity.Workspace{
			WorkspaceName:           "", // ผิดตรงนี้
			Description:             "Description",
			Image:                   "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAYAAACtWK6e", 
			NumberOfProject:         0,
			WorkspaceCreatedDate:    time.Now(),
			TeamID:                  &TeamID,
			WorkspaceStatusID:       &WorkspaceStatusID,
		}
		

		ok, err := govalidator.ValidateStruct(workspace)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("WorkspaceName is required"))
	})

	t.Run(`Name must not contain special characters`, func(t *testing.T) {
		workspace := entity.Workspace{
			WorkspaceName:           "Software#%", // ผิดตรงนี้
			Description:             "Description",
			Image:                   "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAYAAACtWK6e",
			NumberOfProject:         0,
			WorkspaceCreatedDate:    time.Now(),
			TeamID:                  &TeamID,
			WorkspaceStatusID:       &WorkspaceStatusID,
		}
		
		ok, err := govalidator.ValidateStruct(workspace)


		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("Name must not contain special characters"))
	})	
}

func TestWorkspaceDescription(t *testing.T) {
	TeamID := uint(1)
	WorkspaceStatusID := uint(1)
	g := NewGomegaWithT(t)

	t.Run(`Description exceeds 120 characters`, func(t *testing.T) {
		workspace := entity.Workspace{
			WorkspaceName:           "Software", 
			Description:             "โปรแกรมคอมพิวเตอร์หรือซอฟต์แวร์คือชุดคำสั่งหรือคำสั่งที่ทำให้คอมพิวเตอร์ดำเนินการตามที่ผู้ใช้ต้องการ ซอฟต์แวร์มีหลายประเภทและวัตถุประสงค์ต่าง ๆ ซึ่งสามารถใช้งานได้ทั้งในรูปแบบของระบบปฏิบัติการและแอปพลิเคชันที่ให้บริการต่าง ๆ ในคอมพิวเตอร์หรืออุปกรณ์อิเล็กทรอนิกส์ทั่วไป เช่น โปรแกรมประมวลผลข้อความโปรแกรมกราฟิกโปรแกรมฐานข้อมูลและอื่น ๆ", // ผิดตรงนี้
			Image:                   "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAYAAACtWK6e",
			NumberOfProject:         0,
			WorkspaceCreatedDate:    time.Now(),
			TeamID:                  &TeamID,
			WorkspaceStatusID:       &WorkspaceStatusID,
		}
		
		ok, err := govalidator.ValidateStruct(workspace)


		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("Description exceeds 120 characters"))
	})
}

func TestWorkspaceImage(t *testing.T) {
	TeamID := uint(1)
	WorkspaceStatusID := uint(1)
	g := NewGomegaWithT(t)

	t.Run(`Image is required`, func(t *testing.T) {
		workspace := entity.Workspace{
			WorkspaceName:           "Software", 
			Description:             "Description",
			Image:                   "", // ผิดตรงนี้
			NumberOfProject:         0,
			WorkspaceCreatedDate:    time.Now(),
			TeamID:                  &TeamID,
			WorkspaceStatusID:       &WorkspaceStatusID,
		}
		
		ok, err := govalidator.ValidateStruct(workspace)


		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("Image is required"))
	})
}

func TestWorkspaceSuccess(t *testing.T) {
	TeamID := uint(1)
	WorkspaceStatusID := uint(1)
	g := NewGomegaWithT(t)

	t.Run(`Create Workspace Success`, func(t *testing.T) {
		workspace := entity.Workspace{
			WorkspaceName:           "ซอฟแวร์", 
			Description:             "Description",
			Image:                   "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAYAAACtWK6e", 
			NumberOfProject:         0,
			WorkspaceCreatedDate:    time.Now(),
			TeamID:                  &TeamID,
			WorkspaceStatusID:       &WorkspaceStatusID,
		}
		
		ok, err := govalidator.ValidateStruct(workspace)


		g.Expect(ok).To(BeTrue())
		g.Expect(err).To(BeNil())

	})
	
}