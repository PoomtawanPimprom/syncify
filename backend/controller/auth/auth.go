	package auth

	import (
		"errors"
		"github.com/mumu3007/team02/entity"
		"github.com/mumu3007/team02/middleware"
		"os"
		"time"
		"strconv"
		"github.com/asaskevich/govalidator"

		// "go/token"
		"net/http"

		"github.com/gin-gonic/gin"
		"golang.org/x/crypto/bcrypt"
		"gorm.io/gorm"
	)

	// Binding from JSON
type RegisterBody struct {
    Username    string `json:"UserName" gorm:"uniqueIndex" valid:"required~กรุณากรอกชื่อบัญชี,stringlength(3|15)~ชื่อบัญชีควรมีความยาวระหว่าง 3-15 ตัว"`
    Password    string `json:"Password" binding:"required"`
    Fullname    string `json:"FullName" valid:"matches(^([A-Z][a-z]*)(\\s[A-Z][a-z]*)$)~ชื่อ-สกุลควรขึ้นต้นด้วยตัวอักษรพิมพ์ใหญ่"`
    Email       string `json:"Email" gorm:"uniqueIndex" valid:"email~รูปแบบอีเมลไม่ถูกต้อง"`
    PhoneNumber string `json:"PhoneNumber" valid:"matches(^[0]\\d{9}$)~เบอร์โทรไม่ถูกต้อง"`
    Bio         string `json:"Bio" valid:"stringlength(0|500)~คำอธิบายตนเองยาวเกินไป โปรดกรอกน้อยกว่า 500 ตัวอักษร"`
    ProfilePic  string `json:"ProfilePic" valid:"image~รูปภาพไม่ถูกต้อง"`
}


	func Register(c *gin.Context) {
		var json RegisterBody
		if err := c.ShouldBindJSON(&json); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		if err := checkCredentials(json); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"status": "error", "error": err.Error()})
			return
		}

		encryptedPassword, err := bcrypt.GenerateFromPassword([]byte(json.Password), 10)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"status": "error", "error": err.Error()})
			return
		}
		// Everyone starts on the free tier; only a payment changes it
		commonTier := uint(1)
		user := entity.User{
			UserName:    json.Username,
			Password:    string(encryptedPassword),
			FullName:    json.Fullname,
			Email:       json.Email,
			PhoneNumber: json.PhoneNumber,
			Bio:         json.Bio,
			ProfilePic:  json.ProfilePic,
			TierID:      &commonTier,
		}
		if _, err := govalidator.ValidateStruct(user); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"status": "error", "error": err.Error()})
			return
		}

		if err := entity.DB().Transaction(func(tx *gorm.DB) error { return createAccount(tx, &user) }); err != nil {
			if errors.Is(err, errAccountExists) {
				c.JSON(http.StatusConflict, gin.H{"status": "error", "error": err.Error()})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"status": "error", "error": "could not create the account"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"status": "ok", "message": "User Registered", "userId": user.ID})
	}

	var errAccountExists = errors.New("ชื่อบัญชีหรืออีเมลนี้ถูกใช้แล้ว")

	func checkCredentials(body RegisterBody) error {
		if len(body.Password) < 8 {
			return errors.New("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร")
		}
		// bcrypt cannot hash more than 72 bytes
		if len(body.Password) > 72 {
			return errors.New("รหัสผ่านยาวเกินไป")
		}
		// Email is unique, so only one account could ever leave it empty
		if body.Email == "" {
			return errors.New("กรุณากรอกอีเมล")
		}
		return nil
	}

	// createAccount saves the user with their first team and workspace. It runs in
	// a transaction: a failure must not leave a team that belongs to nobody.
	func createAccount(tx *gorm.DB, user *entity.User) error {
		// Unscoped, because the unique indexes also cover deleted accounts
		var taken int64
		if err := tx.Unscoped().Model(&entity.User{}).Where("user_name = ? OR email = ?", user.UserName, user.Email).Count(&taken).Error; err != nil {
			return err
		}
		if taken > 0 {
			return errAccountExists
		}
		if err := tx.Create(user).Error; err != nil {
			return err
		}

		team := entity.Team{
			TeamName:       user.UserName + "'s Team",
			TeamCreateDate: time.Now(),
			TeamStatusID:   1,
		}
		if err := tx.Create(&team).Error; err != nil {
			return err
		}
		if err := tx.Create(&entity.Teammate{UserID: user.ID, TeamID: team.ID, RoleID: 1}).Error; err != nil {
			return err
		}

		// Workspace names are unique across all teams, so this one may be taken
		workspaceName := user.UserName + "Workspace"
		if err := tx.Unscoped().Model(&entity.Workspace{}).Where("workspace_name = ?", workspaceName).Count(&taken).Error; err != nil {
			return err
		}
		if taken > 0 {
			workspaceName += strconv.FormatUint(uint64(user.ID), 10)
		}
		openStatus := uint(1)
		return tx.Create(&entity.Workspace{
			WorkspaceName:        workspaceName,
			WorkspaceCreatedDate: time.Now(),
			TeamID:               &team.ID,
			WorkspaceStatusID:    &openStatus,
		}).Error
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
		// One message for both cases, so that login cannot be used to find accounts
		if userExist.ID == 0 || bcrypt.CompareHashAndPassword([]byte(userExist.Password), []byte(json.Password)) != nil {
			c.JSON(http.StatusOK, gin.H{"status": "error", "message": "Incorrect username or password"})
			return
		}

		timeout, err := strconv.Atoi(os.Getenv("TIME_OUT"))
		if err != nil || timeout <= 0 {
			timeout = 60 // minutes
		}
		token, err := middleware.CreateToken(userExist.ID, time.Minute*time.Duration(timeout))
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"status": "error", "message": "Could not sign in"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"status": "ok", "message": "Login Success", "token": token, "userId": userExist.ID})
	}
