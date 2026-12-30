import React, { FormEvent, useEffect, useRef, useState } from "react";
import dayjs, { Dayjs } from "dayjs";
import { DeadlineChanges } from "../../services/http/deadline/deadline";
import { ScheduledCard } from "../../services/http/schedule/schedule";
import { BoardLink, statusText } from "./WeekBoard";
import { fullDay, lastDueDay, moveDueDay, statusOf } from "./weekDays";

// Saves a change, and what takes it back. Resolves to false when it failed.
export type SaveChange = (
  card: ScheduledCard, changes: DeadlineChanges, undo: DeadlineChanges | undefined, message: string
) => Promise<boolean>;

// Runs one save at a time and keeps the outcome. The person can have closed the
// panel or changed the week by the time a save fails, so that is reported to
// the page instead. Resolves to true when it was saved and is still on screen.
export function useSaving(onUnseenFailure: () => void) {
  const [state, setState] = useState<"" | "saving" | "failed">("");
  const busy = useRef(false);
  const onScreen = useRef(false);
  useEffect(() => {
    onScreen.current = true;
    return () => {
      onScreen.current = false;
    };
  }, []);

  const run = async (change: () => Promise<boolean>) => {
    if (busy.current) return false;
    busy.current = true;
    setState("saving");
    const saved = await change();
    busy.current = false;
    if (onScreen.current) setState(saved ? "" : "failed");
    else if (!saved) onUnseenFailure();
    return saved && onScreen.current;
  };
  return { state, run };
}

export const deliver = (card: ScheduledCard, save: SaveChange) =>
  save(card, { delivered: true }, { delivered: false }, `ส่งแล้ว: ${card.CardName}`);

// One deadline, beside the week. The browser's own dialog closes on Escape,
// keeps the focus inside and gives it back when it closes.
export default function DeadlinePanel({ card, today, save, onClose, onUnseenFailure }: {
  card: ScheduledCard;
  today: Dayjs;
  save: SaveChange;
  onClose: () => void;
  onUnseenFailure: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // A click also counts for the dialog when it only started or only ended on
  // the backdrop, for example after selecting text
  const pressedBackdrop = useRef(false);
  const { state, run } = useSaving(onUnseenFailure);
  // null until it is changed, so that newer data shows up
  const [typedDay, setTypedDay] = useState<string | null>(null);
  const savedDay = dayjs(card.EndDate).format("YYYY-MM-DD");
  const dueDay = typedDay ?? savedDay;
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

  const runAndClose = async (change: () => Promise<boolean>) => {
    if (await run(change)) close();
  };

  const move = (event: FormEvent) => {
    event.preventDefault();
    const { changes, undo } = moveDueDay(card, dueDay);
    runAndClose(() => save(card, changes, undo, `เลื่อนวันส่งของ ${card.CardName} เป็น ${fullDay(dayjs(dueDay))}`));
  };

  return (
    <dialog
      ref={dialog}
      className="week-panel motion-side"
      aria-labelledby="week-panel-title"
      onClose={onClose}
      onMouseDown={(event) => { pressedBackdrop.current = event.target === dialog.current; }}
      onMouseUp={(event) => { pressedBackdrop.current = pressedBackdrop.current && event.target === dialog.current; }}
      onClick={(event) => event.target === dialog.current && pressedBackdrop.current && close()}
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

        {card.DeliveredAt ? card.ListName !== "Done" && (
          <button
            type="button"
            className="week-button"
            aria-disabled={saving}
            onClick={() => runAndClose(() => save(
              card, { delivered: false }, { delivered: true, deliveredAt: card.DeliveredAt! }, `ยังไม่ส่ง: ${card.CardName}`
            ))}
          >
            เปลี่ยนเป็นยังไม่ส่ง
          </button>
        ) : status !== "done" && (
          <button type="button" className="week-button is-dark" aria-disabled={saving} onClick={() => runAndClose(() => deliver(card, save))}>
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
              min="2000-01-01"
              max={lastDueDay(today)}
              value={dueDay}
              onChange={(event) => setTypedDay(event.target.value)}
            />
            <button
              type="submit"
              className="week-button is-soft"
              aria-disabled={saving}
              disabled={dueDay === savedDay}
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
