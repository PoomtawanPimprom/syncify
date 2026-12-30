import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import CreateDeadlineForm from "./CeateDeadline";

const field = (name: RegExp) => screen.getByLabelText(name) as HTMLInputElement;

beforeEach(() => {
  localStorage.setItem("cardIDForMenu", "7");
  global.fetch = jest.fn(async () => ({ status: 200, ok: true, json: async () => ({ data: {} }) } as Response));
});

test("sends the chosen local times", async () => {
  render(<CreateDeadlineForm />);
  fireEvent.change(field(/name/i), { target: { value: "Ship" } });
  fireEvent.change(field(/description/i), { target: { value: "It" } });
  fireEvent.change(field(/start/i), { target: { value: "2026-12-28T09:00" } });
  fireEvent.change(field(/end/i), { target: { value: "2026-12-31T17:00" } });
  fireEvent.click(screen.getByRole("button", { name: "Create Deadline" }));

  await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
  const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
  expect(body).toMatchObject({
    cardID: 7,
    startDate: new Date(2026, 11, 28, 9, 0).toISOString(),
    endDate: new Date(2026, 11, 31, 17, 0).toISOString(),
  });
});

test("clearing a date keeps the form open and unsent", () => {
  render(<CreateDeadlineForm />);
  fireEvent.change(field(/end/i), { target: { value: "" } });
  expect(field(/end/i)).toBeInvalid();
});

test("the end cannot be before the start", () => {
  render(<CreateDeadlineForm />);
  fireEvent.change(field(/start/i), { target: { value: "2026-12-28T09:00" } });
  expect(field(/end/i)).toHaveAttribute("min", "2026-12-28T09:00");
});
