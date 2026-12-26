'use client';

import { Task } from '@/lib/types';

function format(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function TaskRow({
  task,
  active = false,
  remaining = 0,
  duration = 1,
  running = true,
  onStart,
  onToggle,
  onCancel,
  onDelete,
}: {
  task: Task;
  /** True when this task's timer is currently running inline. */
  active?: boolean;
  remaining?: number;
  duration?: number;
  running?: boolean;
  onStart: (task: Task) => void;
  onToggle?: () => void;
  onCancel?: () => void;
  onDelete: (task: Task) => void;
}) {
  const pct = active
    ? Math.min(100, Math.round((1 - remaining / duration) * 100))
    : 0;

  return (
    <div
      className={`taskRow${task.doneToday ? ' taskRowDone' : ''}${
        active ? ' taskRowActive' : ''
      }`}
    >
      <div className={`check${task.doneToday ? ' checkDone' : ''}`}>
        {task.doneToday ? <span className="checkMark">✓</span> : null}
      </div>

      <div className="taskTitleCol">
        <div className={`taskTitle${task.doneToday ? ' taskTitleDone' : ''}`}>
          {task.title}
        </div>

        {active ? (
          <div className="taskProgress">
            <div className="taskProgressBar">
              <div
                className="taskProgressFill"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="taskProgressMeta">
              {format(remaining)}
              {running ? '' : ' · paused'}
            </span>
          </div>
        ) : task.streak > 0 || task.totalCompletions > 0 ? (
          <div className="statsRow">
            {task.streak > 0 ? (
              <span className="streak">
                🔥 {task.streak} day{task.streak === 1 ? '' : 's'}
              </span>
            ) : null}
            {task.totalCompletions > 0 ? (
              <span className="total">
                ✅ {task.totalCompletions} time{task.totalCompletions === 1 ? '' : 's'}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {active ? (
        <div className="taskTimerBtns">
          <button className="pauseBtn" onClick={onToggle}>
            {running ? 'Pause' : 'Resume'}
          </button>
          <button className="cancelBtn" onClick={onCancel}>
            Cancel
          </button>
        </div>
      ) : task.doneToday ? (
        <span className="donePill">Done</span>
      ) : (
        <button className="startBtn" onClick={() => onStart(task)}>
          Start 5 min
        </button>
      )}

      {/* No deleting a running timer, and no deleting a completed habit —
          done is done. */}
      {active || task.doneToday ? null : (
        <button
          className="deleteBtn"
          aria-label="Delete habit"
          onClick={() => onDelete(task)}
        >
          ✕
        </button>
      )}
    </div>
  );
}
