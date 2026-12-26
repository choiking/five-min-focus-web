# 5-Minute Focus (Web)

A Next.js web port of the [5-Minute Focus](../five-min-focus) Expo/React Native habit app.

Pick one tiny habit, tap start, focus for five minutes. Build streaks, watch your week fill in.

## Features

- **5-minute focus timer** — full-screen countdown with pause/resume and a breathing ring.
- **Streaks** — consecutive-day completion counts per habit (🔥).
- **Bedtime-based day rollover** — the day resets at your chosen bedtime (default 2:00 AM), so late-night habits still count for the day that's ending.
- **Calendar strip** — the last 14 days as completion rings; tap any past day for a breakdown.
- **Confetti** on completion.
- **Local persistence** — everything is stored in `localStorage`; no account, no backend.

## Develop

```bash
npm install
npm run dev      # http://localhost:3000
```

## Build

```bash
npm run build
npm start
```

## Architecture

- `app/page.tsx` — main client component; all state + day-rollover orchestration.
- `lib/storage.ts` — logical-day math, rollover, and `localStorage` persistence (ported from the RN AsyncStorage layer).
- `lib/types.ts` — shared types and constants.
- `components/` — `Timer`, `Celebration`, `CalendarStrip`, `DayDetail`, `TaskRow`.

Visuals and logic are a faithful port of the React Native app; `StyleSheet` styles became CSS classes in `app/globals.css`.
