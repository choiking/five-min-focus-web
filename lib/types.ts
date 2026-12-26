export type Task = {
  id: string;
  title: string;
  doneToday: boolean;
  /** ISO date string (YYYY-MM-DD) of the day the task was last completed. */
  lastCompletedDate: string | null;
  /** Consecutive-day completion count. Breaks (resets to 0) after a full missed day. */
  streak: number;
  /** Lifetime completion count. Never resets. */
  totalCompletions: number;
};

/** A single habit's status snapshot for one finished day, used by the calendar. */
export type DayEntry = { title: string; done: boolean };

/** The full persisted app state. */
export type AppData = {
  /** The current (logical) day's habits. */
  tasks: Task[];
  /** Finished days: logical date key (YYYY-MM-DD) -> snapshot of that day's habits. */
  history: Record<string, DayEntry[]>;
  /** The day boundary, in minutes past midnight. Default 120 = 2:00 AM. */
  bedtimeMinutes: number;
  /** The logical day the state was last rolled over to. */
  lastActiveDay: string;
};

/** How long each focus session lasts, in seconds. 5 minutes. */
export const FOCUS_SECONDS = 5 * 60;

/** Default day boundary: 2:00 AM, so late-night habits still count for the day ending. */
export const DEFAULT_BEDTIME_MINUTES = 2 * 60;
