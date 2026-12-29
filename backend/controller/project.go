package controller

import (
	"net/http"
	"time"

	"github.com/asaskevich/govalidator"
	"github.com/gin-gonic/gin"
	"github.com/mumu3007/team02/entity"
	"gorm.io/gorm/clause"
)

// POST /createProjects
func CreateProject(c *gin.Context) {
	var project entity.Project
	var workspace entity.Workspace

	// bind into project
	if err := c.ShouldBindJSON(&project); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if tx := entity.DB().Where("id = ?", project.WorkspaceID).First(&workspace); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "workspace not found"})
		return
	}

	//validate
	if _, err := govalidator.ValidateStruct(project); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	// สร้าง Project
	newProject := entity.Project{
		ProjectName:        project.ProjectName,
		ProjectCreatedDate: project.ProjectCreatedDate,
		ProjectDetail:      project.ProjectDetail,
		Workspace:          workspace,
	}

	// บันทึก
	if err := entity.DB().Create(&newProject).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	newCalendar := entity.Calendar{
		Record:        project.ProjectName,
		ProjectID: 		&newProject.ID ,
	}

	if err := entity.DB().Create(&newCalendar).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	newList := entity.List{
		ListName:       "Done",
		ListDescription: "For Successed task",
		ProjectID: 		&newProject.ID  ,
	}

	if err := entity.DB().Create(&newList).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// นับจำนวนโปรเจกต์ใน workspace
	var updatedWorkspace entity.Workspace
	entity.DB().Preload("Projects").Find(&updatedWorkspace, newProject.WorkspaceID)
	numberOfProjects := len(updatedWorkspace.Projects)

	// อัปเดตค่า NumberOfProject ในฐานข้อมูล
	entity.DB().Model(&updatedWorkspace).UpdateColumn("number_of_project", numberOfProjects)

	c.JSON(http.StatusOK, gin.H{"data": newProject})
}

// GET /getProject/:id
func GetProject(c *gin.Context) {
	var project entity.Project
	id := c.Param("id")
	if tx := entity.DB().Where("id = ?", id).First(&project); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Project not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": project})
}

// GET /listProjects
func ListProject(c *gin.Context) {
	var projects []entity.Project
	workspaceID := c.Param("id")
	if err := entity.DB().Raw("SELECT * FROM projects WHERE deleted_at is NULL AND project_status_id = 1 AND workspace_id = ?", workspaceID).Find(&projects).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": projects})
}

// GET /archivedProjects/:id
func ListArchivedProject(c *gin.Context) {
	userId := c.Param("id")
	var projects []entity.Project
	if err := entity.DB().Raw("SELECT * FROM projects WHERE project_status_id = 2 AND workspace_id IN (SELECT id FROM workspaces WHERE team_id IN (SELECT team_id FROM teammates WHERE user_id = ? AND deleted_at IS NULL))", userId).Find(&projects).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": projects})
}

// PATCH /updateProject
func UpdateProject(c *gin.Context) {
	var project entity.Project
	var result entity.Project

	if err := c.ShouldBindJSON(&project); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	// find project by id
	if tx := entity.DB().Where("id = ?", project.ID).First(&result); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "project not found"})
		return
	}
	// Only the settings endpoints may change this: another project's ID here
	// would let the caller edit that project's settings.
	project.ProjectSettingID = result.ProjectSettingID

	//validate. The "created today" rule is for new projects only
	project.ProjectCreatedDate = time.Now()
	if _, err := govalidator.ValidateStruct(project); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Save writes every column, so keep what an edit does not change
	project.CreatedAt = result.CreatedAt
	project.ProjectCreatedDate = result.ProjectCreatedDate
	project.ProjectProgress = result.ProjectProgress
	if project.ProjectStatusID == nil {
		project.ProjectStatusID = result.ProjectStatusID
	}

	if err := entity.DB().Omit(clause.Associations).Save(&project).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": project})
}

// DELETE /delProject/:id
func DeleteProject(c *gin.Context) {
	id := c.Param("id")
	if tx := entity.DB().Exec("DELETE FROM projects WHERE id = ?", id); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user not found"})
		return
	}

	// นับจำนวนโปรเจกต์ใน workspace
	var updatedWorkspace entity.Workspace
	entity.DB().Preload("Projects").Find(&updatedWorkspace, id)
	numberOfProjects := len(updatedWorkspace.Projects)

	// อัปเดตค่า NumberOfProject ในฐานข้อมูล
	entity.DB().Model(&updatedWorkspace).UpdateColumn("number_of_project", numberOfProjects)
	c.JSON(http.StatusOK, gin.H{"data": id})
}
