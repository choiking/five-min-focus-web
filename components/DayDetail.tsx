'use client';

import { DayEntry } from '@/lib/types';

/**
 * Read-only summary of one day's habit completions, shown when a calendar day
 * is tapped.
 */
export default function DayDetail({
  label,
  entries,
}: {
  label: string;
  entries: DayEntry[];
}) {
  const doneCount = entries.filter((e) => e.done).length;
  return (
    <div className="detail">
      <div className="detailHeader">
        <span className="detailLabel">{label}</span>
        <span className="detailCount">
          {doneCount} of {entries.length} done
        </span>
      </div>
      {entries.length === 0 ? (
        <p className="detailEmpty">No habits tracked this day.</p>
      ) : (
        entries.map((e, i) => (
          <div key={i} className="detailRow">
            <span className={`detailMark ${e.done ? 'markDone' : 'markMiss'}`}>
              {e.done ? '✓' : '○'}
            </span>
            <span className={`detailTitle${e.done ? ' detailTitleDone' : ''}`}>
              {e.title}
            </span>
          </div>
        ))
      )}
    </div>
  );
}
