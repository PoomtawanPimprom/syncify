package unit_test

import (
	"testing"

	"github.com/asaskevich/govalidator"
	"github.com/mumu3007/team02/entity"
	. "github.com/onsi/gomega"
)

func TestUserName(t *testing.T) {
	g := NewGomegaWithT(t)
	t.Run(`user_name is required`, func(t *testing.T) {
		uintTierID := uint(1)
		
		user := entity.User{
			UserName:	"",
			Password:	"$2a$10$1l6gd/jYAwh8h9xFpn.k.ORkECXBUDNFk1NdSz4uJp6ojJ7I2M7VS",
			HashedPassword: "",
			FullName: "Paranyu Limkul",
			Email:	"gg@gmail.com",
			PhoneNumber: "0905414945",
			Bio:	"Hello",
			ProfilePic: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/4TDKRXhpZgAATU0AKgAAAAgABAExAAIAAAALAAAQSodpAAQAAAABAAAQVoglAAQAAAABAAAgouocAAcAABAMAAAAPgAAAAAc",
			TierID : &uintTierID,
			

		}

		ok, err := govalidator.ValidateStruct(user)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("กรุณากรอกชื่อบัญชี"))
	})
	

	t.Run(`user_name less than 3 digit`, func(t *testing.T) {
		uintTierID := uint(1)
		
		user := entity.User{
			UserName:	"mu",
			Password:	"$2a$10$1l6gd/jYAwh8h9xFpn.k.ORkECXBUDNFk1NdSz4uJp6ojJ7I2M7VS",
			HashedPassword: "",
			FullName: "Paranyu Limkul",
			Email:	"gg@gmail.com",
			PhoneNumber: "0905414945",
			Bio:	"Hello",
			ProfilePic: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/4TDKRXhpZgAATU0AKgAAAAgABAExAAIAAAALAAAQSodpAAQAAAABAAAQVoglAAQAAAABAAAgouocAAcAABAMAAAAPgAAAAAc",
			TierID : &uintTierID,
			

		}

		ok, err := govalidator.ValidateStruct(user)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("ชื่อบัญชีควรมีความยาวระหว่าง 3-15 ตัว"))
	})


	t.Run(`user_name more than 15 digit`, func(t *testing.T) {
		uintTierID := uint(1)
		
		user := entity.User{
			UserName:	"mummumumumumumumumumumumumi",
			Password:	"$2a$10$1l6gd/jYAwh8h9xFpn.k.ORkECXBUDNFk1NdSz4uJp6ojJ7I2M7VS",
			HashedPassword: "",
			FullName: "Paranyu Limkul",
			Email:	"gg@gmail.com",
			PhoneNumber: "0905414945",
			Bio:	"Hello",
			ProfilePic: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/4TDKRXhpZgAATU0AKgAAAAgABAExAAIAAAALAAAQSodpAAQAAAABAAAQVoglAAQAAAABAAAgouocAAcAABAMAAAAPgAAAAAc",
			TierID : &uintTierID,
			

		}

		ok, err := govalidator.ValidateStruct(user)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("ชื่อบัญชีควรมีความยาวระหว่าง 3-15 ตัว"))
	})

	t.Run(`user_name is valid`, func(t *testing.T) {
		uintTierID := uint(1)
		
		user := entity.User{
			UserName:	"mumui",
			Password:	"$2a$10$1l6gd/jYAwh8h9xFpn.k.ORkECXBUDNFk1NdSz4uJp6ojJ7I2M7VS",
			HashedPassword: "",
			FullName: "Paranyu Limkul",
			Email:	"gg@gmail.com",
			PhoneNumber: "0905414945",
			Bio:	"Hello",
			ProfilePic: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/4TDKRXhpZgAATU0AKgAAAAgABAExAAIAAAALAAAQSodpAAQAAAABAAAQVoglAAQAAAABAAAgouocAAcAABAMAAAAPgAAAAAc",
			TierID : &uintTierID,
			

		}

		ok, err := govalidator.ValidateStruct(user)

		g.Expect(ok).To(BeTrue())
		g.Expect(err).To(BeNil())

	})
}

func TestBio(t *testing.T) {

	g := NewGomegaWithT(t)

	t.Run(`Bio is more than 500 digit`, func(t *testing.T) {
		uintTierID := uint(1)
		
		user := entity.User{
			UserName:	"mumui",
			Password:	"$2a$10$1l6gd/jYAwh8h9xFpn.k.ORkECXBUDNFk1NdSz4uJp6ojJ7I2M7VS",
			HashedPassword: "",
			FullName: "Paranyu Limkul",
			Email:	"gg@gmail.com",
			PhoneNumber: "0905414945",
			Bio:	"HelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHelloHello",
			ProfilePic: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/4TDKRXhpZgAATU0AKgAAAAgABAExAAIAAAALAAAQSodpAAQAAAABAAAQVoglAAQAAAABAAAgouocAAcAABAMAAAAPgAAAAAc",
			TierID : &uintTierID,
			

		}

		ok, err := govalidator.ValidateStruct(user)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("คำอธิบายตนเองยาวเกินไป โปรดกรอกน้อยกว่า 500 ตัวอักษร"))
	})
}

func TestFullName(t *testing.T) {

	g := NewGomegaWithT(t)

	t.Run(`full_name is wrong pattern`, func(t *testing.T) {
		uintTierID := uint(1)
		
		user := entity.User{
			UserName:	"mumui",
			Password:	"$2a$10$1l6gd/jYAwh8h9xFpn.k.ORkECXBUDNFk1NdSz4uJp6ojJ7I2M7VS",
			HashedPassword: "",
			FullName: "Pa lim",
			Email:	"gg@gmail.com",
			PhoneNumber: "0905414945",
			Bio:	"HelloHeHelloHellolloHelooHelloHelloHelloHelloHelloHelloHello",
			ProfilePic: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/4TDKRXhpZgAATU0AKgAAAAgABAExAAIAAAALAAAQSodpAAQAAAABAAAQVoglAAQAAAABAAAgouocAAcAABAMAAAAPgAAAAAc",
			TierID : &uintTierID,
			

		}

		ok, err := govalidator.ValidateStruct(user)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("ชื่อ-สกุลควรขึ้นต้นด้วยตัวอักษรพิมพ์ใหญ่"))
	})
}

func TestEmail(t *testing.T) {

	g := NewGomegaWithT(t)

	t.Run(`email is wrong pattern`, func(t *testing.T) {
		uintTierID := uint(1)
		
		user := entity.User{
			UserName:	"mumui",
			Password:	"$2a$10$1l6gd/jYAwh8h9xFpn.k.ORkECXBUDNFk1NdSz4uJp6ojJ7I2M7VS",
			HashedPassword: "",
			FullName: "Pa Lim",
			Email:	"gg@gmail",
			PhoneNumber: "0905414945",
			Bio:	"HelloHeHelloHellolloHelooHelloHelloHelloHelloHelloHelloHello",
			ProfilePic: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/4TDKRXhpZgAATU0AKgAAAAgABAExAAIAAAALAAAQSodpAAQAAAABAAAQVoglAAQAAAABAAAgouocAAcAABAMAAAAPgAAAAAc",
			TierID : &uintTierID,
			

		}

		ok, err := govalidator.ValidateStruct(user)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("รูปแบบอีเมลไม่ถูกต้อง"))
	})
}

func TestPhoneNumber(t *testing.T) {

	g := NewGomegaWithT(t)

	t.Run(`phone_number is wrong pattern`, func(t *testing.T) {
		uintTierID := uint(1)
		
		user := entity.User{
			UserName:	"mumui",
			Password:	"$2a$10$1l6gd/jYAwh8h9xFpn.k.ORkECXBUDNFk1NdSz4uJp6ojJ7I2M7VS",
			HashedPassword: "",
			FullName: "Pa Lim",
			Email:	"gg@gmail.com",
			PhoneNumber: "012345678",
			Bio:	"HelloHeHelloHellolloHelooHelloHelloHelloHelloHelloHelloHello",
			ProfilePic: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/4TDKRXhpZgAATU0AKgAAAAgABAExAAIAAAALAAAQSodpAAQAAAABAAAQVoglAAQAAAABAAAgouocAAcAABAMAAAAPgAAAAAc",
			TierID : &uintTierID,
			

		}

		ok, err := govalidator.ValidateStruct(user)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("เบอร์โทรไม่ถูกต้อง"))
	})
}

func TestProfilePic(t *testing.T) {

	g := NewGomegaWithT(t)

	t.Run(`profile_pic is wrong pattern`, func(t *testing.T) {
		uintTierID := uint(1)
		
		user := entity.User{
			UserName:	"mumui",
			Password:	"$2a$10$1l6gd/jYAwh8h9xFpn.k.ORkECXBUDNFk1NdSz4uJp6ojJ7I2M7VS",
			HashedPassword: "",
			FullName: "Pa Lim",
			Email:	"gg@gmail.com",
			PhoneNumber: "0905414945",
			Bio:	"HelloHeHelloHellolloHelooHelloHelloHelloHelloHelloHelloHello",
			ProfilePic: "hello9j/4AAQSkZJRgABAQEAYABgAAD/4TDKRXhpZgAATU0AKgAAAAgABAExAAIAAAALAAAQSodpAAQAAAABAAAQVoglAAQAAAABAAAgouocAAcAABAMAAAAPgAAAAAc",
			TierID : &uintTierID,
			

		}

		ok, err := govalidator.ValidateStruct(user)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("รูปภาพไม่ถูกต้อง"))
	})
}




