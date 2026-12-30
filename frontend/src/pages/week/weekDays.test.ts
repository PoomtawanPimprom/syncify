import dayjs from "dayjs";
import { ScheduledCard } from "../../services/http/schedule/schedule";
import { columnsIn, fullDay, headline, mondayOf, moveDueDay, statusOf, weekFromParam } from "./weekDays";

// Tuesday 29 December 2026
const today = dayjs(new Date(2026, 11, 29, 10, 0));
const monday = mondayOf(today);
const day = (date: number, hour = 12) => new Date(2026, 11, date, hour).toISOString();
let nextID = 1;
const card = (start: number, end: number, more: Partial<ScheduledCard> = {}): ScheduledCard => ({
  DeadlineID: nextID, CardID: nextID++, DeadlineName: "", CardName: "Card", ListName: "Doing",
  ProjectID: 1, ProjectName: "Project", Done: false, DeliveredAt: null, StartDate: day(start), EndDate: day(end), ...more,
});

test("weeks run from Monday to Sunday, also over New Year", () => {
  expect(fullDay(monday)).toBe("จ. 28 ธ.ค.");
  expect(fullDay(mondayOf(dayjs(new Date(2027, 0, 3, 23, 59))))).toBe("จ. 28 ธ.ค.");
  expect(fullDay(mondayOf(dayjs(new Date(2027, 0, 4))))).toBe("จ. 4 ม.ค.");
});

test("the week comes from the address, or is the current one", () => {
  expect(weekFromParam("2027-01-06", today).format("YYYY-MM-DD")).toBe("2027-01-04");
  for (const param of [null, "", "soon", "2026-99-99x", "2026-02-31", "2026-13-45", "0000-00-00", "9999-12-31"]) {
    expect(weekFromParam(param, today).format("YYYY-MM-DD")).toBe("2026-12-28");
  }
});

test("a bar covers its days, cut at the edges of the week", () => {
  expect(columnsIn(card(29, 31), monday)).toEqual([1, 3]);
  expect(columnsIn(card(20, 40), monday)).toEqual([0, 6]);
  expect(columnsIn(card(30, 30), monday)).toEqual([2, 2]);
  expect(columnsIn(card(31, 29), monday)).toEqual([1, 1]);
});

test("moving a due day keeps the time, and the start unless it would come later", () => {
  const late = card(20, 22, { EndDate: day(22, 17) });
  expect(moveDueDay(late, "2027-01-05")).toEqual({
    changes: { endDate: new Date(2027, 0, 5, 17).toISOString() },
    undo: { endDate: late.EndDate },
  });
  const earlier = new Date(2026, 11, 18, 17).toISOString();
  expect(moveDueDay(late, "2026-12-18")).toEqual({
    changes: { startDate: earlier, endDate: earlier },
    undo: { startDate: late.StartDate, endDate: late.EndDate },
  });
  expect(moveDueDay(card(22, 20), "2027-01-05").undo).toBeUndefined();
});

test("status of a deadline", () => {
  expect(statusOf(card(28, 28), today)).toBe("late");
  // Due earlier today is still today
  expect(statusOf(card(28, 29, { EndDate: day(29, 1) }), today)).toBe("today");
  expect(statusOf(card(28, 30), today)).toBe("planned");
  expect(statusOf(card(28, 28, { Done: true }), today)).toBe("done");
});

test("the headline counts cards that are left", () => {
  const twice = card(28, 29);
  expect(headline([], monday, today)).toBe("ยังไม่มีงานสัปดาห์นี้");
  expect(headline([twice, { ...twice, DeadlineID: 99 }, card(28, 31)], monday, today)).toBe("วันนี้ต้องส่ง 1 การ์ด");
  expect(headline([card(28, 28), card(28, 31)], monday, today)).toBe("สัปดาห์นี้เหลือ 2 การ์ด");
  expect(headline([card(28, 29, { Done: true }), card(28, 40)], monday, today)).toBe("สัปดาห์นี้ไม่มีงานค้างส่ง");
});
