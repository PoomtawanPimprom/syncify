package entity

import (
	"time"

	"github.com/asaskevich/govalidator"
	"gorm.io/gorm"
)

type Team struct {
	gorm.Model
	TeamName 		string 		`valid:"required~กรุณากรอกชื่อทีม, stringlength(3|15)~ชื่อทีมควรมีความยาวระหว่าง 3-15 ตัว, matches(^[a-zA-Zก-๙0-9เ-ไ.'_ ]+$)~ชื่อทีมไม่ควรมีอักขระพิเศษ"`
	Description 	string		`valid:"stringlength(0|500)~คำอธิบายยาวเกินไป โปรดกรอกน้อยกว่า 500 ตัวอักษร"`
	TeamCreateDate	time.Time	
	NumberOfTeammate int		`gorm:"default:1"`
	//fk
	TeamStatusID 	uint		`valid:"required~กรุณาเลือกสถานะเริ่มต้นของทีม !"`
	TeamStatus  	TeamStatus 	`gorm:"foreignKey:TeamStatusID" valid:"-"`
	//give fk
	Workspaces 		[]Workspace 	`gorm:"foreignKey:TeamID"`
	Teammates 		[]Teammate 		`gorm:"foreignKey:TeamID"`

}


func init() {
	govalidator.CustomTypeTagMap.Set("DelayNow5Min", func(i interface{}, context interface{}) bool {
		t := i.(time.Time)
		a := t.After(time.Now().Add(-5 * time.Minute))
		b := t.Before(time.Now().Add(+5 * time.Minute))
		sts := a && b
		println(a)
		println(b)
		return sts
	})
}