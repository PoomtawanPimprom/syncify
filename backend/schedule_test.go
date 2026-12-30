package main

import (
	"encoding/json"
	"net/http"
	"net/url"
	"testing"
	"time"

	"github.com/mumu3007/team02/entity"
	. "github.com/onsi/gomega"
)

type schedule struct {
	Deadlines, Later, Overdue, Undated     []scheduledCard
	LaterTotal, OverdueTotal, UndatedTotal int
}

type scheduledCard struct {
	DeadlineName, CardName, ListName, ProjectName string
	EndDate, DeliveredAt                          *time.Time
	ProjectID                                     uint
	Done                                          bool
}

// The week of Monday 28 December 2026 in Thailand
var (
	bangkok = time.FixedZone("ICT", 7*60*60)
	monday  = time.Date(2026, 12, 28, 0, 0, 0, 0, bangkok)
)

func (w *world) schedule(t *testing.T, who person) schedule {
	t.Helper()
	query := url.Values{"from": {monday.Format(time.RFC3339)}, "to": {monday.AddDate(0, 0, 7).Format(time.RFC3339)}}
	res := w.call("GET", "/users/schedule?"+query.Encode(), who.token, nil)
	if res.Code != http.StatusOK {
		t.Fatalf("%d %s", res.Code, res.Body)
	}
	var body struct{ Data schedule }
	if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	return body.Data
}

// newSchedule starts with an unfinished list and no deadlines.
func newSchedule(t *testing.T) (*world, uint) {
	w := newWorld(t)
	entity.DB().Unscoped().Where("1 = 1").Delete(&entity.Deadline{})
	list := entity.List{ListName: "Doing", ProjectID: &w.projectID}
	create(t, &list)
	return w, list.ID
}

func addCard(t *testing.T, listID uint, name string, startAndEnd ...time.Time) uint {
	t.Helper()
	card := entity.Card{CardName: name, ListID: &listID}
	create(t, &card)
	if len(startAndEnd) == 2 {
		create(t, &entity.Deadline{DeadlineName: "due", CardID: &card.ID, StartDate: startAndEnd[0], EndDate: startAndEnd[1]})
	}
	return card.ID
}

func names(cards []scheduledCard) []string {
	result := []string{}
	for _, card := range cards {
		result = append(result, card.CardName)
	}
	return result
}

func TestSchedulePeriod(t *testing.T) {
	g := NewWithT(t)
	w, list := newSchedule(t)
	hour := time.Hour
	nextMonday := monday.AddDate(0, 0, 7)

	addCard(t, list, "ended just before", monday.Add(-48*hour), monday.Add(-time.Second))
	addCard(t, list, "first moment", monday.Add(-48*hour), monday)
	addCard(t, list, "whole week and more", monday.Add(-48*hour), nextMonday.Add(48*hour))
	addCard(t, list, "last moment", nextMonday.Add(-time.Second), nextMonday.Add(hour))
	addCard(t, list, "starts right after", nextMonday, nextMonday.Add(hour))
	// The same moment written with another offset must sort and compare the same
	addCard(t, list, "stored in UTC", monday.UTC(), monday.Add(hour).UTC())
	// The old form can still save an end before the start
	addCard(t, list, "reversed", nextMonday.Add(48*hour), monday.Add(24*hour))
	addCard(t, list, "far ahead", monday.AddDate(0, 2, 0), monday.AddDate(0, 2, 1))
	addCard(t, list, "no deadline")

	got := w.schedule(t, w.owner)

	g.Expect(names(got.Deadlines)).To(Equal([]string{"first moment", "stored in UTC", "reversed", "last moment", "whole week and more"}))
	g.Expect(names(got.Later)).To(Equal([]string{"last moment", "starts right after", "whole week and more", "far ahead"}))
	g.Expect(names(got.Overdue)).To(Equal([]string{"ended just before"}))
	g.Expect(names(got.Undated)).To(Equal([]string{"no deadline"}))
	first := got.Deadlines[0]
	g.Expect(first.EndDate.Equal(monday)).To(BeTrue())
	g.Expect(first.DeadlineName).To(Equal("due"))
	g.Expect(first.ListName).To(Equal("Doing"))
	g.Expect(first.ProjectName).To(Equal("Project"))
	g.Expect(first.ProjectID).To(Equal(w.projectID))
}

func TestScheduleHidesFinishedWorkFromTheSideLists(t *testing.T) {
	g := NewWithT(t)
	w, list := newSchedule(t)
	addCard(t, w.listID, "done this week", monday, monday.Add(time.Hour))
	addCard(t, w.listID, "done earlier", monday.AddDate(0, 0, -3), monday.AddDate(0, 0, -2))
	addCard(t, w.listID, "done early", monday.AddDate(0, 0, 8), monday.AddDate(0, 0, 9))
	addCard(t, w.listID, "done without a date")
	for i := 0; i < 7; i++ {
		addCard(t, list, "late", monday.AddDate(0, 0, -3), monday.AddDate(0, 0, -2))
		addCard(t, list, "later", monday.AddDate(0, 0, 8), monday.AddDate(0, 0, 9))
		addCard(t, list, "undated")
	}

	got := w.schedule(t, w.owner)

	g.Expect(names(got.Deadlines)).To(Equal([]string{"done this week"}))
	g.Expect(got.Deadlines[0].Done).To(BeTrue())
	g.Expect(got.Later).To(HaveLen(5))
	g.Expect(got.LaterTotal).To(Equal(7))
	g.Expect(got.Overdue).To(HaveLen(5))
	g.Expect(got.OverdueTotal).To(Equal(7))
	g.Expect(got.Undated).To(HaveLen(5))
	g.Expect(got.UndatedTotal).To(Equal(7))
}

func TestListsWithoutANameAreUnfinished(t *testing.T) {
	g := NewWithT(t)
	w, list := newSchedule(t)
	addCard(t, list, "late", monday.AddDate(0, 0, -3), monday.AddDate(0, 0, -2))
	addCard(t, list, "undated")
	entity.DB().Model(&entity.List{}).Where("id = ?", list).Update("list_name", nil)

	got := w.schedule(t, w.owner)
	g.Expect(names(got.Overdue)).To(Equal([]string{"late"}))
	g.Expect(got.Overdue[0].Done).To(BeFalse())
	g.Expect(names(got.Undated)).To(Equal([]string{"undated"}))
}

func TestScheduleOnlyShowsOwnActiveProjects(t *testing.T) {
	w, list := newSchedule(t)
	addCard(t, list, "mine", monday, monday.Add(time.Hour))
	addCard(t, list, "mine undated")

	visible := func() []string {
		got := w.schedule(t, w.owner)
		return append(names(got.Deadlines), names(got.Undated)...)
	}
	set := func(model interface{}, id uint, column string, value interface{}) {
		entity.DB().Model(model).Where("id = ?", id).Update(column, value)
	}

	g := NewWithT(t)
	g.Expect(visible()).To(Equal([]string{"mine", "mine undated"}))
	theirs := w.schedule(t, w.outsider)
	g.Expect(append(names(theirs.Deadlines), names(theirs.Undated)...)).To(BeEmpty())

	set(&entity.Project{}, w.projectID, "project_status_id", 2)
	g.Expect(visible()).To(BeEmpty(), "archived project")
	set(&entity.Project{}, w.projectID, "project_status_id", 1)

	set(&entity.Workspace{}, w.workspaceID, "workspace_status_id", 2)
	g.Expect(visible()).To(BeEmpty(), "disabled workspace")
	set(&entity.Workspace{}, w.workspaceID, "workspace_status_id", 1)

	// Joining twice must not list everything twice
	create(t, &entity.Teammate{UserID: w.owner.id, TeamID: w.owner.teamID, RoleID: 2})
	g.Expect(visible()).To(HaveLen(2))

	entity.DB().Where("user_id = ?", w.owner.id).Delete(&entity.Teammate{})
	g.Expect(visible()).To(BeEmpty(), "left the team")
}

// Without it every card walks through the deadlines of all users.
func TestDeadlinesAreIndexedByCard(t *testing.T) {
	newWorld(t)
	NewWithT(t).Expect(entity.DB().Migrator().HasIndex(&entity.Deadline{}, "CardID")).To(BeTrue())
}

func TestScheduleNeedsAValidPeriod(t *testing.T) {
	w := newWorld(t)
	for _, query := range []string{
		"", "?from=2026-12-28&to=2027-01-04", "?from=2026-12-28T00:00:00Z",
		"?from=2027-01-04T00:00:00Z&to=2026-12-28T00:00:00Z",
	} {
		g := NewWithT(t)
		g.Expect(w.call("GET", "/users/schedule"+query, w.owner.token, nil).Code).To(Equal(http.StatusBadRequest), query)
	}
}
