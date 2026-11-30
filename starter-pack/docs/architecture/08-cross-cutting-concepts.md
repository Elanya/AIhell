# 8. Cross-cutting Concepts

Concepts below are implemented in the code. Modules are described in the [Building Block View](05-building-block-view.md); requirements are in `../specs/001-player-roster.md`, `../specs/002-whatsapp-availability-import.md` and `../specs/004-date-poll.md`.

## Domain Model

Not yet documented here beyond the persisted shapes below. Four aggregates exist:

- **Party list** (`parties.js`): `parties` (each with `id` and `name`; up to 10, `MAX_PARTIES`) and `activeId`, the open party. Party names are unique (case-insensitive), at most 50 characters. The last party cannot be deleted.
- **Roster** (`roster.js`), one per party: `players` with `id`, `name`, `role` essential/optional, `bribed` flag, `addedAt`; plus `allowedMissing`.
- **Availability state** (`availability.js`), one per party: `messages`, `statements`, `notes`, `seq`. Statements and notes reference players by player id.
- **Date poll** (`poll.js`), one per party: `options` (date plus day/night block, at most 30), `replies` and `seq`. A reply has `name`, `answers` (yes/maybe/no per option, or empty), `sentAt`, `player` (player id or null), `state` (matched, flagged, dismissed) and `origin` (read, corrected, manual). The poll id is an FNV-1a hash of the options, so changing the options makes a new poll and drops the replies of the old one.

`isEssential(player)` in `roster.js` is true when the role is essential **or** the player has bribed the DM with beer (`bribed`). The stored `role` is not changed by the bribe, so removing the bribe restores the earlier role. Code that needs "is this player essential" uses `isEssential`, not `role` directly (for example `availability-ui.js`).

## Security and Privacy

- No authentication, no server, no network calls at runtime. Chat text and everything extracted from it stay in the browser (NFR-002 in the specs).
- **The poll link carries the poll in the URL hash** (`#<base64url JSON>`, `encodePoll`/`pollLink`). A hash is not sent to a server, and `poll-page.js` decodes it locally. The voting page has no roster, no storage and no network access; it only produces a reply code.
- **Reply codes** have the form `DND1.<8-hex poll id>.<base64url JSON>` (name, answers, ISO time). The players send them through WhatsApp; the DM pastes them into the app. A code is **not signed**: the name is self-declared, so anyone with the link can send a code under another player's name. This is a known, accepted risk, mitigated only by the DM's review and corrections (see [Risks](11-risks-and-technical-debt.md)). Codes of other polls are ignored on import.
- **HTML escaping:** pages are rendered with `innerHTML`, so all user-derived text (player names, chat text, senders, reasons, messages, names in reply codes) is escaped before insertion. The escaper (same character set: `& < > " '`) is defined separately in `main.js` (`escapeHtml`), `availability-ui.js`, `poll-ui.js`, `poll-page.js` and `resolution-ui.js` (each `esc`). Five copies exist; there is no shared helper. This includes party names.

## Persistence

- Browser `localStorage`, JSON-serialised. Keys:

| Key | Owner | Content |
|---|---|---|
| `dnd-scheduler.parties` | `parties.js` | The party list and the open party (`activeId`) |
| `dnd-scheduler.roster.<partyId>` | `rosterKey(id)` in `roster.js` | That party's roster |
| `dnd-scheduler.availability.<partyId>` | `availabilityKey(id)` in `availability.js` | That party's availability state |
| `dnd-scheduler.poll.<partyId>` | `pollKey(id)` in `poll.js` | That party's date poll (options, replies, `seq`) |
| `dnd-scheduler.folds` | `FOLD_KEY` in `main.js` | Which page sections are folded (device-wide, not per party; a missing entry means open) |

- `load*` and `save*` helpers take the storage object as a parameter, so the logic modules never touch `window`. `loadRoster`/`saveRoster`, `loadAvailability`/`saveAvailability` and `loadPoll`/`savePoll` take a key. `main.js` obtains storage via `getStorage()`, which substitutes a throwing stub when the browser blocks `localStorage`. The voting page (`poll-page.js`) does not use storage.
- **Validation on load (NFR-003):** `isValid` in each module checks structure and types (parties: 1 to 10 parties, string `id` and non-empty `name` of at most 50 characters, and `activeId` must refer to a listed party; roster: max 10 players, name length at most 50, role values, optional boolean `bribed`, integer `allowedMissing`; availability: array shapes, message state, statement status and coverage type, integer `seq`; poll: at most 30 options with valid ISO dates and blocks, replies with string fields, answers empty or yes/maybe/no, a known `state` and `origin`, integer `seq`). Missing key gives an empty state silently; unreadable, unparsable or invalid data gives an empty state plus an error message. An invalid party list gives one new party, "The party", plus an error message; the other keys of the earlier parties stay in storage unreferenced.
- **Link and code validation:** `decodePoll` returns null for a damaged link (wrong version, no or more than 30 options, invalid date or block). `decodeReply` returns null for a code with a bad payload; on import, a code whose answer count does not match the poll's options counts as invalid.
- **Migration:** `loadParties` handles data saved before parties existed. If there is no usable party list, it creates "The party", copies the old `dnd-scheduler.roster` and `dnd-scheduler.availability` values to that party's keys and removes the old keys. Players saved without `bribed` load as not bribed. There is no general schema versioning (only the link and codes carry a version marker, `v: 1` and `DND1`).
- Saves return `true`/`false`. Deleting a party removes its roster, availability and poll keys (`deletePartyData`).
- Two tabs share one store; the last save wins (spec 001 EC-5).
- Switching parties calls `resetUi()` in `availability-ui.js` (no typed or open state carries over) and `loadActive()` in `main.js` reloads that party's data, including its poll.
- `main.js` re-syncs availability and the poll with the roster after each roster change (`reconcile` and `rematch` for availability, `syncPoll` for the poll) and saves them under the open party's keys.

## State Handling

Mutators in `roster.js`, `availability.js` and `poll.js` return new state and do not mutate their input (availability and poll use clones). Where nothing changes, `reconcile`, `rematch` and `syncPoll` return the same object, which `main.js` compares by identity to decide whether to save. `main.js` holds the current state (party list, open party's roster, availability and poll) in module variables and re-renders the whole page after each change. Parties follow the same style: functions in `parties.js` return `{ parties, error? }` and never change their input; poll mutators return `{ state, error? }`.

## Resolution Rules

`resolution.js` (pure, no DOM; see [Building Block View](05-building-block-view.md) and spec 004 story 006) combines the poll, the WhatsApp availability and the roster rules. It stores nothing: it is recomputed on every render.

- **Answer precedence** per option and player (`answerFor`): the poll vote if the player voted; otherwise the WhatsApp availability winner for that date and block (available is yes, tentative is maybe, unavailable is no); otherwise unknown. A yes-versus-no disagreement between poll and chat is flagged as a conflict; the poll vote wins.
- **Status of a date and block:**

| Status | Rule |
|---|---|
| Playable | Every essential player (`isEssential`: essential role or beer bribe) says yes, and the number of yes is at least `minimumRequired(roster)` (roster size minus allowed-missing) |
| Possible | Not playable, no essential player said no, and it would be playable if every maybe and unknown became yes |
| Blocked | Otherwise, with reasons |

- **Roster rules are reused, not copied:** essential status and the minimum come from `roster.js`, so a bribe or a changed tolerance changes the resolution at once.
- `resolve` ranks the poll's own options (playable, possible, blocked). `suggest` proposes up to 10 dates not in the poll, from tomorrow to the end of the planning window, day and night, from the WhatsApp availability only (no essential player said no and enough players have not said no, because chat messages are mostly "can't" messages). `canAddToPoll` checks the 30-option limit.
- Known behaviours: quiet dates (nobody said anything) can appear as "possible" suggestions when nobody posted positive messages; the chat reader attributes a "can't" only to the sender, so "Joe can't, Thorin neither" counts only Joe. "Add to poll" changes the poll id, so it asks for confirmation when replies exist (see [Risks](11-risks-and-technical-debt.md)).

## Error Handling and User Feedback

| Situation | Handling |
|---|---|
| Invalid user action (e.g. name too long, more than 30 poll options) | Mutator returns the unchanged state plus `error`; shown as an error message |
| Storage unreadable or data invalid | Empty state plus error message at start-up |
| Save fails (storage full or blocked) | Save helper returns `false`; error says changes will be lost when the app is closed (spec 001 EC-4) |
| `allowedMissing` above the number of optional players | Non-blocking warning (`hasToleranceWarning`) |
| Unreadable or unmatched chat messages | Flagged with a reason rather than guessed; user resolves them in the availability section |
| Reply name matches no player or several | Reply is flagged; the DM assigns it to a player or dismisses it |
| Pasted text has no reply codes, or a code is invalid, from another poll, or already read | `importReplies` returns an error or a summary with counts (added, ignored, invalid, skipped, flagged) |
| A newer code replaces DM corrections or hand-set votes | Notice to the DM; an older code never replaces a newer reply |
| Damaged poll link | `decodePoll` returns null (handled by `poll-page.js`) |
| Clipboard blocked | Voting page falls back to selecting the code and telling the user to copy it |
| Changing poll dates when replies exist | `window.confirm` first, because the replies are removed |

Feedback is shown in the page as `error`, `notice` or `warning` paragraphs (`role="status"` on the roster message area). Exceptions are caught locally with `try/catch`; there is no global error handler.

## Name Matching

There are two matchers, and the difference is deliberate.

| | `matchSender` (`availability.js`) | `matchName` (`poll.js`) |
|---|---|---|
| Used for | WhatsApp chat senders (spec 002 FR-003, EC-8) | Names in poll reply codes (spec 004) |
| Rule | Lower-cased, punctuation stripped, split into words. A single exact match wins unless other players are prefix-related and the sender is one word; with no exact match, a single prefix-related player ("Mira" and "Mira B") is accepted | **Exact full-name match only**, after normalising: trim, collapse spaces, case-insensitive, NFC |
| No or several matches | `null`, message flagged | `null`, reply flagged |

Why two: a reply code carries a name the player typed for a poll that records votes, so guessing is not acceptable. "Anniek" and "Anniek van der Helm" can be two different players, and a prefix match would mix their votes. Neither matcher guesses; unclear cases are flagged for the DM. `rematch` (availability) and `syncPoll` (poll) re-run matching after roster changes.

## Date, Time and Planning Window

- `dates.js` works with local-time days as `YYYY-MM-DD` strings (`toISO`, `fromISO`), not UTC. `isISODate` and `validDate` reject non-existent dates such as 31 February.
- Planning window: today up to 6 months ahead (`windowEnd`), with end-of-month clamping (31 Aug + 6 months gives end of February). Coverage is expanded only inside the window (`expandCoverage`). Poll options use the same window: a date from today to 6 months ahead.
- **Typed as dd-mm-yyyy, stored as yyyy-mm-dd.** `toDMY` and `parseDMY` convert between the two; `parseDMY` also accepts `/` or `.` as separator and returns null for invalid dates. The statement editor's text field for specific dates uses dd-mm-yyyy. Its From/To fields are native date pickers (`type="date"`), shown in the browser's locale.
- Dates without a year mean the next occurrence (`nextOccurrence`).
- Time blocks are fixed: day 13:00-17:00, night 19:00-23:00 (`BLOCK_TIMES`). Poll options use the same two blocks.
- Timestamps (`addedAt`, `effectiveAt`, and the `sentAt` of poll replies) are stored as ISO strings via `toISOString()`. `now`/`today` are passed in as parameters, which keeps the logic deterministic. Reply codes are compared by their ISO time to decide which is newer.

## Language Support

The UI text is English only, including the voting page. The availability reader (`reader.js`) understands availability statements in English and Dutch (for example Dutch month and weekday names). Dates are displayed with the `en-GB` locale.

## UI and Theme

- **System fonts only:** `style.css` uses a system serif stack (Palatino, Book Antiqua, Georgia, serif) via the `--serif` variable. No web font, no external request. The voting page uses the same stylesheet.
- **Light and dark** follow the browser setting through `@media (prefers-color-scheme: dark)` (parchment light theme, candlelit dark theme). There is no manual switch. The dark theme has not been viewed visually, and the poll section was not checked in dark mode.
- **Margin art** (`decor.js`): original inline-SVG art (wizard, d20 and d6, dragon, knight), mounted once by `main.js` into `.decor` side columns. It is shown only at widths of 1180px and up, is `aria-hidden` and has `pointer-events: none`. Its colours come from `--d-*` CSS variables with a dark-mode set, so it follows the theme. No external images.
- **Whole-page re-render:** the page is rebuilt with `innerHTML` after every change (see State Handling), so UI state that must survive (open forms, feedback) is kept in module variables.
- **Collapsible sections:** Players, Session size, WhatsApp availability, Date poll and Resolution are native `<details class="fold">` elements rendered by `main.js`. Because the whole page is rebuilt after every change, the open/closed state is kept in the `folds` module variable and persisted under `dnd-scheduler.folds` (see Persistence); each render sets `open` from it, and a `toggle` listener updates it. "Collapse all" and "Expand all" buttons set every section. The section modules no longer emit their own `<h2>`.
- **Confirm dialogs:** destructive actions ask first with `window.confirm`: deleting a party, removing a player, deleting a statement, and changing poll dates when replies exist.

## Logging and Monitoring

None. No logging, metrics or telemetry exist.

## Configuration

None at runtime. There are no environment-specific settings; limits (`MAX_PLAYERS`, `MAX_NAME_LENGTH`, `MAX_PARTIES`, poll `MAX_OPTIONS`) and the planning window are constants in code. Build settings are in `vite.config.js` (relative `base`, two pages).

## Testing

No automated tests, test runner or linter exist. Logic was checked with throwaway Node scripts (about 33 checks for `poll.js`, about 17 for `resolution.js`), the resolution was also checked with headless-browser screenshots, and UI flows of specs 001 and 002 (parties, beer checkbox, days-of-the-week editor, note actions) were driven through headless Chrome via the DevTools protocol; none of these scripts are committed. The voting flow and the resolution were not clicked through end to end in a real browser, and nobody has voted from a phone. Dark mode (including the poll, resolution and folded sections), timing targets (NFR-001) and the reading-accuracy target are unverified.

## Build and Deployment

`npm run dev`, `npm run build` (output in `dist/` with `index.html` and `poll.html`) and `npm run preview` with Vite as the only dev dependency. `.github/workflows/deploy.yml` builds with Node 22 and deploys `dist/` to GitHub Pages on each push to `main`. Status: live. GitHub Pages is switched on (Source: GitHub Actions) and the site is published at `https://elanya.github.io/AIhell/`. See [Deployment View](07-deployment-view.md).
