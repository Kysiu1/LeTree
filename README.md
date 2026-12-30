# LeTree — Learning Tree

**LeTree – Learning Tree** is an interactive, lightweight web app (PWA) for tracking study progress that turns your skills into a living, procedural twilight tree.

Every minute you study fuels a branch with light, helping you build consistent habits without punishing streaks, intrusive notifications, or ads.

## Key Features

* **1 Minute = 1 Spark:** Every study session adds immediate, visible energy to your chosen branch or sub-branch.
* **No Punishing Streaks (Dormancy Mode):** If a branch hasn't been studied for 14+ days, it never dies or loses progress—it gently enters a dormant state with a soft pulse as a calm reminder to review.
* **Custom Quests:** Create quests on any branch with optional time targets, priority levels (*Easy*, *Medium*, *Main*), custom rewards, and bonus Sparks upon completion.
* **Milestone Fruits & Rewards:** Each branch independently ripens fruits as it grows:
  * **Small Fruit** — every **10h** (600 Sparks)
  * **Gold Fruit** — every **20h** (1,200 Sparks)
  * **Epoch Fruit** — every **50h** (3,000 Sparks)
  * Includes a **Fruit Bank** where you can merge **3 Small Fruits -> 1 Gold Fruit** or unlock cosmetic biomes and soundscapes.
* **Built-in Focus Modes:** Pomodoro (`25/5 min`), Deep Work (`50/10 min`), open Stopwatch, and quick manual offline logging.
* **Time Rings (Journal):** Each session leaves a glowing node along the branch with your date, duration, and study notes, plus a *Next Step* card to reduce procrastination.
* **Synergy Bridges:** Link related branches (e.g., *Programming* <-> *Mathematics*) to visualize energy arcs between them.
* **4 Unlockable Biomes & Procedural Audio:** *Emerald Cosmos* (default), *Golden Autumn*, *Cosmic Violet*, and *Ocean Depth*, paired with procedural ambient soundscapes powered by the **Web Audio API**.
* **Privacy First:** Zero external servers, zero tracking, zero ads. All data is stored locally on your device via `localStorage` with full **JSON export/import** backup support.

## Development & Build

Requires **Node.js 20+**.

```bash
npm install
npm run dev        # Start local Vite dev server
npm run typecheck  # Strict TypeScript check
npm run build      # Typecheck + production build into dist/
npm run preview    # Preview production build locally
```

## Live Usage & Installation (Android / Desktop)

1. Push to `main` — GitHub Actions (`.github/workflows/deploy.yml`) automatically builds and deploys `dist/` to GitHub Pages.
2. Open the hosted GitHub Pages URL in your browser.
3. **On Android (Chrome):** Tap the menu **⋮** -> **Add to Home screen** / **Install app**.

## Tech Stack & Performance Architecture

* **UI:** React 19 + TypeScript + Vite (strict mode, code-split vendor chunk).
* **Graphics:** Decoupled offscreen-baked **HTML5 Canvas 2D** engine running outside React's render cycle (`src/engine/`):
  * Separate static offscreen caches for sky/mountains (rebuilt only on biome change) and tree/branches (rebuilt only on branch change).
  * `Map`-indexed geometry, sessions, fruits, and active quest counts for O(1) runtime lookups per frame.
  * Text-width caching inside the 2D AABB label collision solver.
  * Automatic `requestAnimationFrame` pause when the tab is hidden (`visibilitychange`) and camera convergence snapping.
* **State & Persistence:** Pure reducer (`src/state/domainReducer.ts`), debounced `localStorage` persistence with `pagehide`/`beforeunload` flush and JSON backup/restore.
* **Audio:** Procedural **Web Audio API** synthesizer (no external MP3 files).

## Repository Structure

```text
LeTree/
├── .github/workflows/deploy.yml   # GitHub Pages auto-deploy
├── public/
│   ├── favicon.svg                # App icon
│   └── manifest.webmanifest       # PWA manifest
├── src/
│   ├── main.tsx                   # Entry point
│   ├── App.tsx                    # Top-level composition
│   ├── types/                     # Domain TypeScript types
│   ├── config/                    # Constants, biomes, icons
│   ├── utils/                     # PRNG, formatting, math, branch metrics
│   ├── services/                  # localStorage, seed data, Web Audio engine
│   ├── engine/                    # Decoupled Canvas 2D renderer & caches
│   ├── state/                     # Actions, pure reducer, store hook
│   ├── hooks/                     # Focus timer & toast hooks
│   ├── components/
│   │   ├── common/                # Shared UI primitives
│   │   ├── scene/                 # Canvas viewport, controls, popover, focus overlay
│   │   ├── panel/                 # Right side panel & tabs
│   │   └── modals/                # Branch, offline, quest & summary modals
│   └── styles/                    # Modular CSS (tokens, base, layout, components, overlays)
├── index.html                     # Minimal Vite HTML shell
├── package.json
├── tsconfig.json
├── tsconfig.app.json
└── vite.config.ts
```

## License

See [License for LeTree](License%20for%20LeTree) for license details.
