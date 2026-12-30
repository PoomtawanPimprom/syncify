package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/mumu3007/team02/entity"
	. "github.com/onsi/gomega"
)

// updateDeadline changes the only deadline of the card and returns what is stored.
func (w *world) updateDeadline(cardID uint, body interface{}) (int, entity.Deadline) {
	var deadline entity.Deadline
	entity.DB().Where("card_id = ?", cardID).First(&deadline)
	res := w.call("PATCH", fmt.Sprintf("/users/updateDeadline/%d", deadline.ID), w.owner.token, body)
	var stored entity.Deadline
	entity.DB().First(&stored, deadline.ID)
	return res.Code, stored
}

func TestDeliveredWorkLeavesTheSideLists(t *testing.T) {
	g := NewWithT(t)
	w, list := newSchedule(t)
	late := addCard(t, list, "late", monday.AddDate(0, 0, -3), monday.AddDate(0, 0, -2))
	thisWeek := addCard(t, list, "this week", monday, monday.Add(time.Hour))
	later := addCard(t, list, "later", monday.AddDate(0, 0, 8), monday.AddDate(0, 0, 9))

	for _, card := range []uint{late, thisWeek, later} {
		code, stored := w.updateDeadline(card, gin.H{"delivered": true})
		g.Expect(code).To(Equal(http.StatusOK))
		g.Expect(*stored.DeliveredAt).To(BeTemporally("~", time.Now(), time.Minute))
	}

	got := w.schedule(t, w.owner)
	g.Expect(got.Overdue).To(BeEmpty())
	g.Expect(got.OverdueTotal + got.LaterTotal + got.UndatedTotal).To(BeZero())
	g.Expect(names(got.Deadlines)).To(Equal([]string{"this week"}))
	g.Expect(got.Deadlines[0].Done).To(BeTrue())
	g.Expect(got.Deadlines[0].DeliveredAt).NotTo(BeNil())

	// And back
	_, stored := w.updateDeadline(late, gin.H{"delivered": false})
	g.Expect(stored.DeliveredAt).To(BeNil())
	g.Expect(names(w.schedule(t, w.owner).Overdue)).To(Equal([]string{"late"}))
}

func TestDeliveringTwiceKeepsTheFirstTime(t *testing.T) {
	g := NewWithT(t)
	w, list := newSchedule(t)
	card := addCard(t, list, "card", monday, monday)
	first := time.Date(2026, 12, 1, 9, 0, 0, 0, time.UTC)
	entity.DB().Model(&entity.Deadline{}).Where("card_id = ?", card).Update("delivered_at", first)

	code, stored := w.updateDeadline(card, gin.H{"delivered": true})
	g.Expect(code).To(Equal(http.StatusOK))
	g.Expect(stored.DeliveredAt.Equal(first)).To(BeTrue())

	// Reopened by mistake: taking that back restores the first time
	_, stored = w.updateDeadline(card, gin.H{"delivered": false})
	g.Expect(stored.DeliveredAt).To(BeNil())
	for _, body := range []gin.H{
		{"deliveredAt": first}, {"delivered": false, "deliveredAt": first},
		{"delivered": true, "deliveredAt": time.Now().Add(time.Hour)},
	} {
		code, stored = w.updateDeadline(card, body)
		g.Expect(code).To(Equal(http.StatusBadRequest), "%v", body)
		g.Expect(stored.DeliveredAt).To(BeNil(), "%v", body)
	}
	code, stored = w.updateDeadline(card, gin.H{"delivered": true, "deliveredAt": first})
	g.Expect(code).To(Equal(http.StatusOK))
	g.Expect(stored.DeliveredAt.Equal(first)).To(BeTrue())
}

func TestMovingADeadline(t *testing.T) {
	g := NewWithT(t)
	w, list := newSchedule(t)
	start, end := monday.Add(9*time.Hour), monday.Add(33*time.Hour)
	card := addCard(t, list, "card", start, end)
	next := end.AddDate(0, 0, 7)

	code, stored := w.updateDeadline(card, gin.H{"endDate": next})
	g.Expect(code).To(Equal(http.StatusOK))
	g.Expect(stored.EndDate.Equal(next)).To(BeTrue())
	g.Expect(stored.StartDate.Equal(start)).To(BeTrue(), "the start stays")
	g.Expect(stored.DeadlineName).To(Equal("due"))
	g.Expect(names(w.schedule(t, w.owner).Later)).To(Equal([]string{"card"}))

	for _, body := range []gin.H{
		{"endDate": start.Add(-time.Second)}, {"startDate": next.Add(time.Second)}, {"endDate": "tomorrow"},
	} {
		code, stored = w.updateDeadline(card, body)
		g.Expect(code).To(Equal(http.StatusBadRequest), "%v", body)
		g.Expect(stored.EndDate.Equal(next) && stored.StartDate.Equal(start)).To(BeTrue(), "%v", body)
	}

	before := start.AddDate(0, 0, -7)
	code, stored = w.updateDeadline(card, gin.H{"startDate": before, "endDate": before})
	g.Expect(code).To(Equal(http.StatusOK))
	g.Expect(stored.EndDate.Equal(before) && stored.StartDate.Equal(before)).To(BeTrue())
}

// Older deadlines can end before they start; that must not stop them from
// being marked as delivered.
func TestDeliveringAReversedDeadline(t *testing.T) {
	g := NewWithT(t)
	w, list := newSchedule(t)
	card := addCard(t, list, "card", monday.Add(time.Hour), monday)
	code, stored := w.updateDeadline(card, gin.H{"delivered": true})
	g.Expect(code).To(Equal(http.StatusOK))
	g.Expect(stored.DeliveredAt).NotTo(BeNil())
}

func TestCreatingADeadlineCannotMarkItDelivered(t *testing.T) {
	g := NewWithT(t)
	w := newWorld(t)
	res := w.call("POST", "/users/createDeadlineFromCalendarID", w.owner.token, gin.H{
		"CardID": w.cardID, "DeadlineName": "a", "Description": "b", "DeliveredAt": time.Now(),
	})
	g.Expect(res.Code).To(Equal(http.StatusOK))
	var body struct{ Data entity.Deadline }
	g.Expect(json.Unmarshal(res.Body.Bytes(), &body)).To(Succeed())
	g.Expect(body.Data.DeliveredAt).To(BeNil())
}
