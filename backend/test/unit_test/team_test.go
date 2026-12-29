package unit_test

import (
	
	"testing"
	"time"

	"github.com/mumu3007/team02/entity"
	"github.com/asaskevich/govalidator"
	. "github.com/onsi/gomega"
)

func TestTeamName(t *testing.T) {

	g := NewGomegaWithT(t)

	t.Run(`team_name is required`, func(t *testing.T) {
		team := entity.Team{
			TeamName:         "", // ผิดตรงนี้
			TeamCreateDate:   time.Now(),
			Description: "Ruknaka",
			NumberOfTeammate: 5,
			TeamStatusID:     1,
		}

		ok, err := govalidator.ValidateStruct(team)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("กรุณากรอกชื่อทีม"))
	})

	t.Run(`team_name less than 3 digit`, func(t *testing.T) {
		team := entity.Team{
			TeamName:         "Co", // ผิดตรงนี้
			TeamCreateDate:   time.Now(),
			Description: "Ruknaka",
			NumberOfTeammate: 2,
			TeamStatusID:     1,
		}

		ok, err := govalidator.ValidateStruct(team)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("ชื่อทีมควรมีความยาวระหว่าง 3-15 ตัว"))
	})

	t.Run(`team_name more than 15 digit`, func(t *testing.T) {
		team := entity.Team{
			TeamName:         "ThisNameIsMorethan", // ผิดตรงนี้
			TeamCreateDate:   time.Now(),
			Description: "Ruknaka",
			NumberOfTeammate: 2,
			TeamStatusID:     1,
		}

		ok, err := govalidator.ValidateStruct(team)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("ชื่อทีมควรมีความยาวระหว่าง 3-15 ตัว"))
	})

	t.Run(`team_name has special letter`, func(t *testing.T) {
		team := entity.Team{
			TeamName:         "@Correct.89", // ผิดตรงนี้
			TeamCreateDate:   time.Now(),
			Description: "Ruknaka",
			NumberOfTeammate: 2,
			TeamStatusID:     1,
		}

		ok, err := govalidator.ValidateStruct(team)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("ชื่อทีมไม่ควรมีอักขระพิเศษ"))
	})

	t.Run(`team_name is valid`, func(t *testing.T) {
		team := entity.Team{
			TeamName: "Correct.'_",
			TeamCreateDate:   time.Now(),
			Description: "Ruknaka",
			NumberOfTeammate: 1,
			TeamStatusID:     1,
		}

		ok, err := govalidator.ValidateStruct(team)

		g.Expect(ok).To(BeTrue())
		g.Expect(err).To(BeNil())

	})
}

func TestTeamDescription(t *testing.T) {

	g := NewGomegaWithT(t)

	t.Run(`description is more than 500 digit`, func(t *testing.T) {
		team := entity.Team{
			TeamName:         "Correct.89", // ผิดตรงนี้
			TeamCreateDate:   time.Now(),
			Description: "Lorem ipsum dolor sit amet consectetur adipisicing elit. Natus tempore asperiores nulla cumque saepe qui placeat expedita quos minima incidunt! Itaque maxime aspernatur provident iusto, id et. Incidunt saepe distinctio voluptas suscipit sed debitis neque ducimus eligendi odit qui iure architecto fugiat exercitationem, ullam a quos cupiditate dolorem, illo eum facilis iste minus consequatur nam? Totam consequatur nemo provident corporis voluptatum consequuntur vero iusto consectetur nulla fugit voluptas assumenda molestias, facere quo explicabo quam tempore voluptate veniam odio voluptatibus inventore nostrum dignissimos blanditiis id. Sed eveniet, ipsa quisquam repellat odio explicabo corrupti! Commodi cum corporis accusamus dolorem cumque doloribus quas unde quia dolor sunt minus at omnis error ad quaerat quis consectetur neque labore, nisi reiciendis repellat aut repudiandae aspernatur. Eligendi ratione sunt itaque, cupiditate quasi illo iste cum nam officiis dignissimos distinctio explicabo recusandae consectetur suscipit minus. Aspernatur beatae odio soluta labore nisi maiores consectetur natus, quis, sed culpa eveniet accusamus nemo est veniam at incidunt facilis porro, vero necessitatibus quod. Ab, itaque perspiciatis nihil laudantium ea molestias vitae? Id animi cupiditate ex laboriosam aperiam corporis et esse dolores consequuntur ipsam laborum est, eum repellendus, cumque dolor, aliquam doloribus architecto? Placeat aspernatur recusandae voluptatem repudiandae molestiae magnam atque hic officia! Reiciendis dignissimos explicabo architecto fugit porro consectetur, illum temporibus accusantium at. Rem soluta nesciunt sunt animi? Dolores ea porro impedit omnis culpa minima asperiores quo dignissimos molestiae, voluptatibus aliquam suscipit rerum maiores rem. Soluta ab accusamus voluptate totam fuga error et eius perferendis necessitatibus, quod, consequuntur repellendus voluptatibus doloribus natus praesentium dicta excepturi delectus tenetur! Qui quod explicabo velit alias provident culpa tempora quaerat odit! Tenetur provident quas cumque molestiae modi debitis. Amet similique assumenda aperiam repellat quaerat voluptate quibusdam vero itaque, eaque rem aliquid, a, dolores velit minima nisi voluptates. Animi repellendus, tempora facere expedita atque doloribus qui porro perspiciatis ratione laudantium necessitatibus voluptatibus maiores rerum suscipit amet cupiditate optio nam sunt id obcaecati pariatur reprehenderit ipsa cumque nemo! Fugit vitae numquam reprehenderit consequuntur pariatur distinctio facere, quia repudiandae provident. Architecto laudantium voluptates amet tempora eius odit at, autem sequi ab cupiditate placeat harum maiores natus facere aspernatur dignissimos quae tenetur. Nesciunt deserunt dolor provident error illum dolores unde beatae ducimus, esse praesentium eaque aut sed accusamus sit porro asperiores dolore! Facilis blanditiis ut commodi, autem nemo incidunt culpa illum temporibus rem porro eum, cumque voluptatibus amet, et voluptatum mollitia veritatis explicabo. Eligendi ab reiciendis sequi sint quisquam.",
			NumberOfTeammate: 2,
			TeamStatusID:     1,
		}

		ok, err := govalidator.ValidateStruct(team)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal("คำอธิบายยาวเกินไป โปรดกรอกน้อยกว่า 500 ตัวอักษร"))
	})
}

func TestTeamStatus(t *testing.T) {

	g := NewGomegaWithT(t)

	t.Run(`team_status is required`, func(t *testing.T) {
		team := entity.Team{
			TeamName:         "Correct.89",
			TeamCreateDate:   time.Now(),
			Description: "Ruknaka",
			NumberOfTeammate: 1,
			TeamStatusID:     0,
		}

		ok, err := govalidator.ValidateStruct(team)

		g.Expect(ok).NotTo(BeTrue())
		g.Expect(err).NotTo(BeNil())

		g.Expect(err.Error()).To(Equal(("กรุณาเลือกสถานะเริ่มต้นของทีม !")))
	})

}