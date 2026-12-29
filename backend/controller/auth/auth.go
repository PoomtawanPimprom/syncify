	package auth

	import (
		"fmt"
		"github.com/mumu3007/team02/entity"
		"os"
		"time"
		"strconv"
		"github.com/asaskevich/govalidator"

		// "go/token"
		"net/http"

		"github.com/gin-gonic/gin"
		"github.com/golang-jwt/jwt"
		"golang.org/x/crypto/bcrypt"
	)

	var hmacSampleSecret []byte

	// Binding from JSON
type RegisterBody struct {
    Username    string `json:"UserName" gorm:"uniqueIndex" valid:"required~กรุณากรอกชื่อบัญชี,stringlength(3|15)~ชื่อบัญชีควรมีความยาวระหว่าง 3-15 ตัว"`
    Password    string `json:"Password" binding:"required"`
    Fullname    string `json:"FullName" valid:"matches(^([A-Z][a-z]*)(\\s[A-Z][a-z]*)$)~ชื่อ-สกุลควรขึ้นต้นด้วยตัวอักษรพิมพ์ใหญ่"`
    Email       string `json:"Email" gorm:"uniqueIndex" valid:"email~รูปแบบอีเมลไม่ถูกต้อง"`
    PhoneNumber string `json:"PhoneNumber" valid:"matches(^[0]\\d{9}$)~เบอร์โทรไม่ถูกต้อง"`
    Bio         string `json:"Bio" valid:"stringlength(0|500)~คำอธิบายตนเองยาวเกินไป โปรดกรอกน้อยกว่า 500 ตัวอักษร"`
    ProfilePic  string `json:"ProfilePic" valid:"image~รูปภาพไม่ถูกต้อง"`
    TierID      *uint
}


	func Register(c *gin.Context) {
		var json RegisterBody
		if err := c.ShouldBindJSON(&json); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		// Check user Exist
		var userExist entity.User
		db := entity.DB()
		db.Where("username = ?", json.Username).First(&userExist)
		if userExist.ID > 0 {
			c.JSON(http.StatusOK, gin.H{"status": "error", "message": "User already exists"})
			return
		}

		var tierID uint
		if json.TierID == nil {
			tierID = 1            // Assign default value 1 if TierID is not provided
			json.TierID = &tierID // Assign the address of tierID to the TierID pointer
		}
		//create user
		encryptedPassword, _ := bcrypt.GenerateFromPassword([]byte(json.Password), 10)
		user := entity.User{
			UserName:    json.Username,
			Password:    string(encryptedPassword),
			FullName:    json.Fullname,
			Email:       json.Email,
			PhoneNumber: json.PhoneNumber,
			Bio:         json.Bio,
			ProfilePic:  json.ProfilePic,
			TierID:      json.TierID, // Set the TierID here
		}

		if _, err := govalidator.ValidateStruct(user); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
		}

		db.Create(&user)
		if user.ID > 0 {
			c.JSON(http.StatusOK, gin.H{
				"status":  "ok",
				"message": "User Registered",
				"userId":  user.ID})
		} else {
			c.JSON(http.StatusBadRequest, gin.H{
				"status":  "error",
				"message": "User Unregistered"})
		}

		team := entity.Team{
			TeamName:    user.UserName+"'s Team",
			TeamCreateDate: time.Now(),
			Description: "",
			TeamStatusID: 1, // Set the TierID here
		}
		db.Create(&team)

		teammate := entity.Teammate{
			UserID:	user.ID,
			TeamID: team.ID,
			RoleID: 1,
		}
		db.Create(&teammate)

		one := uint(1)
		workspace := entity.Workspace{
			WorkspaceName:	user.UserName+"Workspace",
			Description: "",
			Image: "",
			NumberOfProject: 0,
			WorkspaceCreatedDate: time.Now(),
			TeamID: &team.ID,
			WorkspaceStatusID:  &one,
		}
		db.Create(&workspace)

	}

	type LoginBody struct {
		Username string `json:"username" binding:"required"`
		Password string `json:"password" binding:"required"`
	}

	func Login(c *gin.Context) {
		db := entity.DB()
		var json LoginBody
		if err := c.ShouldBindJSON(&json); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		var userExist entity.User
		db.Where("user_name = ?", json.Username).First(&userExist)
		if userExist.ID == 0 {
			c.JSON(http.StatusOK, gin.H{"status": "error", "message": "User does not exists"})
			return
		}
		err := bcrypt.CompareHashAndPassword([]byte(userExist.Password), []byte(json.Password))
		if err == nil {
			hmacSampleSecret := []byte(os.Getenv("JWT_SECRET_KEY"))

			timeoutStr := os.Getenv("TIME_OUT")
			timeout, err := strconv.Atoi(timeoutStr)
			if err != nil {
				// Handle error if TIME_OUT is not set or not a valid integer
				// You can set a default timeout value in case of an error
				timeout = 60 // Defaulting to 7 minutes if TIME_OUT is not set or not a valid integer
			}
		
			token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
				"userId": userExist.ID,
				"exp":    time.Now().Add(time.Minute * time.Duration(timeout)).Unix(),
			})
			tokenString, err := token.SignedString(hmacSampleSecret)
			fmt.Println(tokenString, err)

			c.JSON(http.StatusOK, gin.H{"status": "ok", "message": "Login Success", "token": tokenString , "userId":  userExist.ID ,})
		} else {
			c.JSON(http.StatusOK, gin.H{"status": "error", "message": "Login failed ,"})
		}
	}