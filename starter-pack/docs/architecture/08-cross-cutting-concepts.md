# 8. Cross-cutting Concepts

Concepts below are implemented in the code. Modules are described in the [Building Block View](05-building-block-view.md); requirements are in `../specs/001-player-roster.md` and `../specs/002-whatsapp-availability-import.md`.

## Domain Model

Not yet documented here beyond the persisted shapes below. Two aggregates exist: the **roster** (`players` with `id`, `name`, `role` essential/optional, `addedAt`; plus `allowedMissing`) in `roster.js`, and the **availability state** (`messages`, `statements`, `notes`, `seq`) in `availability.js`. Statements and notes reference players by player id.

## Security and Privacy

- No authentication, no server, no network calls. Chat text and everything extracted from it stay in the browser (NFR-002 in both specs).
- **HTML escaping:** pages are rendered with `innerHTML`, so all user-derived text (player names, chat text, senders, reasons, messages) is escaped before insertion. `main.js` has `escapeHtml`, `availability-ui.js` has its own `esc` (same character set: `& < > " '`). Two copies exist; there is no shared helper.

## Persistence

- Browser `localStorage`, JSON-serialised, one key per aggregate: `dnd-scheduler.roster` (`roster.js`) and `dnd-scheduler.availability` (`availability.js`).
- `load*` and `save*` helpers take the storage object as a parameter, so the logic modules never touch `window`. `main.js` obtains storage via `getStorage()`, which substitutes a throwing stub when the browser blocks `localStorage`.
- **Validation on load (NFR-003):** `isValid` in each module checks structure and types (roster: max 10 players, name length at most 50, role values, integer `allowedMissing`; availability: array shapes, message state, statement status and coverage type, integer `seq`). Missing key gives an empty state silently; unreadable, unparsable or invalid data gives an empty state plus an error message.
- Saves return `true`/`false`; no versioning or migration of stored data exists.
- Two tabs share one store; the last save wins (spec 001 EC-5).
- `main.js` re-syncs availability with the roster after each roster change (`reconcile`, then `rematch`) and saves both.

## State Handling

Mutators in `roster.js` and `availability.js` return new state and do not mutate their input (availability uses `structuredClone`). Where nothing changes, `reconcile` and `rematch` return the same object, which `main.js` compares by identity to decide whether to save. `main.js` holds the current state in module variables and re-renders the whole page after each change.

## Error Handling and User Feedback

| Situation | Handling |
|---|---|
| Invalid user action (e.g. name too long) | Mutator returns `{ roster, error }`; shown as an error message, state unchanged |
| Storage unreadable or data invalid | Empty state plus error message at start-up |
| Save fails (storage full or blocked) | Save helper returns `false`; error says changes will be lost when the app is closed (spec 001 EC-4) |
| `allowedMissing` above the number of optional players | Non-blocking warning (`hasToleranceWarning`) |
| Unreadable or unmatched chat messages | Flagged with a reason rather than guessed; user resolves them in the availability section |

Feedback is shown in the page as `error`, `notice` or `warning` paragraphs (`role="status"` on the roster message area). Exceptions are caught locally with `try/catch`; there is no global error handler.

## Date, Time and Planning Window

- `dates.js` works with local-time days as `YYYY-MM-DD` strings (`toISO`, `fromISO`), not UTC. `isISODate` and `validDate` reject non-existent dates such as 31 February.
- Planning window: today up to 6 months ahead (`windowEnd`), with end-of-month clamping (31 Aug + 6 months gives end of February). Coverage is expanded only inside the window (`expandCoverage`).
- Dates without a year mean the next occurrence (`nextOccurrence`).
- Time blocks are fixed: day 13:00-17:00, night 19:00-23:00 (`BLOCK_TIMES`).
- Timestamps (`addedAt`, `effectiveAt`) are stored as ISO strings via `toISOString()`. `now`/`today` are passed in as parameters, which keeps the logic deterministic.

## Language Support

The UI text is English only. The availability reader (`reader.js`) understands availability statements in English and Dutch (for example Dutch month and weekday names). Dates are displayed with the `en-GB` locale.

## Logging and Monitoring

None. No logging, metrics or telemetry exist.

## Configuration

None. There are no environment-specific settings; limits (`MAX_PLAYERS`, `MAX_NAME_LENGTH`) and the planning window are constants in code.

## Testing

No automated tests, test runner or linter exist. Logic was checked with throwaway Node scripts that are not committed; the UI has not been verified in a real browser by the author.

## Build and Deployment

`npm run dev`, `npm run build` (output in `dist/`) and `npm run preview` with Vite as the only dev dependency. No CI/CD, hosting or deployment is configured in the repository.
