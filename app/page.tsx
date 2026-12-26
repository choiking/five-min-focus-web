'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';

import Celebration from '@/components/Celebration';
import CalendarStrip, { DayStat } from '@/components/CalendarStrip';
import DayDetail from '@/components/DayDetail';
import TaskRow from '@/components/TaskRow';
import TimerPopup from '@/components/TimerPopup';
import { playChime } from '@/lib/sound';
import {
  loadAppData,
  logicalDateKey,
  previousDateKey,
  recentDays,
  rollOverIfNeeded,
  saveAppData,
} from '@/lib/storage';
import { AppData, DayEntry, FOCUS_SECONDS, Task } from '@/lib/types';

const SOFT_CAP = 5;
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEKDAYS_LONG = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

let idCounter = 0;
function makeId(): string {
  idCounter += 1;
  return `task-${Date.now()}-${idCounter}`;
}

function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatBedtime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const ampm = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

/** Bedtime minutes -> "HH:MM" for an <input type="time">. */
function toTimeValue(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function dayLabel(key: string, today: string): string {
  if (key === today) return 'Today';
  const d = parseKey(key);
  return `${WEEKDAYS_LONG[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export default function Home() {
  const [data, setData] = useState<AppData | null>(null);
  // The habit whose 5-minute timer is currently running (inline in its row),
  // plus the live countdown and pause state.
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(FOCUS_SECONDS);
  const [running, setRunning] = useState(true);
  const [celebrate, setCelebrate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  // Floating popup with the running timer. Pops up on every start/resume;
  // closing it only hides it until the next start/resume.
  const [showTimerPopup, setShowTimerPopup] = useState(false);

  // Keep the latest data accessible to interval/visibility callbacks without
  // re-subscribing on every change.
  const dataRef = useRef<AppData | null>(null);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const update = useCallback((next: AppData) => {
    setData(next);
    saveAppData(next);
  }, []);

  // Load persisted state (with rollover already applied) on first mount.
  useEffect(() => {
    const loaded = loadAppData();
    setData(loaded);
    setSelectedDay(loaded.lastActiveDay);
  }, []);

  // Roll the day forward when needed: on tab focus, and on a slow timer for the
  // case where the page sits open past bedtime.
  const refreshDay = useCallback(() => {
    const cur = dataRef.current;
    if (!cur) return;
    const next = rollOverIfNeeded(cur);
    if (next !== cur) {
      update(next);
      setSelectedDay((sd) => (sd === cur.lastActiveDay ? next.lastActiveDay : sd));
    }
  }, [update]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshDay();
    };
    document.addEventListener('visibilitychange', onVisible);
    const id = setInterval(refreshDay, 60 * 1000);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(id);
    };
  }, [refreshDay]);

  const completeTask = useCallback(
    (id: string) => {
      const cur = dataRef.current;
      if (!cur) return;
      const today = logicalDateKey(new Date(), cur.bedtimeMinutes);
      const yesterday = previousDateKey(today);
      const tasks = cur.tasks.map((t) => {
        if (t.id !== id) return t;
        const alreadyDoneToday = t.lastCompletedDate === today;
        const streak = alreadyDoneToday
          ? t.streak
          : t.lastCompletedDate === yesterday
          ? (t.streak ?? 0) + 1
          : 1;
        const totalCompletions = alreadyDoneToday
          ? t.totalCompletions ?? 0
          : (t.totalCompletions ?? 0) + 1;
        return { ...t, doneToday: true, lastCompletedDate: today, streak, totalCompletions };
      });
      update({ ...cur, tasks });
    },
    [update]
  );

  // Tick the countdown once per second while a task is running and not paused.
  useEffect(() => {
    if (activeTaskId === null || !running) return;
    const id = setInterval(() => {
      setRemaining((r) => (r <= 1 ? 0 : r - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [activeTaskId, running]);

  // When the countdown hits zero, complete the habit (chime + confetti) and
  // clear the active timer. Guarded by activeTaskId so it fires exactly once.
  useEffect(() => {
    if (activeTaskId !== null && remaining === 0) {
      const finishedId = activeTaskId;
      setActiveTaskId(null);
      playChime();
      completeTask(finishedId);
      setCelebrate(true);
    }
  }, [remaining, activeTaskId, completeTask]);

  const startTask = useCallback((task: Task) => {
    setActiveTaskId(task.id);
    setRemaining(FOCUS_SECONDS);
    setRunning(true);
  }, []);

  const togglePause = useCallback(() => setRunning((r) => !r), []);

  // Re-show the popup whenever the timer starts or resumes (i.e. whenever it
  // transitions into "actively counting down").
  useEffect(() => {
    if (activeTaskId !== null && running) setShowTimerPopup(true);
  }, [activeTaskId, running]);

  const cancelTimer = useCallback(() => setActiveTaskId(null), []);

  const handleDelete = (task: Task) => {
    if (!data) return;
    if (task.id === activeTaskId) setActiveTaskId(null);
    update({ ...data, tasks: data.tasks.filter((t) => t.id !== task.id) });
  };

  const handleAdd = () => {
    if (!data) return;
    const title = newTitle.trim();
    if (!title) return;
    update({
      ...data,
      tasks: [
        ...data.tasks,
        { id: makeId(), title, doneToday: false, lastCompletedDate: null, streak: 0, totalCompletions: 0 },
      ],
    });
    setNewTitle('');
  };

  const handleBedtimeChange = (value: string) => {
    if (!data || !value) return;
    const [h, m] = value.split(':').map(Number);
    update({ ...data, bedtimeMinutes: h * 60 + m });
  };

  const today = data?.lastActiveDay ?? '';

  const dayStats: Record<string, DayStat> = useMemo(() => {
    if (!data) return {};
    const dateKeys = new Set([...recentDays(today, 30), ...Object.keys(data.history)]);
    return Object.fromEntries(Array.from(dateKeys, (k) => {
      const entries: DayEntry[] =
        k === today
          ? data.tasks.map((t) => ({ title: t.title, done: t.doneToday }))
          : data.history[k] ?? [];
      const total = entries.length;
      const doneCount = entries.filter((e) => e.done).length;
      const d = parseKey(k);
      return [k, {
        dateKey: k,
        weekday: WEEKDAYS[d.getDay()],
        dayNum: String(d.getDate()),
        total,
        doneCount,
        pct: total ? doneCount / total : 0,
        isToday: k === today,
      }];
    }));
  }, [data, today]);

  const days = useMemo(
    () => today ? recentDays(today, 30).map((key) => dayStats[key]) : [],
    [dayStats, today]
  );

  const detailEntries: DayEntry[] = useMemo(() => {
    if (!data || !selectedDay) return [];
    if (selectedDay === today)
      return data.tasks.map((t) => ({ title: t.title, done: t.doneToday }));
    return data.history[selectedDay] ?? [];
  }, [data, selectedDay, today]);

  if (!data) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  const tasks = data.tasks;
  const completedCount = tasks.filter((t) => t.doneToday).length;
  const viewingPast = !!selectedDay && selectedDay !== today;

  return (
    <main className="shell">
      <div className="titleRow">
        <div className="brand">
          <Image
            className="brandLogo"
            src="/brand/five-minute-focus-logo.png"
            alt=""
            width={48}
            height={48}
            priority
          />
          <h1 className="h1">
            5 Minutes <span className="brandCaption">A Day</span>
          </h1>
        </div>
        <button className="bedtimeBtn" onClick={() => setShowPicker((s) => !s)}>
          🌙 {formatBedtime(data.bedtimeMinutes)}
        </button>
      </div>

      {showPicker ? (
        <div className="pickerWrap">
          <span className="pickerLabel">Day resets at your bedtime:</span>
          <input
            className="timeInput"
            type="time"
            value={toTimeValue(data.bedtimeMinutes)}
            onChange={(e) => handleBedtimeChange(e.target.value)}
          />
        </div>
      ) : null}

      <CalendarStrip
        days={days}
        dayStats={dayStats}
        selectedDate={selectedDay ?? today}
        onSelectDay={setSelectedDay}
      />

      {viewingPast ? (
        <DayDetail
          label={dayLabel(selectedDay as string, today)}
          entries={detailEntries}
        />
      ) : null}

      <p className="sub">Pick one. Tap start. Just five minutes.</p>

      <div className="progressWrap">
        <div className="progressText">
          {completedCount} of {tasks.length} done today
        </div>
        <div className="progressBar">
          <div
            className="progressFill"
            style={{
              width: `${
                tasks.length ? (completedCount / tasks.length) * 100 : 0
              }%`,
            }}
          />
        </div>
      </div>

      {tasks.length === 0 ? (
        <p className="empty">No tasks yet — add a tiny 5-minute habit below.</p>
      ) : (
        tasks.map((item) => (
          <TaskRow
            key={item.id}
            task={item}
            active={item.id === activeTaskId}
            remaining={remaining}
            duration={FOCUS_SECONDS}
            running={running}
            onStart={startTask}
            onToggle={togglePause}
            onCancel={cancelTimer}
            onDelete={handleDelete}
          />
        ))
      )}

      <div className="addBox">
        <input
          className="addInput"
          placeholder="Add a 5-minute habit…"
          value={newTitle}
          maxLength={60}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAdd();
          }}
        />
        <button className="addBtn" aria-label="Add habit" onClick={handleAdd}>
          ＋
        </button>
      </div>

      {tasks.length >= SOFT_CAP ? (
        <p className="capHint">
          Tip: keeping it to ~5 habits makes it easier to actually show up.
        </p>
      ) : null}

      {activeTaskId !== null && showTimerPopup ? (
        <TimerPopup
          title={tasks.find((t) => t.id === activeTaskId)?.title ?? ''}
          remaining={remaining}
          duration={FOCUS_SECONDS}
          running={running}
          onToggle={togglePause}
          onCancel={cancelTimer}
          onClose={() => setShowTimerPopup(false)}
        />
      ) : null}

      <Celebration show={celebrate} onDone={() => setCelebrate(false)} />
    </main>
  );
}
