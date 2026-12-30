import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import dayjs, { Dayjs } from "dayjs";
import "@fontsource/noto-sans-thai/400.css";
import "@fontsource/noto-sans-thai/600.css";
import "@fontsource/noto-sans-thai/700.css";
import "@fontsource/noto-sans-thai/800.css";

import { ScheduledCard } from "../../services/http/schedule/schedule";
import { stagger } from "../../motion";
import { columnsIn, dayAndMonth, dayNames, daysOf, statusOf } from "./weekDays";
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

export function BoardLink({ card, className, children, style }: {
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

function CardBlock({ card, today, endOfWeek, isExample, style }: {
  card: ScheduledCard;
  today: Dayjs;
  endOfWeek: Dayjs;
  isExample?: boolean;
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
  const className = `week-card motion-rise week-${status} week-project-${card.ProjectID % projectColors}`;
  const content = (
    <>
      <strong>{card.CardName}</strong>
      <span>{details.filter(Boolean).join(", ")}</span>
      {statusText[status] && <span className="week-status">{statusText[status]}</span>}
    </>
  );
  if (isExample) return <div className={className} style={style}>{content}</div>;
  return <BoardLink card={card} style={style} className={`${className} motion-press`}>{content}</BoardLink>;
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

interface BoardProps {
  cards: ScheduledCard[];
  monday: Dayjs;
  today: Dayjs;
  // Sample work on the landing page, which has no board to open
  isExample?: boolean;
}

// Wide screens: one bar per deadline, from its start to its due day.
function WeekGrid({ cards, monday, today, isExample }: BoardProps) {
  const days = daysOf(monday);
  const endOfWeek = monday.add(7, "day");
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
            const [first, last] = columnsIn(card, monday);
            return (
              <CardBlock
                key={card.DeadlineID}
                card={card}
                today={today}
                endOfWeek={endOfWeek}
                isExample={isExample}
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
function DayList({ cards, monday, today, isExample }: BoardProps) {
  const days = daysOf(monday);
  const endOfWeek = monday.add(7, "day");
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
                <CardBlock key={card.DeadlineID} card={card} today={today} endOfWeek={endOfWeek} isExample={isExample} style={stagger(index)} />
              ))}
          </span>
        </li>
      ))}
    </ol>
  );
}

// A week of work, drawn the way that fits the screen.
export default function WeekBoard(props: BoardProps) {
  return useNarrowScreen() ? <DayList {...props} /> : <WeekGrid {...props} />;
}
