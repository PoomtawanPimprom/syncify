package controller

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/mumu3007/team02/access"
	"github.com/mumu3007/team02/entity"
)

// scheduledCard is a card with one of its deadlines, or without any.
type scheduledCard struct {
	DeadlineID   *uint
	DeadlineName string
	StartDate    *time.Time
	EndDate      *time.Time
	DeliveredAt  *time.Time
	CardID       uint
	CardName     string
	ListName     string
	Done         bool
	ProjectID    uint
	ProjectName  string
}

// The side lists only need to show that there is more
const sideListLimit = 5

// Work is finished when it was delivered or when its card is in the Done list
const isOpen = `(d.delivered_at IS NULL AND COALESCE(l.list_name, '') <> 'Done')`

const scheduledColumns = `c.id AS card_id, c.card_name, l.list_name, NOT (` + isOpen + `) AS done,
	p.id AS project_id, p.project_name`

// Cards the user can see and that are still in use: archived projects and
// disabled workspaces are left out.
const visibleCards = ` FROM cards c
	JOIN lists l ON l.id = c.list_id AND l.deleted_at IS NULL
	JOIN projects p ON p.id = l.project_id AND p.deleted_at IS NULL AND p.project_status_id = 1
	JOIN workspaces w ON w.id = p.workspace_id AND w.deleted_at IS NULL AND COALESCE(w.workspace_status_id, 1) = 1
	JOIN teams t ON t.id = w.team_id AND t.deleted_at IS NULL
	LEFT JOIN deadlines d ON d.card_id = c.id AND d.deleted_at IS NULL
	WHERE c.deleted_at IS NULL
	AND w.team_id IN (SELECT team_id FROM teammates WHERE user_id = ? AND deleted_at IS NULL)`

// GetSchedule lists the caller's deadlines across all projects.
//
// GET /users/schedule?from=&to= (RFC 3339, "to" not included)
//   - deadlines: every deadline that touches the period
//   - later:     unfinished work that is due after it, soonest first
//   - overdue:   unfinished work that was due before it, latest first
//   - undated:   unfinished cards without a deadline, newest first
//
// The client chooses the period, because only it knows the user's time zone.
func GetSchedule(c *gin.Context) {
	from, errFrom := time.Parse(time.RFC3339, c.Query("from"))
	to, errTo := time.Parse(time.RFC3339, c.Query("to"))
	if errFrom != nil || errTo != nil || !to.After(from) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "from and to must be RFC 3339 times, from before to"})
		return
	}
	userID := access.UserID(c)

	// datetime() compares moments; the stored text can carry any UTC offset
	const layout = "2006-01-02 15:04:05"
	start, end := from.UTC().Format(layout), to.UTC().Format(layout)

	const withDeadline = "SELECT d.id AS deadline_id, d.deadline_name, d.start_date, d.end_date, d.delivered_at, " + scheduledColumns + visibleCards
	const isLater = " AND datetime(d.end_date) >= ? AND " + isOpen
	const isOverdue = " AND datetime(d.end_date) < ? AND " + isOpen
	const isUndated = " AND d.id IS NULL AND " + isOpen

	deadlines, later, overdue, undated := []scheduledCard{}, []scheduledCard{}, []scheduledCard{}, []scheduledCard{}
	var laterTotal, overdueTotal, undatedTotal int64

	for _, query := range []struct {
		into interface{}
		sql  string
		args []interface{}
	}{
		{&deadlines, withDeadline + " AND datetime(d.end_date) >= ? AND MIN(datetime(d.start_date), datetime(d.end_date)) < ? ORDER BY datetime(d.end_date), d.id", []interface{}{userID, start, end}},
		{&later, withDeadline + isLater + " ORDER BY datetime(d.end_date), d.id LIMIT ?", []interface{}{userID, end, sideListLimit}},
		{&laterTotal, "SELECT COUNT(*)" + visibleCards + isLater, []interface{}{userID, end}},
		{&overdue, withDeadline + isOverdue + " ORDER BY datetime(d.end_date) DESC, d.id LIMIT ?", []interface{}{userID, start, sideListLimit}},
		{&overdueTotal, "SELECT COUNT(*)" + visibleCards + isOverdue, []interface{}{userID, start}},
		{&undated, "SELECT " + scheduledColumns + visibleCards + isUndated + " ORDER BY c.id DESC LIMIT ?", []interface{}{userID, sideListLimit}},
		{&undatedTotal, "SELECT COUNT(*)" + visibleCards + isUndated, []interface{}{userID}},
	} {
		if err := entity.DB().Raw(query.sql, query.args...).Scan(query.into).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"data": gin.H{
		"Deadlines":    deadlines,
		"Later":        later,
		"LaterTotal":   laterTotal,
		"Overdue":      overdue,
		"OverdueTotal": overdueTotal,
		"Undated":      undated,
		"UndatedTotal": undatedTotal,
	}})
}
