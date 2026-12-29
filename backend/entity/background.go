package entity

import (
	"regexp"
	"gorm.io/gorm"
	"github.com/lib/pq"
	"github.com/asaskevich/govalidator"
 )

type Background struct {	
	gorm.Model
	ColorCode	 		pq.StringArray  `gorm:"type:text[]"`
	BackgroundUpload    string  `gorm:"type:longtext" valid:"isImage~It's not an image file"`
	ProjectSettings		[]ProjectSetting	`gorm:"foreignKey:BackgroundID"`
}


func init() {
	
	// เพิ่ม isImage validator
	govalidator.CustomTypeTagMap.Set("isImage", govalidator.CustomTypeValidator(func(i interface{}, context interface{}) bool {
		// Assuming that the data URI starts with "data:image/"
		dataURI := i.(string)
		return regexp.MustCompile(`^data:image/`).MatchString(dataURI)
	}))
}