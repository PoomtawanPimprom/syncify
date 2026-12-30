import { act, render, screen } from "@testing-library/react";
import dayjs from "dayjs";
import MyCalendar from "./MyCalendar";

test("the calendar says which work was delivered", async () => {
  // The middle of the month is on the page exactly once
  const day = dayjs().date(15).hour(12).toISOString();
  const deadline = (ID: number, DeadlineName: string, DeliveredAt: string | null) =>
    ({ ID, DeadlineName, StartDate: day, EndDate: day, DeliveredAt });
  localStorage.setItem("projectId", "7");
  window.matchMedia = ((media: string) => ({
    matches: false, media, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {},
  })) as any;
  global.fetch = jest.fn(async () => ({
    status: 200, ok: true, json: async () => ({ deadlines: [deadline(1, "Draft", day), deadline(2, "Final", null)] }),
  })) as any;

  await act(async () => { render(<MyCalendar />); });
  expect(screen.getByText("Draft").closest("li")).toHaveTextContent("Draftส่งแล้ว");
  expect(screen.getByText("Final").closest("li")).toHaveTextContent(/^Final$/);
});
