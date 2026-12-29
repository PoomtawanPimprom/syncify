// Package access decides who may call which endpoint.
//
// Everything in Syncify belongs to a team: workspace -> project -> list -> card
// -> comment/deadline. A caller may touch a record when they are a member of
// the team that owns it. Each function here returns a middleware, so main.go
// shows the rule next to the route it protects.
package access

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/mumu3007/team02/entity"
)

const (
	roleAdmin  = 1
	roleMember = 2
)

// Resource names a record that belongs to a team.
type Resource string

const (
	Team      Resource = "team"
	Teammate  Resource = "teammate"
	Workspace Resource = "workspace"
	Project   Resource = "project"
	List      Resource = "list"
	Card      Resource = "card"
	Comment   Resource = "comment"
	Deadline  Resource = "deadline"
)

// owningTeam finds the team a record belongs to.
var owningTeam = map[Resource]string{
	Team:      "SELECT id FROM teams WHERE id = ?",
	Teammate:  "SELECT team_id FROM teammates WHERE deleted_at IS NULL AND id = ?",
	Workspace: "SELECT team_id FROM workspaces WHERE id = ?",
	Project:   "SELECT w.team_id FROM projects p JOIN workspaces w ON w.id = p.workspace_id WHERE p.id = ?",
	List:      "SELECT w.team_id FROM lists l JOIN projects p ON p.id = l.project_id JOIN workspaces w ON w.id = p.workspace_id WHERE l.id = ?",
	Card:      "SELECT w.team_id FROM cards c JOIN lists l ON l.id = c.list_id JOIN projects p ON p.id = l.project_id JOIN workspaces w ON w.id = p.workspace_id WHERE c.id = ?",
	Comment:   "SELECT w.team_id FROM comments m JOIN cards c ON c.id = m.card_id JOIN lists l ON l.id = c.list_id JOIN projects p ON p.id = l.project_id JOIN workspaces w ON w.id = p.workspace_id WHERE m.id = ?",
	Deadline:  "SELECT w.team_id FROM deadlines d JOIN cards c ON c.id = d.card_id JOIN lists l ON l.id = c.list_id JOIN projects p ON p.id = l.project_id JOIN workspaces w ON w.id = p.workspace_id WHERE d.id = ?",
}

// UserID returns the authenticated caller. JWTAuthen must run first.
func UserID(c *gin.Context) uint {
	id, _ := c.Get("userId")
	number, _ := id.(float64)
	return uint(number)
}

func isInTeam(userID uint, teamID uint, roles ...uint) bool {
	if userID == 0 || teamID == 0 {
		return false
	}
	query := entity.DB().Model(&entity.Teammate{}).Where("user_id = ? AND team_id = ?", userID, teamID)
	if len(roles) > 0 {
		query = query.Where("role_id IN ?", roles)
	}
	var count int64
	return query.Count(&count).Error == nil && count > 0
}

func teamOf(resource Resource, id interface{}) uint {
	var teamID uint
	if err := entity.DB().Raw(owningTeam[resource], id).Scan(&teamID).Error; err != nil {
		return 0
	}
	return teamID
}

func canUse(c *gin.Context, resource Resource, id interface{}) bool {
	return isInTeam(UserID(c), teamOf(resource, id))
}

// paramID reads a URL parameter that must be a plain number. Handlers pass these
// to GORM as strings, and GORM treats a non-numeric string as raw SQL.
func paramID(c *gin.Context, param string) (uint, bool) {
	id, err := strconv.ParseUint(c.Param(param), 10, 32)
	return uint(id), err == nil && id > 0
}

func isAuthor(c *gin.Context, commentID interface{}) bool {
	var authorID uint
	err := entity.DB().Raw("SELECT user_id FROM comments WHERE id = ?", commentID).Scan(&authorID).Error
	return err == nil && authorID != 0 && authorID == UserID(c)
}

// deny gives the same answer for "not yours" and "does not exist", so that IDs
// cannot be probed.
func deny(c *gin.Context) {
	c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "you do not have access to this resource"})
}

func allowIf(rule func(c *gin.Context) bool) gin.HandlerFunc {
	return func(c *gin.Context) {
		if !rule(c) {
			deny(c)
			return
		}
		c.Next()
	}
}

// ---------------------------------------------------------------- URL rules

// Self requires the URL parameter to be the caller's own user ID.
func Self(param string) gin.HandlerFunc {
	return allowIf(func(c *gin.Context) bool {
		id, ok := paramID(c, param)
		return ok && id == UserID(c)
	})
}

// Member requires membership of the team owning the record in the URL.
func Member(resource Resource, param string) gin.HandlerFunc {
	return allowIf(func(c *gin.Context) bool {
		id, ok := paramID(c, param)
		return ok && canUse(c, resource, id)
	})
}

// MemberByQuery is Member for an ID passed in the query string.
func MemberByQuery(resource Resource, key string) gin.HandlerFunc {
	return allowIf(func(c *gin.Context) bool { return canUse(c, resource, c.Query(key)) })
}

// Admin requires the admin role in the team owning the record in the URL.
func Admin(resource Resource, param string) gin.HandlerFunc {
	return allowIf(func(c *gin.Context) bool {
		id, ok := paramID(c, param)
		return ok && isInTeam(UserID(c), teamOf(resource, id), roleAdmin)
	})
}

// RemoveTeammate lets an admin remove anyone and a member remove themself.
func RemoveTeammate(param string) gin.HandlerFunc {
	return allowIf(func(c *gin.Context) bool {
		var target entity.Teammate
		id, ok := paramID(c, param)
		if !ok || entity.DB().Where("id = ?", id).First(&target).Error != nil {
			return false
		}
		return target.UserID == UserID(c) || isInTeam(UserID(c), target.TeamID, roleAdmin)
	})
}

// CommentAuthor requires the caller to have written the comment in the URL.
func CommentAuthor(param string) gin.HandlerFunc {
	return allowIf(func(c *gin.Context) bool {
		id, ok := paramID(c, param)
		return ok && isAuthor(c, id)
	})
}

// ReadSetting requires the caller to be in a team with a project that uses the
// setting. Many projects share the default setting, so it has no single owner.
func ReadSetting(param string) gin.HandlerFunc {
	return allowIf(func(c *gin.Context) bool {
		id, ok := paramID(c, param)
		if !ok {
			return false
		}
		var projects int64
		err := entity.DB().Raw(`SELECT COUNT(*) FROM projects p
			JOIN workspaces w ON w.id = p.workspace_id
			JOIN teammates t ON t.team_id = w.team_id
			WHERE p.project_setting_id = ? AND t.user_id = ? AND t.deleted_at IS NULL`,
			id, UserID(c)).Scan(&projects).Error
		return err == nil && projects > 0
	})
}

// DeleteBackground protects the built-in palettes and images that a project of
// another team is using. Uploads do not record an owner.
func DeleteBackground(param string) gin.HandlerFunc {
	return allowIf(func(c *gin.Context) bool {
		var background entity.Background
		id, ok := paramID(c, param)
		if !ok || entity.DB().Where("id = ?", id).First(&background).Error != nil || background.BackgroundUpload == "" {
			return false
		}
		var usedElsewhere int64
		err := entity.DB().Raw(`SELECT COUNT(*) FROM projects p
			JOIN project_settings s ON s.id = p.project_setting_id
			JOIN workspaces w ON w.id = p.workspace_id
			WHERE s.background_id = ? AND w.team_id NOT IN
				(SELECT team_id FROM teammates WHERE user_id = ? AND deleted_at IS NULL)`,
			background.ID, UserID(c)).Scan(&usedElsewhere).Error
		return err == nil && usedElsewhere == 0
	})
}

// --------------------------------------------------------------- Body rules

// allowBody decodes the JSON body into target for the rule, then puts the body
// back for the handler. Decoding into the handler's own type guarantees both
// see the same values.
func allowBody(c *gin.Context, target interface{}, rule func() bool) {
	raw, err := io.ReadAll(c.Request.Body)
	if err != nil {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "cannot read request body"})
		return
	}
	c.Request.Body = io.NopCloser(bytes.NewReader(raw))

	if err := json.NewDecoder(bytes.NewReader(raw)).Decode(target); err != nil {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "invalid JSON body"})
		return
	}
	if !rule() {
		deny(c)
		return
	}
	c.Next()
}

func sameUser(c *gin.Context, id *uint) bool {
	return id != nil && *id != 0 && *id == UserID(c)
}

// optional checks a foreign key only when the body sets it.
func optional(c *gin.Context, resource Resource, id *uint) bool {
	return id == nil || canUse(c, resource, *id)
}

// OwnProfile requires the body to describe the caller.
func OwnProfile(c *gin.Context) {
	var body struct{ ID uint }
	allowBody(c, &body, func() bool { return sameUser(c, &body.ID) })
}

// EditTeam requires the caller to be an admin of the team in the body.
func EditTeam(c *gin.Context) {
	var body struct{ ID uint }
	allowBody(c, &body, func() bool { return isInTeam(UserID(c), body.ID, roleAdmin) })
}

// ClaimNewTeam lets the caller become leader of a team nobody has joined yet,
// which is the second step of creating a team.
func ClaimNewTeam(c *gin.Context) {
	var body entity.Teammate
	allowBody(c, &body, func() bool {
		var everJoined int64
		err := entity.DB().Unscoped().Model(&entity.Teammate{}).Where("team_id = ?", body.TeamID).Count(&everJoined).Error
		return err == nil && everJoined == 0 && sameUser(c, &body.UserID)
	})
}

// Invite lets members add members. Only an admin may add another admin.
func Invite(c *gin.Context) {
	var body entity.Teammate
	allowBody(c, &body, func() bool {
		if body.RoleID == roleMember {
			return isInTeam(UserID(c), body.TeamID)
		}
		return isInTeam(UserID(c), body.TeamID, roleAdmin)
	})
}

// WriteComment requires commenting as yourself on a card you can see.
func WriteComment(c *gin.Context) {
	var body entity.Comment
	allowBody(c, &body, func() bool {
		return sameUser(c, body.UserID) && body.CardID != nil && canUse(c, Card, *body.CardID)
	})
}

// EditComment requires the caller to have written the comment in the body.
func EditComment(c *gin.Context) {
	var body entity.Comment
	allowBody(c, &body, func() bool { return isAuthor(c, body.ID) })
}

// CreateWorkspace requires membership of the target team.
func CreateWorkspace(c *gin.Context) {
	var body entity.Workspace
	allowBody(c, &body, func() bool { return body.TeamID != nil && canUse(c, Team, *body.TeamID) })
}

// EditWorkspace checks the workspace and the team it would end up in.
func EditWorkspace(c *gin.Context) {
	var body entity.Workspace
	allowBody(c, &body, func() bool {
		return canUse(c, Workspace, body.ID) && body.TeamID != nil && canUse(c, Team, *body.TeamID)
	})
}

// CreateProject requires membership of the target workspace.
func CreateProject(c *gin.Context) {
	var body entity.Project
	allowBody(c, &body, func() bool { return body.WorkspaceID != nil && canUse(c, Workspace, *body.WorkspaceID) })
}

// EditProject checks the project and the workspace it would end up in.
func EditProject(c *gin.Context) {
	var body entity.Project
	allowBody(c, &body, func() bool {
		return canUse(c, Project, body.ID) && body.WorkspaceID != nil && canUse(c, Workspace, *body.WorkspaceID)
	})
}

// RecordHistory requires the caller's own history on a project they can see.
func RecordHistory(c *gin.Context) {
	var body entity.ProjectHistory
	allowBody(c, &body, func() bool {
		return sameUser(c, body.UserID) && body.ProjectID != nil && canUse(c, Project, *body.ProjectID)
	})
}

// EditList checks the list and the project it would end up in.
func EditList(c *gin.Context) {
	var body entity.List
	allowBody(c, &body, func() bool {
		return canUse(c, List, body.ID) && optional(c, Project, body.ProjectID)
	})
}

// EditCard checks the card and the list it would end up in.
func EditCard(c *gin.Context) {
	var body entity.Card
	allowBody(c, &body, func() bool {
		return canUse(c, Card, body.ID) && optional(c, List, body.ListID)
	})
}

// CreateDeadline requires access to the card the deadline is for.
func CreateDeadline(c *gin.Context) {
	var body entity.Deadline
	allowBody(c, &body, func() bool { return body.CardID != nil && canUse(c, Card, *body.CardID) })
}
