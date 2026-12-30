import dayjs from "dayjs";
import { coversDay, toInputValue } from "./days";

const deadline = {
  StartDate: new Date(2026, 11, 28, 15, 0).toISOString(),
  EndDate: new Date(2026, 11, 31, 9, 0).toISOString(),
};

test.each([
  [27, false],
  [28, true],
  [30, true],
  [31, true],
  [32, false],
])("December %i: %s", (day, expected) => {
  // antd passes the day with the current time, which can be before or after the deadline's
  expect(coversDay(deadline, dayjs(new Date(2026, 11, day, 0, 0)))).toBe(expected);
  expect(coversDay(deadline, dayjs(new Date(2026, 11, day, 23, 59)))).toBe(expected);
});

test("a date input shows local time", () => {
  const date = new Date(2026, 11, 31, 9, 5);
  expect(toInputValue(date)).toBe("2026-12-31T09:05");
  expect(new Date(toInputValue(date)).getTime()).toBe(date.getTime());
});

test("a deadline that ends before it starts stays on its start day", () => {
  const reversed = { StartDate: deadline.EndDate, EndDate: deadline.StartDate };
  const covered = [27, 28, 29, 30, 31, 32].filter((day) => coversDay(reversed, dayjs(new Date(2026, 11, day))));
  expect(covered).toEqual([31]);
});
