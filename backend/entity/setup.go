package entity

import (
	"gorm.io/driver/sqlite"

	"gorm.io/gorm"
)

var db *gorm.DB

func DB() *gorm.DB {
	return db
}

func SetupDatabase() {
	// Take the write lock when a transaction starts. Otherwise two transactions
	// that read before they write fail with "database is locked" instead of waiting.
	database, err := gorm.Open(sqlite.Open("TaskManager.db?_txlock=immediate"), &gorm.Config{})
	if err != nil {

		panic("failed to connect database")

	}

	// Migrate the schema
	database.AutoMigrate(
		&Background{},
		&CardStatus{},
		&Font{},
		&PaymentStatus{},
		&Bank{},
		&ProjectStatus{},
		&TeamStatus{},
		&Tier{},
		&WorkspaceStatus{},
		&Role{},

		//----
		&User{},
		&Payment{},
		&Team{},
		&Workspace{},
		&ProjectSetting{},
		&Project{},
		&ProjectHistory{},
		&List{},
		&Calendar{},
		&Card{},
		&Comment{},
		&Deadline{},
		&Teammate{},
	)

	db = database
	//Tier
	tiers := []Tier{
		{TierName: "Common", Price: 0, Description: "สามารถสสร้างทีมได้แค่ 3 ทีมเท่านั้น"},
		{TierName: "Pro", Price: 1000, Description: "สามารถสสร้างทีมได้ไม่จำกัด,สามารถเปลี่ยนรูปโปรไฟล์ได้"},
	}
	for _, tier := range tiers {
		database.Where(Tier{TierName: tier.TierName}).FirstOrCreate(&tier)
	}
	//Bank
	banks := []Bank{
		{BankName: "SCB"},
		{BankName: "K-Plus"},
		{BankName: "KungThai"},
	}
	for _, bank := range banks {
		database.Where(Bank{BankName: bank.BankName}).FirstOrCreate(&bank)
	}
	//payment status
	database.Where(PaymentStatus{PaymentStatus: "Active"}).FirstOrCreate(&PaymentStatus{PaymentStatus: "Active"})
	database.Where(PaymentStatus{PaymentStatus: "Inactive"}).FirstOrCreate(&PaymentStatus{PaymentStatus: "Inactive"})

	//

	//teamstatus
	database.Where(TeamStatus{TeamStatus: "Active"}).FirstOrCreate(&TeamStatus{TeamStatus: "Active"})
	database.Where(TeamStatus{TeamStatus: "Inactive"}).FirstOrCreate(&TeamStatus{TeamStatus: "Inactive"})

	//role
	database.Where(Role{RoleName: "Admin"}).FirstOrCreate(&Role{RoleName: "Admin"})
	database.Where(Role{RoleName: "Member"}).FirstOrCreate(&Role{RoleName: "Member"})

	//Project statuses
	database.Where(ProjectStatus{ProjectStatus: "Available"}).FirstOrCreate(&ProjectStatus{ProjectStatus: "Available"})
	database.Where(ProjectStatus{ProjectStatus: "Archived"}).FirstOrCreate(&ProjectStatus{ProjectStatus: "Archived"})
	database.Where(ProjectStatus{ProjectStatus: "Deleted"}).FirstOrCreate(&ProjectStatus{ProjectStatus: "Deleted"})

	// //user
	// users := []User{
	// 	{UserName: "mumu", FullName: "Paranyu Limkul", Email: "mumu@example.com", Bio: "Team Manage And Profile"},
	// 	{UserName: "poom", FullName: "Poomtawan Pimprom", Email: "poom@example.com", Bio: "Comment And Payment"},
	// 	{UserName: "ben", FullName: "Siriphob Setsri", Email: "ben@example.com", Bio: "Project And Project History"},
	// 	{UserName: "chompoo", FullName: "Patchadathong Danin", Email: "chompoo@example.com", Bio: "Workspace And Setting"},
	// 	{UserName: "tew", FullName: "Kittipad Kingpudsa", Email: "tew@example.com", Bio: "Card And List"},
	// 	{UserName: "gitti", FullName: "Panupong Srithai", Email: "gitti@example.com", Bio: "Assistant"},
	// 	{UserName: "sholim", FullName: "Woranan Sholee", Email: "sholim@example.com", Bio: "Benefactor"},
	// 	{UserName: "mimi", FullName: "Limyu Parankul", Email: "mimi@example.com", Bio: "Second Me"},
	// 	{UserName: "Duckyy", FullName: "Thanapon Hirikokul", Email: "Duckyy@example.com", Bio: "J'Aom Kon Suay"},
	// }

	// for _, user := range users {
	// 	database.Where(User{UserName: user.UserName}).FirstOrCreate(&user)
	// }

	// WorkspaceStatus
	workspacestatus := []WorkspaceStatus{
		{WorkspaceStatus: "In progress"},
		{WorkspaceStatus: "Temporarily disabled"},
		{WorkspaceStatus: "Deleted"},
	}

	for _, workspacestatus := range workspacestatus {
		db.Where(WorkspaceStatus{WorkspaceStatus: workspacestatus.WorkspaceStatus}).FirstOrCreate(&workspacestatus)
	}

	// ProjectSetting
	one := uint(1)
	ten := uint(10)
	database.Where(ProjectSetting{BackgroundID: &ten, FontID: &one}).FirstOrCreate(&ProjectSetting{})

	// Background
	background := []Background{
		{ColorCode: []string{"#4158D0", "#C850C0", "#FFCC70"}},
		{ColorCode: []string{"#D9AFD9", "#97D9E1"}},
		{ColorCode: []string{"#FBAB7E", "#F7CE68"}},
		{ColorCode: []string{"#85FFBD", "#FFFB7D"}},
		{ColorCode: []string{"#21D4FD", "#B721FF"}},
		{ColorCode: []string{"#FA8BFF", "#2BD2FF", "#2BFF88"}},
		{ColorCode: []string{"#FF9A8B", "#FF6A88", "#FF99AC"}},
		{ColorCode: []string{"#ff9a9e", "#fad0c4"}},
		{ColorCode: []string{"#30cfd0", "#330867"}},
		{ColorCode: []string{"#2f373d"}},
	}

	for _, background := range background {
		db.Where(Background{ColorCode: background.ColorCode}).FirstOrCreate(&background)
	}

	// Font
	font := []Font{
		{Font: "Arial"},
		{Font: "Times New Roman"},
		{Font: "Lucida Console"},
		{Font: "Andale Mono"},
		{Font: "Snell Roundhand"},
	}

	for _, font := range font {
		db.Where(Font{Font: font.Font}).FirstOrCreate(&font)
	}

	// initData(db);

}
