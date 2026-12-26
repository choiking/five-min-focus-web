'use client';

function format(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Centered panel shown while a timer is running, with the classic breathing
 * ring countdown. Reappears on every start/resume; the ✕ (or a click on the
 * backdrop) hides it until the next one — the timer keeps running inline.
 */
export default function TimerPopup({
  title,
  remaining,
  duration,
  running,
  onToggle,
  onCancel,
  onClose,
}: {
  title: string;
  remaining: number;
  duration: number;
  running: boolean;
  onToggle: () => void;
  onCancel: () => void;
  onClose: () => void;
}) {
  const pct = Math.min(100, Math.round((1 - remaining / duration) * 100));

  return (
    <div className="timerPopupBackdrop" onClick={onClose}>
      <div
        className="timerPopupCard"
        role="dialog"
        aria-label="Running timer"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="timerPopupClose"
          aria-label="Hide timer popup"
          onClick={onClose}
        >
          ✕
        </button>

        <div className="timerLabel">{running ? 'FOCUS' : 'PAUSED'}</div>
        <div className="timerTitle timerTitleCompact">{title}</div>

        <div className={`ring ringCompact${running ? '' : ' ringPaused'}`}>
          <div className="timerTime timerTimeCompact">{format(remaining)}</div>
          <div className="timerPercent">{pct}%</div>
        </div>

        <div className="timerButtons">
          <button className="timerBtn btnPrimary" onClick={onToggle}>
            {running ? 'Pause' : 'Resume'}
          </button>
          <button className="timerBtn btnGhost" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
