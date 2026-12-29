package controller

import (
	"net/http"
	"time"
	
	"github.com/asaskevich/govalidator"
	"github.com/mumu3007/team02/entity"
	"github.com/gin-gonic/gin"
    "gorm.io/gorm/clause"
)

// POST /workspaces
func CreateWorkspace(c *gin.Context) {
    var workspace entity.Workspace

    // bind เข้าตัวแปร workspace
    if err := c.ShouldBindJSON(&workspace); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }
     
	if _, err := govalidator.ValidateStruct(workspace); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    // ดึง WorkspaceStatus จากฐานข้อมูลโดยใช้ ID 
    var workspaceStatus entity.WorkspaceStatus
    if err := entity.DB().First(&workspaceStatus, workspace.WorkspaceStatusID).Error; err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid WorkspaceStatus ID"})
        return
    }
    
    var team entity.Team
	if tx := entity.DB().Where("id = ?", workspace.TeamID).First(&team); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ํTeamID not found"})
		return
	}
    
    // สร้าง Workspace
    u := entity.Workspace{
        WorkspaceName:        workspace.WorkspaceName,
        Description:          workspace.Description,
        Image:                workspace.Image,
        NumberOfProject:      workspace.NumberOfProject,
        WorkspaceCreatedDate: time.Now(),
        Team: team,
        WorkspaceStatus:      workspaceStatus, 
    }
    
    // บันทึก
    if err := entity.DB().Create(&u).Error; err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusOK, gin.H{"data": u})
}


// PATCH /workspaces/:id
func UpdateWorkspace(c *gin.Context) {
	var workspace entity.Workspace
	var result entity.Workspace

	if err := c.ShouldBindJSON(&workspace); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	
	if _, err := govalidator.ValidateStruct(workspace); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

	// ค้าหา Workspace ด้วย id
	if tx := entity.DB().Where("id = ?", workspace.ID).First(&result); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "workspace not found"})
		return
	}
    // บันทึก 
	if err := entity.DB().Omit(clause.Associations).Save(&workspace).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": workspace})
}



// DELETE /workspaces/:id
// func DeleteWorkspace(c *gin.Context) {
// 	id := c.Param("id")
	
// 	var workspace entity.Workspace
// 	if err := entity.DB().First(&workspace, id).Error; err != nil {
// 		c.JSON(http.StatusBadRequest, gin.H{"error": "workspace not found"})
// 		return
// 	}

// 	if err := entity.DB().Delete(&workspace).Error; err != nil {
// 		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
// 		return
// 	}
	
// 	c.JSON(http.StatusOK, gin.H{"message": "ลบ Workspace สำเร็จ"})
// }
func DeleteWorkspace(c *gin.Context) {
    var projects entity.Project
	id := c.Param("id")

    // A workspace without projects is fine
    if err := entity.DB().Where("workspace_id = ?", id).Delete(&projects).Error; err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    // response deleted data
    c.JSON(http.StatusOK, gin.H{"data": "cancel your projects successfully"})
}

// GET /user/workspaces/:userID
func GetUserWorkspaces(c *gin.Context) {
    userID := c.Param("userID")

    var userTeammates []entity.Teammate
    entity.DB().Where("user_id = ?", userID).Find(&userTeammates)

    var userWorkspaces []entity.Workspace
    for _, teammate := range userTeammates {
        var teamWorkspaces []entity.Workspace
        entity.DB().Where("team_id = ?", teammate.TeamID).Find(&teamWorkspaces)
        userWorkspaces = append(userWorkspaces, teamWorkspaces...)
    }

    c.JSON(http.StatusOK, gin.H{"data": userWorkspaces})
}


// GET /workspace/:id
func GetWorkspaceByID(c *gin.Context) {
	workspaceID := c.Param("id")
	var workspace entity.Workspace
	result := entity.DB().Where("id = ?", workspaceID).First(&workspace)
	if result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Workspace not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data":workspace})
}


// GET /workspace_statuses/:id
func GetWorkspaceStatusByID(c *gin.Context) {
    statusID := c.Param("id")
    var status entity.WorkspaceStatus
    result := entity.DB().Where("id = ?", statusID).First(&status)
    if result.Error != nil {
        c.JSON(http.StatusNotFound, gin.H{"error": "WorkspaceStatus not found"})
        return
    }
    c.JSON(http.StatusOK, gin.H{"data": status})
}


// GET /getWorkspaceTeamID/:id
func ListWorkspaceByTeamID(c *gin.Context) {
	var workspaces []entity.Workspace
	id := c.Param("id")
	if err := entity.DB().Raw("SELECT * FROM workspaces WHERE deleted_at is NULL AND team_id = ?", id).Find(&workspaces).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": workspaces})
}


// PATCH /workspaces/:id/remove-image
func RemoveWorkspaceImage(c *gin.Context) {
    id := c.Param("id")

    var workspace entity.Workspace
    if err := entity.DB().First(&workspace, id).Error; err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Workspace not found"})
        return
    }

    // ลบข้อมูลภาพ
    workspace.Image = ""

    // บันทึกการเปลี่ยนแปลง
    if err := entity.DB().Save(&workspace).Error; err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusOK, gin.H{"message": "ลบรูปภาพ Workspace สำเร็จ"})
}

