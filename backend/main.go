package main

import (
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"

	"github.com/mumu3007/team02/access"
	"github.com/mumu3007/team02/controller"
	Authcontroller "github.com/mumu3007/team02/controller/auth"
	"github.com/mumu3007/team02/entity"
	"github.com/mumu3007/team02/middleware"
)

func main() {
	entity.SetupDatabase()
	setupRouter().Run()
}

// setupRouter registers every route. Public routes are listed first; everything
// registered on "api" needs a valid token, and each route that names a record
// also states who may use it.
func setupRouter() *gin.Engine {
	r := gin.Default()

	r.Use(CORSMiddleware())
	r.Use(cors.Default())

	// ---- Public
	r.POST("/register", Authcontroller.Register)
	r.POST("/login", Authcontroller.Login)

	// Reference data, identical for everyone
	r.GET("/roles", controller.ListRoles)
	r.GET("/role/:id", controller.GetRole)
	r.GET("/teamstatuses", controller.ListTeamStatuses)
	r.GET("/teamstatus/:id", controller.GetTeamStatus)
	r.GET("/tier", controller.GetAllTier)
	r.GET("/bank", controller.GetAllBank)
	r.GET("/paymentStatus", controller.GetAllPaymentStatus)
	r.GET("/fonts", controller.ListFont)

	// ---- Signed-in users only
	api := r.Group("", middleware.JWTAuthen())

	// User
	api.GET("/users", controller.ListUsers)
	api.GET("/users/profile", controller.Profile)
	api.GET("/user/:id", access.Self("id"), controller.GetUser)
	api.PATCH("/user", access.OwnProfile, controller.UpdateProfile)
	api.DELETE("/users/:id", access.Self("id"), controller.DeleteUser)

	// Team
	api.GET("/users/teams", controller.ListTeams)
	api.GET("/users/team/:id", access.Member(access.Team, "id"), controller.GetTeam)
	api.GET("/teams/:user_id", access.Self("user_id"), controller.GetAllTeamFromUserID)
	api.POST("/users/teams", controller.CreateTeam)
	api.PATCH("/users/teams", access.EditTeam, controller.UpdateTeamStatus)
	api.PATCH("/users/teamname", access.EditTeam, controller.UpdateTeamName)
	api.DELETE("/users/team/:id", access.Admin(access.Team, "id"), controller.DeleteTeam)

	// Teammate
	api.GET("/teammates", controller.ListTeammates)
	api.GET("/teammates/team/:id", access.Member(access.Team, "id"), controller.GetUserFromTeamID)
	api.POST("/teammates", access.Invite, controller.CreateTeammate)
	api.POST("/leaders", access.ClaimNewTeam, controller.CreateLeader)
	api.DELETE("/teammate/:id", access.RemoveTeammate("id"), controller.DeleteSelectedTeammate)
	api.DELETE("/teammates/:id", access.Admin(access.Team, "id"), controller.DeleteAllTeammateByTeamID)
	api.DELETE("/teammates/user/:id", access.Self("id"), controller.DeleteAllTeammateByUserID)

	// Payment
	api.GET("/users/payment/:userID", controller.GetPaymentByUserID)
	api.GET("/users/payment/edit/:paymentID", controller.GetPaymentByPaymentID)
	api.POST("/users/payment", controller.CreatePayment)
	api.PATCH("/users/payment", controller.UpdatePayment)
	api.DELETE("/users/payment/:paymentID", controller.DeletePayment)

	// Workspace
	api.GET("/users/workspace/:id", access.Member(access.Workspace, "id"), controller.GetWorkspaceByID)
	api.GET("/users/user/workspaces/:userID", access.Self("userID"), controller.GetUserWorkspaces)
	api.GET("/getWorkspaceTeamID/:id", access.Member(access.Team, "id"), controller.ListWorkspaceByTeamID)
	api.GET("/users/workspace_statuses/:id", controller.GetWorkspaceStatusByID)
	api.POST("/users/workspaces", access.CreateWorkspace, controller.CreateWorkspace)
	api.PATCH("/users/workspaces/:id", access.EditWorkspace, controller.UpdateWorkspace)
	api.PATCH("/users/workspaces/:id/remove-image", access.Member(access.Workspace, "id"), controller.RemoveWorkspaceImage)
	api.DELETE("/users/workspaces/:id", access.Member(access.Workspace, "id"), controller.DeleteWorkspace)

	// Project
	api.POST("/users/createProjects", access.CreateProject, controller.CreateProject)
	api.GET("/users/getProject/:id", access.Member(access.Project, "id"), controller.GetProject)
	api.GET("/users/listProjects/:id", access.Member(access.Workspace, "id"), controller.ListProject)
	api.GET("/users/archivedProjects/:id", access.Self("id"), controller.ListArchivedProject)
	api.PATCH("/users/updateProject", access.EditProject, controller.UpdateProject)
	api.GET("/doneAndAllCards/:projectID", access.Member(access.Project, "projectID"), controller.GetDoneAndAllCards)

	// Project history
	api.POST("/createProjectHistory", access.RecordHistory, controller.CreateProjectHistory)
	api.PATCH("/updateProjectHistory", access.RecordHistory, controller.UpdateProjectHistory)
	api.GET("/getRecentProjectUserID/:id", access.Self("id"), controller.ListRecentProjectByUserID)

	// Project setting
	api.GET("/backgrounds", controller.ListBackground)
	api.POST("/backgrounds", controller.UploadBackground)
	api.DELETE("/backgrounds/:id", access.DeleteBackground("id"), controller.DeleteBackgroundUpload)
	api.GET("/background/bySettingID/:id", access.ReadSetting("id"), controller.GetBackgroundBySettingID)
	api.GET("/font/bySettingID/:id", access.ReadSetting("id"), controller.GetFontBySettingID)
	api.POST("/createSettings", access.MemberByQuery(access.Project, "projectId"), controller.CreateSetting)
	api.PATCH("/updateSetting", access.MemberByQuery(access.Project, "projectId"), controller.UpdateSetting)

	// List
	api.GET("/users/projectGetListsFromID/:projectId", access.Member(access.Project, "projectId"), controller.GetListsFromID)
	api.GET("/users/getListsFromID/:listIDForMenu", access.Member(access.List, "listIDForMenu"), controller.GetListFromID)
	api.POST("/users/createList/:projectId", access.Member(access.Project, "projectId"), controller.CreateList)
	api.PATCH("/users/updateList", access.EditList, controller.UpdateList)
	api.DELETE("/users/deleteListFromID/:ListId", access.Member(access.List, "ListId"), controller.DeleteList)

	// Card
	api.GET("/users/projectGetCardsFromListID/:listID", access.Member(access.List, "listID"), controller.GetCardFromListID)
	api.GET("/users/getCardFromID/:cardIDForMenu", access.Member(access.Card, "cardIDForMenu"), controller.GetCardFromID)
	api.POST("/users/projectCreateCardFromListID/:listID", access.Member(access.List, "listID"), controller.CreateCard)
	api.PATCH("/users/updateCard", access.EditCard, controller.UpdateCard)
	api.DELETE("/users/deleteCardFromID/:CardId", access.Member(access.Card, "CardId"), controller.DeleteCard)

	// Comment
	api.GET("/comment/:cardID", access.Member(access.Card, "cardID"), controller.GetCommentByCardID)
	api.GET("/comment/edit/:commentID", access.Member(access.Comment, "commentID"), controller.GetCommentByCommentID)
	api.POST("/comment", access.WriteComment, controller.CreateComment)
	api.PATCH("/comment", access.EditComment, controller.UpdateComment)
	api.DELETE("/comment/:commentID", access.CommentAuthor("commentID"), controller.DeleteCommentByCommentID)

	// Deadline
	api.GET("/users/schedule", controller.GetSchedule)
	api.GET("/users/projectGetDeadlineFromID/:projectId", access.Member(access.Project, "projectId"), controller.GetdeadlineFromProjectID)
	api.POST("/users/createDeadlineFromCalendarID", access.CreateDeadline, controller.CreateDeadline)
	api.PATCH("/users/updateDeadline/:DeadlineId", access.Member(access.Deadline, "DeadlineId"), controller.UpdateDeadline)
	api.DELETE("/users/deleteDeadlineFromID/:DeadlineId", access.Member(access.Deadline, "DeadlineId"), controller.DeleteDeadline)

	return r
}

func CORSMiddleware() gin.HandlerFunc {

	return func(c *gin.Context) {

		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")

		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")

		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")

		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE, PATCH")

		if c.Request.Method == "OPTIONS" {

			c.AbortWithStatus(204)

			return

		}

		c.Next()

	}

}
