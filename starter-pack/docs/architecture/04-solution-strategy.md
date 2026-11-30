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
| Several parties (max 10), each in its own storage namespace | The DM can run more than one group. Each party has its own name, roster, allowed-missing number and availability, so parties cannot leak into each other and one can be deleted cleanly (spec 001 US-015, FR-015 to FR-021). |
| Migrate pre-party data into a first party on load | Data saved before parties existed is moved into a party named "The party" and the old keys are removed, so existing users lose nothing. |
| Datumprikker.nl by copy-paste both ways (planned, not built) | The DM copies prepared poll text into Datumprikker and pastes the poll results back. No API, no backend, nothing leaves the device, which keeps the privacy goal intact. Spec [003](../specs/003-datumprikker-results-import.md) (Draft) covers the results import: cells copied from the Datumprikker Excel export (a plain copy of the results page loses the vote icons and is not supported), exact full-name matching, one poll per party. Stories 006-008 (prepare the poll) are deferred; 013-014 are not specced. |
| Sender matching in `availability.js` (`matchSender`) also accepts a prefix match | Helps with short chat names ("Mira" for "Mira B"). Spec 003 FR-007 needs exact full-name matching, so the planned import cannot reuse `matchSender` as is (see [Risks](11-risks-and-technical-debt.md)). |

## Top-level Decomposition

Pure logic is separated from rendering and storage wiring. Logic modules take and return plain data, so they can be checked without a browser. Details in the [Building Block View](05-building-block-view.md).

| Layer | Modules in `src/` |
| ----- | ----------------- |
| Pure domain logic | `roster.js`, `dates.js`, `chat.js`, `reader.js`, `availability.js` |
| Party management and storage migration | `parties.js` (list of parties, which is open, create, rename, delete, load/save, migration) |
| UI | `main.js` (entry, page render, party bar and heading), `availability-ui.js` (availability section) |
| Styling | `style.css` (parchment light theme, candlelit dark theme, system fonts only) |

Dependencies point one way: `main.js` uses all other modules; `availability-ui.js` uses `availability.js`, `dates.js` and `roster.js` (for `isEssential`); `parties.js` uses `roster.js` and `availability.js` (for their storage keys); `availability.js` combines `chat.js`, `dates.js` and `reader.js`; `reader.js` uses `dates.js`. `roster.js`, `dates.js` and `chat.js` import nothing.

## Approaches to Achieve Quality Goals

| Quality Goal | Approach |
| ------------ | -------- |
| Privacy (priority 1; NFR-002, both specs) | No network calls, server or third-party service. Reading is done by local rules in `reader.js`. The planned Datumprikker step is copy-paste only, so no data is sent by the app. The theme uses system fonts, so no font request is made. |
| Reliability / no silent loss (priority 2; roster NFR-003, import NFR-003) | Saved data is validated on load; invalid or unreadable data gives an empty state plus a message, and a failed save shows a warning. A message the reader cannot understand is flagged, not dropped. |
| Performance (roster NFR-001, import NFR-001) | Small data volumes, so a full re-render per change is enough. Volume is capped (10 players; 2,000 pasted messages, NFR-004 in each spec). |
| Correctability of the reading (priority 3) | Every extracted statement is shown with its original message. The DM can edit, delete or add statements, dismiss an unresolved note or turn it into a statement (FR-023), and corrections are kept on re-paste (spec 002 FR-014 to FR-016, FR-020). |
| Predictable state | Mutators in `roster.js` and `availability.js` return new state and never mutate their input; `main.js` holds the state and re-renders the page after each change. |
| Testability | Logic is pure and DOM-free. No committed automated tests or test runner exist; the author checked logic and UI flows with uncommitted throwaway scripts. |

## Data Storage

Per-party layout in `localStorage`:

| Key | Content | Owner |
| --- | ------- | ----- |
| `dnd-scheduler.parties` | List of parties (id, name) and which one is open; max 10 | `parties.js` |
| `dnd-scheduler.roster.<partyId>` | Roster of that party (`rosterKey(id)`) | `roster.js` |
| `dnd-scheduler.availability.<partyId>` | Availability of that party (`availabilityKey(id)`) | `availability.js` |

`loadRoster/saveRoster` and `loadAvailability/saveAvailability` take an optional storage key; `main.js` wires load and save with the open party's keys. Switching parties calls `resetUi()` in `availability-ui.js` and reloads that party's data; deleting a party removes its two keys (`deletePartyData`).

Migration: if there is no usable `dnd-scheduler.parties` entry, `loadParties` creates one party, "The party", copies the old keys `dnd-scheduler.roster` and `dnd-scheduler.availability` into that party's keys and removes the old ones. An unreadable party list or blocked storage gives one empty party plus a message.

Two open tabs share the same storage, so the last save wins (spec 001 EC-5).

## Organizational Decisions

- Spec-driven workflow: stories in `docs/product/story-map.md`, one spec per feature in `docs/specs/`. Specs 001 and 002 are Draft and implemented (stories 001-005 and 015); spec 003 (Datumprikker results import, stories 009-012) is a Draft and not built; stories 006-008 are deferred and 013-014 are not specced.
- Issue tracker and wiki are on GitHub (see the repo-root `CLAUDE.md`); Atlassian is not used.
- No hosting or deployment is configured (see [Deployment View](07-deployment-view.md)).
