import dayjs from "dayjs";
import { mondayOf, statusOf } from "../week/weekDays";
import { exampleWeek } from "./exampleWeek";

test.each([0, 1, 2, 3, 4, 5, 6])("day %i of the week: one card due today, none overdue", (day) => {
  const today = dayjs(new Date(2026, 11, 28 + day, 23, 30));
  const endOfWeek = mondayOf(today).add(7, "day");
  const cards = exampleWeek(today);
  const statuses = cards.map((card) => statusOf(card, today));
  expect(statuses.filter((status) => status === "today")).toHaveLength(1);
  expect(statuses).not.toContain("late");
  // Everything starts inside the week that is shown
  cards.forEach((card) => expect(dayjs(card.StartDate).isBefore(endOfWeek)).toBe(true));
  expect(new Set(cards.map((card) => card.DeadlineID)).size).toBe(cards.length);
});
