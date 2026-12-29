package controller

import (
	"net/http"

	"github.com/mumu3007/team02/entity"
	"github.com/gin-gonic/gin"
)

// GET /bank
func GetAllBank(c *gin.Context) {
	var bank []entity.Bank
	if err := entity.DB().Raw("SELECT * FROM banks").Find(&bank).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": bank})
}
