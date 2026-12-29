package unit

import (
	"testing"

	"github.com/mumu3007/team02/entity"
	"github.com/asaskevich/govalidator"
	. "github.com/onsi/gomega"
)


func TestBackground(t *testing.T) {
	g := NewGomegaWithT(t)

	t.Run(`It's not an image file`, func(t *testing.T) {
		background := entity.Background{
			BackgroundUpload:            "data:text/plain;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAYAAACtWK6e", // ผิดตรงนี้
		}
		
		ok, err := govalidator.ValidateStruct(background)
	
		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())
	
		g.Expect(err.Error()).To(Equal("It's not an image file"))
	
	
		
	})
	
	t.Run(`Upload Background Successfully`, func(t *testing.T) {
		background := entity.Background{
			BackgroundUpload:           "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAYAAACtWK6e", 
		}
		
		ok, err := govalidator.ValidateStruct(background)
		g.Expect(ok).To(BeTrue())
		g.Expect(err).To(BeNil())

	})
	
}
