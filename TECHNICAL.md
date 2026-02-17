**ParseViz — Technical Architecture**

**Overview**
- Purpose: Single-page web app that visualizes top-down and bottom-up parsing internals (FIRST/FOLLOW, tables, LR item sets/DFA, parse trees) and simulates step-by-step parsing.
- Approach: Client-first architecture — implement core parsing algorithms in TypeScript so the app runs entirely in the browser (low latency, interactive). Optionally provide a lightweight back-end for heavy workloads, session storage, or multi-user sharing.

**Frontend**
- Framework: React + TypeScript (Vite build)
- UI state: local component state with a small global store (Zustand) for session/step state
- Visualizations: D3.js for DFA and parse-tree (SVG-based), CSS/SVG for tables and stack visuals
- Component layout:
  - `App` — global wiring, topbar
  - `GrammarEditor` — grammar input, load/save, example grammars
  - `FirstFollowPanel` — display FIRST/FOLLOW derivations
  - `LL1Panel` — build LL(1) table, simulate steps, highlight table lookups
  - `RDPanel` — recursive-descent simulation trace view
  - `LR0Panel`, `SLRPanel`, `CLRPanel`, `LALRPanel` — LR flows, canonical collections, ACTION/GOTO tables
  - `DFAViewer` — D3-driven force-directed or layered layout for LR states
  - `ParseTree` — animated parse-tree component (incremental node insertion)
  - `ComparisonPanel` — side-by-side metrics for each parser
- Styling: CSS variables + utility classes; support dark and high-contrast themes
- Accessibility: keyboard controls, ARIA roles for interactive tables and SVG regions, color-blind friendly palette

**Core Parsing Modules (client-side, TypeScript)**
- `parsers/grammar.ts` — grammar parser, augmentation, FIRST/FOLLOW with derivation trace
- `parsers/ll1.ts` — LL(1) table builder, conflict detection, simulator
- `parsers/rd.ts` — recursive-descent simulation (predictive behavior using LL(1) table)
- `parsers/lr0.ts` — item representation, closure, GOTO, canonical collection, LR(0) table builder
- `parsers/slr.ts` — SLR(1) builder (use FOLLOW sets to decide reduces)
- `parsers/lr1.ts` — LR(1) / CLR implementation (items with lookahead)
- `parsers/lalr.ts` — LALR(1) merging by kernel with lookahead propagation
- `parsers/simulator.ts` — generic shift-reduce simulator accepting ACTION/GOTO tables

Design notes:
- Represent items as lightweight immutable objects; stringify canonical forms for state equality checks.
- Compute canonical collections lazily and cache results for the same grammar; provide cancellation for long runs.
- Keep parser step traces as arrays of snapshots ({stack, input, action, stateId, highlightedCell}). Persist traces to JSON for export.

**Data flow & API**
- Primary mode: client-only — parsing algorithms run in the browser and return JSON traces.
- Optional backend API (FastAPI or Express) for:
  - Persisting examples and user sessions
  - Offloading heavy LR(1) generation for very large grammars
  - Serving precomputed example grammars
- Frontend ↔ backend endpoints (if used):
  - `POST /api/compute/firstfollow` — computes FIRST/FOLLOW
  - `POST /api/compute/ll1` — builds LL(1) table and returns conflicts
  - `POST /api/compute/lr/:variant` — builds canonical collections and tables
  - `POST /api/simulate` — run a simulation and return trace (optional)

**Visualization details**
- DFA Viewer: nodes represent item sets, edges labeled with symbols. Clicking a node shows items and outgoing transitions. Play mode highlights nodes and transitions as the parser advances.
- Parse Tree: incremental SVG tree — on reduce, animate node creation and re-parenting (fade+grow). Allow toggling animation speed or turning off animation.
- Tables: render ACTION/GOTO as scrollable HTML table. Highlight the active cell for each simulation step. Show conflict badges (SR/RR) with details.

**Testing & Quality**
- Unit tests: Jest + ts-jest for parser modules (FIRST/FOLLOW invariants, closure/goto properties, table generation correctness)
- Integration tests: Playwright or Cypress to run UI flows: load grammar, build tables, run simulation, export trace
- Linting & formatting: ESLint + Prettier + TypeScript rules
- Continuous Integration: GitHub Actions pipeline that runs lint, tests, and build on PRs

**Performance & Scalability**
- Typical course grammars (tens of productions) should run instantly in-browser. For larger grammars (hundreds of productions):
  - Use web workers to compute canonical LR(1) collections off the main thread
  - Provide progress indicators and cancellation
  - Optionally offload to server-side compute

**Deployment**
- Client-only app: host static site on Vercel, Netlify, or GitHub Pages
- With backend: containerize backend and deploy on Render/Fly/Heroku, host frontend as static site

**Dev workflow**
- Local: `npm install` → `npm run dev`
- Build: `npm run build`, preview with `npm run preview`
- Contributing: run `npm test` and `npm lint` locally; open PRs with descriptive titles and link demo GIFs

**Next priorities (implementation order)**
1. Complete SLR(1) table builder + simulator and integrate into LR UI
2. Implement DFA visualization (D3) and interactive state inspection
3. Implement CLR(1) and LALR(1) generators
4. Add parse-tree animation and step highlighting
5. Polish UI/UX, accessibility, keyboard shortcuts
6. Add tests & CI, produce final README and example grammar suite

**Notes**
- All parsing algorithm implementations should include deterministic unit tests using textbook grammars (arithmetic, ambiguous examples, dangling else) and small randomized checks where applicable.
- Keep the UI modular so further visualization components (e.g., timeline scrubber) can be added without invasive refactors.
