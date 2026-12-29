package controller

import (
	"net/http"

	"github.com/asaskevich/govalidator"
	"github.com/gin-gonic/gin"
	"github.com/mumu3007/team02/entity"
	"gorm.io/gorm/clause"
)

type UserUpdate struct {
	ID       int
	ProfilePic string	`valid:"image~รูปภาพไม่ถูกต้อง"`
	FullName string 	`gorm:"uniqueIndex" valid:"matches(^([A-Z][a-z]*)(\\s[A-Z][a-z]*)$)~ชื่อ-สกุลควรขึ้นต้นด้วยตัวอักษรพิมพ์ใหญ่"`
	UserName string 	`gorm:"uniqueIndex" valid:"required~กรุณากรอกชื่อบัญชี, stringlength(3|15)~ชื่อบัญชีควรมีความยาวระหว่าง 3-15 ตัว"`
	Bio		 string		`valid:"stringlength(0|500)~คำอธิบายตนเองยาวเกินไป โปรดกรอกน้อยกว่า 500 ตัวอักษร"`
	Email string		`gorm:"uniqueIndex" valid:"email"`
	PhoneNumber string	`valid:"matches(^[0]\\d{9}$)~เบอร์โทรไม่ถูกต้อง"`
	Password string 
}

func ReadAll(c *gin.Context) {
	db := entity.DB()
	var users []entity.User
	db.Find(&users)
	c.JSON(http.StatusOK, gin.H{"status": "ok", "message": "User read success", "users": users})

}

func Profile(c *gin.Context) {
	userId := c.MustGet("userId").(float64)
	db := entity.DB()
	var user entity.User
	db.First(&user, userId)
	c.JSON(http.StatusOK, gin.H{"status": "ok", "message": "User Read Success", "user": user})
	return
}
func GetUser(c *gin.Context) {
	var user entity.User
	id := c.Param("id")
	if err := entity.DB().Preload("Tier").Raw("SELECT * FROM users WHERE id = ?", id).Find(&user).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": user})
}

// GET /users
func ListUsers(c *gin.Context) {
	var users []entity.User
	if err := entity.DB().Raw("SELECT * FROM users").Find(&users).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": users})
}

// DELETE /users/:id
func DeleteUser(c *gin.Context) {
	var user entity.User
	id := c.Param("id")
	if rows := entity.DB().Clauses(clause.Returning{}).Delete(&user, id).RowsAffected; rows == 0 {
        c.JSON(http.StatusBadRequest, gin.H{"error": "user not found"})
        return
    }
	c.JSON(http.StatusOK, gin.H{"data": "delete your account successfully"})
}

// PATCH /users
func UpdateUser(c *gin.Context) {
	var user entity.User
	var result entity.User

	if err := c.ShouldBindJSON(&user); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	// ค้นหา user ด้วย id
	if tx := entity.DB().Where("id = ?", user.ID).First(&result); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user not found"})
		return
	}

	if err := entity.DB().Save(&user).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": user})
}

// PATCH /users
func UpdateProfile(c *gin.Context) {
	var user UserUpdate

	if err := c.ShouldBindJSON(&user); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	//validate struct
	if _, err := govalidator.ValidateStruct(user); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// update data in database and check error
	if err := entity.DB().Table("users").Where("id = ?", user.ID).Updates(user).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// response updated data
	c.JSON(http.StatusOK, gin.H{"data": "updated your user successfully"})

}
