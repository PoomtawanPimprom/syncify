package controller

import (
	"fmt"
	"net/http"
    "github.com/asaskevich/govalidator"
    "github.com/mumu3007/team02/entity"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// defaultSettingID is the row every new project points at.
const defaultSettingID = 1


// PATCH /updateSettings/:projectId
// UpdateSetting อัปเดตการตั้งค่าโปรเจกต์ (project setting) ขึ้นอยู่กับ projectId ที่ให้มา
func UpdateSetting(c *gin.Context) {
    // ดึง projectId จาก query parameter
    projectId := c.Query("projectId")
    if projectId == "" {
        c.JSON(http.StatusBadRequest, gin.H{"error": "ไม่ได้ระบุ projectId"})
        return
    }

    // ค้นหาโปรเจกต์ตาม projectId
    var project entity.Project
    if err := entity.DB().Where("id = ?", projectId).First(&project).Error; err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "ไม่พบโปรเจกต์"})
        return
    }

    // ตรวจสอบว่าโปรเจกต์นั้นมีการตั้งค่าโปรเจกต์หรือไม่
    if project.ProjectSettingID == nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "ไม่พบการตั้งค่าโปรเจกต์"})
        return
    }

    // ดึง ID ของการตั้งค่าโปรเจกต์
    settingID := *project.ProjectSettingID

    // ผูก JSON data กับ Entity ProjectSetting
    var setting entity.ProjectSetting
    if err := c.ShouldBindJSON(&setting); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

   

    updates := make(map[string]interface{})

    if setting.BackgroundID != nil {
        // ตรวจสอบว่า BackgroundID ที่ให้มามีอยู่หรือไม่
        var background entity.Background
        if tx := entity.DB().Where("id = ?", *setting.BackgroundID).First(&background); tx.RowsAffected == 0 {
            c.JSON(http.StatusBadRequest, gin.H{"error": "ไม่พบพื้นหลัง"})
            return
        }
        updates["BackgroundID"] = setting.BackgroundID
    }

    if setting.FontID != nil {
        // ตรวจสอบว่า FontID ที่ให้มามีอยู่หรือไม่
        var font entity.Font
        if tx := entity.DB().Where("id = ?", *setting.FontID).First(&font); tx.RowsAffected == 0 {
            c.JSON(http.StatusBadRequest, gin.H{"error": "ไม่พบฟอนต์"})
            return
        }
        updates["FontID"] = setting.FontID
    }

    // Projects start out sharing one default row. Give this project its own copy
    // first, so that the change does not reach every other project.
    err := entity.DB().Transaction(func(tx *gorm.DB) error {
        if settingID == defaultSettingID {
            var defaults entity.ProjectSetting
            if err := tx.First(&defaults, settingID).Error; err != nil {
                return err
            }
            own := entity.ProjectSetting{BackgroundID: defaults.BackgroundID, FontID: defaults.FontID}
            if err := tx.Create(&own).Error; err != nil {
                return err
            }
            if err := tx.Model(&project).UpdateColumn("project_setting_id", own.ID).Error; err != nil {
                return err
            }
            settingID = own.ID
        }
        return tx.Model(&entity.ProjectSetting{}).Where("id = ?", settingID).Updates(updates).Error
    })
    if err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusOK, gin.H{"data": setting})
}


func CreateSetting(c *gin.Context) {
    var setting entity.ProjectSetting
    var background entity.Background
    var font entity.Font

    // bind เข้าตัวแปร projectsetting
    if err := c.ShouldBindJSON(&setting); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    if tx := entity.DB().Where("id = ?", setting.BackgroundID).First(&background); tx.RowsAffected == 0 {
        c.JSON(http.StatusBadRequest, gin.H{"error": "background not found"})
        return
    }

    if tx := entity.DB().Where("id = ?", setting.FontID).First(&font); tx.RowsAffected == 0 {
        c.JSON(http.StatusBadRequest, gin.H{"error": "font not found"})
        return
    }

    // สร้าง ProjectSetting
    u := entity.ProjectSetting{
        Background: background,
        Font:       font,
    }

    // บันทึก ProjectSetting
    if err := entity.DB().Create(&u).Error; err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }


    // ดึง projectId จาก query parameter
    projectId := c.Query("projectId")
    fmt.Println("Received projectId:", projectId)
    if projectId == "" {
        c.JSON(http.StatusBadRequest, gin.H{"error": "projectId not provided"})
        return
    }
    
     
    // ดึง Project จากฐานข้อมูล
    var project entity.Project
    if err := entity.DB().Where("id = ?", projectId).First(&project).Error; err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "project not found"})
        return
    }

    // อัปเดต ProjectSettingID ใน Entity Project
    if err := entity.DB().Model(&project).UpdateColumn("project_setting_id", u.ID).Error; err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusOK, gin.H{"data": u})
}


func UploadBackground(c *gin.Context) {
    
    var background entity.Background
   
    // bind เข้าตัวแปร projectsetting
    if err := c.ShouldBindJSON(&background); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    if _, err := govalidator.ValidateStruct(background); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    u := entity.Background{
        BackgroundUpload:        background.BackgroundUpload,
        
    }

    // บันทึก
    if err := entity.DB().Create(&u).Error; err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }



    c.JSON(http.StatusOK, gin.H{"data": u})
}

func ListBackground(c *gin.Context) {
    var backgrounds []entity.Background
    result := entity.DB().Find(&backgrounds)
    if result.Error != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve workspaces"})
        return
    }
    c.JSON(http.StatusOK, gin.H{"data": backgrounds})
}



func ListFont(c *gin.Context) {
    var fonts []entity.Font
    result := entity.DB().Find(&fonts)
    if result.Error != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve font"})
        return
    }
    c.JSON(http.StatusOK, gin.H{"data": fonts})
}


func GetBackgroundBySettingID(c *gin.Context) {
	settingID := c.Param("id")

	var setting entity.ProjectSetting
	if err := entity.DB().Where("id = ?", settingID).First(&setting).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Setting not found"})
		return
	}

	var background entity.Background
	if err := entity.DB().Where("id = ?", setting.BackgroundID).First(&background).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Background not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": background})
}


func GetFontBySettingID(c *gin.Context) {
	settingID := c.Param("id")

	var setting entity.ProjectSetting
	if err := entity.DB().Where("id = ?", settingID).First(&setting).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Setting not found"})
		return
	}

	var font entity.Font
	if err := entity.DB().Where("id = ?", setting.FontID).First(&font).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Font not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": font})
}


func DeleteBackgroundUpload(c *gin.Context) {
    // ดึง ID ของ background ที่ต้องการลบ
    backgroundID := c.Param("id")

    // ลบ background ออกจากฐานข้อมูล
    if tx := entity.DB().Exec("DELETE FROM backgrounds WHERE id = ?", backgroundID); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Background not found"})
		return
	}

    c.JSON(http.StatusOK, gin.H{"message": "Background deleted successfully"})
}

