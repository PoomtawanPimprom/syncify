package entity

import "gorm.io/gorm"

type ProjectSetting struct {	
	gorm.Model
	//fk
	BackgroundID			*uint
	Background	Background 	`gorm:"foreignKey:BackgroundID" valid:"-"`
	
	FontID					*uint
	Font		Font 		`gorm:"foreignKey:FontID" valid:"-"`
	//give fk
	Projects  []Project		`gorm:"foreignKey:ProjectSettingID"`
 	

}