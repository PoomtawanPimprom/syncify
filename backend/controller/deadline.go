package controller

import (
	"github.com/mumu3007/team02/entity"
	"github.com/asaskevich/govalidator"
	"github.com/gin-gonic/gin"
	"net/http"
	"strconv"


)

func GetdeadlineFromProjectID(c *gin.Context) {
	projectID, err := strconv.ParseUint(c.Param("projectId"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid project ID"})
		return
	}

	db := entity.DB()
	var deadlines []entity.Deadline

	// Through the card, not the calendar: older deadlines were all saved on calendar 1
	err = db.Where(`card_id IN (SELECT c.id FROM cards c JOIN lists l ON l.id = c.list_id WHERE l.project_id = ?)`, projectID).Find(&deadlines).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": "ok", "message": "Deadline Read Success", "deadlines": deadlines})
}

func CreateDeadline(c *gin.Context) {
    var deadline entity.Deadline

    // Bind data from JSON
    if err := c.ShouldBindJSON(&deadline); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    cardID := deadline.CardID
    if cardID == nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid card ID"})
        return
    }

    // The calendar follows from the card. Clients used to send calendar 1 for
    // every project, which mixed the deadlines of all teams.
    var calendar entity.Calendar
    if err := entity.DB().Where(`project_id = (SELECT l.project_id FROM cards c JOIN lists l ON l.id = c.list_id WHERE c.id = ?)`, *cardID).First(&calendar).Error; err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "this project has no calendar"})
        return
    }

    // Parse start_date and end_date into time.Time
    startDate := deadline.StartDate
    endDate := deadline.EndDate

    // Validate deadline data using govalidator

    // Create a new deadline instance with the provided start and end dates
    newDeadline := entity.Deadline{
        DeadlineName: deadline.DeadlineName,
        Description:  deadline.Description,
        StartDate:    startDate,
        EndDate:      endDate,
        CalendarID:   &calendar.ID,
        CardID:       cardID,
    }

    if _, err := govalidator.ValidateStruct(newDeadline); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    // Save to the database
    if err := entity.DB().Create(&newDeadline).Error; err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    // Return the created deadline in the response
    c.JSON(http.StatusOK, gin.H{"status": "ok", "message": "Deadline created successfully", "deadline": deadline, "data": newDeadline})
}


func DeleteDeadline(c *gin.Context) {
	DeadlineId := c.Param("DeadlineId")
	if tx := entity.DB().Exec("DELETE FROM deadlines WHERE id = ?", DeadlineId); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "deadline not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": DeadlineId,"status": "ok", "message": "Deadline delete Success"})
}







