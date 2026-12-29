package unit_test;

import (
	"testing"
	"time"


	"github.com/mumu3007/team02/entity"
	"github.com/asaskevich/govalidator"
	. "github.com/onsi/gomega"
)

func TestOK_Payment_SettingValidation(t *testing.T) {
	g := NewGomegaWithT(t)
	uintBankID := uint(1)
	t.Run(`Payment OK`, func(t *testing.T) {
		payment := entity.Payment{
			PaymentDate: time.Now(),
			TotalPrice: 1000,
			Note: "อยาก ลา ออก",
			MoneySlip: "image1",

			BankID: &uintBankID,
		}
		ok, err := govalidator.ValidateStruct(payment)
		g.Expect(ok).To(BeTrue())
		g.Expect(err).To(BeNil())
	})
}
func TestPayment_MoneySlip_SettingValidation(t *testing.T) {
	g := NewGomegaWithT(t)
	uintBankID := uint(1)
	t.Run(`MoneySlip is empty`, func(t *testing.T) {
		payment := entity.Payment{
			PaymentDate: time.Now(), 
			TotalPrice: 1000,
			Note: "อยาก ลา ออก",
			MoneySlip: "",

			BankID: &uintBankID,
		}
		ok, err := govalidator.ValidateStruct(payment)
		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())
		g.Expect(err.Error()).To(Equal("โปรดกรุณาใส่รูปสลิป"))
	})
}
func TestPayment_PaymentTypeID_SettingValidation(t *testing.T) {
	g := NewGomegaWithT(t)
	
	t.Run(`BankID is empty`, func(t *testing.T) {
		payment := entity.Payment{
			PaymentDate: time.Now(), 
			TotalPrice: 1000,
			Note: "อยาก ลา ออก",
			MoneySlip: "image1",

			BankID:nil,
		}
		ok, err := govalidator.ValidateStruct(payment)
		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())
		g.Expect(err.Error()).To(Equal("โปรดกรุณาเลือกธนาคาร"))
	})
}

func TestPayment_DatePayment_SettingValidation(t *testing.T) {
	g := NewGomegaWithT(t)
	uintBankID := uint(1)
	t.Run(`PaymentDate required`, func(t *testing.T) {
		payment := entity.Payment{
			PaymentDate: time.Time{},
			TotalPrice: 1000,
			Note: "อยาก ลา ออก",
			MoneySlip: "image1",

			BankID: &uintBankID,
		}
		ok, err := govalidator.ValidateStruct(payment)
		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())
		g.Expect(err.Error()).To(Equal("โปรดกรอกวันที่"))
	})
}
func TestPayment_Note_SettingValidation(t *testing.T) {
	g := NewGomegaWithT(t)
	uintBankID := uint(1)
	t.Run(`Note more than 500`, func(t *testing.T) {
		payment := entity.Payment{
			PaymentDate: time.Now(), //time.Date(2002, 12, 25, 0, 0, 0, 0, time.UTC)
			TotalPrice: 1000,
			Note: "เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก เก่งมาก",
			MoneySlip: "image1",

			BankID: &uintBankID,
		}
		ok, err := govalidator.ValidateStruct(payment)
		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())
		g.Expect(err.Error()).To(Equal("Noteไม่ควรเกิน 500 ตัวอักษร"))
	})
}