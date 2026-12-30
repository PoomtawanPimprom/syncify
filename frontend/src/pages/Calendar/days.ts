import dayjs, { Dayjs } from "dayjs";
import { DeadlineInterface } from "../../interfaces/Ideadline";

// A deadline is shown on every day from its start to its end, both included.
// The start day always counts: older deadlines can end before they start, and
// must stay visible so that they can be deleted.
export function coversDay(deadline: DeadlineInterface, day: Dayjs): boolean {
  const start = dayjs(deadline.StartDate);
  return (
    day.isSame(start, "day") ||
    (day.isAfter(start, "day") && !day.isAfter(dayjs(deadline.EndDate), "day"))
  );
}

// The value of a datetime-local input, which is always in the user's own time.
export function toInputValue(date: Date): string {
  return dayjs(date).format("YYYY-MM-DDTHH:mm");
}
