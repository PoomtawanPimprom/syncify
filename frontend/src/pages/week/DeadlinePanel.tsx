import React, { FormEvent, useEffect, useRef, useState } from "react";
import dayjs, { Dayjs } from "dayjs";
import { DeadlineChanges } from "../../services/http/deadline/deadline";
import { ScheduledCard } from "../../services/http/schedule/schedule";
import { BoardLink, statusText } from "./WeekBoard";
import { fullDay, moveDueDay, statusOf } from "./weekDays";

// Saves a change, and what takes it back. Resolves to false when it failed.
export type SaveChange = (
  card: ScheduledCard, changes: DeadlineChanges, undo: DeadlineChanges, message: string
) => Promise<boolean>;

export const deliver = (card: ScheduledCard, save: SaveChange) =>
  save(card, { delivered: true }, { delivered: false }, `ส่งแล้ว: ${card.CardName}`);

// One deadline, beside the week. The browser's own dialog closes on Escape,
// keeps the focus inside and gives it back when it closes.
export default function DeadlinePanel({ card, today, save, onClose }: {
  card: ScheduledCard;
  today: Dayjs;
  save: SaveChange;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [dueDay, setDueDay] = useState(dayjs(card.EndDate).format("YYYY-MM-DD"));
  const [state, setState] = useState<"" | "saving" | "failed">("");
  const saving = state === "saving";
  const status = statusOf(card, today);
  const start = dayjs(card.StartDate);
  const end = dayjs(card.EndDate);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  // Closing the dialog first lets it give the focus back
  const close = () => {
    dialog.current?.close();
    onClose();
  };

  const run = async (change: Promise<boolean>) => {
    setState("saving");
    if (await change) close();
    else setState("failed");
  };

  const move = (event: FormEvent) => {
    event.preventDefault();
    const { changes, undo } = moveDueDay(card, dueDay);
    run(save(card, changes, undo, `เลื่อนวันส่งของ ${card.CardName} เป็น ${fullDay(dayjs(dueDay))}`));
  };

  return (
    <dialog
      ref={dialog}
      className="week-panel motion-side"
      aria-labelledby="week-panel-title"
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && close()}
    >
      <div className="week-panel-body">
        <div className="week-panel-top">
          <BoardLink card={card}>{card.ProjectName}</BoardLink>
          <button type="button" className="week-button" onClick={close}>ปิด</button>
        </div>
        <div>
          <h2 id="week-panel-title">{card.CardName}</h2>
          {card.DeadlineName !== card.CardName && <p>{card.DeadlineName}</p>}
          <p className="week-muted">
            {start.isBefore(end, "day") ? `${fullDay(start)} ถึง ${fullDay(end)}` : fullDay(end)}
            {`, ลิสต์ ${card.ListName}`}
          </p>
          {card.DeliveredAt
            ? <p className="week-status">ส่งแล้วเมื่อ {fullDay(dayjs(card.DeliveredAt))}</p>
            : statusText[status] && <p className="week-status">{statusText[status]}</p>}
        </div>

        {card.DeliveredAt ? (
          <button
            type="button"
            className="week-button"
            disabled={saving}
            onClick={() => run(save(card, { delivered: false }, { delivered: true }, `ยังไม่ส่ง: ${card.CardName}`))}
          >
            เปลี่ยนเป็นยังไม่ส่ง
          </button>
        ) : status !== "done" && (
          <button type="button" className="week-button is-dark" disabled={saving} onClick={() => run(deliver(card, save))}>
            ส่งแล้ว
          </button>
        )}

        <form className="week-panel-form" onSubmit={move}>
          <label htmlFor="week-panel-due">กำหนดส่ง</label>
          <div className="week-due-form">
            <input
              id="week-panel-due"
              type="date"
              required
              value={dueDay}
              onChange={(event) => setDueDay(event.target.value)}
            />
            <button
              type="submit"
              className="week-button is-soft"
              disabled={saving || dueDay === end.format("YYYY-MM-DD")}
            >
              บันทึกวันส่ง
            </button>
          </div>
        </form>
        {state === "failed" && <p role="alert" className="week-error">บันทึกไม่สำเร็จ ลองอีกครั้ง</p>}
      </div>
    </dialog>
  );
}
