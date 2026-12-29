package entity

import (
	"time"

	"gorm.io/gorm"
)

type Comment struct {	
	gorm.Model
	CommentText	 	string  	`valid:"required~Comment must be a valid,stringlength(1|500)~Comment must not over 500 characters"`
	EditDatetime	time.Time

	UserID			*uint 
	User	User 	`gorm:"foreignKey:UserID" valid:"-"`

	CardID 			*uint 
	Card	Card 	`gorm:"foreignKey:CardID" valid:"-"`
}