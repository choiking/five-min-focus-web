'use client';

import { useEffect, useMemo } from 'react';

const COLORS = ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#FF9F45', '#C780FA'];
const PIECES = 28;

/**
 * A lightweight, dependency-free confetti burst built on CSS animation.
 * Renders for ~1.6s when `show` is true, then calls onDone.
 */
export default function Celebration({
  show,
  onDone,
}: {
  show: boolean;
  onDone?: () => void;
}) {
  // Build the pieces once. Pseudo-random spread based on index (deterministic
  // so server and client markup match).
  const pieces = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, i) => ({
        key: i,
        left: (Math.sin(i * 12.9898) * 0.5 + 0.5) * 100,
        color: COLORS[i % COLORS.length],
        delay: (i % 6) * 60,
        size: 8 + (i % 4) * 3,
        drift: Math.cos(i * 4.123) * 80,
      })),
    []
  );

  useEffect(() => {
    if (!show) return;
    const id = setTimeout(() => onDone && onDone(), 1700);
    return () => clearTimeout(id);
  }, [show, onDone]);

  if (!show) return null;

  return (
    <div className="confettiLayer">
      {pieces.map((p) => (
        <div
          key={p.key}
          className="confettiPiece"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            background: p.color,
            animationDelay: `${p.delay}ms`,
            ['--drift' as string]: `${p.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
