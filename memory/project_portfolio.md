---
name: project-portfolio
description: Portfolio website theme — switched from Alchemy/Fantasy to Terminal/Hacker (Matrix green) theme
metadata:
  type: project
---

Replaced the full alchemy-themed portfolio (dark purple, mystery chest, smoke transitions) with a Terminal/Hacker theme.

**Why:** User wanted something that impresses HR with a "wow factor" — terminal theme signals elite developer identity while remaining professional.

**How to apply:** When making future changes, respect the terminal aesthetic: JetBrains Mono font, #00FF41 green on #0A0A0A black, amber (#FFB700) for highlights, cyan for status. All sections are styled as terminal commands (`$ ls`, `$ cat`, `$ whoami`).

**New component map:**
- `MatrixRain.jsx` — canvas falling chars background (opacity 0.07)
- `TerminalCursor.jsx` — custom green ring + dot cursor
- `TerminalNav.jsx` — sticky nav with `[prathamesh@dev:~]$` logo
- `TerminalHero.jsx` — typewriter boot sequence with interactive terminal window
- `TerminalSkills.jsx` — `ls -la skills/` directory listing with animated progress bars
- `TerminalProjects.jsx` — projects displayed as JSON files with syntax highlighting
- `TerminalContact.jsx` — `contact --help` style with copy-to-clipboard

Old alchemy components (LandingPage, MysticalTree, PotionSkills, etc.) are untouched files — still present if revert needed.

**UPDATE (2026-06-23, latest): Concept switched to a 3D holographic space scene (three.js).**

User wanted "3D animation like planets / AI tech / Star Wars / 90s games" and picked the "Holographic Sci-Fi" direction. App.js now renders `SpaceScene.jsx` as the whole site.

- Stack added: `three` (0.184), `@react-three/fiber` (9.x), `@react-three/drei` (10.x) — React 19 compatible. Bundle is ~356kB gzip (three.js); acceptable for a 3D site.
- `SpaceScene.jsx` — R3F Canvas: central AI "core" = user's portrait (public/image.png) as a billboard hologram inside rotating wireframe icosahedron shells + Sparkles; 6 orbiting neon wireframe "planets" (about/skills/projects/contact/terminal/resume) with rings + faint orbit paths + Html labels; drei Stars starfield; synthwave infinite Grid floor; fog; OrbitControls (autoRotate, drag, zoom); scanline overlay. Clicking a planet opens `SectionPanel`; terminal planet opens FullscreenTerminal; resume downloads.
- `SectionPanel.jsx` — shared modal (about/skills/projects/contact content from terminalCommands exports).
- Build tip: harmless source-map warning from drei's @mediapipe/tasks-vision dep; silence with GENERATE_SOURCEMAP=false.
- `NeuralGraph.jsx` (previous SVG-graph concept) is kept as a file but NO LONGER rendered.

--- previous concept (now dormant) ---

**Neural-Net Graph (dormant) — was the WHOLE site before the 3D scene.**

User asked for a new GUI metaphor beyond "terminal". Chose "Neural net graph" + "Graph IS the whole site" (fullscreen, node clicks open content panels, no scrolling). Keeps the Matrix-green aesthetic.

**Why:** User iterates additively and wants max wow + AI/ML identity signal. The neural graph reads as "AI" visually.

**Current active architecture (App.js renders only these):**
- `NeuralGraph.jsx` — fullscreen animated SVG: center "PRATHAMESH" node + 6 satellites (about/skills/projects/contact/terminal/resume), spokes with traveling signal pulses, dashed ring edges, decorative twinkling background "neurons". Clicking about/skills/projects/contact opens a terminal-styled modal panel (content reused from terminalCommands.js exports SKILLS/PROJECTS/PROFILE). `~/terminal` node opens FullscreenTerminal; `~/resume` downloads PDF.
- `MatrixRain.jsx`, `TerminalCursor.jsx` — kept as backdrop/cursor.
- `FullscreenTerminal.jsx` — distraction-free shell, opened via the terminal node.
- `Shell.jsx` — reusable interactive terminal engine (used by FullscreenTerminal; also by TerminalHero which is no longer mounted). Commands live in `data/terminalCommands.js` (fastfetch w/ ASCII portrait from public/image.png, call/contact w/ phone, hire, theme, matrix, sl, portrait, etc.).

The scrolling terminal site (TerminalNav/TerminalHero/TerminalSkills/TerminalProjects/TerminalContact) is NO LONGER rendered but files are kept for revert.

Project "Poll Pandit — AI Calling Agent" (FastAPI · Vobiz · Gemini Live · Groq, Marathi farmer survey, 900 calls/day) is the top entry in PROJECTS; architecture PDF at public/poll_pandit_architecture.pdf.
