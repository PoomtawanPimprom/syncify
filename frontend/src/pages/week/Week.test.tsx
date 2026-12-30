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
const empty = { Deadlines: [], Later: [], LaterTotal: 0, Overdue: [], OverdueTotal: 0, Undated: [], UndatedTotal: 0 };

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

test("asks for this week in local time", async () => {
  schedule = empty;
  await open();
  const query = new URL(scheduleRequests()[0].url).searchParams;
  expect(query.get("from")).toBe(monday.toISOString());
  expect(query.get("to")).toBe(monday.add(7, "day").toISOString());
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("ยังไม่มีงานสัปดาห์นี้");
  expect(screen.getByRole("link", { name: "ไปที่โปรเจกต์" })).toHaveAttribute("href", "/dashboard");
});

test("shows what is due and opens its board", async () => {
  schedule = {
    ...empty,
    Deadlines: [card({ CardName: "Form" })],
    Later: [card({ DeadlineID: 2, CardID: 2, CardName: "Photos", StartDate: nextWeek.toISOString(), EndDate: nextWeek.toISOString() })],
    LaterTotal: 1,
    Overdue: [card({ DeadlineID: 3, CardID: 3, CardName: "Old", EndDate: monday.subtract(3, "day").toISOString() })],
    OverdueTotal: 8,
  };
  await open();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("วันนี้ต้องส่ง 1 การ์ด");
  expect(section("ส่งหลังจากนี้").getByText("Photos")).toBeInTheDocument();
  expect(section("เลยกำหนด").getByText("Old")).toBeInTheDocument();
  expect(section("เลยกำหนด").getByText("และอีก 7 การ์ด")).toBeInTheDocument();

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
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
});

test("work that is far away is not an empty start", async () => {
  schedule = { ...empty, Later: [card({ CardName: "Fair", EndDate: monday.add(60, "day").toISOString() })], LaterTotal: 1 };
  await open();
  expect(section("ส่งหลังจากนี้").getByText("Fair")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "ไปที่โปรเจกต์" })).toBeNull();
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
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
});

test("a saved due day cannot be saved again, even when the list fails to reload", async () => {
  schedule = { ...empty, Undated: [card({ DeadlineID: null, CardID: 5, CardName: "Text" })], UndatedTotal: 1 };
  await open();
  fireEvent.click(screen.getByRole("button", { name: "ใส่วันส่งให้ Text" }));
  expect(screen.getByLabelText("วันส่งของ Text")).toHaveFocus();
  schedule = null;
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "บันทึกวันส่ง" })); });

  expect(screen.getByRole("alert")).toHaveTextContent("โหลดกำหนดส่งไม่สำเร็จ");
  expect(screen.getByRole("status")).toHaveTextContent("บันทึกแล้ว");
  expect(screen.queryByRole("button", { name: /วันส่ง/ })).toBeNull();
});

test("saving while the week changes does not bring the old week back", async () => {
  schedule = { ...empty, Undated: [card({ DeadlineID: null, CardID: 5, CardName: "Text" })], UndatedTotal: 1 };
  await open();
  fireEvent.click(screen.getByRole("button", { name: "ใส่วันส่งให้ Text" }));
  let finishSaving = () => {};
  const respond = global.fetch;
  global.fetch = jest.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    if (init?.method === "POST") await new Promise<void>((resolve) => { finishSaving = resolve; });
    return respond(url, init);
  });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "บันทึกวันส่ง" })); });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "สัปดาห์หน้า" })); });
  await act(async () => { finishSaving(); });

  expect(scheduleRequests()).toHaveLength(3);
  expect(new URL(scheduleRequests()[2].url).searchParams.get("from")).toBe(monday.add(7, "day").toISOString());
});

test("a due day that could not be saved can be tried again", async () => {
  schedule = { ...empty, Undated: [card({ DeadlineID: null, CardID: 5, CardName: "Text" })], UndatedTotal: 1 };
  await open();
  fireEvent.click(screen.getByRole("button", { name: "ใส่วันส่งให้ Text" }));
  const respond = global.fetch;
  global.fetch = jest.fn(async () => ({ status: 500, ok: false, json: async () => ({}) } as Response));
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "บันทึกวันส่ง" })); });
  expect(screen.getByRole("alert")).toHaveTextContent("บันทึกไม่สำเร็จ");
  expect(screen.getByLabelText("วันส่งของ Text")).toHaveFocus();
  global.fetch = respond;
  schedule = empty;
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "บันทึกวันส่ง" })); });
  expect(screen.queryByText("Text")).toBeNull();
});

test("cancelling the form gives the focus back to its button", async () => {
  schedule = { ...empty, Undated: [card({ DeadlineID: null, CardID: 5, CardName: "Text" })], UndatedTotal: 1 };
  await open();
  fireEvent.click(screen.getByRole("button", { name: "ใส่วันส่งให้ Text" }));
  fireEvent.click(screen.getByRole("button", { name: "ยกเลิก" }));
  expect(screen.getByRole("button", { name: "ใส่วันส่งให้ Text" })).toHaveFocus();
});
