package main

import (
	"github.com/gin-gonic/gin"

	"github.com/mumu3007/team02/controller"

	"github.com/mumu3007/team02/middleware"

	"github.com/mumu3007/team02/entity"

	Authcontroller "github.com/mumu3007/team02/controller/auth"

	Controller "github.com/mumu3007/team02/controller"

	"github.com/gin-contrib/cors"
)

const PORT = "8080"

func main() {

	entity.SetupDatabase()

	r := gin.Default()

	r.Use(CORSMiddleware())

	r.Use(cors.Default())
	authorized := r.Group("/users", middleware.JWTAuthen())

	r.POST("/register", Authcontroller.Register)

	r.POST("/login", Authcontroller.Login)
	//user
	r.GET("/users", controller.ListUsers)
	r.GET("/user/:id", controller.GetUser)
	r.PATCH("/user", controller.UpdateProfile)
	r.DELETE("/users/:id", controller.DeleteUser)

	//Role
	r.GET("/roles", controller.ListRoles)
	r.GET("/role/:id", controller.GetRole)

	//team
	authorized.GET("/teams", controller.ListTeams)
	authorized.GET("/team/:id", controller.GetTeam)
	r.GET("/teams/:user_id", controller.GetAllTeamFromUserID)//
	authorized.POST("/teams", controller.CreateTeam)
	authorized.PATCH("/teams", controller.UpdateTeamStatus)
	authorized.PATCH("/teamname", controller.UpdateTeamName)
	authorized.DELETE("/team/:id", controller.DeleteTeam)

	//teamstatus
	r.GET("/teamstatuses", controller.ListTeamStatuses)
	r.GET("/teamstatus/:id", controller.GetTeamStatus)

	//teammate
	r.GET("/teammates", controller.ListTeammates)
	r.GET("/teammate", controller.GetTeammate)
	r.GET("/teammates/team/:id", controller.GetUserFromTeamID)
	r.POST("/teammates", controller.CreateTeammate)
	r.POST("/leaders", controller.CreateLeader)
	r.DELETE("/teammate/:id", controller.DeleteSelectedTeammate)
	r.DELETE("/teammates/:id", controller.DeleteAllTeammateByTeamID)
	r.DELETE("/teammates/user/:id", controller.DeleteAllTeammateByUserID)

	//Payment
	authorized.GET("/payment/:userID", controller.GetPaymentByUserID)
	authorized.GET("/payment/edit/:paymentID", controller.GetPaymentByPaymentID)
	authorized.POST("/payment", controller.CreatePayment)
	authorized.PATCH("/payment", controller.UpdatePayment)
	authorized.DELETE("/payment/:paymentID", controller.DeletePayment)

	//Comment
	r.GET("/comment/:cardID", controller.GetCommentByCardID)
	r.GET("/comment/edit/:commentID", controller.GetCommentByCommentID)
	r.POST("/comment", controller.CreateComment)
	r.PATCH("/comment", controller.UpdateComment)
	r.DELETE("/comment/:commentID", controller.DeleteCommentByCommentID)

	//tier
	r.GET("/tier", controller.GetAllTier)

	//bank
	r.GET("/bank", controller.GetAllBank)
	//paymentStatus
	r.GET("/paymentStatus", controller.GetAllPaymentStatus)
	// Workspace
	authorized.GET("/workspace/:id", controller.GetWorkspaceByID)
	authorized.POST("/workspaces", controller.CreateWorkspace)
	authorized.PATCH("/workspaces/:id", controller.UpdateWorkspace)
	authorized.PATCH("/workspaces/:id/remove-image", controller.RemoveWorkspaceImage)
	authorized.DELETE("/workspaces/:id", controller.DeleteWorkspace)
	authorized.GET("/workspace_statuses/:id", controller.GetWorkspaceStatusByID)
	r.GET("/getWorkspaceTeamID/:id", controller.ListWorkspaceByTeamID)
	authorized.GET("/user/workspaces/:userID", controller.GetUserWorkspaces)

	// Project
	authorized.POST("/createProjects", controller.CreateProject)
	authorized.GET("/getProject/:id", controller.GetProject)
	authorized.GET("/listProjects/:id", controller.ListProject)
	authorized.GET("/archivedProjects/:id", controller.ListArchivedProject)
	authorized.PATCH("/updateProject", controller.UpdateProject)

	//Card
	r.GET("/doneAndAllCards/:projectID", controller.GetDoneAndAllCards)

	// ProjectHistory
	r.POST("/createProjectHistory", controller.CreateProjectHistory)
	r.PATCH("/updateProjectHistory", controller.UpdateProjectHistory)
	r.GET("/getRecentProjectUserID/:id", controller.ListRecentProjectByUserID)

	// ProjectSetting
	r.GET("/backgrounds", controller.ListBackground)
	r.GET("/fonts", controller.ListFont)
	r.POST("/backgrounds", controller.UploadBackground)
	r.POST("/createSettings", controller.CreateSetting)
	r.PATCH("/updateSetting", controller.UpdateSetting)
	r.GET("/background/bySettingID/:id", controller.GetBackgroundBySettingID)
	r.GET("/font/bySettingID/:id", controller.GetFontBySettingID)
	r.DELETE("/backgrounds/:id", controller.DeleteBackgroundUpload)

	

	authorized.GET("/readall", Controller.ReadAll)
	authorized.GET("/profile", Controller.Profile)

	// authorized.POST("/createProjects", Controller.CreateProject)
	// authorized.GET("/getProject/:id", Controller.GetProject)
	authorized.GET("/listProjects", Controller.ListProject)

	//list
	authorized.GET("/projectGetListsFromID/:projectId", Controller.GetListsFromID)
	authorized.GET("/getListsFromID/:listIDForMenu", Controller.GetListFromID)
	authorized.POST("/createList/:projectId", Controller.CreateList)
	authorized.DELETE("/deleteListFromID/:ListId", Controller.DeleteList)
	authorized.PATCH("/updateList", Controller.UpdateList)

	//card
	authorized.GET("/projectGetCardsFromListID/:listID", Controller.GetCardFromListID)
	authorized.POST("/projectCreateCardFromListID/:listID", Controller.CreateCard)
	authorized.DELETE("/deleteCardFromID/:CardId", Controller.DeleteCard)
	authorized.PATCH("/updateCard", Controller.UpdateCard)
	authorized.GET("/getCardFromID/:cardIDForMenu", Controller.GetCardFromID)


	//deadline
	authorized.GET("/projectGetDeadlineFromID/:carlendarId", Controller.GetdeadlineFromProjectID)
	authorized.POST("/createDeadlineFromCalendarID", Controller.CreateDeadline)
	authorized.DELETE("/deleteDeadlineFromID/:DeadlineId", Controller.DeleteDeadline)

	
	// r.Run("localhost: "+ PORT)
	r.Run()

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
