import React, { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import dayjs, { Dayjs } from "dayjs";

import MainNav from "../../etc/Navbar/mainNav/MainNav";
import { CreateDeadline, DeadlineChanges, UpdateDeadline } from "../../services/http/deadline/deadline";
import { GetSchedule, Schedule, ScheduledCard } from "../../services/http/schedule/schedule";
import DeadlinePanel, { deliver, SaveChange, useSaving } from "./DeadlinePanel";
import WeekBoard, { BoardLink } from "./WeekBoard";
import { dayAndMonth, fullDay, headline, lastDueDay, mondayOf, weekFromParam } from "./weekDays";

// Gives a card a due day without leaving the page. The day ends at 23:59.
function SetDueDay({ card, today, onSaved }: { card: ScheduledCard; today: Dayjs; onSaved: () => void }) {
  // null until the form has been opened once
  const [open, setOpen] = useState<boolean | null>(null);
  const [state, setState] = useState<"" | "saving" | "saved" | "failed">("");
  const input = useRef<HTMLInputElement>(null);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setState("saving");
    const created = await CreateDeadline({
      cardID: card.CardID,
      deadlineName: card.CardName,
      description: card.CardName,
      startDate: new Date().toISOString(),
      endDate: dayjs(input.current!.value).hour(23).minute(59).toISOString(),
    });
    setState(created ? "saved" : "failed");
    if (created) onSaved();
    else input.current?.focus();
  };

  // The form must not come back while the list reloads, or if that fails:
  // saving again would add a second deadline
  if (state === "saved") return <span role="status" className="week-muted">บันทึกแล้ว</span>;
  if (!open) {
    return (
      <button
        type="button"
        className="week-button is-soft"
        aria-label={`ใส่วันส่งให้ ${card.CardName}`}
        autoFocus={open === false}
        onClick={() => setOpen(true)}
      >
        ใส่วันส่ง
      </button>
    );
  }
  return (
    <form className="week-due-form" onSubmit={save}>
      <input
        ref={input}
        type="date"
        required
        autoFocus
        min={today.format("YYYY-MM-DD")}
        max={lastDueDay(today)}
        defaultValue={today.format("YYYY-MM-DD")}
        aria-label={`วันส่งของ ${card.CardName}`}
      />
      <button type="submit" className="week-button is-dark" disabled={state === "saving"}>
        {state === "saving" ? "กำลังบันทึก" : "บันทึกวันส่ง"}
      </button>
      <button type="button" className="week-button" disabled={state === "saving"} onClick={() => setOpen(false)}>ยกเลิก</button>
      {state === "failed" && <p role="alert" className="week-error">บันทึกไม่สำเร็จ ลองอีกครั้ง</p>}
    </form>
  );
}

// Overdue work is mostly work that was delivered but never marked, so that
// takes one click here.
function LateCard({ card, save, onUnseenFailure }: {
  card: ScheduledCard;
  save: SaveChange;
  onUnseenFailure: () => void;
}) {
  const { state, run } = useSaving(onUnseenFailure);
  return (
    <span className="week-side-actions">
      <span className="week-late-date">{fullDay(dayjs(card.EndDate))}</span>
      <button
        type="button"
        className="week-button is-soft"
        aria-label={`ส่งแล้ว ${card.CardName}`}
        aria-disabled={state === "saving"}
        onClick={() => run(() => deliver(card, save))}
      >
        ส่งแล้ว
      </button>
      {state === "failed" && <span role="alert" className="week-error">บันทึกไม่สำเร็จ ลองอีกครั้ง</span>}
    </span>
  );
}

function SideList({ title, cards, total, onOpen, children }: {
  title: string;
  cards: ScheduledCard[];
  total: number;
  // Cards without a deadline lead to their board instead
  onOpen?: (card: ScheduledCard) => void;
  children: (card: ScheduledCard) => React.ReactNode;
}) {
  if (cards.length === 0) return null;
  return (
    <section>
      <h2>{title}</h2>
      <ul>
        {cards.map((card) => (
          <li key={card.DeadlineID ?? `card-${card.CardID}`}>
            <span className="week-side-name">
              {onOpen
                ? <button type="button" onClick={() => onOpen(card)}>{card.CardName}</button>
                : <BoardLink card={card}>{card.CardName}</BoardLink>}
              <span className="week-muted">{card.ProjectName}</span>
            </span>
            {children(card)}
          </li>
        ))}
      </ul>
      {total > cards.length && <p className="week-muted">และอีก {total - cards.length} การ์ด</p>}
    </section>
  );
}

// The last change
interface Notice {
  text: string;
  card: ScheduledCard;
  // Missing when it cannot be taken back
  undo?: DeadlineChanges;
}

// A change that failed after its panel or button was gone
interface Problem {
  text: string;
  deadlineID: ScheduledCard["DeadlineID"];
}

// The newest data of a deadline. The lists are cut after a few cards, so one
// that is missing can still exist, and keeps the data it had.
const refresh = (card: ScheduledCard, { Deadlines, Later, Overdue }: Schedule) =>
  [...Deadlines, ...Later, ...Overdue].find(({ DeadlineID }) => DeadlineID === card.DeadlineID) ?? card;

export default function Week() {
  const [params, setParams] = useSearchParams();
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [failed, setFailed] = useState(false);
  const [opened, setOpened] = useState<ScheduledCard | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  // At most one for each deadline, the newest first
  const [problems, setProblems] = useState<Problem[]>([]);
  const request = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const keepFocus = useRef(false);
  const latestLoad = useRef<() => void>();

  const today = dayjs();
  const weekKey = weekFromParam(params.get("week"), today).format("YYYY-MM-DD");
  const monday = dayjs(weekKey);
  const isCurrent = monday.isSame(mondayOf(today), "day");

  const load = useCallback(async () => {
    const id = ++request.current;
    const from = dayjs(weekKey);
    setFailed(false);
    try {
      const result = await GetSchedule(from.toDate(), from.add(7, "day").toDate());
      if (id !== request.current) return;
      setSchedule(result);
      setOpened((card) => card && refresh(card, result));
    } catch {
      if (id === request.current) setFailed(true);
    }
  }, [weekKey]);

  useEffect(() => {
    latestLoad.current = load;
    setSchedule(null);
    setOpened(null);
    load();
  }, [load]);

  // Many actions remove the button that was used, which would send keyboard
  // users back to the top of the document
  const reload = () => {
    keepFocus.current = true;
    // The week can have changed while a due day was being saved
    latestLoad.current?.();
  };
  useEffect(() => {
    if (!keepFocus.current || document.activeElement !== document.body) return;
    keepFocus.current = false;
    heading.current?.focus({ preventScroll: true });
  }, [schedule, failed, notice, problems, opened]);

  const openPanel = (card: ScheduledCard) => {
    keepFocus.current = true;
    setOpened(card);
  };

  const clearProblem = ({ DeadlineID }: ScheduledCard) =>
    setProblems((shown) => shown.filter(({ deadlineID }) => deadlineID !== DeadlineID));
  const reportProblem = (card: ScheduledCard, what: string) => {
    clearProblem(card);
    setProblems((shown) => [{ text: `${what}: ${card.CardName}`, deadlineID: card.DeadlineID }, ...shown]);
  };
  const reportFailure = (card: ScheduledCard) => reportProblem(card, "บันทึกไม่สำเร็จ");

  const save: SaveChange = async (card, changes, undo, text) => {
    const saved = await UpdateDeadline(card.DeadlineID!, changes);
    if (saved) {
      setNotice({ text, card, undo });
      clearProblem(card);
      reload();
    }
    return saved;
  };

  const hideNotice = () => {
    keepFocus.current = true;
    setNotice(null);
    setProblems([]);
  };

  const takeBack = async (taken: Notice) => {
    keepFocus.current = true;
    setNotice(null);
    clearProblem(taken.card);
    if (await UpdateDeadline(taken.card.DeadlineID!, taken.undo!)) {
      reload();
      return;
    }
    reportProblem(taken.card, "เลิกทำไม่สำเร็จ");
    // Can be tried again, unless another change was saved meanwhile
    setNotice((newer) => newer ?? taken);
  };

  const goTo = (day: Dayjs) =>
    setParams(day.isSame(mondayOf(today), "day") ? {} : { week: day.format("YYYY-MM-DD") });

  const endOfWeek = monday.add(7, "day");
  const period = `${dayAndMonth(monday)} ถึง ${dayAndMonth(monday.add(6, "day"))}`;
  const cards = schedule?.Deadlines ?? [];
  const hasNotice = notice !== null || problems.length > 0;
  const nothingAtAll =
    schedule !== null &&
    schedule.Deadlines.length + schedule.LaterTotal + schedule.OverdueTotal + schedule.UndatedTotal === 0;

  let title = period;
  if (isCurrent && schedule) title = headline(cards, monday, today);
  else if (isCurrent) title = failed ? "สัปดาห์นี้" : "กำลังโหลดสัปดาห์นี้";

  return (
    <div className="week-page" lang="th">
      <MainNav />
      <main className={hasNotice ? "has-notice" : undefined}>
        <header className="week-header">
          <h1 ref={heading} tabIndex={-1} aria-live="polite">{title}</h1>
          <div className="week-actions">
            <button type="button" className="week-button" onClick={() => goTo(monday.subtract(7, "day"))}>สัปดาห์ก่อน</button>
            {!isCurrent && (
              <button type="button" className="week-button is-soft" onClick={() => goTo(mondayOf(today))}>สัปดาห์นี้</button>
            )}
            <button type="button" className="week-button" onClick={() => goTo(endOfWeek)}>สัปดาห์หน้า</button>
          </div>
        </header>

        {failed && (
          <div role="alert" className="week-failed">
            <p>โหลดกำหนดส่งไม่สำเร็จ</p>
            <button type="button" className="week-button is-dark" onClick={reload}>โหลดอีกครั้ง</button>
          </div>
        )}

        <WeekBoard cards={cards} monday={monday} today={today} onOpen={openPanel} />

        {isCurrent && nothingAtAll && (
          <section className="week-start">
            <h2>เริ่มจากโปรเจกต์ของคุณ</h2>
            <p>สร้างโปรเจกต์ เพิ่มการ์ด แล้วใส่กำหนดส่ง งานจะขึ้นในสัปดาห์นี้เอง</p>
            <Link to="/dashboard" className="week-button is-dark">ไปที่โปรเจกต์</Link>
          </section>
        )}

        {schedule && (
          <div className="week-side">
            {isCurrent && (
              <SideList title="เลยกำหนด" cards={schedule.Overdue} total={schedule.OverdueTotal} onOpen={openPanel}>
                {(card) => <LateCard card={card} save={save} onUnseenFailure={() => reportFailure(card)} />}
              </SideList>
            )}
            <SideList title="ส่งหลังจากนี้" cards={schedule.Later} total={schedule.LaterTotal} onOpen={openPanel}>
              {(card) => <span className="week-side-date">{fullDay(dayjs(card.EndDate))}</span>}
            </SideList>
            {isCurrent && (
              <SideList title="ยังไม่มีกำหนดส่ง" cards={schedule.Undated} total={schedule.UndatedTotal}>
                {(card) => <SetDueDay card={card} today={today} onSaved={reload} />}
              </SideList>
            )}
          </div>
        )}
      </main>
      <div role="status" className="week-notice-area">
        {hasNotice && (
          <div className="week-notice motion-rise">
            <div className="week-notice-text">
              {problems.length > 0 && <p>{problems.map(({ text }) => text).join(", ")}</p>}
              {notice && <p>{notice.text}</p>}
            </div>
            {notice?.undo && (
              <button type="button" className="week-button" onClick={() => takeBack(notice)}>เลิกทำ</button>
            )}
            <button type="button" className="week-button" onClick={hideNotice}>ปิด</button>
          </div>
        )}
      </div>
      {opened && (
        <DeadlinePanel
          card={opened}
          today={today}
          save={save}
          // A panel that is already gone must not close the next one
          onClose={() => setOpened((card) => (card?.DeadlineID === opened.DeadlineID ? null : card))}
          onUnseenFailure={() => reportFailure(opened)}
        />
      )}
    </div>
  );
}
