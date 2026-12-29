package entity

import (
	"time"

	"gorm.io/gorm"
	
)

type Workspace struct {
	gorm.Model
	WorkspaceName 		string `gorm:"uniqueIndex" valid:"required~WorkspaceName is required, matches(^[a-zA-Z0-9ก-๙]+$)~Name must not contain special characters"`
	Description 		string `gorm:"type:text" valid:"maxstringlength(120)~Description exceeds 120 characters"`
	Image               string `gorm:"type:longtext" valid:"required~Image is required"`
	NumberOfProject     int
	WorkspaceCreatedDate time.Time
	
	
	//fk
	TeamID 			*uint
	Team   			Team 			`gorm:"foreignKey:TeamID" valid:"-"`
	
	WorkspaceStatusID *uint
	WorkspaceStatus	WorkspaceStatus `gorm:"foreignKey:WorkspaceStatusID" valid:"-"`
	
	//give fk
	Projects 		[]Project 		`gorm:"foreignKey:WorkspaceID"`

}



