# Livsdashboard

A personal life dashboard as one 3D room: a **globe** for memories and trips, a **character** standing on grass with a status sheet, and a **library** where every entry is a book. Built with Vite, React, TypeScript and react-three-fiber. The interface is in Swedish.

The clock in the example is fixed at 18 May 2027 (day 138), and **all data is made-up example data**, not an extract from real accounts.

## Features

- **Globe.** Overview of the year. Drag to spin it freely with inertia. Click a dot to open a memory, trip, quote or connection.
- **Character.** A mannequin on a grass platform with a level/XP sheet, health, money and discipline scores, and promises (daily, weekly or deadline) that can be kept or broken. Drop in your own GLB model to replace the mannequin (see `public/models/README.md`).
- **Library.** Insights, lessons, notes and quotes, each shown as a book on a shelf. Adding an entry adds a book.
- A synthesised lounge track (Web Audio, no audio files), a Sunday recap, and a follow-up voice ("Arin") that checks in when a promise breaks.
- The camera travels between the rooms without hard cuts. Keys: `1` `2` `3` switch room, `M` toggles music, `Esc` closes whatever is open.

## Stack

Vite, React 19, TypeScript, react-three-fiber and drei (three.js), Tailwind CSS 4, Zustand for state, d3-geo and `world-atlas` (Natural Earth, public domain) for the land dots on the globe, Vitest for the scoring logic, Oxlint.

## Run it

```bash
npm install
npm run dev        # http://127.0.0.1:4731
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on port 4731 |
| `npm run build` | Type-check and production build |
| `npm run preview` | Preview the build on the same port |
| `npm test` | Scoring logic and dates |
| `npm run lint` | Oxlint |

No API keys are needed. Anything you change (promises, notes, library, volume) is stored in your browser's `localStorage` under `livsdashboard-2027` and wins over the example data after the first change. You can reset it from the Sunday recap.

## Using your own data

The example lives in `src/data/example.ts`. Source adapters in `src/data/adapters.ts` (Todoist, Google Calendar, Notion, health) are prepared stubs that return `null` until you implement them. Each adapter returns a subset of the same data structure, and `composeLife` overlays it on the example. Bring your own keys when you write an adapter, and keep them out of the repository (`.env*` is git-ignored).

## How scoring works (draft)

Keeping an active promise gives its reward in promise points plus 15 XP and increments progress; breaking it costs the penalty (floor zero). Daily promises continue after a result, weekly and deadline promises become kept once their target is reached. Only one result per promise and day is possible. The level goes up when XP reaches the goal, and the goal grows by 500 per level. The formula is a draft and is covered by `src/state/scoring.test.ts`.

## How it was built with AI

This project was designed and built in a few sessions with AI coding agents, starting from two reference screenshots and a written brief: black, white and grey, frosted glass, large corners, Swedish copy and no dashes in the UI. The agent chose the stack, wrote the scene, state and UI code, and added unit tests for the scoring logic. The author reviewed the result visually and decided the design questions (scoring, what a globe dot means, which data source comes first).

## Credits and license

- Fonts: Geist and Geist Mono by Vercel, [SIL Open Font License 1.1](https://openfontlicense.org).
- Land data: [Natural Earth](https://www.naturalearthdata.com) via `world-atlas`, public domain.
- The lounge music is synthesised in the browser. No recorded or third-party music is used.

Licensed under the [MIT License](LICENSE).
