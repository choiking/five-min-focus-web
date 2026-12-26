'use client';

import { useEffect, useRef, useState } from 'react';
import type { DayStat } from './CalendarStrip';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarPicker({
  initialDate,
  selectedDate,
  today,
  dayStats,
  onSelectDay,
  onClose,
}: {
  initialDate: string;
  selectedDate: string;
  today: string;
  dayStats: Record<string, DayStat>;
  onSelectDay: (dateKey: string) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [month, setMonth] = useState(() => {
    const [year, month] = initialDate.split('-').map(Number);
    return new Date(year, month - 1, 1);
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    dialog?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    return () => dialog?.close();
  }, []);

  const year = month.getFullYear();
  const monthNumber = month.getMonth();
  const monthKey = `${year}-${String(monthNumber + 1).padStart(2, '0')}`;
  const dayCount = new Date(year, monthNumber + 1, 0).getDate();
  const selectDay = (dateKey: string) => {
    onSelectDay(dateKey);
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="calendarPicker"
      aria-label="Choose a date"
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <div className="calendarContent">
        <div className="calendarHeader">
          <h2>Choose a date</h2>
          <button aria-label="Close calendar" onClick={() => dialogRef.current?.close()}>✕</button>
        </div>
        <div className="calendarHeader">
          <button aria-label="Previous month" onClick={() => setMonth(new Date(year, monthNumber - 1, 1))}>‹</button>
          <span className="calendarMonth" aria-live="polite">
            {month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
          <button
            aria-label="Next month"
            disabled={!!today && monthKey >= today.slice(0, 7)}
            onClick={() => setMonth(new Date(year, monthNumber + 1, 1))}
          >›</button>
        </div>
        <div className="calendarGrid">
          {WEEKDAYS.map((day) => <span className="calendarWeekday" key={day}>{day}</span>)}
          {Array.from({ length: month.getDay() }, (_, index) => <span key={`blank-${index}`} />)}
          {Array.from({ length: dayCount }, (_, index) => {
            const day = index + 1;
            const dateKey = `${monthKey}-${String(day).padStart(2, '0')}`;
            const stat = dayStats[dateKey];
            const fillPct = Math.max(0, Math.min(1, stat?.pct ?? 0));
            const status = `${stat?.doneCount ?? 0} of ${stat?.total ?? 0} habits done`;
            return (
              <button
                key={dateKey}
                className="calendarDay"
                aria-label={dateKey}
                aria-description={status}
                title={status}
                aria-pressed={dateKey === selectedDate}
                aria-current={dateKey === today ? 'date' : undefined}
                disabled={!!today && dateKey > today}
                onClick={() => selectDay(dateKey)}
              >
                <span className={`circle${dateKey === today ? ' circleToday' : ''}${dateKey === selectedDate ? ' circleSelected' : ''}`}>
                  <span className="circleFill" style={{ height: `${Math.round(fillPct * 100)}%` }} />
                  <span className="dayNum">{day}</span>
                </span>
              </button>
            );
          })}
        </div>
        <button className="calendarToday" onClick={() => selectDay(today)} disabled={!today}>Today</button>
      </div>
    </dialog>
  );
}
