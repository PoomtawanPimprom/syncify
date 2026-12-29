package controller

import (
	"net/http"
	"strconv"
	"time"
	"fmt"
	"github.com/asaskevich/govalidator"
	"github.com/gin-gonic/gin"
	"github.com/mumu3007/team02/entity"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

func CreateCard(c *gin.Context) {
	var card entity.Card


	// Extract list ID from the request
	listID, err := strconv.Atoi(c.Param("listID"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid card ID"})
		return
	}

	// Bind card data from JSON
	if err := c.ShouldBindJSON(&card); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Set the list ID for the new card
	listIDUint := uint(listID)
	card.ListID = &listIDUint

	// Validate card data using govalidator or your preferred validation method


	// Here, you can save the new card to your database or perform any other necessary actions
	// For example, assuming you have a function to save the card:
	// savedCard, err := repository.SaveCard(&card)
	// Check for errors and handle accordingly
	newCard := entity.Card{
        CardName:        card.CardName,
        CardDescription: card.CardDescription,
        CreateCard:   time.Now(),
        ListID:         card.ListID,
    }
    if _, err := govalidator.ValidateStruct(card); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }
	
    // Save to database
	if err := entity.DB().Create(&newCard).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	
	// c.JSON(http.StatusOK, gin.H{"data": newCard})

	// Return the created card in the response
	c.JSON(http.StatusOK, gin.H{"status": "ok", "message": "Card created successfully", "card": card, "data": newCard})
}

func GetCardFromListID(c *gin.Context) {
	listIDStr := c.Param("listID") // Get the projectId from the URL params
	listID, err := strconv.ParseUint(listIDStr, 10, 64)
	// Get the project ID from the request or wherever it's available
	if err != nil {
		// Handle error - parsing failed
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid list ID"})
		return
	}
	c.Set("listID", uint(listID)) // Assuming projectId is of type uint

	db := entity.DB()
	var cards []entity.Card

	// Fetch all lists related to the specific project ID
	db.Where("list_id = ?", listID).Find(&cards)

	c.JSON(http.StatusOK, gin.H{"status": "ok", "message": "Cards Read Success", "lists": cards})
}

type numberOfCards struct {
	DoneCards uint
	AllCards  uint
	Progress  float32
}

// GET /doneCards
func GetDoneAndAllCards(c *gin.Context) {
	projectID := c.Param("projectID")

	var cards numberOfCards

	if err := entity.DB().Raw("SELECT count(id) as doneCards FROM cards WHERE list_id IN (SELECT id FROM lists WHERE project_id = ? AND list_name = 'Done')", projectID).Find(&cards.DoneCards).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := entity.DB().Raw("SELECT count(id) FROM cards WHERE list_id in (SELECT id FROM lists WHERE project_id = ?)", projectID).Find(&cards.AllCards).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 0/0 is NaN, which JSON cannot represent
	if cards.AllCards > 0 {
		cards.Progress = (float32(cards.DoneCards) / float32(cards.AllCards)) * 100
	}

	c.JSON(http.StatusOK, gin.H{"data": cards})
}


// deleteCards removes the matching cards with everything attached to them.
// SQLite reuses the IDs of deleted rows, so a comment left behind would show up
// on a later card, possibly another team's.
func deleteCards(tx *gorm.DB, condition string, args ...interface{}) (int64, error) {
	cards := tx.Model(&entity.Card{}).Unscoped().Select("id").Where(condition, args...)
	if err := tx.Unscoped().Where("card_id IN (?)", cards).Delete(&entity.Comment{}).Error; err != nil {
		return 0, err
	}
	if err := tx.Unscoped().Where("card_id IN (?)", cards).Delete(&entity.Deadline{}).Error; err != nil {
		return 0, err
	}
	deleted := tx.Unscoped().Where(condition, args...).Delete(&entity.Card{})
	return deleted.RowsAffected, deleted.Error
}

func DeleteCard(c *gin.Context) {
	CardId := c.Param("CardId")
	var deleted int64
	err := entity.DB().Transaction(func(tx *gorm.DB) (err error) {
		deleted, err = deleteCards(tx, "id = ?", CardId)
		return err
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if deleted == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "card not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": CardId})
}
func GetCardFromID(c *gin.Context)  {
	cardIdStr := c.Param("cardIDForMenu")
	cardId, err := strconv.ParseUint(cardIdStr, 10, 64)
	if err != nil {
		// Handle error - parsing failed
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid cardIDForMenu ID"})
		return
	}
	db := entity.DB()
	var card entity.Card

	result := db.Where("id = ?", cardId).Find(&card)
	if result.RowsAffected == 0 {
        // List with the given ID not found
        c.JSON(http.StatusNotFound, gin.H{"error": "Card not found"})
        return
    }

	c.JSON(http.StatusOK, gin.H{"status": "ok", "message": "Card Read Success", "card": card})
}


func UpdateCard(c *gin.Context) {
	
	fmt.Println("Handling PATCH request for /users/updateCard")
	var updatedCard entity.Card
  
	// Bind data from JSON
	if err := c.ShouldBindJSON(&updatedCard); err != nil {
	  c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
	  return
	}
  
	var existingCard entity.Card
  
	// Find the existing list based on the ID
	if tx := entity.DB().Where("id = ?", updatedCard.ID).First(&existingCard); tx.RowsAffected == 0 {
	  c.JSON(http.StatusBadRequest, gin.H{"error": "card not found"})
	  return
	}
  
	// Merge the changes into the existing list
	// You may customize this part based on how you want to handle partial updates
	entity.DB().Model(&existingCard).Omit(clause.Associations).Updates(updatedCard)
  
	c.JSON(http.StatusOK, gin.H{"data": existingCard, "message": "Card updated successfully", "status": "ok"})
  }