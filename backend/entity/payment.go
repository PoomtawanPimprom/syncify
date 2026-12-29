package entity

import (
	"time"

	"gorm.io/gorm"
)

type Payment struct {	
	gorm.Model
	PaymentDate		time.Time   	`valid:"required~โปรดกรอกวันที่"`
	TotalPrice 		int64			
	Note 			string			`valid:"stringlength(0|500)~Noteไม่ควรเกิน 500 ตัวอักษร"`
	MoneySlip		string			`valid:"required~โปรดกรุณาใส่รูปสลิป"`
	//FK
	UserID 			*uint	
	User   			User 			`gorm:"foreignKey:UserID" valid:"-"`

	PaymentStatusID *uint
	PaymentStatus   PaymentStatus 	`gorm:"foreignKey:PaymentStatusID" valid:"-"`
	
	BankID 			*uint			`valid:"required~โปรดกรุณาเลือกธนาคาร"`
	Bank   			Bank 			`gorm:"foreignKey:BankID" valid:"-"`

}