import { AppData, DayEntry, DEFAULT_BEDTIME_MINUTES, Task } from './types';

const STATE_KEY = 'five-min-focus/state/v2';

/** Format a Date as a stable YYYY-MM-DD string (local time). */
function dateToKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * The "logical day" a timestamp belongs to. Days roll over at `bedtimeMinutes`
 * (minutes past midnight): a time *before* the cutoff counts as the previous
 * calendar day. E.g. with a 2:00 AM cutoff, 1:00 AM Wed → Tuesday.
 */
export function logicalDateKey(
  now = new Date(),
  bedtimeMinutes = DEFAULT_BEDTIME_MINUTES
): string {
  const minutesOfDay = now.getHours() * 60 + now.getMinutes();
  const d = new Date(now);
  if (minutesOfDay < bedtimeMinutes) d.setDate(d.getDate() - 1);
  return dateToKey(d);
}

/** The YYYY-MM-DD key for the day before the given key. */
export function previousDateKey(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - 1);
  return dateToKey(date);
}

function nextDateKey(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + 1);
  return dateToKey(date);
}

/**
 * All date keys strictly between `fromKey` and `toKey` (exclusive both ends),
 * in chronological order. Used to mark skipped days as missed.
 */
export function daysBetween(fromKey: string, toKey: string): string[] {
  const out: string[] = [];
  let cursor = fromKey;
  // Guard against runaway loops (e.g. a year+ gap).
  for (let i = 0; i < 400; i++) {
    cursor = nextDateKey(cursor);
    if (cursor >= toKey) break;
    out.push(cursor);
  }
  return out;
}

/** The most recent `count` logical day keys, oldest first, ending at `todayKey`. */
export function recentDays(todayKey: string, count: number): string[] {
  const out: string[] = [todayKey];
  for (let i = 1; i < count; i++) out.unshift(previousDateKey(out[0]));
  return out;
}

const DEFAULT_TASKS: Task[] = [
  { id: 't1', title: 'Read 5 minutes', doneToday: false, lastCompletedDate: null, streak: 0, totalCompletions: 0 },
  { id: 't2', title: 'Stretch', doneToday: false, lastCompletedDate: null, streak: 0, totalCompletions: 0 },
  { id: 't3', title: 'Tidy your desk', doneToday: false, lastCompletedDate: null, streak: 0, totalCompletions: 0 },
];

export function defaultData(now = new Date()): AppData {
  return {
    tasks: DEFAULT_TASKS,
    history: {},
    bedtimeMinutes: DEFAULT_BEDTIME_MINUTES,
    lastActiveDay: logicalDateKey(now, DEFAULT_BEDTIME_MINUTES),
  };
}

/**
 * Fill in `totalCompletions` for tasks saved before the field existed, by
 * counting finished history days where a habit with the same title was done
 * (plus today, if already done). Runs before rollover so the current day
 * isn't double-counted.
 */
function backfillTotalCompletions(
  tasks: Task[],
  history: Record<string, DayEntry[]>
): Task[] {
  return tasks.map((t) => {
    if (typeof t.totalCompletions === 'number') return t;
    let total = t.doneToday ? 1 : 0;
    for (const entries of Object.values(history)) {
      if (entries.some((e) => e.title === t.title && e.done)) total += 1;
    }
    return { ...t, totalCompletions: total };
  });
}

/** Snapshot the current tasks as a finished-day history entry. */
function snapshot(tasks: Task[]): DayEntry[] {
  return tasks.map((t) => ({ title: t.title, done: t.doneToday }));
}

/**
 * Roll the state forward to the current logical day if needed: archive the
 * finished day into history, mark any fully-skipped days as missed, reset the
 * habits to their initial (not-done) state, and recompute streaks.
 * A no-op if we're still in the same logical day (or the clock moved backwards).
 */
export function rollOverIfNeeded(data: AppData, now = new Date()): AppData {
  const today = logicalDateKey(now, data.bedtimeMinutes);
  if (today <= data.lastActiveDay) return data;

  const history = { ...data.history };
  // Archive the day that just ended.
  history[data.lastActiveDay] = snapshot(data.tasks);
  // Any whole days skipped between then and now count as missed.
  for (const missed of daysBetween(data.lastActiveDay, today)) {
    history[missed] = data.tasks.map((t) => ({ title: t.title, done: false }));
  }

  const yesterday = previousDateKey(today);
  const tasks = data.tasks.map((t) => {
    const streakAlive =
      t.lastCompletedDate === today || t.lastCompletedDate === yesterday;
    return {
      ...t,
      doneToday: t.lastCompletedDate === today,
      streak: streakAlive ? t.streak ?? 0 : 0,
    };
  });

  return { ...data, tasks, history, lastActiveDay: today };
}

export function loadAppData(now = new Date()): AppData {
  if (typeof window === 'undefined') return defaultData(now);
  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      const history = parsed.history ?? {};
      const data: AppData = {
        tasks: Array.isArray(parsed.tasks)
          ? backfillTotalCompletions(parsed.tasks, history)
          : DEFAULT_TASKS,
        history,
        bedtimeMinutes: parsed.bedtimeMinutes ?? DEFAULT_BEDTIME_MINUTES,
        lastActiveDay:
          parsed.lastActiveDay ??
          logicalDateKey(now, parsed.bedtimeMinutes ?? DEFAULT_BEDTIME_MINUTES),
      };
      return rollOverIfNeeded(data, now);
    }
    return defaultData(now);
  } catch {
    return defaultData(now);
  }
}

export function saveAppData(data: AppData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(data));
  } catch {
    // Ignore write failures — the app still works for the current session.
  }
}
