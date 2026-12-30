import React, { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import dayjs, { Dayjs } from "dayjs";
import "@fontsource/noto-sans-thai/400.css";
import "@fontsource/noto-sans-thai/600.css";
import "@fontsource/noto-sans-thai/700.css";
import "@fontsource/noto-sans-thai/800.css";

import MainNav from "../../etc/Navbar/mainNav/MainNav";
import { CreateDeadline } from "../../services/http/deadline/deadline";
import { GetSchedule, Schedule, ScheduledCard } from "../../services/http/schedule/schedule";
import { stagger } from "../../motion";
import {
  columnsIn, dayAndMonth, dayNames, fullDay, headline, mondayOf, statusOf, weekFromParam,
} from "./weekDays";
import "./week.css";

const projectColors = 6;
const statusText = { done: "เสร็จแล้ว", late: "เลยกำหนด", today: "ส่งวันนี้", planned: "" };

function useNarrowScreen() {
  const query = "(max-width: 719px)";
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setNarrow(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return narrow;
}

function BoardLink({ card, className, children, style }: {
  card: ScheduledCard;
  className?: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <Link to="/projectPage" state={{ projectID: card.ProjectID }} className={className} style={style}>
      {children}
    </Link>
  );
}

function CardBlock({ card, today, endOfWeek, style }: {
  card: ScheduledCard;
  today: Dayjs;
  endOfWeek: Dayjs;
  style?: React.CSSProperties;
}) {
  const status = statusOf(card, today);
  const end = dayjs(card.EndDate);
  const details = [
    // A card can have several deadlines, so say which one this is
    card.DeadlineName !== card.CardName && card.DeadlineName,
    card.ProjectName,
    card.ListName,
    end.isBefore(endOfWeek) ? "" : `ถึง ${dayAndMonth(end)}`,
  ];
  return (
    <BoardLink
      card={card}
      style={style}
      className={`week-card motion-rise motion-press week-${status} week-project-${card.ProjectID % projectColors}`}
    >
      <strong>{card.CardName}</strong>
      <span>{details.filter(Boolean).join(", ")}</span>
      {statusText[status] && <span className="week-status">{statusText[status]}</span>}
    </BoardLink>
  );
}

function DayName({ day, today }: { day: Dayjs; today: Dayjs }) {
  return (
    <span className="week-day-name">
      {dayNames[day.day()]}
      {day.isSame(today, "day") && <span className="week-day-today"> วันนี้</span>}
    </span>
  );
}

const dayClass = (day: Dayjs, today: Dayjs) =>
  `week-day${day.isSame(today, "day") ? " is-today" : ""}${day.day() % 6 === 0 ? " is-weekend" : ""}`;

// Wide screens: one bar per deadline, from its start to its due day.
function WeekGrid({ cards, days, today }: { cards: ScheduledCard[]; days: Dayjs[]; today: Dayjs }) {
  const endOfWeek = days[0].add(7, "day");
  const todayColumn = days.findIndex((day) => day.isSame(today, "day"));
  return (
    <div className="week-scroll">
      <div className="week-grid">
        {todayColumn >= 0 && <div className="week-today-column" style={{ gridColumn: todayColumn + 1 }} />}
        {days.map((day, index) => (
          <div key={index} className={dayClass(day, today)} style={{ gridColumn: index + 1 }}>
            <DayName day={day} today={today} />
            <span className="week-day-number">{day.date()}</span>
          </div>
        ))}
        <div className="week-bars">
          {cards.map((card, index) => {
            const [first, last] = columnsIn(card, days[0]);
            return (
              <CardBlock
                key={card.DeadlineID}
                card={card}
                today={today}
                endOfWeek={endOfWeek}
                style={{ gridColumn: `${first + 1} / ${last + 2}`, ...stagger(index) }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Narrow screens: one row per day, with the work due that day.
function DayList({ cards, days, today }: { cards: ScheduledCard[]; days: Dayjs[]; today: Dayjs }) {
  const endOfWeek = days[0].add(7, "day");
  return (
    <ol className="week-list">
      {days.map((day, index) => (
        <li key={index} className={dayClass(day, today)}>
          <span className="week-list-date">
            <span className="week-day-number">{day.date()}</span>
            <DayName day={day} today={today} />
          </span>
          <span className="week-list-cards">
            {cards
              .filter((card) => dayjs(card.EndDate).isSame(day, "day"))
              .map((card) => (
                <CardBlock key={card.DeadlineID} card={card} today={today} endOfWeek={endOfWeek} style={stagger(index)} />
              ))}
          </span>
        </li>
      ))}
    </ol>
  );
}

// Gives a card a due day without leaving the page. The day ends at 23:59.
function SetDueDay({ card, today, onSaved }: { card: ScheduledCard; today: Dayjs; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setFailed(false);
    const created = await CreateDeadline({
      cardID: card.CardID,
      deadlineName: card.CardName,
      description: card.CardName,
      startDate: new Date().toISOString(),
      endDate: dayjs(input.current!.value).hour(23).minute(59).toISOString(),
    });
    setSaving(false);
    if (created) onSaved();
    else setFailed(true);
  };

  if (!open) {
    return (
      <button type="button" className="week-button is-soft" aria-label={`ใส่วันส่งให้ ${card.CardName}`} onClick={() => setOpen(true)}>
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
        min={today.format("YYYY-MM-DD")}
        defaultValue={today.format("YYYY-MM-DD")}
        aria-label={`วันส่งของ ${card.CardName}`}
      />
      <button type="submit" className="week-button is-dark" disabled={saving}>
        {saving ? "กำลังบันทึก" : "บันทึกวันส่ง"}
      </button>
      <button type="button" className="week-button" onClick={() => setOpen(false)}>ยกเลิก</button>
      {failed && <p role="alert" className="week-error">บันทึกไม่สำเร็จ ลองอีกครั้ง</p>}
    </form>
  );
}

function SideList({ title, cards, total, children }: {
  title: string;
  cards: ScheduledCard[];
  total: number;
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
              <BoardLink card={card}>{card.CardName}</BoardLink>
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

export default function Week() {
  const [params, setParams] = useSearchParams();
  const narrow = useNarrowScreen();
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [failed, setFailed] = useState(false);
  const request = useRef(0);

  const today = dayjs();
  const weekKey = weekFromParam(params.get("week"), today).format("YYYY-MM-DD");
  const monday = dayjs(weekKey);
  const isCurrent = monday.isSame(mondayOf(today), "day");

  const load = useCallback(async () => {
    const id = ++request.current;
    const from = dayjs(weekKey);
    setFailed(false);
    try {
      // The following week is included for the list of what comes next
      const result = await GetSchedule(from.toDate(), from.add(14, "day").toDate());
      if (id === request.current) setSchedule(result);
    } catch {
      if (id === request.current) setFailed(true);
    }
  }, [weekKey]);

  useEffect(() => {
    setSchedule(null);
    load();
    return () => {
      request.current++;
    };
  }, [load]);

  const goTo = (day: Dayjs) =>
    setParams(day.isSame(mondayOf(today), "day") ? {} : { week: day.format("YYYY-MM-DD") });

  const days = Array.from({ length: 7 }, (_, index) => monday.add(index, "day"));
  const endOfWeek = monday.add(7, "day");
  const period = `${dayAndMonth(days[0])} ถึง ${dayAndMonth(days[6])}`;
  const cards = (schedule?.Deadlines ?? []).filter((card) => dayjs(card.StartDate).isBefore(endOfWeek) || dayjs(card.EndDate).isBefore(endOfWeek));
  const later = (schedule?.Deadlines ?? []).filter((card) => !card.Done && !dayjs(card.EndDate).isBefore(endOfWeek));
  const nothingAtAll =
    schedule !== null && schedule.Deadlines.length + schedule.OverdueTotal + schedule.UndatedTotal === 0;

  let title = period;
  if (isCurrent && schedule) title = headline(cards, monday, today);
  else if (isCurrent) title = failed ? "สัปดาห์นี้" : "กำลังโหลดสัปดาห์นี้";

  return (
    <div className="week-page" lang="th">
      <MainNav />
      <main>
        <header className="week-header">
          <h1 aria-live="polite">{title}</h1>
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
            <button type="button" className="week-button is-dark" onClick={load}>โหลดอีกครั้ง</button>
          </div>
        )}

        {narrow
          ? <DayList cards={cards} days={days} today={today} />
          : <WeekGrid cards={cards} days={days} today={today} />}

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
              <SideList title="เลยกำหนด" cards={schedule.Overdue} total={schedule.OverdueTotal}>
                {(card) => <span className="week-late-date">{fullDay(dayjs(card.EndDate))}</span>}
              </SideList>
            )}
            <SideList title="ส่งหลังจากนี้" cards={later} total={later.length}>
              {(card) => <span className="week-side-date">{fullDay(dayjs(card.EndDate))}</span>}
            </SideList>
            {isCurrent && (
              <SideList title="ยังไม่มีกำหนดส่ง" cards={schedule.Undated} total={schedule.UndatedTotal}>
                {(card) => <SetDueDay card={card} today={today} onSaved={load} />}
              </SideList>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
