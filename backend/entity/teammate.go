package entity

import (
	"gorm.io/gorm"
)

type Teammate struct {
	gorm.Model
	UserID 			uint
	User   			User 	 `gorm:"foreignKey:UserID" valid:"-"`
	TeamID 			uint
	Team 			Team 	`gorm:"foreignKey:TeamID" valid:"-"`
	RoleID 			uint
	Role 			Role 	`gorm:"foreignKey:RoleID" valid:"-"`
}

func (tm *Teammate) AfterCreate(tx *gorm.DB) (err error) {
	var count int64
	tx.Model(&Teammate{}).Where("team_id = ?", tm.TeamID).Count(&count)
	tx.Model(&Team{}).Where("id = ?", tm.TeamID).Update("number_of_teammate", count)
	return
}

func (tm *Teammate) AfterDelete(tx *gorm.DB) (err error) {
	var count int64
	tx.Model(&Teammate{}).Where("team_id = ?", tm.TeamID).Count(&count)
	tx.Model(&Team{}).Where("id = ?", tm.TeamID).Update("number_of_teammate", count)
	return
}