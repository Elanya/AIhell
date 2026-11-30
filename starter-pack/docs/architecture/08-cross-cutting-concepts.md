# 8. Cross-cutting Concepts

Concepts below are implemented in the code. Modules are described in the [Building Block View](05-building-block-view.md); requirements are in `../specs/001-player-roster.md` and `../specs/002-whatsapp-availability-import.md`.

## Domain Model

Not yet documented here beyond the persisted shapes below. Three aggregates exist:

- **Party list** (`parties.js`): `parties` (each with `id` and `name`; up to 10, `MAX_PARTIES`) and `activeId`, the open party. Party names are unique (case-insensitive), at most 50 characters. The last party cannot be deleted.
- **Roster** (`roster.js`), one per party: `players` with `id`, `name`, `role` essential/optional, `bribed` flag, `addedAt`; plus `allowedMissing`.
- **Availability state** (`availability.js`), one per party: `messages`, `statements`, `notes`, `seq`. Statements and notes reference players by player id.

`isEssential(player)` in `roster.js` is true when the role is essential **or** the player has bribed the DM with beer (`bribed`). The stored `role` is not changed by the bribe, so removing the bribe restores the earlier role. Code that needs "is this player essential" uses `isEssential`, not `role` directly (for example `availability-ui.js`).

## Security and Privacy

- No authentication, no server, no network calls. Chat text and everything extracted from it stay in the browser (NFR-002 in both specs).
- **HTML escaping:** pages are rendered with `innerHTML`, so all user-derived text (player names, chat text, senders, reasons, messages) is escaped before insertion. `main.js` has `escapeHtml`, `availability-ui.js` has its own `esc` (same character set: `& < > " '`). Two copies exist; there is no shared helper. This includes party names (party bar, heading, rename button label).

## Persistence

- Browser `localStorage`, JSON-serialised. Keys:

| Key | Owner | Content |
|---|---|---|
| `dnd-scheduler.parties` | `parties.js` | The party list and the open party (`activeId`) |
| `dnd-scheduler.roster.<partyId>` | `rosterKey(id)` in `roster.js` | That party's roster |
| `dnd-scheduler.availability.<partyId>` | `availabilityKey(id)` in `availability.js` | That party's availability state |

- `load*` and `save*` helpers take the storage object as a parameter, so the logic modules never touch `window`. `loadRoster`/`saveRoster` and `loadAvailability`/`saveAvailability` take an optional key (default: the old single key). `main.js` obtains storage via `getStorage()`, which substitutes a throwing stub when the browser blocks `localStorage`.
- **Validation on load (NFR-003):** `isValid` in each module checks structure and types (parties: 1 to 10 parties, string `id` and non-empty `name` of at most 50 characters, and `activeId` must refer to a listed party; roster: max 10 players, name length at most 50, role values, optional boolean `bribed`, integer `allowedMissing`; availability: array shapes, message state, statement status and coverage type, integer `seq`). Missing key gives an empty state silently; unreadable, unparsable or invalid data gives an empty state plus an error message. An invalid party list gives one new party, "The party", plus an error message; the other keys of the earlier parties stay in storage unreferenced.
- **Migration:** `loadParties` handles data saved before parties existed. If there is no usable party list, it creates "The party", copies the old `dnd-scheduler.roster` and `dnd-scheduler.availability` values to that party's keys and removes the old keys. Players saved without `bribed` load as not bribed. There is no general schema versioning.
- Saves return `true`/`false`. Deleting a party removes its two keys (`deletePartyData`).
- Two tabs share one store; the last save wins (spec 001 EC-5).
- Switching parties calls `resetUi()` in `availability-ui.js` (no typed or open state carries over) and `loadActive()` in `main.js` reloads that party's data.
- `main.js` re-syncs availability with the roster after each roster change (`reconcile`, then `rematch`) and saves both under the open party's keys.

## State Handling

Mutators in `roster.js` and `availability.js` return new state and do not mutate their input (availability uses `structuredClone`). Where nothing changes, `reconcile` and `rematch` return the same object, which `main.js` compares by identity to decide whether to save. `main.js` holds the current state (party list, open party's roster and availability) in module variables and re-renders the whole page after each change. Parties follow the same style: functions in `parties.js` return `{ parties, error? }` and never change their input.

## Error Handling and User Feedback

| Situation | Handling |
|---|---|
| Invalid user action (e.g. name too long) | Mutator returns `{ roster, error }`; shown as an error message, state unchanged |
| Storage unreadable or data invalid | Empty state plus error message at start-up |
| Save fails (storage full or blocked) | Save helper returns `false`; error says changes will be lost when the app is closed (spec 001 EC-4) |
| `allowedMissing` above the number of optional players | Non-blocking warning (`hasToleranceWarning`) |
| Unreadable or unmatched chat messages | Flagged with a reason rather than guessed; user resolves them in the availability section |

Feedback is shown in the page as `error`, `notice` or `warning` paragraphs (`role="status"` on the roster message area). Exceptions are caught locally with `try/catch`; there is no global error handler.

## Sender-name Matching

`matchSender` in `availability.js` links a chat sender to a roster player (spec 002 FR-003, EC-8). Names are lower-cased, punctuation is stripped and they are split into words. A single exact match wins unless other players are prefix-related and the sender is one word; with no exact match, a single prefix-related player ("Mira" and "Mira B") is accepted. An ambiguous or missing match gives `null` and the message is flagged, never guessed. `rematch` re-runs this after roster changes.

Note: this prefix rule does not satisfy the exact full-name matching required by the planned spec 003 FR-007 (`../specs/003-datumprikker-results-import.md`, not built). Reusing `matchSender` unchanged would be a risk; see [Risks](11-risks-and-technical-debt.md).

## Date, Time and Planning Window

- `dates.js` works with local-time days as `YYYY-MM-DD` strings (`toISO`, `fromISO`), not UTC. `isISODate` and `validDate` reject non-existent dates such as 31 February.
- Planning window: today up to 6 months ahead (`windowEnd`), with end-of-month clamping (31 Aug + 6 months gives end of February). Coverage is expanded only inside the window (`expandCoverage`).
- **Typed as dd-mm-yyyy, stored as yyyy-mm-dd.** `toDMY` and `parseDMY` convert between the two; `parseDMY` also accepts `/` or `.` as separator and returns null for invalid dates. The statement editor's text field for specific dates uses dd-mm-yyyy. Its From/To fields are native date pickers (`type="date"`), shown in the browser's locale.
- Dates without a year mean the next occurrence (`nextOccurrence`).
- Time blocks are fixed: day 13:00-17:00, night 19:00-23:00 (`BLOCK_TIMES`).
- Timestamps (`addedAt`, `effectiveAt`) are stored as ISO strings via `toISOString()`. `now`/`today` are passed in as parameters, which keeps the logic deterministic.

## Language Support

The UI text is English only. The availability reader (`reader.js`) understands availability statements in English and Dutch (for example Dutch month and weekday names). Dates are displayed with the `en-GB` locale.

## UI and Theme

- **System fonts only:** `style.css` uses a system serif stack (Palatino, Book Antiqua, Georgia, serif) via the `--serif` variable. No web font, no external request.
- **Light and dark** follow the browser setting through `@media (prefers-color-scheme: dark)` (parchment light theme, candlelit dark theme). There is no manual switch. The dark theme has not been viewed visually.
- **Whole-page re-render:** the page is rebuilt with `innerHTML` after every change (see State Handling), so UI state that must survive (open forms, feedback) is kept in module variables.
- **Confirm dialogs:** destructive actions ask first with `window.confirm`: deleting a party, removing a player, and deleting a statement.

## Logging and Monitoring

None. No logging, metrics or telemetry exist.

## Configuration

None. There are no environment-specific settings; limits (`MAX_PLAYERS`, `MAX_NAME_LENGTH`, `MAX_PARTIES`) and the planning window are constants in code.

## Testing

No automated tests, test runner or linter exist. Logic was checked with throwaway Node scripts, and UI flows (parties, beer checkbox, days-of-the-week editor, note actions) were driven through headless Chrome via the DevTools protocol; none of these scripts are committed. Dark mode, timing targets (NFR-001) and the reading-accuracy target are unverified.

## Build and Deployment

`npm run dev`, `npm run build` (output in `dist/`) and `npm run preview` with Vite as the only dev dependency. No CI/CD, hosting or deployment is configured in the repository.
