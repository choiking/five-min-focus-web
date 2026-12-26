'use client';

/**
 * Play a short, pleasant completion chime using the Web Audio API — no audio
 * files needed, and it works offline. A gentle three-note ascending arpeggio
 * (C5 → E5 → G5), each note a soft sine tone with a quick fade-out.
 *
 * Browsers only allow audio after a user gesture; since the timer is started by
 * a tap/click, the AudioContext is already unlocked by the time this fires.
 */
export function playChime(): void {
  if (typeof window === 'undefined') return;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    // Resume in case the context starts suspended (some browsers).
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    const noteLen = 0.18;

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const start = now + i * noteLen;
      const peak = 0.0001;
      // Quick attack, gentle exponential decay.
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(peak, start + noteLen + 0.25);

      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + noteLen + 0.3);
    });

    // Close the context shortly after the sound finishes to free resources.
    const total = notes.length * noteLen + 0.5;
    window.setTimeout(() => ctx.close().catch(() => {}), total * 1000 + 200);
  } catch {
    // Audio is a nice-to-have — never let it break completion.
  }
}
