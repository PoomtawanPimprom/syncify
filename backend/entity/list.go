package entity

import (
	"time"

	"gorm.io/gorm"
)

type List struct {

	gorm.Model
	ListName 		string `valid:"required~กรุณากรอกชื่อ List !"`
	ListDescription string `valid:"required~Please fill description"`
	Process 		float32
	ListCrateDate	time.Time
	//FK
	ProjectID 		*uint
	Project   		Project	`gorm:"foreignKey:ProjectID" valid:"-"`

	//give FK
	Cards 			[]Card `gorm:"foreignKey:ListID"`

}

	