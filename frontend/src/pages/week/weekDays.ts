import dayjs, { Dayjs } from "dayjs";
import { DeadlineChanges } from "../../services/http/deadline/deadline";
import { ScheduledCard } from "../../services/http/schedule/schedule";

export const dayNames = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
const monthNames = [
  "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
  "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
];

export const dayAndMonth = (day: Dayjs) => `${day.date()} ${monthNames[day.month()]}`;
export const fullDay = (day: Dayjs) => `${dayNames[day.day()]} ${dayAndMonth(day)}`;

// Weeks start on Monday
export function mondayOf(day: Dayjs): Dayjs {
  return day.subtract((day.day() + 6) % 7, "day").startOf("day");
}

export const daysOf = (monday: Dayjs) => Array.from({ length: 7 }, (_, index) => monday.add(index, "day"));

// The week in the address bar, or the current one when it is missing or wrong.
export function weekFromParam(param: string | null, today: Dayjs): Dayjs {
  const day = dayjs(param || "");
  // Impossible days such as February 31 turn into another day
  const exists = param?.startsWith("2") && day.format("YYYY-MM-DD") === param;
  return mondayOf(exists ? day : today);
}

// The columns a deadline covers in a week, 0 for Monday to 6 for Sunday. One
// that ends before it starts counts as due on its last day.
export function columnsIn(card: ScheduledCard, monday: Dayjs): [number, number] {
  const column = (date: string | null) =>
    Math.min(6, Math.max(0, dayjs(date).startOf("day").diff(monday, "day")));
  const last = column(card.EndDate);
  return [Math.min(column(card.StartDate), last), last];
}

// The last day a date field accepts. It catches years typed in the Buddhist era.
export const lastDueDay = (today: Dayjs) => today.add(10, "year").format("YYYY-MM-DD");

// Moves a deadline to another day at the same time of day, and back. The start
// only moves when it would come after the end. Old deadlines that end before
// they start cannot be put back, because the server no longer accepts them.
export function moveDueDay(card: ScheduledCard, dueDay: string): { changes: DeadlineChanges; undo?: DeadlineChanges } {
  const old = dayjs(card.EndDate);
  const end = dayjs(dueDay).hour(old.hour()).minute(old.minute()).second(old.second());
  const changes: DeadlineChanges = { endDate: end.toISOString() };
  const undo: DeadlineChanges = { endDate: card.EndDate! };
  if (end.isBefore(card.StartDate)) {
    changes.startDate = changes.endDate;
    undo.startDate = card.StartDate!;
  }
  return dayjs(card.EndDate).isBefore(card.StartDate) ? { changes } : { changes, undo };
}

export type Status = "done" | "late" | "today" | "planned";

export function statusOf(card: ScheduledCard, today: Dayjs): Status {
  if (card.Done) return "done";
  if (dayjs(card.EndDate).isSame(today, "day")) return "today";
  return dayjs(card.EndDate).isBefore(today, "day") ? "late" : "planned";
}

const countCards = (cards: ScheduledCard[]) => new Set(cards.map((card) => card.CardID)).size;

// The answer to "what do I have to deliver?" for the current week.
export function headline(cards: ScheduledCard[], monday: Dayjs, today: Dayjs): string {
  if (cards.length === 0) return "ยังไม่มีงานสัปดาห์นี้";
  const left = cards.filter((card) => !card.Done && dayjs(card.EndDate).isBefore(monday.add(7, "day")));
  const dueToday = left.filter((card) => statusOf(card, today) === "today");
  if (dueToday.length > 0) return `วันนี้ต้องส่ง ${countCards(dueToday)} การ์ด`;
  if (left.length > 0) return `สัปดาห์นี้เหลือ ${countCards(left)} การ์ด`;
  return "สัปดาห์นี้ไม่มีงานค้างส่ง";
}
