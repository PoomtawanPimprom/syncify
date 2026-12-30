package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/mumu3007/team02/entity"
	. "github.com/onsi/gomega"
)

// The tests drive the real router against a fresh database. Two users each own
// a team with one project, list and card; "outsider" must not reach anything
// that belongs to "owner".

type world struct {
	router                                       *gin.Engine
	owner, outsider                              person
	workspaceID, projectID, listID, cardID       uint
	commentID, deadlineID                        uint
	outsiderWorkspaceID, outsiderProjectID       uint
	outsiderListID, outsiderCardID, outsiderTeam uint
}

type person struct {
	id     uint
	teamID uint
	token  string
}

func (w *world) call(method, path, token string, body interface{}) *httptest.ResponseRecorder {
	var payload bytes.Buffer
	if body != nil {
		if err := json.NewEncoder(&payload).Encode(body); err != nil {
			panic(err)
		}
	}
	req := httptest.NewRequest(method, path, &payload)
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	res := httptest.NewRecorder()
	w.router.ServeHTTP(res, req)
	return res
}

func newWorld(t *testing.T) *world {
	t.Helper()
	previous, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	// SetupDatabase opens TaskManager.db in the working directory
	if err := os.Chdir(t.TempDir()); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if sql, err := entity.DB().DB(); err == nil {
			sql.Close()
		}
		os.Chdir(previous)
	})
	t.Setenv("JWT_SECRET_KEY", "test-secret-test-secret-test-secret")
	gin.SetMode(gin.TestMode)
	gin.DefaultWriter = &bytes.Buffer{}
	entity.SetupDatabase()

	w := &world{router: setupRouter()}
	w.owner = w.signUp(t, "owner")
	w.outsider = w.signUp(t, "outsider")
	w.workspaceID, w.projectID, w.listID, w.cardID = seedBoard(t, w.owner.teamID, "ownerSpace")
	w.outsiderTeam = w.outsider.teamID
	w.outsiderWorkspaceID, w.outsiderProjectID, w.outsiderListID, w.outsiderCardID = seedBoard(t, w.outsider.teamID, "outsiderSpace")

	comment := entity.Comment{CommentText: "original", UserID: &w.owner.id, CardID: &w.cardID}
	create(t, &comment)
	w.commentID = comment.ID
	deadline := entity.Deadline{DeadlineName: "ship", CardID: &w.cardID}
	create(t, &deadline)
	w.deadlineID = deadline.ID
	return w
}

func create(t *testing.T, value interface{}) {
	t.Helper()
	if err := entity.DB().Create(value).Error; err != nil {
		t.Fatal(err)
	}
}

func (w *world) signUp(t *testing.T, name string) person {
	t.Helper()
	res := w.call("POST", "/register", "", gin.H{
		"UserName": name, "Password": "password-1", "FullName": "Test User",
		"Email": name + "@example.com", "PhoneNumber": "0812345678",
	})
	if res.Code != http.StatusOK {
		t.Fatalf("register: %d %s", res.Code, res.Body)
	}
	res = w.call("POST", "/login", "", gin.H{"username": name, "password": "password-1"})
	var login struct {
		Token  string
		UserID uint
	}
	if err := json.Unmarshal(res.Body.Bytes(), &login); err != nil || login.Token == "" {
		t.Fatalf("login: %d %s", res.Code, res.Body)
	}
	var membership entity.Teammate
	if err := entity.DB().Where("user_id = ?", login.UserID).First(&membership).Error; err != nil {
		t.Fatal(err)
	}
	return person{id: login.UserID, teamID: membership.TeamID, token: login.Token}
}

func seedBoard(t *testing.T, teamID uint, name string) (workspaceID, projectID, listID, cardID uint) {
	t.Helper()
	status := uint(1)
	workspace := entity.Workspace{WorkspaceName: name, Image: "x", TeamID: &teamID, WorkspaceStatusID: &status}
	create(t, &workspace)
	project := entity.Project{ProjectName: "Project", ProjectCreatedDate: time.Now(), WorkspaceID: &workspace.ID}
	create(t, &project)
	create(t, &entity.Calendar{ProjectID: &project.ID})
	list := entity.List{ListName: "Done", ProjectID: &project.ID}
	create(t, &list)
	card := entity.Card{CardName: "Card", ListID: &list.ID}
	create(t, &card)
	return workspace.ID, project.ID, list.ID, card.ID
}

func TestEveryPrivateRouteNeedsAToken(t *testing.T) {
	w := newWorld(t)
	public := map[string]bool{
		"POST /register": true, "POST /login": true, "GET /roles": true, "GET /role/:id": true,
		"GET /teamstatuses": true, "GET /teamstatus/:id": true, "GET /tier": true, "GET /bank": true,
		"GET /paymentStatus": true, "GET /fonts": true,
	}
	for _, route := range w.router.Routes() {
		name := route.Method + " " + route.Path
		if public[name] {
			continue
		}
		t.Run(name, func(t *testing.T) {
			g := NewWithT(t)
			res := w.call(route.Method, route.Path, "", gin.H{})
			// 401, or the older middleware's own rejection
			rejected := res.Code == http.StatusUnauthorized || res.Code == http.StatusInternalServerError ||
				bytes.Contains(res.Body.Bytes(), []byte(`"forbidden"`))
			g.Expect(rejected).To(BeTrue(), "%d %s", res.Code, res.Body)
		})
	}
}

func TestOutsiderIsDenied(t *testing.T) {
	w := newWorld(t)
	owner, project, workspace := w.owner, w.projectID, w.workspaceID

	cases := []struct {
		method, path string
		body         interface{}
	}{
		{"GET", fmt.Sprintf("/user/%d", owner.id), nil},
		{"PATCH", "/user", gin.H{"ID": owner.id, "UserName": "hacked"}},
		{"DELETE", fmt.Sprintf("/users/%d", owner.id), nil},
		// GORM runs a non-numeric string ID as raw SQL
		{"DELETE", "/users/1=1", nil},
		{"DELETE", "/users/team/1=1", nil},
		{"DELETE", "/teammate/1=1", nil},
		{"PATCH", "/users/workspaces/1=1/remove-image", nil},

		{"GET", fmt.Sprintf("/users/team/%d", owner.teamID), nil},
		{"GET", fmt.Sprintf("/teams/%d", owner.id), nil},
		{"PATCH", "/users/teams", gin.H{"ID": owner.teamID, "TeamStatusID": 2}},
		{"PATCH", "/users/teamname", gin.H{"ID": owner.teamID, "TeamName": "hacked"}},
		{"DELETE", fmt.Sprintf("/users/team/%d", owner.teamID), nil},
		{"GET", fmt.Sprintf("/teammates/team/%d", owner.teamID), nil},
		{"POST", "/teammates", gin.H{"UserID": w.outsider.id, "TeamID": owner.teamID, "RoleID": 2}},
		{"POST", "/leaders", gin.H{"UserID": w.outsider.id, "TeamID": owner.teamID, "RoleID": 1}},
		{"DELETE", fmt.Sprintf("/teammates/%d", owner.teamID), nil},
		{"DELETE", fmt.Sprintf("/teammates/user/%d", owner.id), nil},

		{"GET", fmt.Sprintf("/users/workspace/%d", workspace), nil},
		{"GET", fmt.Sprintf("/users/user/workspaces/%d", owner.id), nil},
		{"GET", fmt.Sprintf("/getWorkspaceTeamID/%d", owner.teamID), nil},
		{"POST", "/users/workspaces", gin.H{"WorkspaceName": "x", "Image": "x", "TeamID": owner.teamID, "WorkspaceStatusID": 1}},
		{"PATCH", fmt.Sprintf("/users/workspaces/%d", w.outsiderWorkspaceID), gin.H{"ID": workspace, "TeamID": w.outsiderTeam}},
		{"DELETE", fmt.Sprintf("/users/workspaces/%d", workspace), nil},

		{"POST", "/users/createProjects", gin.H{"ProjectName": "abc", "WorkspaceID": workspace}},
		{"GET", fmt.Sprintf("/users/getProject/%d", project), nil},
		{"GET", fmt.Sprintf("/users/listProjects/%d", workspace), nil},
		{"GET", fmt.Sprintf("/users/archivedProjects/%d", owner.id), nil},
		{"PATCH", "/users/updateProject", gin.H{"ID": project, "WorkspaceID": w.outsiderWorkspaceID}},
		{"PATCH", "/users/updateProject", gin.H{"ID": w.outsiderProjectID, "WorkspaceID": workspace}},
		{"GET", fmt.Sprintf("/doneAndAllCards/%d", project), nil},
		{"POST", "/createProjectHistory", gin.H{"UserID": w.outsider.id, "ProjectID": project}},
		{"POST", "/createProjectHistory", gin.H{"UserID": owner.id, "ProjectID": w.outsiderProjectID}},
		{"GET", fmt.Sprintf("/getRecentProjectUserID/%d", owner.id), nil},
		{"POST", fmt.Sprintf("/createSettings?projectId=%d", project), gin.H{"BackgroundID": 1, "FontID": 1}},
		{"PATCH", fmt.Sprintf("/updateSetting?projectId=%d", project), gin.H{"FontID": 1}},
		{"DELETE", "/backgrounds/1", nil},

		{"GET", fmt.Sprintf("/users/projectGetListsFromID/%d", project), nil},
		{"GET", fmt.Sprintf("/users/getListsFromID/%d", w.listID), nil},
		{"POST", fmt.Sprintf("/users/createList/%d", project), gin.H{"ListName": "a", "ListDescription": "b"}},
		{"PATCH", "/users/updateList", gin.H{"ID": w.listID, "ListName": "hacked"}},
		{"PATCH", "/users/updateList", gin.H{"ID": w.outsiderListID, "ProjectID": project}},
		{"DELETE", fmt.Sprintf("/users/deleteListFromID/%d", w.listID), nil},

		{"GET", fmt.Sprintf("/users/projectGetCardsFromListID/%d", w.listID), nil},
		{"GET", fmt.Sprintf("/users/getCardFromID/%d", w.cardID), nil},
		{"POST", fmt.Sprintf("/users/projectCreateCardFromListID/%d", w.listID), gin.H{"CardName": "a", "CardDescription": "b"}},
		{"PATCH", "/users/updateCard", gin.H{"ID": w.cardID, "CardName": "hacked"}},
		{"PATCH", "/users/updateCard", gin.H{"ID": w.outsiderCardID, "ListID": w.listID}},
		{"DELETE", fmt.Sprintf("/users/deleteCardFromID/%d", w.cardID), nil},

		{"GET", fmt.Sprintf("/comment/%d", w.cardID), nil},
		{"GET", fmt.Sprintf("/comment/edit/%d", w.commentID), nil},
		{"POST", "/comment", gin.H{"CommentText": "x", "UserID": w.outsider.id, "CardID": w.cardID}},
		{"POST", "/comment", gin.H{"CommentText": "x", "UserID": owner.id, "CardID": w.outsiderCardID}},
		{"PATCH", "/comment", gin.H{"ID": w.commentID, "CommentText": "hacked"}},
		{"DELETE", fmt.Sprintf("/comment/%d", w.commentID), nil},

		{"GET", fmt.Sprintf("/users/projectGetDeadlineFromID/%d", project), nil},
		{"POST", "/users/createDeadlineFromCalendarID", gin.H{"DeadlineName": "a", "Description": "b", "CardID": w.cardID}},
		{"PATCH", fmt.Sprintf("/users/updateDeadline/%d", w.deadlineID), gin.H{"delivered": true}},
		{"DELETE", fmt.Sprintf("/users/deleteDeadlineFromID/%d", w.deadlineID), nil},
	}
	for _, c := range cases {
		t.Run(c.method+" "+c.path, func(t *testing.T) {
			g := NewWithT(t)
			res := w.call(c.method, c.path, w.outsider.token, c.body)
			g.Expect(res.Code).To(Equal(http.StatusForbidden), res.Body.String())
		})
	}
}

func TestOwnerKeepsAccess(t *testing.T) {
	w := newWorld(t)
	owner := w.owner

	cases := []struct {
		method, path string
		body         interface{}
	}{
		{"GET", "/users", nil},
		{"GET", fmt.Sprintf("/user/%d", owner.id), nil},
		{"PATCH", "/user", gin.H{"ID": owner.id, "UserName": "owner", "FullName": "New Name"}},
		{"GET", "/users/teams", nil},
		{"GET", fmt.Sprintf("/users/team/%d", owner.teamID), nil},
		{"PATCH", "/users/teamname", gin.H{"ID": owner.teamID, "TeamName": "renamed"}},
		{"GET", fmt.Sprintf("/teammates/team/%d", owner.teamID), nil},
		{"GET", fmt.Sprintf("/users/user/workspaces/%d", owner.id), nil},
		{"GET", fmt.Sprintf("/users/getProject/%d", w.projectID), nil},
		{"GET", fmt.Sprintf("/users/projectGetListsFromID/%d", w.projectID), nil},
		{"PATCH", "/users/updateList", gin.H{"ID": w.listID, "ListName": "Doing"}},
		{"PATCH", "/users/updateCard", gin.H{"ID": w.cardID, "CardName": "Renamed"}},
		{"POST", fmt.Sprintf("/createSettings?projectId=%d", w.projectID), gin.H{"BackgroundID": 1, "FontID": 1}},
		{"POST", "/comment", gin.H{"CommentText": "hi", "UserID": owner.id, "CardID": w.cardID}},
		{"PATCH", "/comment", gin.H{"ID": w.commentID, "CommentText": "edited"}},
		{"DELETE", fmt.Sprintf("/comment/%d", w.commentID), nil},
		{"PATCH", fmt.Sprintf("/users/updateDeadline/%d", w.deadlineID), gin.H{"delivered": true}},
		{"DELETE", fmt.Sprintf("/users/deleteDeadlineFromID/%d", w.deadlineID), nil},
		// The frontend deletes the team first and its members second
		{"DELETE", fmt.Sprintf("/users/team/%d", owner.teamID), nil},
		{"DELETE", fmt.Sprintf("/teammates/%d", owner.teamID), nil},
	}
	for _, c := range cases {
		t.Run(c.method+" "+c.path, func(t *testing.T) {
			g := NewWithT(t)
			res := w.call(c.method, c.path, owner.token, c.body)
			g.Expect(res.Code).To(Equal(http.StatusOK), res.Body.String())
		})
	}
}

func TestCreateTeamThenInvite(t *testing.T) {
	g := NewWithT(t)
	w := newWorld(t)

	res := w.call("POST", "/users/teams", w.owner.token, gin.H{"TeamName": "Second", "TeamStatusID": 1})
	g.Expect(res.Code).To(Equal(http.StatusOK), res.Body.String())
	var created struct{ Data entity.Team }
	g.Expect(json.Unmarshal(res.Body.Bytes(), &created)).To(Succeed())
	team := created.Data.ID

	res = w.call("POST", "/leaders", w.owner.token, gin.H{"UserID": w.owner.id, "TeamID": team, "RoleID": 1})
	g.Expect(res.Code).To(Equal(http.StatusOK), res.Body.String())
	res = w.call("POST", "/teammates", w.owner.token, gin.H{"UserID": w.outsider.id, "TeamID": team, "RoleID": 2})
	g.Expect(res.Code).To(Equal(http.StatusOK), res.Body.String())

	// A plain member can see the team but cannot promote people or delete it
	res = w.call("GET", fmt.Sprintf("/users/team/%d", team), w.outsider.token, nil)
	g.Expect(res.Code).To(Equal(http.StatusOK))
	res = w.call("POST", "/teammates", w.outsider.token, gin.H{"UserID": w.outsider.id, "TeamID": team, "RoleID": 1})
	g.Expect(res.Code).To(Equal(http.StatusForbidden))
	res = w.call("DELETE", fmt.Sprintf("/users/team/%d", team), w.outsider.token, nil)
	g.Expect(res.Code).To(Equal(http.StatusForbidden))
}

func TestProfileUpdateCannotSetPassword(t *testing.T) {
	g := NewWithT(t)
	w := newWorld(t)
	var before, after entity.User
	entity.DB().First(&before, w.owner.id)

	w.call("PATCH", "/user", w.owner.token, gin.H{"ID": w.owner.id, "UserName": "owner", "Password": "plain"})

	entity.DB().First(&after, w.owner.id)
	g.Expect(after.Password).To(Equal(before.Password))
}

// A nested object in the body used to be written too, and its ID replaced the
// checked foreign key.
func TestNestedObjectsInBodyAreIgnored(t *testing.T) {
	g := NewWithT(t)
	w := newWorld(t)

	res := w.call("POST", "/comment", w.outsider.token, gin.H{
		"CommentText": "x", "UserID": w.outsider.id, "CardID": w.outsiderCardID,
		"User": gin.H{"ID": w.owner.id}, "Card": gin.H{"ID": w.cardID},
	})
	g.Expect(res.Code).To(Equal(http.StatusOK), res.Body.String())
	var comment entity.Comment
	entity.DB().Last(&comment)
	g.Expect(*comment.UserID).To(Equal(w.outsider.id))
	g.Expect(*comment.CardID).To(Equal(w.outsiderCardID))

	w.call("PATCH", "/users/updateProject", w.outsider.token, gin.H{
		"ID": w.outsiderProjectID, "WorkspaceID": w.outsiderWorkspaceID, "ProjectName": "Project",
		"ProjectCreatedDate": time.Now(), "Lists": []gin.H{{"ID": w.listID}},
	})
	var list entity.List
	entity.DB().First(&list, w.listID)
	g.Expect(*list.ProjectID).To(Equal(w.projectID))
}

func TestDeadlinesStayInTheirProject(t *testing.T) {
	g := NewWithT(t)
	w := newWorld(t)

	// The deployed client always sends calendar 1
	res := w.call("POST", "/users/createDeadlineFromCalendarID", w.outsider.token, gin.H{
		"CalendarID": 1, "CardID": w.outsiderCardID, "DeadlineName": "outsider-deadline", "Description": "d",
	})
	g.Expect(res.Code).To(Equal(http.StatusOK), res.Body.String())

	res = w.call("GET", fmt.Sprintf("/users/projectGetDeadlineFromID/%d", w.outsiderProjectID), w.outsider.token, nil)
	g.Expect(res.Body.String()).To(ContainSubstring("outsider-deadline"))
	res = w.call("GET", fmt.Sprintf("/users/projectGetDeadlineFromID/%d", w.projectID), w.owner.token, nil)
	g.Expect(res.Body.String()).NotTo(ContainSubstring("outsider-deadline"))
}

func (w *world) memberships(userID uint) int64 {
	var n int64
	entity.DB().Model(&entity.Teammate{}).Where("user_id = ?", userID).Count(&n)
	return n
}

func TestHistoryBodyCannotGrantMembership(t *testing.T) {
	g := NewWithT(t)
	w := newWorld(t)
	before := w.memberships(w.outsider.id)

	res := w.call("PATCH", "/updateProjectHistory", w.outsider.token, gin.H{
		"UserID": w.outsider.id, "ProjectID": w.outsiderProjectID, "RecentlyUse": time.Now(),
		"User":    gin.H{"ID": w.outsider.id, "Teammates": []gin.H{{"TeamID": w.owner.teamID, "RoleID": 1}}},
		"Project": gin.H{"ID": w.outsiderProjectID, "Lists": []gin.H{{"ID": w.listID}}},
	})

	g.Expect(res.Code).To(Equal(http.StatusOK), res.Body.String())
	g.Expect(w.memberships(w.outsider.id)).To(Equal(before))
	var list entity.List
	entity.DB().First(&list, w.listID)
	g.Expect(*list.ProjectID).To(Equal(w.projectID))
}

func TestHistoryIsPerMember(t *testing.T) {
	g := NewWithT(t)
	w := newWorld(t)
	w.invite(t)
	open := func(p person) {
		res := w.call("PATCH", "/updateProjectHistory", p.token, gin.H{"UserID": p.id, "ProjectID": w.projectID, "RecentlyUse": time.Now()})
		g.Expect(res.Code).To(Equal(http.StatusOK), res.Body.String())
	}
	open(w.owner)
	open(w.outsider)
	open(w.outsider)

	var rows int64
	entity.DB().Model(&entity.ProjectHistory{}).Count(&rows)
	g.Expect(rows).To(Equal(int64(2)))
}

func (w *world) invite(t *testing.T) {
	t.Helper()
	res := w.call("POST", "/teammates", w.owner.token, gin.H{"UserID": w.outsider.id, "TeamID": w.owner.teamID, "RoleID": 2})
	if res.Code != http.StatusOK {
		t.Fatalf("invite: %d %s", res.Code, res.Body)
	}
}

func TestRemovedMemberLosesProjectLists(t *testing.T) {
	g := NewWithT(t)
	w := newWorld(t)
	archived := uint(2)
	create(t, &entity.Project{ProjectName: "ArchivedOne", WorkspaceID: &w.workspaceID, ProjectStatusID: &archived})
	entity.DB().Model(&entity.Project{}).Where("id = ?", w.projectID).Update("project_name", "RecentOne")
	w.invite(t)
	w.call("PATCH", "/updateProjectHistory", w.outsider.token, gin.H{"UserID": w.outsider.id, "ProjectID": w.projectID, "RecentlyUse": time.Now()})

	lists := func() string {
		return w.call("GET", fmt.Sprintf("/users/archivedProjects/%d", w.outsider.id), w.outsider.token, nil).Body.String() +
			w.call("GET", fmt.Sprintf("/getRecentProjectUserID/%d", w.outsider.id), w.outsider.token, nil).Body.String()
	}
	g.Expect(lists()).To(And(ContainSubstring("ArchivedOne"), ContainSubstring("RecentOne")))

	var membership entity.Teammate
	entity.DB().Where("user_id = ? AND team_id = ?", w.outsider.id, w.owner.teamID).First(&membership)
	res := w.call("DELETE", fmt.Sprintf("/teammate/%d", membership.ID), w.owner.token, nil)
	g.Expect(res.Code).To(Equal(http.StatusOK), res.Body.String())

	g.Expect(lists()).NotTo(Or(ContainSubstring("ArchivedOne"), ContainSubstring("RecentOne")))
}

func TestSettingsStayInTheirProject(t *testing.T) {
	g := NewWithT(t)
	w := newWorld(t)
	setting := func(projectID uint) (id, font uint) {
		var project entity.Project
		var row entity.ProjectSetting
		entity.DB().First(&project, projectID)
		entity.DB().First(&row, *project.ProjectSettingID)
		return row.ID, *row.FontID
	}
	change := func(p person, projectID, font uint) {
		res := w.call("PATCH", fmt.Sprintf("/updateSetting?projectId=%d", projectID), p.token, gin.H{"FontID": font})
		g.Expect(res.Code).To(Equal(http.StatusOK), res.Body.String())
	}

	// Both projects start on the shared default row
	change(w.owner, w.projectID, 2)
	ownerSetting, ownerFont := setting(w.projectID)
	g.Expect(ownerFont).To(Equal(uint(2)))
	_, outsiderFont := setting(w.outsiderProjectID)
	g.Expect(outsiderFont).To(Equal(uint(1)))

	res := w.call("PATCH", "/users/updateProject", w.outsider.token, gin.H{
		"ID": w.outsiderProjectID, "WorkspaceID": w.outsiderWorkspaceID, "ProjectName": "Project",
		"ProjectCreatedDate": time.Now(), "ProjectSettingID": ownerSetting,
	})
	g.Expect(res.Code).To(Equal(http.StatusOK), res.Body.String())
	change(w.outsider, w.outsiderProjectID, 3)
	_, ownerFont = setting(w.projectID)
	g.Expect(ownerFont).To(Equal(uint(2)))
}

func TestSettingsAreReadByTheirTeam(t *testing.T) {
	g := NewWithT(t)
	w := newWorld(t)
	read := func(p person, settingID interface{}) []int {
		codes := []int{}
		for _, kind := range []string{"background", "font"} {
			res := w.call("GET", fmt.Sprintf("/%s/bySettingID/%v", kind, settingID), p.token, nil)
			codes = append(codes, res.Code)
		}
		return codes
	}
	allowed := []int{http.StatusOK, http.StatusOK}
	denied := []int{http.StatusForbidden, http.StatusForbidden}

	// Every new project uses the shared default
	g.Expect(read(w.owner, 1)).To(Equal(allowed))
	g.Expect(read(w.outsider, 1)).To(Equal(allowed))

	res := w.call("PATCH", fmt.Sprintf("/updateSetting?projectId=%d", w.projectID), w.owner.token, gin.H{"FontID": 2})
	g.Expect(res.Code).To(Equal(http.StatusOK), res.Body.String())
	own := *w.project().ProjectSettingID
	g.Expect(own).NotTo(Equal(uint(1)))

	g.Expect(read(w.owner, own)).To(Equal(allowed))
	g.Expect(read(w.outsider, own)).To(Equal(denied))
	g.Expect(read(w.outsider, "1=1")).To(Equal(denied))
	g.Expect(read(w.owner, 9999)).To(Equal(denied))

	entity.DB().Where("user_id = ?", w.owner.id).Delete(&entity.Teammate{})
	g.Expect(read(w.owner, own)).To(Equal(denied))
}

func (w *world) project() entity.Project {
	var project entity.Project
	entity.DB().Unscoped().First(&project, w.projectID)
	return project
}

func TestEditingAnOlderProject(t *testing.T) {
	g := NewWithT(t)
	w := newWorld(t)
	lastWeek := time.Now().AddDate(0, 0, -7)
	entity.DB().Model(&entity.Project{}).Where("id = ?", w.projectID).Updates(map[string]interface{}{
		"project_created_date": lastWeek, "created_at": lastWeek, "project_progress": 40,
	})
	edit := func(body gin.H) {
		body["ID"], body["WorkspaceID"], body["ProjectName"] = w.projectID, w.workspaceID, "Renamed Project_2"
		body["ProjectCreatedDate"] = lastWeek
		res := w.call("PATCH", "/users/updateProject", w.owner.token, body)
		g.Expect(res.Code).To(Equal(http.StatusOK), res.Body.String())
	}

	edit(gin.H{})
	project := w.project()
	g.Expect(project.ProjectName).To(Equal("Renamed Project_2"))
	g.Expect(project.ProjectCreatedDate.Unix()).To(Equal(lastWeek.Unix()))
	g.Expect(project.CreatedAt.Unix()).To(Equal(lastWeek.Unix()))
	g.Expect(project.ProjectProgress).To(Equal(float32(40)))
	g.Expect(*project.ProjectStatusID).To(Equal(uint(1)))

	edit(gin.H{"ProjectStatusID": 2})
	g.Expect(*w.project().ProjectStatusID).To(Equal(uint(2)))

	edit(gin.H{"ProjectStatusID": 3, "DeletedAt": time.Now()})
	g.Expect(w.project().DeletedAt.Valid).To(BeTrue())
}

func TestProgressOfAnEmptyProject(t *testing.T) {
	g := NewWithT(t)
	w := newWorld(t)
	path := fmt.Sprintf("/doneAndAllCards/%d", w.projectID)
	g.Expect(w.call("GET", path, w.owner.token, nil).Body.String()).To(ContainSubstring(`"Progress":100`))

	w.call("DELETE", fmt.Sprintf("/users/deleteCardFromID/%d", w.cardID), w.owner.token, nil)

	res := w.call("GET", path, w.owner.token, nil)
	g.Expect(res.Code).To(Equal(http.StatusOK))
	g.Expect(res.Body.String()).To(ContainSubstring(`"Progress":0`))
}

func TestDeletingACardOrListRemovesItsContents(t *testing.T) {
	for name, path := range map[string]func(w *world) string{
		"card": func(w *world) string { return fmt.Sprintf("/users/deleteCardFromID/%d", w.cardID) },
		"list": func(w *world) string { return fmt.Sprintf("/users/deleteListFromID/%d", w.listID) },
	} {
		t.Run(name, func(t *testing.T) {
			g := NewWithT(t)
			w := newWorld(t)
			create(t, &entity.Comment{CommentText: "other team", CardID: &w.outsiderCardID})

			res := w.call("DELETE", path(w), w.owner.token, nil)

			g.Expect(res.Code).To(Equal(http.StatusOK), res.Body.String())
			var cards, comments, deadlines int64
			entity.DB().Unscoped().Model(&entity.Card{}).Count(&cards)
			entity.DB().Unscoped().Model(&entity.Comment{}).Count(&comments)
			entity.DB().Unscoped().Model(&entity.Deadline{}).Count(&deadlines)
			g.Expect([]int64{cards, comments, deadlines}).To(Equal([]int64{1, 1, 0}))
		})
	}
}

func TestDeletingAnEmptyWorkspace(t *testing.T) {
	g := NewWithT(t)
	w := newWorld(t)
	path := fmt.Sprintf("/users/workspaces/%d", w.workspaceID)
	g.Expect(w.call("DELETE", path, w.owner.token, nil).Code).To(Equal(http.StatusOK))
	g.Expect(w.call("DELETE", path, w.owner.token, nil).Code).To(Equal(http.StatusOK))
}
