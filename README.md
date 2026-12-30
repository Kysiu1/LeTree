# LeTree — Learning Tree

LeTree is a local-first study tracker that turns learning sessions into a living, procedural tree. Track progress by skill, set daily goals, and grow your tree as you study.

## Features

* **Study tracking:** Use Pomodoro (25/5), Deep Work (50/10), the stopwatch, or log study time manually. Each study minute adds a Spark to the selected branch.
* **Experience and tree ranks:** Earn 10 EXP per study hour, credited proportionally. The ten ranks have progressively higher thresholds: **0, 25, 60, 110, 180, 280, 410, 570, 770, and 1,000 EXP**. The highest rank is **Yggdrasil, the World Tree**.
* **Streaks:** Study or complete a quest to keep the streak active. Consecutive missed days cost 10, 20, 30… up to 50 EXP per day. A streak reduces the first missed-day penalty by 2.5 EXP per 7 days, up to 7.5 EXP; the minimum penalty is 2.5 EXP.
* **Daily goals and quests:** Set a daily goal by creating a quest or randomly selecting an active quest with a time target. Create branch-linked quests, track time-target progress, and complete quests for their configured rewards.
* **Floating HUD:** See today's study time, daily-goal progress, active quests, ambient audio, and streak around the tree. Study, quest, and audio panels remember their minimized state and collapse on smaller screens. Audio volume is adjustable from the compact player.
* **Knowledge tree:** Organize skills into branches and sub-branches, inspect study sessions and notes, and connect related branches with synergy links. Explore the tree at macro, meso, and micro zoom levels.
* **Focus sessions:** Start Pomodoro, Deep Work, or stopwatch sessions from the tree. Focus and break phases are timed separately; only study time is saved to the selected branch. Press **F** or use **Clean tree** to hide the floating panels.
* **Tree ranks and stats:** Open the rank list from the current rank, see locked and unlocked milestones, jump to your rank, and switch the study-time display between minutes and hours.
* **Milestones and rewards:** Branches grow toward Small, Gold, and Epoch Fruits at 10, 20, and 50 study hours. Claim fruits, combine three Small Fruits into a Gold Fruit, and unlock biomes, auras, and soundscapes in the Fruit Bank.
* **Ambient sound:** Listen to procedural soundscapes generated with the Web Audio API.
* **Personalization and backup:** Select Polish or English, add a profile photo, or use a custom background image with adjustable dimming, blur, and crop position. Background photos are stored in IndexedDB; accent colors can be sampled from the image. Export or import study data as JSON, or save the current tree canvas as PNG.
* **Privacy:** Study data and appearance preferences stay in browser storage (localStorage and IndexedDB). The app does not require an account or send study data to a server.

## Development

Requires **Node.js 20+**.

```bash
npm install
npm run dev        # Start the Vite development server
npm run typecheck  # Run the TypeScript check
npm run build      # Typecheck and create a production build in dist/
npm run preview    # Preview the production build locally
```

## Deployment and installation

The GitHub Actions workflow in `.github/workflows/deploy.yml` builds and deploys the app to GitHub Pages when changes are pushed to `main`. Open the deployed site in a browser to use it. On Android Chrome, use **⋮ → Add to Home screen** to install it.

## Technology

* React 19, TypeScript, and Vite
* Procedural Canvas 2D tree renderer
* Reducer-based application state with localStorage persistence and JSON backup/restore
* Web Audio API soundscapes

## Repository structure

```text
LeTree/
├── .github/workflows/  # GitHub Pages deployment
├── public/             # App icons and web manifest
├── src/
│   ├── components/     # HUD, navigation, scene, panels, and modals
│   ├── config/         # App constants and icons
│   ├── engine/         # Tree renderer and canvas scene
│   ├── hooks/          # Focus timer, appearance, and toast hooks
│   ├── i18n/           # Polish and English translations
│   ├── services/       # Persistence, appearance image storage, seed data, and audio
│   ├── state/          # Actions and domain reducer
│   ├── styles/         # App styles
│   ├── types/          # Domain types
│   └── utils/          # Formatting and tree calculations
├── index.html
└── package.json
```

## License

See [License for LeTree](License%20for%20LeTree) for license details.
