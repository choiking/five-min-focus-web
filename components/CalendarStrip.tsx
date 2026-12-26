'use client';

import { useEffect, useRef, useState } from 'react';
import CalendarPicker from './CalendarPicker';

export type DayStat = {
  dateKey: string;
  weekday: string;
  dayNum: string;
  /** Fraction 0..1 of habits completed that day. */
  pct: number;
  doneCount: number;
  total: number;
  isToday: boolean;
};

/**
 * Horizontal strip of recent days. Each day is a circle that fills from the
 * bottom by completion %. Tapping a day selects it (shown in the detail panel).
 */
export default function CalendarStrip({
  days,
  dayStats,
  selectedDate,
  onSelectDay,
}: {
  days: DayStat[];
  dayStats: Record<string, DayStat>;
  selectedDate: string;
  onSelectDay: (dateKey: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [calendarDate, setCalendarDate] = useState<string | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [days.length]);

  return (
    <>
      <div className="strip" ref={ref}>
        {days.map((d) => {
          const selected = d.dateKey === selectedDate;
          const fillPct = Math.max(0, Math.min(1, d.pct));
          return (
            <button
              key={d.dateKey}
              className="dayCol"
              aria-label={d.dateKey}
              aria-pressed={selected}
              aria-haspopup="dialog"
              title="Double-click to open calendar"
              onClick={() => onSelectDay(d.dateKey)}
              onDoubleClick={() => setCalendarDate(d.dateKey)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectDay(d.dateKey);
                  setCalendarDate(d.dateKey);
                }
              }}
            >
              <span className={`weekday${d.isToday ? ' weekdayToday' : ''}`}>
                {d.weekday}
              </span>
              <span
                className={`circle${d.isToday ? ' circleToday' : ''}${
                  selected ? ' circleSelected' : ''
                }`}
              >
                <span
                  className="circleFill"
                  style={{ height: `${Math.round(fillPct * 100)}%` }}
                />
                <span className="dayNum">{d.dayNum}</span>
              </span>
            </button>
          );
        })}
      </div>
      {calendarDate && (
        <CalendarPicker
          initialDate={calendarDate}
          dayStats={dayStats}
          selectedDate={selectedDate}
          today={days.find((day) => day.isToday)?.dateKey ?? ''}
          onSelectDay={onSelectDay}
          onClose={() => setCalendarDate(null)}
        />
      )}
    </>
  );
}
