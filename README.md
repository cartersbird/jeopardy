# Jeopardy! Studio

A zero-backend, broadcast-quality online Jeopardy web application built with Vite, React, and TypeScript—ready to host for free on **GitHub Pages**.

## Key Features

- **Classic TV Jeopardy Look & Feel:** Royal blue (`#060CE9`) & gold (`#FFCC00`) 16:9 board with crisp borders, responsive container-query typography, recessed used tiles, and classic podium scoreboards.
- **Dual-Window Host + Projector Sync (Zero Backend):**
  - Run **Single Screen** mode for quick one-monitor games, or switch to **Host Controller** and click **Launch Projector** (`?mode=projector`).
  - Drag the clean **Projector** window to an external monitor/projector or share just that window on Zoom/Teams/Meet.
  - The **Host Controller** always shows the correct response, soundboard, team controls, and board overview, while the **Projector** never reveals answers until you click **Reveal Answer**.
  - Syncs instantaneously via the browser's `BroadcastChannel` API with a `localStorage` fallback.
- **2 Rounds + Optional Final/Daily Doubles:**
  - Full **Round 1: Jeopardy! (\$200–\$1000)** and **Round 2: Double Jeopardy! (\$400–\$2000)** support.
  - Optional (off-by-default) **Daily Double** toggles per clue and **Final Jeopardy** toggle in the Board Editor.
- **Rich Media Inside Clues:**
  - Attach images (drag-and-drop upload with automatic canvas compression, or `https://` URLs), quote/excerpt blocks, audio files, or YouTube embeds (`youtube-nocookie.com`).
- **Built-In Web Audio Sound Effects:**
  - Synthesized in-browser (no external MP3 files required): board fill chime, clue select, correct ding, wrong buzzer, final-5s timer ticks, time's-up cadence, and Daily Double fanfare—with mute, volume slider, and Host vs. Projector audio routing.
- **Visual Board Editor + JSON & CSV Import/Export:**
  - Preloaded with a 2-round demo board (*Old Testament Doctrinal Mastery*) including embedded SVG visual clues.
  - Create, duplicate, edit (3–6 categories × 3–5 rows), export/import self-contained `.json`, or bulk-draft boards in Excel/Google Sheets using the downloadable `.csv` template.

---

## Host Keyboard Shortcuts

When playing in **Single Screen** or **Host Controller** mode (outside text inputs):

| Key | Action |
| :--- | :--- |
| `Space` | Reveal / hide answer on active clue |
| `Esc` | Close active clue and mark it answered |
| `T` | Start / pause countdown timer |
| `1` – `6` | Award active clue value to Team 1–6 |
| `Shift + 1` – `6` | Deduct active clue value from Team 1–6 |
| `Z` | Undo last score change |
| `M` | Mute / unmute sound effects |

---

## CSV Import Format

Download the starter template directly inside the app via **CSV Template**, or format a UTF-8 `.csv` with these columns:

```csv
round,category,row,value,clue,answer,quote,mediaType,mediaUrl,dailyDouble
1,COSMIC WONDERS,1,200,Known as the Red Planet...,What is Mars?,,none,,false
```

- `round`: `1`, `2`, or `final`
- `mediaType`: `none`, `image`, `audio`, or `youtube`
- `dailyDouble`: `true` or `false`

---

## Local Development

```bash
npm install
npm run dev      # Start local dev server
npm test         # Run unit tests (Vitest)
npm run build    # Typecheck & build production bundle into ./dist
npm run preview  # Preview production build locally
```

---

## Publishing to GitHub Pages

This repository includes `.github/workflows/deploy.yml` configured for automatic deployment on push to `main`:

1. Create a new GitHub repository (e.g., `jeopardy`) on your GitHub account.
2. Push your local commits:
   ```bash
   git branch -M main
   git remote add origin git@github.com:<your-username>/jeopardy.git
   git push -u origin main
   ```
3. In your GitHub repository go to **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
4. After the workflow completes, your game will be live at `https://<your-username>.github.io/jeopardy/`.
   *(Optional: You can attach a free `.live`, `.app`, `.dev`, or `.me` custom domain via your GitHub Student Developer Pack perks.)*
