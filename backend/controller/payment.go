package controller

import (
	"errors"
	"net/http"
	"regexp"

	"github.com/asaskevich/govalidator"
	"github.com/gin-gonic/gin"
	"github.com/mumu3007/team02/entity"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

var slipImage = regexp.MustCompile(`^data:image/(png|jpe?g|webp|gif);base64,`)

// ownPayments limits a query to the signed-in user, whatever ID the client sends.
func ownPayments(c *gin.Context) *gorm.DB {
	return entity.DB().Where("user_id = ?", callerID(c))
}

func callerID(c *gin.Context) uint {
	id, _ := c.MustGet("userId").(float64)
	return uint(id)
}

// POST /payment
func CreatePayment(c *gin.Context) {
	var payment entity.Payment
	if err := c.ShouldBindJSON(&payment); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if _, err := govalidator.ValidateStruct(payment); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if !slipImage.MatchString(payment.MoneySlip) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "สลิปต้องเป็นไฟล์รูปภาพ"})
		return
	}

	// The free tier costs 0, so paying nothing must not match a tier
	var tier entity.Tier
	if payment.TotalPrice <= 0 || entity.DB().Where("price = ?", payment.TotalPrice).First(&tier).Error != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ยอดชำระไม่ตรงกับแพ็กเกจใด"})
		return
	}

	var active entity.PaymentStatus
	if err := entity.DB().Where("payment_status = ?", "Active").First(&active).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	userID := callerID(c)
	newPayment := entity.Payment{
		PaymentDate:     payment.PaymentDate,
		TotalPrice:      payment.TotalPrice,
		Note:            payment.Note,
		MoneySlip:       payment.MoneySlip,
		BankID:          payment.BankID,
		UserID:          &userID,
		PaymentStatusID: &active.ID,
	}
	err := entity.DB().Transaction(func(tx *gorm.DB) error {
		if err := tx.Omit(clause.Associations).Create(&newPayment).Error; err != nil {
			return err
		}
		upgraded := tx.Model(&entity.User{}).Where("id = ?", userID).Update("tier_id", tier.ID)
		if upgraded.Error == nil && upgraded.RowsAffected == 0 {
			return errors.New("user not found")
		}
		return upgraded.Error
	})
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": newPayment})
}

// GET /payment/:userID
func GetPaymentByUserID(c *gin.Context) {
	var payments []entity.Payment
	if err := ownPayments(c).Where("user_id = ?", c.Param("userID")).Preload("PaymentStatus").Preload("Bank").Find(&payments).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": payments})
}

// GET /payment/edit/:paymentID
func GetPaymentByPaymentID(c *gin.Context) {
	var payment entity.Payment
	if err := ownPayments(c).Where("id = ?", c.Param("paymentID")).Preload("PaymentStatus").Preload("Bank").First(&payment).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "payment not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": payment})
}

// DELETE /payment/:paymentID
func DeletePayment(c *gin.Context) {
	paymentID := c.Param("paymentID")
	if tx := ownPayments(c).Unscoped().Where("id = ?", paymentID).Delete(&entity.Payment{}); tx.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "payment not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": paymentID})
}

// PATCH /payment
func UpdatePayment(c *gin.Context) {
	var payment entity.Payment
	if err := c.ShouldBindJSON(&payment); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if !slipImage.MatchString(payment.MoneySlip) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "สลิปต้องเป็นไฟล์รูปภาพ"})
		return
	}
	if len([]rune(payment.Note)) > 500 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Noteไม่ควรเกิน 500 ตัวอักษร"})
		return
	}

	var result entity.Payment
	if tx := ownPayments(c).Where("id = ?", payment.ID).First(&result); tx.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "payment not found"})
		return
	}
	if err := entity.DB().Model(&result).Select("Note", "MoneySlip").Updates(entity.Payment{Note: payment.Note, MoneySlip: payment.MoneySlip}).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": result})
}
