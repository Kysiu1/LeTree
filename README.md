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

## Live Usage & Installation (Android / Desktop)

1. Open the hosted GitHub Pages URL in your browser (e.g., `https://<your-username>.github.io/letree/`).

2. **On Android (Chrome):** Tap the menu **⋮** -> **Add to Home screen** / **Install app**.

3. **Locally:** You can also download `index.html` and open it directly in any modern browser—no build step or dependencies required.

## Tech Stack

* **Single-file architecture:** Pure HTML5, CSS3, and Vanilla JavaScript (`index.html`).

* **Graphics:** Layered offscreen-baked **HTML5 Canvas 2D** with deterministic PRNG (`Mulberry32`), smooth pan & pinch-to-zoom, bottom-locked camera bounds, and a 2D AABB label collision solver.

* **Audio:** Procedural **Web Audio API** synthesizer (no external MP3 files).

* **Storage:** `localStorage` with JSON backup/restore.

## Repository Structure

```
letree/
├── index.html   # Complete self-contained application
└── README.md    # Project documentation
```

## License

This project is open for personal use and customization.
