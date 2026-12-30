import { Dayjs } from "dayjs";
import { ScheduledCard } from "../../services/http/schedule/schedule";
import { mondayOf } from "../week/weekDays";

// Sample work placed around today, so that the example always has something
// due today and nothing overdue, whatever day it is.
export function exampleWeek(today: Dayjs): ScheduledCard[] {
  const monday = mondayOf(today);
  const now = today.startOf("day").diff(monday, "day");
  const card = (CardName: string, project: string, ListName: string, start: number, end: number): ScheduledCard => ({
    CardName,
    ListName,
    ProjectName: project,
    ProjectID: project === "Website Relaunch" ? 1 : 2,
    DeadlineName: CardName,
    DeadlineID: start * 100 + end,
    CardID: start * 100 + end,
    Done: ListName === "Done",
    StartDate: monday.add(Math.max(0, start), "day").toISOString(),
    EndDate: monday.add(end, "day").toISOString(),
  });

  const cards = [
    card("แบบฟอร์มติดต่อทีมขาย", "Website Relaunch", "รอตรวจ", now - 1, now),
    card("ย้ายบทความจากเว็บเดิม", "Website Relaunch", "กำลังทำ", now - 1, now + 2),
    card("ออกแบบหน้าชำระเงิน", "Website Relaunch", "กำลังทำ", now - 1, now + 10),
    card("ส่งอีเมลอวยพรลูกค้า", "แคมเปญปีใหม่", "รอทำ", Math.min(6, now + 1), Math.min(6, now + 1) + 1),
  ];
  if (now > 1) cards.unshift(card("ทำรายชื่อลูกค้า", "แคมเปญปีใหม่", "Done", 0, now - 2));
  return cards.map((item, index) => ({ ...item, DeadlineID: index, CardID: index }));
}
