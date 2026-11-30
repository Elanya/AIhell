# 4. Solution Strategy

The app is a client-only, single-page tool for a Dungeon Master (DM): keep a player roster and import WhatsApp availability. It has no backend. Everything runs and is stored in the browser. The top quality goals are in [section 1](01-introduction-and-goals.md) (privacy, reliability, correctability); the drivers below come from the non-functional requirements (NFR) of the specs [001](../specs/001-player-roster.md) and [002](../specs/002-whatsapp-availability-import.md).

## Technology Decisions

| Decision | Rationale (driver) |
| -------- | ------------------ |
| Vanilla JavaScript (ES modules), no framework, no TypeScript | Small app, few moving parts; nothing to learn or upgrade beyond the browser platform. |
| Vite as the only dev dependency (`npm run dev`, `build`, `preview`) | Fast dev server and a static `dist/` build. No test runner, linter or `vite.config` file. |
| Rendering with `innerHTML` from `src/main.js` | Simple; the whole page is re-rendered after each change (see below). |
| Rule-based reader for availability text (English and Dutch), no AI service or network call | Privacy: chat text never leaves the device (NFR-002 in both specs). |
| Browser `localStorage` for persistence | No server needed; data stays on the DM's device (NFR-002). |

## Top-level Decomposition

Pure logic is separated from rendering and storage wiring. Logic modules take and return plain data, so they can be checked without a browser. Details in the [Building Block View](05-building-block-view.md).

| Layer | Modules in `src/` |
| ----- | ----------------- |
| Pure domain logic | `roster.js`, `dates.js`, `chat.js`, `reader.js`, `availability.js` |
| UI | `main.js` (entry, page render), `availability-ui.js` (availability section) |
| Styling | `style.css` (light and dark) |

Dependencies point one way: `main.js` and `availability-ui.js` use the logic modules; `availability.js` combines `chat.js`, `dates.js` and `reader.js`. `roster.js`, `dates.js` and `chat.js` import nothing.

## Approaches to Achieve Quality Goals

| Quality Goal | Approach |
| ------------ | -------- |
| Privacy (NFR-002, both specs) | No network calls, server or third-party service. Reading is done by local rules in `reader.js`. |
| Reliability (roster NFR-003, import NFR-003) | Saved data is validated on load; invalid or unreadable data gives an empty state plus a message, and a failed save shows a warning. A message the reader cannot understand is flagged, not dropped. |
| Performance (roster NFR-001, import NFR-001) | Small data volumes, so a full re-render per change is enough. Volume is capped (10 players; 2,000 pasted messages, NFR-004 in each spec). |
| Correctability (section 1, priority 3) | Every extracted statement is shown with its original message. The DM can edit, delete or add statements, and corrections are kept on re-paste (spec 002 FR-014 to FR-016, FR-020). |
| Predictable state | Mutators in `roster.js` and `availability.js` return new state and never mutate their input; `main.js` holds the state and re-renders the page after each change. |
| Testability | Logic is pure and DOM-free. No automated tests exist yet. |

## Data Storage

Two `localStorage` keys, `dnd-scheduler.roster` and `dnd-scheduler.availability`, each owned by its logic module (`STORAGE_KEY` in `roster.js` and `availability.js`). `main.js` wires load and save. Two open tabs share the same storage, so the last save wins (spec 001 EC-5).

## Organizational Decisions

- Spec-driven workflow: stories in `docs/product/story-map.md`, one spec per feature in `docs/specs/`. Specs 001 and 002 are Draft and implemented; stories 006-010 have no spec or code yet.
- Issue tracker and wiki are on GitHub (see the repo-root `CLAUDE.md`); Atlassian is not used.
- No hosting or deployment is configured (see [Deployment View](07-deployment-view.md)).
