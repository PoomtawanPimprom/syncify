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
  ProjectID: 7, ProjectName: "Website", StartDate: now.toISOString(), EndDate: now.toISOString(), DeliveredAt: null, ...more,
});
const empty = { Deadlines: [], Later: [], LaterTotal: 0, Overdue: [], OverdueTotal: 0, Undated: [], UndatedTotal: 0 };

let schedule: object | null;
let requests: { url: string; init?: RequestInit }[];
let updatesWork: boolean;

beforeAll(() => {
  // jsdom has the dialog element, but not its methods
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) { this.setAttribute("open", ""); },
    close(this: HTMLDialogElement) { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); },
  });
});

beforeEach(() => {
  localStorage.clear();
  requests = [];
  updatesWork = true;
  window.matchMedia = ((media: string) => ({
    matches: false, media, addEventListener() {}, removeEventListener() {},
  })) as any;
  global.fetch = jest.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    requests.push({ url: String(url), init });
    if (init?.method === "PATCH") return { status: 200, ok: updatesWork, json: async () => ({}) } as Response;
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
const click = async (name: string | RegExp) => {
  await act(async () => { fireEvent.click(screen.getByRole("button", { name })); });
};
const updates = () =>
  requests.filter(({ init }) => init?.method === "PATCH")
    .map(({ url, init }) => [url.split("/").pop(), JSON.parse(String(init!.body))]);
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

  await click(/Form.*Draft, Website, Doing.*ส่งวันนี้/);
  fireEvent.click(within(screen.getByRole("dialog", { name: "Form" })).getByRole("link", { name: "Website" }));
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
  expect(screen.getByText("บันทึกแล้ว")).toBeInTheDocument();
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

test("marks overdue work as delivered in one click, and takes it back", async () => {
  const late = { ...empty, Overdue: [card({ DeadlineID: 9, CardName: "Old", EndDate: monday.subtract(3, "day").toISOString() })], OverdueTotal: 1 };
  schedule = late;
  await open();
  schedule = empty;
  await click("ส่งแล้ว Old");
  expect(updates()).toEqual([["9", { delivered: true }]]);
  expect(screen.queryByRole("heading", { name: "เลยกำหนด" })).toBeNull();
  expect(screen.getByText("ส่งแล้ว: Old")).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();

  schedule = late;
  await click("เลิกทำ");
  expect(updates()[1]).toEqual(["9", { delivered: false }]);
  expect(section("เลยกำหนด").getByText("Old")).toBeInTheDocument();
  expect(screen.queryByText("ส่งแล้ว: Old")).toBeNull();
});

test("a change that fails says so and changes nothing", async () => {
  schedule = { ...empty, Overdue: [card({ DeadlineID: 9, CardName: "Old" })], OverdueTotal: 1 };
  updatesWork = false;
  await open();
  await click("ส่งแล้ว Old");
  expect(screen.getByRole("alert")).toHaveTextContent("บันทึกไม่สำเร็จ");
  expect(scheduleRequests()).toHaveLength(1);

  await click("Old");
  await click("ส่งแล้ว");
  expect(within(screen.getByRole("dialog")).getByRole("alert")).toHaveTextContent("บันทึกไม่สำเร็จ");
});

test("moves a due day and can put it back", async () => {
  const end = now.hour(17).minute(30).second(0).millisecond(0);
  schedule = { ...empty, Deadlines: [card({ CardName: "Form", StartDate: monday.subtract(9, "day").toISOString(), EndDate: end.toISOString() })] };
  await open();
  await click(/^Form/);
  expect(screen.getByRole("button", { name: "บันทึกวันส่ง" })).toBeDisabled();
  const next = end.add(5, "day");
  fireEvent.change(screen.getByLabelText("กำหนดส่ง"), { target: { value: next.format("YYYY-MM-DD") } });
  await click("บันทึกวันส่ง");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(updates()).toEqual([["1", { endDate: next.toISOString() }]]);
  await click("เลิกทำ");
  expect(updates()[1]).toEqual(["1", { endDate: end.toISOString() }]);
});

test("delivered work can be reopened, work in the Done list can not", async () => {
  schedule = {
    ...empty,
    Deadlines: [
      card({ CardName: "Sent", Done: true, DeliveredAt: now.toISOString() }),
      card({ DeadlineID: 2, CardID: 2, CardName: "Moved", ListName: "Done", Done: true }),
    ],
  };
  await open();
  await click(/^Moved.*เสร็จแล้ว/);
  expect(screen.queryByRole("button", { name: /^(ส่งแล้ว|เปลี่ยนเป็นยังไม่ส่ง)$/ })).toBeNull();
  await click("ปิด");
  await click(/^Sent.*ส่งแล้ว/);
  await click("เปลี่ยนเป็นยังไม่ส่ง");
  expect(updates()).toEqual([["1", { delivered: false }]]);
  // The original time comes back, not the time of the click
  await click("เลิกทำ");
  expect(updates()[1]).toEqual(["1", { delivered: true, deliveredAt: now.toISOString() }]);
});

const twoCards = {
  ...empty,
  Deadlines: [card({ DeadlineID: 1, CardName: "Alpha" }), card({ DeadlineID: 2, CardID: 2, CardName: "Beta" })],
};
const dueDay = () => screen.getByLabelText("กำหนดส่ง") as HTMLInputElement;
const typeDay = (value: string) => fireEvent.change(dueDay(), { target: { value } });

// Holds back updates until the returned function lets them all go on.
const slowUpdates = () => {
  const waiting: (() => void)[] = [];
  const respond = global.fetch;
  global.fetch = jest.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    if (init?.method === "PATCH") await new Promise<void>((resolve) => { waiting.push(resolve); });
    return respond(url, init);
  });
  return () => act(async () => { waiting.forEach((resolve) => resolve()); });
};

test("only a full click on the backdrop closes the panel", async () => {
  schedule = twoCards;
  await open();
  await click(/^Alpha/);
  const panel = screen.getByRole("dialog");
  const title = screen.getByRole("heading", { name: "Alpha" });
  const drag = (from: Element, to: Element) => {
    fireEvent.mouseDown(from);
    fireEvent.mouseUp(to);
    // Browsers send the click to the element that contains both
    fireEvent.click(from === to ? from : panel);
  };
  drag(title, panel);
  drag(panel, title);
  drag(title, title);
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  drag(panel, panel);
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("the panel is gone after Escape and after changing the week", async () => {
  schedule = twoCards;
  await open();
  await click(/^Alpha/);
  // What the browser does on Escape
  act(() => { (screen.getByRole("dialog") as HTMLDialogElement).close(); });
  expect(screen.queryByRole("dialog", { hidden: true })).toBeNull();
  await click(/^Alpha/);
  await click("สัปดาห์หน้า");
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("a slow save does not close the panel of another card", async () => {
  schedule = twoCards;
  await open();
  const finish = slowUpdates();
  await click(/^Alpha/);
  await click("ส่งแล้ว");
  await click("ปิด");
  await click(/^Beta/);
  typeDay("2027-05-06");
  await finish();
  expect(screen.getByRole("dialog", { name: "Beta" })).toBeInTheDocument();
  expect(dueDay()).toHaveValue("2027-05-06");
  expect(screen.getByText("ส่งแล้ว: Alpha")).toBeInTheDocument();
});

test("a save that fails after the panel was closed is reported on the page", async () => {
  schedule = twoCards;
  updatesWork = false;
  await open();
  const finish = slowUpdates();
  await click(/^Alpha/);
  await click("ส่งแล้ว");
  await click("ส่งแล้ว");
  await click("ปิด");
  await finish();
  expect(updates()).toHaveLength(1);
  expect(screen.getByText("บันทึกไม่สำเร็จ: Alpha")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "เลิกทำ" })).toBeNull();
  await click("ปิด");
  expect(screen.queryByText("บันทึกไม่สำเร็จ: Alpha")).toBeNull();
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
});

test("taking back can fail and be repeated", async () => {
  schedule = twoCards;
  await open();
  await click(/^Alpha/);
  await click("ส่งแล้ว");
  updatesWork = false;
  await click("เลิกทำ");
  expect(screen.getByText("เลิกทำไม่สำเร็จ: Alpha")).toBeInTheDocument();
  expect(screen.getByText("ส่งแล้ว: Alpha")).toBeInTheDocument();
  updatesWork = true;
  await click("เลิกทำ");
  expect(updates().map(([, body]) => body.delivered)).toEqual([true, false, false]);
  expect(screen.queryByText(/เลิกทำไม่สำเร็จ/)).toBeNull();
});

test("a failed undo leaves the way back of a newer change", async () => {
  schedule = twoCards;
  await open();
  await click(/^Alpha/);
  await click("ส่งแล้ว");
  const finishUndo = slowUpdates();
  await click("เลิกทำ");
  // Beta is saved while the undo of Alpha is still on its way
  const slow = global.fetch;
  global.fetch = jest.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    requests.push({ url: String(url), init });
    return { status: 200, ok: true, json: async () => ({ data: twoCards }) } as Response;
  });
  await click(/^Beta/);
  await click("ส่งแล้ว");
  global.fetch = slow;
  updatesWork = false;
  await finishUndo();
  expect(screen.getByText("เลิกทำไม่สำเร็จ: Alpha")).toBeInTheDocument();
  expect(screen.getByText("ส่งแล้ว: Beta")).toBeInTheDocument();
  await click("เลิกทำ");
  updatesWork = true;
  await finishUndo();
  expect(updates().pop()).toEqual(["2", { delivered: false }]);
});

test("late failures are listed once each, until the card is saved", async () => {
  schedule = twoCards;
  await open();
  await click(/^Beta/);
  await click("ส่งแล้ว");
  updatesWork = false;
  // The notice has a button with the same name
  const closePanel = async () => {
    await act(async () => { fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "ปิด" })); });
  };
  const respond = global.fetch;
  for (const name of [/^Alpha/, /^Beta/, /^Alpha/]) {
    global.fetch = respond;
    const finish = slowUpdates();
    await click(name);
    await click("ส่งแล้ว");
    await closePanel();
    await finish();
  }
  expect(screen.getByText("บันทึกไม่สำเร็จ: Alpha, บันทึกไม่สำเร็จ: Beta")).toBeInTheDocument();
  expect(screen.getByText("ส่งแล้ว: Beta")).toBeInTheDocument();

  global.fetch = respond;
  updatesWork = true;
  await click(/^Alpha/);
  await click("ส่งแล้ว");
  expect(screen.getByText("บันทึกไม่สำเร็จ: Beta")).toBeInTheDocument();
  expect(screen.getByText("ส่งแล้ว: Alpha")).toBeInTheDocument();
  await click("ปิด");
  expect(screen.queryByText(/สำเร็จ/)).toBeNull();
  expect(screen.queryByRole("button", { name: "ปิด" })).toBeNull();
});

test("a card that drops out of the short lists keeps its panel and typed date", async () => {
  schedule = { ...empty, Overdue: [card({ DeadlineID: 8, CardName: "First" }), card({ DeadlineID: 9, CardName: "Last" })], OverdueTotal: 2 };
  await open();
  const finish = slowUpdates();
  await click("ส่งแล้ว First");
  await click("Last");
  typeDay("2027-05-06");
  schedule = empty;
  await finish();
  expect(screen.getByRole("dialog", { name: "Last" })).toBeInTheDocument();
  expect(dueDay()).toHaveValue("2027-05-06");
});

test("moving the focus to the heading does not scroll the page", async () => {
  schedule = { ...empty, Overdue: [card({ DeadlineID: 9, CardName: "Old" })], OverdueTotal: 1 };
  await open();
  const focus = jest.spyOn(screen.getByRole("heading", { level: 1 }), "focus");
  schedule = empty;
  await click("ส่งแล้ว Old");
  expect(focus).toHaveBeenCalledWith({ preventScroll: true });
});

test("the panel follows newer data and refuses unlikely years", async () => {
  schedule = twoCards;
  await open();
  const finish = slowUpdates();
  await click(/^Alpha/);
  typeDay(now.add(3, "day").format("YYYY-MM-DD"));
  await click("บันทึกวันส่ง");
  await click("ปิด");
  await click(/^Alpha/);
  schedule = { ...empty, Deadlines: [card({ CardName: "Alpha", EndDate: now.add(3, "day").toISOString() })] };
  await finish();
  expect(dueDay()).toHaveValue(now.add(3, "day").format("YYYY-MM-DD"));
  for (const year of ["0027", "1927", "2570"]) {
    typeDay(`${year}-01-05`);
    expect(dueDay()).toBeInvalid();
  }
});
