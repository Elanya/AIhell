# 4. Solution Strategy

The app is a client-only tool for a Dungeon Master (DM): keep a player roster, import WhatsApp availability and run a date poll. It has no backend. Everything runs and is stored in the browser. The top quality goals are in [section 1](01-introduction-and-goals.md) (privacy, reliability, correctability); the drivers below come from the non-functional requirements (NFR) of the specs [001](../specs/001-player-roster.md), [002](../specs/002-whatsapp-availability-import.md) and [004](../specs/004-date-poll.md).

## Technology Decisions

| Decision | Rationale (driver) |
| -------- | ------------------ |
| Vanilla JavaScript (ES modules), no framework, no TypeScript | Small app, few moving parts; nothing to learn or upgrade beyond the browser platform. |
| Vite as the only dev dependency (`npm run dev`, `build`, `preview`) | Fast dev server and a static `dist/` build. No test runner or linter. |
| Two-page build: `index.html` (DM app, `src/main.js`) and `poll.html` (voting page, `src/poll-page.js`), configured in `vite.config.js` with relative paths (`base: './'`) | Players need a page of their own that shows only the poll, with no roster and no storage. Relative paths let the static build work from any address, including a GitHub Pages subpath. |
| Rendering with `innerHTML`, full re-render after each change | Simple; data volumes are small (see below). |
| Rule-based reader for availability text (English and Dutch), no AI service or network call | Privacy: chat text never leaves the device (NFR-002 in specs 001 and 002). |
| Browser `localStorage` for persistence | No server needed; data stays on the DM's device (NFR-002). |
| Several parties (max 10), each in its own storage namespace | The DM can run more than one group. Each party has its own roster, availability and poll, so parties cannot leak into each other and one can be deleted cleanly (spec 001 US-015). |
| Migrate pre-party data into a first party on load | Data saved before parties existed is moved into a party named "The party" and the old keys are removed, so existing users lose nothing. |
| Poll in the link, replies as codes, no server | The DM's poll (options) is encoded in the URL hash of the voting page link, so it is never sent to a server. A player opens the link, fills in a name and yes/maybe/no per option, and gets a reply code (`DND1.<poll id>.<payload>`) to send back by WhatsApp. The DM pastes codes into the app. This gives players a way to answer without any backend and keeps the privacy goal. Spec [004](../specs/004-date-poll.md). |
| Exact full-name matching for poll replies (`matchName` in `poll.js`); zero or several matches are flagged, never guessed | Reliability and correctability: a reply must not land on the wrong player. Chat senders in `availability.js` (`matchSender`) still accept a prefix match (spec 002 EC-8, helps short chat names). The difference is deliberate: "Anniek" and "Anniek van der Helm" can be two different players. |
| Poll id derived from the options (FNV-1a hash); changing the options drops the old replies | A code can only count for the poll it was made for; codes of other polls are ignored on import. |
| Public static hosting for the voting page: GitHub Pages via `.github/workflows/deploy.yml` | Players need a reachable address. The page is static and holds no data. Live since 2026-11-30. See [Deployment View](07-deployment-view.md). |
| The resolution is a pure derived view: `resolution.js` computes it on every render from the roster, the WhatsApp availability and the poll, and stores nothing | A stored result could go stale after any correction, vote or roster change. Per poll option and player the answer is the poll vote, else the WhatsApp availability winner for that date and block (available = yes, tentative = maybe, unavailable = no), else unknown. A date and block is playable when every essential player (essential or beer-bribed) is a yes and enough players are yes (`minimumRequired`: roster size minus allowed-missing); possible when it would become playable if all maybe and unknown turned yes and no essential player said no; blocked otherwise. A yes-versus-no clash between poll and chat is flagged and the poll vote wins. `suggest` proposes dates not in the poll from the chat alone, because chat messages are mostly "can't do" messages. Spec [004](../specs/004-date-poll.md). |
| Page sections are native `<details class="fold">` elements; the open or closed state is kept in `localStorage` (`dnd-scheduler.folds`) | The page is re-rendered after every change, which would otherwise reopen folded sections. The state is device-wide, not per party, and a missing entry means open. "Collapse all" and "Expand all" buttons. No framework or script needed for folding itself. |
| Datumprikker.nl (copy-paste both ways, spec 003) considered and dropped on 2026-11-30 | Replaced by the app's own date poll. Spec [003](../specs/003-datumprikker-results-import.md) is superseded by 004 and was never built. |

## Top-level Decomposition

Pure logic is separated from rendering and storage wiring. Logic modules take and return plain data, so they can be checked without a browser. Details in the [Building Block View](05-building-block-view.md).

| Layer | Modules in `src/` |
| ----- | ----------------- |
| Pure domain logic | `roster.js`, `dates.js`, `chat.js`, `reader.js`, `availability.js`, `poll.js`, `resolution.js` |
| Party management and storage migration | `parties.js` (list of parties, which is open, create, rename, delete, load/save, migration) |
| UI, DM app | `main.js` (entry, page render, party bar and heading), `availability-ui.js`, `poll-ui.js`, `resolution-ui.js`, `decor.js` (margin art) |
| UI, voting page | `poll-page.js` (entry of `poll.html`) |
| Styling | `style.css` (parchment light theme, candlelit dark theme, system fonts only), shared by both pages |

Dependencies point one way: `main.js` uses all other DM-app modules; `availability-ui.js` uses `availability.js`, `dates.js` and `roster.js`; `poll-ui.js` uses `poll.js` and `dates.js`; `poll-page.js` uses only `poll.js` and `dates.js` (no roster, no storage); `parties.js` uses `roster.js`, `availability.js` and `poll.js` for their storage keys; `availability.js` combines `chat.js`, `dates.js` and `reader.js`; `poll.js` and `reader.js` use `dates.js`; `resolution.js` combines `availability.js` (`winners`), `roster.js`, `poll.js` and `dates.js`; `resolution-ui.js` uses `resolution.js`, `poll.js`, `poll-ui.js` (`optionLabel`) and `roster.js`. `roster.js`, `dates.js` and `chat.js` import nothing.

## Approaches to Achieve Quality Goals

| Quality Goal | Approach |
| ------------ | -------- |
| Privacy (priority 1; NFR-002) | No network calls, server or third-party service at runtime. Reading is done by local rules in `reader.js`. The poll travels in the URL hash and replies travel as codes through WhatsApp, so the app sends nothing itself. System fonts and inline SVG art, so no font or image request is made. |
| Reliability / no silent loss (priority 2) | Saved data is validated on load (including `loadPoll`); invalid or unreadable data gives an empty state plus a message, and a failed save shows a warning. A message the reader cannot understand is flagged, not dropped. A reply code that matches no player or several players is flagged for the DM, not guessed. |
| Performance | Small data volumes, so a full re-render per change is enough. Volume is capped (10 players; 2,000 pasted messages; 30 poll options). |
| Correctability (priority 3) | Every extracted statement is shown with its original message and can be edited, deleted or added; corrections are kept on re-paste (spec 002). Poll votes are editable per cell, flagged names can be assigned or dismissed, and a newer code replaces an older one (the DM is told if it replaces a correction). |
| Predictable state | Mutators in `roster.js`, `availability.js` and `poll.js` return new state and never mutate their input; `main.js` holds the state and re-renders after each change (`syncPoll` runs after roster changes). |
| Testability | Logic is pure and DOM-free. No committed automated tests or test runner exist; the logic of `poll.js` and `resolution.js` was checked with uncommitted throwaway Node scripts, and the resolution was screenshotted in a headless browser. Not clicked through in a real browser, dark mode of the poll, resolution and folded sections not checked, and nobody has voted end to end from a phone. |

Known limit: reply codes are not signed. The name in a code is self-declared, so anyone with the link can send a code under another player's name. Only the DM's review and corrections mitigate this (see [Risks](11-risks-and-technical-debt.md)).

## Data Storage

Per-party layout in `localStorage`:

| Key | Content | Owner |
| --- | ------- | ----- |
| `dnd-scheduler.parties` | List of parties (id, name) and which one is open; max 10 | `parties.js` |
| `dnd-scheduler.roster.<partyId>` | Roster of that party (`rosterKey(id)`) | `roster.js` |
| `dnd-scheduler.availability.<partyId>` | Availability of that party (`availabilityKey(id)`) | `availability.js` |
| `dnd-scheduler.poll.<partyId>` | Date poll of that party: options, replies (`pollKey(id)`); one poll per party | `poll.js` |
| `dnd-scheduler.folds` | Open or closed state of the page sections; device-wide, not per party | `main.js` |

The resolution has no key: it is recomputed, never saved.

The poll options also live in the poll link, and replies also live in the codes players send. The voting page itself stores nothing. `main.js` wires load and save with the open party's keys. Switching parties resets the UI state and reloads that party's data; deleting a party removes its keys, including the poll key (`deletePartyData`).

Migration: if there is no usable `dnd-scheduler.parties` entry, `loadParties` creates one party, "The party", copies the old keys `dnd-scheduler.roster` and `dnd-scheduler.availability` into that party's keys and removes the old ones. An unreadable party list or blocked storage gives one empty party plus a message.

Two open tabs share the same storage, so the last save wins (spec 001 EC-5).

## Organizational Decisions

- Spec-driven workflow: stories in `docs/product/story-map.md`, one spec per feature in `docs/specs/`. Specs 001 and 002 are implemented (stories 001-005 and 015); spec 004 (date poll and resolution, stories 006-012) is implemented as a first version. Spec 003 is superseded by 004. Stories 013-014 (pick and announce the date) are not specced.
- Issue tracker and wiki are on GitHub (see the repo-root `CLAUDE.md`); Atlassian is not used.
- Deployment is by GitHub Actions to GitHub Pages; GitHub Pages is switched on and the site is live (see [Deployment View](07-deployment-view.md)).
