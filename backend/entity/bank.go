package entity

import "gorm.io/gorm"

type Bank struct {	
	gorm.Model
	BankName	string

	//give FK
	Payments 	[]Payment 	`gorm:"foreignKey:BankID"`
}