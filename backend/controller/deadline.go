package controller

import (
	"github.com/mumu3007/team02/entity"
	"github.com/asaskevich/govalidator"
	"github.com/gin-gonic/gin"
	"net/http"
	"strconv"
	"time"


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


// UpdateDeadline moves a deadline or marks it as delivered. Fields that are
// left out stay as they are.
//
// PATCH /users/updateDeadline/:DeadlineId {startDate, endDate, delivered, deliveredAt}
//
// deliveredAt is optional and only goes with delivered: true. Without it, work
// is delivered now, or stays delivered at the time that is already stored.
func UpdateDeadline(c *gin.Context) {
	var body struct {
		StartDate   *time.Time
		EndDate     *time.Time
		Delivered   *bool
		DeliveredAt *time.Time
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	delivered := body.Delivered != nil && *body.Delivered
	if body.DeliveredAt != nil && (!delivered || body.DeliveredAt.After(time.Now())) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "deliveredAt needs delivered: true and must not be in the future"})
		return
	}

	var deadline entity.Deadline
	if err := entity.DB().Where("id = ?", c.Param("DeadlineId")).First(&deadline).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "deadline not found"})
		return
	}

	changes := map[string]interface{}{}
	if body.StartDate != nil || body.EndDate != nil {
		start, end := deadline.StartDate, deadline.EndDate
		if body.StartDate != nil {
			start = *body.StartDate
		}
		if body.EndDate != nil {
			end = *body.EndDate
		}
		if end.Before(start) {
			c.JSON(http.StatusBadRequest, gin.H{"error": "the end must not be before the start"})
			return
		}
		changes["start_date"], changes["end_date"] = start, end
	}
	if body.DeliveredAt != nil {
		changes["delivered_at"] = *body.DeliveredAt
	} else if delivered && deadline.DeliveredAt == nil {
		changes["delivered_at"] = time.Now()
	} else if body.Delivered != nil && !delivered {
		changes["delivered_at"] = nil
	}
	if len(changes) > 0 {
		if err := entity.DB().Model(&deadline).Updates(changes).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
	}
	c.JSON(http.StatusOK, gin.H{"data": deadline})
}

func DeleteDeadline(c *gin.Context) {
	DeadlineId := c.Param("DeadlineId")
	if tx := entity.DB().Exec("DELETE FROM deadlines WHERE id = ?", DeadlineId); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "deadline not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": DeadlineId,"status": "ok", "message": "Deadline delete Success"})
}







