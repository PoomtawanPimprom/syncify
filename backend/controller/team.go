package controller

import (
	"errors"
	"net/http"

	"time"

	"github.com/asaskevich/govalidator"
	"github.com/gin-gonic/gin"
	"github.com/mumu3007/team02/access"
	"github.com/mumu3007/team02/entity"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type TeamUpdate struct {
	ID       int
	TeamName string `valid:"required~กรุณากรอกชื่อทีม, stringlength(3|15)~ชื่อทีมควรมีความยาวระหว่าง 3-15 ตัว, matches(^[a-zA-Zก-๙0-9เ-ไ.'_ ]+$)~ชื่อทีมไม่ควรมีอักขระพิเศษ"`
}

type NumberOfTeammateUpdate struct {
	ID       int
	NumberOfTeammate int 
}

var errTeamLimit = errors.New("Tier Common สร้างได้เพียง 3 ทีม")

// reachedTeamLimit applies the free tier's limit: at most 3 teams led.
func reachedTeamLimit(tx *gorm.DB, userID uint) (bool, error) {
	var teamsLed int64
	err := tx.Model(&entity.Teammate{}).
		Joins("JOIN users ON users.id = teammates.user_id").
		Where("teammates.user_id = ? AND teammates.role_id = 1 AND users.tier_id = 1", userID).
		Count(&teamsLed).Error
	return teamsLed >= 3, err
}

// POST /teams
func CreateTeam(c *gin.Context) {
	var team entity.Team

	// bind เข้าตัวแปร team
	if err := c.ShouldBindJSON(&team); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// สร้าง Team
	newTeam := entity.Team{
		TeamName:       team.TeamName,
		TeamCreateDate: time.Now(),
		Description: team.Description,
		TeamStatusID: team.TeamStatusID,
	}

	if _, err := govalidator.ValidateStruct(team); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	reached, err := reachedTeamLimit(entity.DB(), callerID(c))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if reached {
		c.JSON(http.StatusForbidden, gin.H{"error": errTeamLimit.Error()})
		return
	}

	// บันทึก
	if err := entity.DB().Create(&newTeam).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": newTeam})

}

// GET /team/:id
func GetTeam(c *gin.Context) {
	var team entity.Team
	id := c.Param("id")
	if err := entity.DB().Preload("TeamStatus").Raw("SELECT * FROM teams WHERE id = ?", id).Find(&team).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": team})
}

// GET /teams
func ListTeams(c *gin.Context) {
	var teams []entity.Team
	myTeams := entity.DB().Model(&entity.Teammate{}).Select("team_id").Where("user_id = ?", access.UserID(c))
	if err := entity.DB().Preload("TeamStatus").Where("id IN (?)", myTeams).Find(&teams).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": teams})
}

// PATCH /teams
func UpdateTeamStatus(c *gin.Context) {
	var team entity.Team
	var result entity.Team

	if err := c.ShouldBindJSON(&team); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	// ค้นหา team ด้วย id
	if tx := entity.DB().Where("id = ?", team.ID).First(&result); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "team not found"})
		return
	}

	if err := entity.DB().Model(&result).Update("TeamStatusID", team.TeamStatusID).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	
	c.JSON(http.StatusOK, gin.H{"data": team})
}

// DELETE /team/:id
func DeleteTeam(c *gin.Context) {
    var team entity.Team
    id := c.Param("id")

    if rows := entity.DB().Clauses(clause.Returning{}).Delete(&team, id).RowsAffected; rows == 0 {
        c.JSON(http.StatusBadRequest, gin.H{"error": "team not found"})
        return
    }

    // response deleted data
    c.JSON(http.StatusOK, gin.H{"data": "cancel your team successfully"})
}

func UpdateTeamName(c *gin.Context) {
	var team TeamUpdate

	if err := c.ShouldBindJSON(&team); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	//validate struct
	if _, err := govalidator.ValidateStruct(team); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// update data in database and check error
	if err := entity.DB().Table("teams").Where("id = ?", team.ID).Updates(team).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// response updated data
	c.JSON(http.StatusOK, gin.H{"data": "updated your team successfully"})

}

// POST /leaders
func CreateLeader(c *gin.Context) {
	var teammate entity.Teammate
	var user entity.User
	var team entity.Team
	var role entity.Role

	// bind เข้าตัวแปร team
	if err := c.ShouldBindJSON(&teammate); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// The team limit counts leaders, so nobody may claim a team as anything else
	if teammate.RoleID != 1 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "a new team must be claimed by its leader"})
		return
	}

	if tx := entity.DB().Where("id = ?", teammate.UserID).First(&user); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user not found"})
		return
	}

	if tx := entity.DB().Where("id = ?", teammate.TeamID).First(&team); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "team not found"})
		return
	}

	if tx := entity.DB().Where("id = ?", teammate.RoleID).First(&role); tx.RowsAffected == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "role not found"})
		return
	}

	// สร้าง Teammate
	newLeader := entity.Teammate{
		User: user,
		Team: team,
		Role: role,
	}

	// Checked again here, because a team only counts once it has a leader:
	// otherwise many teams could be created first and claimed afterwards.
	err := entity.DB().Transaction(func(tx *gorm.DB) error {
		if reached, err := reachedTeamLimit(tx, user.ID); err != nil {
			return err
		} else if reached {
			return errTeamLimit
		}
		return tx.Create(&newLeader).Error
	})
	if errors.Is(err, errTeamLimit) {
		c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
		return
	}
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": newLeader})
}


