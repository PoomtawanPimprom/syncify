package controller

import (
	"net/http"

	"github.com/asaskevich/govalidator"
	"github.com/gin-gonic/gin"
	"github.com/mumu3007/team02/entity"
)

// POST /createProjectHistory
func CreateProjectHistory(c *gin.Context) {
	var projectHisory entity.ProjectHistory
	var project entity.Project
	var user entity.User

	// bind into projectHistory
	if err := c.ShouldBindJSON(&projectHisory); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if tx := entity.DB().Where("id = ?", projectHisory.UserID).First(&user); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "workspace not found"})
		return
	}

	if tx := entity.DB().Where("id = ?", projectHisory.ProjectID).First(&project); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "projectSetting not found"})
		return
	}

	//validate
	if _, err := govalidator.ValidateStruct(projectHisory); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	// สร้าง Project
	newProjectHisory := entity.ProjectHistory{
		RecentlyUse: projectHisory.RecentlyUse,
		Project:     project,
		User:        user,
	}

	// บันทึก
	if err := entity.DB().Create(&newProjectHisory).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": newProjectHisory})
}

// PATCH /updateProjectHistory
func UpdateProjectHistory(c *gin.Context) {
	var projectHisory entity.ProjectHistory
	if err := c.ShouldBindJSON(&projectHisory); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	//validate
	if _, err := govalidator.ValidateStruct(projectHisory); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Each member has their own row. Only these columns are written: a nested
	// User or Project in the body must never reach the database.
	var history entity.ProjectHistory
	if err := entity.DB().
		Where(entity.ProjectHistory{UserID: projectHisory.UserID, ProjectID: projectHisory.ProjectID}).
		Assign(entity.ProjectHistory{RecentlyUse: projectHisory.RecentlyUse}).
		FirstOrCreate(&history).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": history})
}

// GET /getRecentProjectUserID/:id
func ListRecentProjectByUserID(c *gin.Context) {
	var recentProject []entity.Project
	id := c.Param("id")
	if err := entity.DB().Raw("SELECT p.* FROM projects p INNER JOIN project_histories h ON p.id = h.project_id WHERE p.deleted_at is NULL AND p.project_status_id = 1 AND h.user_id = ? AND p.workspace_id IN (SELECT w.id FROM workspaces w JOIN teammates t ON t.team_id = w.team_id WHERE t.user_id = h.user_id AND t.deleted_at IS NULL) ORDER BY h.recently_use DESC LIMIT 4", id).Find(&recentProject).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": recentProject})
}
