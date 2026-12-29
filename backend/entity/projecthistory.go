package entity

import (
	"time"

	"gorm.io/gorm"
	"github.com/asaskevich/govalidator"
)

type ProjectHistory struct {	
	gorm.Model
	RecentlyUse time.Time `valid:"today~RecentlyUse is not the current time"`

	//FK 
	ProjectID			*uint
	Project		Project `gorm:"foreignKey:ProjectID" valid:"-"`
	
	UserID				*uint
	User		User 	`gorm:"foreignKey:UserID" valid:"-"`
}

func init() {
	govalidator.CustomTypeTagMap.Set("today", func(i interface{}, c interface{}) bool {
		return truncateToDay(i.(time.Time).Local()).Equal(today())
	})
}

func truncateToDay(t time.Time) time.Time {
	return time.Date(t.Year(), t.Month(), t.Day(), 0, 0, 0, 0, t.Location())
}

func today() time.Time {
	return truncateToDay(time.Now())
}