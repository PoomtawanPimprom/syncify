import { act, fireEvent, render, screen, within } from "@testing-library/react";
import dayjs from "dayjs";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import Week from "./Week";
import { mondayOf } from "./weekDays";

const now = dayjs();
const monday = mondayOf(now);
const nextWeek = monday.add(9, "day").hour(12);
const card = (more: object) => ({
  DeadlineID: 1, DeadlineName: "Draft", CardID: 1, CardName: "Card", ListName: "Doing", Done: false,
  ProjectID: 7, ProjectName: "Website", StartDate: now.toISOString(), EndDate: now.toISOString(), ...more,
});
const empty = { Deadlines: [], Overdue: [], OverdueTotal: 0, Undated: [], UndatedTotal: 0 };

let schedule: object | null;
let requests: { url: string; init?: RequestInit }[];

beforeEach(() => {
  localStorage.clear();
  requests = [];
  window.matchMedia = ((media: string) => ({
    matches: false, media, addEventListener() {}, removeEventListener() {},
  })) as any;
  global.fetch = jest.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    requests.push({ url: String(url), init });
    const isSchedule = String(url).includes("/users/schedule");
    const data = isSchedule ? schedule : { ID: 1, FullName: "Ada Lovelace" };
    return { status: data ? 200 : 500, ok: !!data, json: async () => ({ data }) } as Response;
  });
});

function Board() {
  return <p>board {(useLocation().state as any)?.projectID}</p>;
}

const open = async (path = "/week") => {
  await act(async () => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/week" element={<Week />} />
          <Route path="/projectPage" element={<Board />} />
        </Routes>
      </MemoryRouter>
    );
  });
};
const scheduleRequests = () => requests.filter(({ url }) => url.includes("/users/schedule"));
const section = (name: string) => within(screen.getByRole("heading", { name }).closest("section")!);

test("asks for this week and the next in local time", async () => {
  schedule = empty;
  await open();
  const query = new URL(scheduleRequests()[0].url).searchParams;
  expect(query.get("from")).toBe(monday.toISOString());
  expect(query.get("to")).toBe(monday.add(14, "day").toISOString());
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("ยังไม่มีงานสัปดาห์นี้");
  expect(screen.getByRole("link", { name: "ไปที่โปรเจกต์" })).toHaveAttribute("href", "/dashboard");
});

test("shows what is due and opens its board", async () => {
  schedule = {
    ...empty,
    Deadlines: [card({ CardName: "Form" }), card({ DeadlineID: 2, CardID: 2, CardName: "Photos", StartDate: nextWeek.toISOString(), EndDate: nextWeek.toISOString() })],
    Overdue: [card({ DeadlineID: 3, CardID: 3, CardName: "Old", EndDate: monday.subtract(3, "day").toISOString() })],
    OverdueTotal: 8,
  };
  await open();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("วันนี้ต้องส่ง 1 การ์ด");
  expect(section("ส่งหลังจากนี้").getByText("Photos")).toBeInTheDocument();
  expect(section("เลยกำหนด").getByText("Old")).toBeInTheDocument();
  expect(section("เลยกำหนด").getByText("และอีก 7 การ์ด")).toBeInTheDocument();
  // Next week's card is only in the list, not squeezed into this week's bars
  expect(screen.getAllByText("Photos")).toHaveLength(1);

  fireEvent.click(screen.getByRole("link", { name: /Form.*Draft, Website, Doing.*ส่งวันนี้/ }));
  expect(screen.getByText("board 7")).toBeInTheDocument();
});

test("a failed request says so and can be repeated", async () => {
  schedule = null;
  await open();
  expect(screen.getByRole("alert")).toHaveTextContent("โหลดกำหนดส่งไม่สำเร็จ");
  schedule = empty;
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "โหลดอีกครั้ง" })); });
  expect(screen.queryByRole("alert")).toBeNull();
});

test("moves between weeks", async () => {
  schedule = empty;
  await open();
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "สัปดาห์หน้า" })); });
  expect(new URL(scheduleRequests()[1].url).searchParams.get("from")).toBe(monday.add(7, "day").toISOString());
  expect(screen.queryByText("ยังไม่มีงานสัปดาห์นี้")).toBeNull();
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "สัปดาห์นี้" })); });
  expect(new URL(scheduleRequests()[2].url).searchParams.get("from")).toBe(monday.toISOString());
});

test("gives a card a due day that lasts until its end", async () => {
  schedule = { ...empty, Undated: [card({ DeadlineID: null, CardID: 5, CardName: "Text" })], UndatedTotal: 1 };
  await open();
  fireEvent.click(screen.getByRole("button", { name: "ใส่วันส่งให้ Text" }));
  const due = now.add(2, "day");
  fireEvent.change(screen.getByLabelText("วันส่งของ Text"), { target: { value: due.format("YYYY-MM-DD") } });
  schedule = empty;
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "บันทึกวันส่ง" })); });

  const post = requests.find(({ init }) => init?.method === "POST")!;
  const body = JSON.parse(String(post.init!.body));
  expect(body).toMatchObject({ cardID: 5, deadlineName: "Text" });
  expect(dayjs(body.endDate).format("YYYY-MM-DD HH:mm")).toBe(due.format("YYYY-MM-DD") + " 23:59");
  expect(screen.queryByText("Text")).toBeNull();
});
