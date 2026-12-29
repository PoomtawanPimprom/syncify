package controller

import (
	"net/http"

	"github.com/mumu3007/team02/entity"
	"github.com/gin-gonic/gin"
)

// GET /paymentStatus
func GetAllPaymentStatus(c *gin.Context) {
	var paymentStatus []entity.PaymentStatus
	if err := entity.DB().Raw("SELECT * FROM payment_statuses").Find(&paymentStatus).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": paymentStatus})
}