package entity

import (
	"github.com/asaskevich/govalidator"
	"gorm.io/gorm"
)

type User struct {
	gorm.Model
	UserName 		string	`gorm:"uniqueIndex" valid:"required~กรุณากรอกชื่อบัญชี,stringlength(3|15)~ชื่อบัญชีควรมีความยาวระหว่าง 3-15 ตัว"`
	Password 		string	`json:"-"`
	HashedPassword 	string	`json:"-"`
	FullName 		string  `valid:"matches(^([A-Z][a-z]*)(\\s[A-Z][a-z]*)$)~ชื่อ-สกุลควรขึ้นต้นด้วยตัวอักษรพิมพ์ใหญ่"` 
	Email 			string 	`gorm:"uniqueIndex" valid:"email~รูปแบบอีเมลไม่ถูกต้อง"`
	PhoneNumber 	string 	`valid:"matches(^[0]\\d{9}$)~เบอร์โทรไม่ถูกต้อง"`
	Bio		 		string	`valid:"stringlength(0|500)~คำอธิบายตนเองยาวเกินไป โปรดกรอกน้อยกว่า 500 ตัวอักษร"`
	ProfilePic		string	`valid:"image~รูปภาพไม่ถูกต้อง"`
	//fk
	TierID 	*uint
	Tier  	Tier 			`gorm:"foreignKey:TierID" valid:"-"`
	
	//give fk XD
	Payments 		[]Payment 		 `gorm:"foreignKey:UserID"`
	ProjectHistorys []ProjectHistory `gorm:"foreignKey:UserID"`
	Comments 		[]Comment 		 `gorm:"foreignKey:UserID"`
	Teammates 		[]Teammate 		 `gorm:"foreignKey:UserID"`

} 

func init() {
	govalidator.TagMap["image"] = govalidator.Validator(func(str string) bool {
		return govalidator.Matches(str, "^(data:image(.+);base64,.+)$")
	})
}