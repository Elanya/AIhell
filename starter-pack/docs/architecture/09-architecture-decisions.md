# 9. Architecture Decisions

Decisions below are evidenced by the code, the specs or the repo-root `CLAUDE.md`. Where the reason is not written down anywhere it says "Rationale not recorded". No separate ADR files exist yet (no `adr/` or `decisions/` directory); the ADRs are kept in this file.

## Decision Log

| ID      | Decision                                                        | Status   | Date |
| ------- | --------------------------------------------------------------- | -------- | ---- |
| ADR-001 | Device-only: no server, no network calls, no third-party services | Accepted | 2026-11-30 (recorded) |
| ADR-002 | Browser `localStorage` as the only persistence, one roster and one availability key per party | Accepted | 2026-11-30 (recorded) |
| ADR-003 | Vanilla JavaScript with Vite, no framework, no TypeScript       | Accepted | 2026-11-30 (recorded) |
| ADR-004 | Rule-based (heuristic) reader for availability statements       | Accepted | 2026-11-30 (recorded) |
| ADR-005 | Pure state functions plus full-page re-render                   | Accepted | 2026-11-30 (recorded) |
| ADR-006 | Issue tracker and wiki on GitHub, not Atlassian                 | Accepted | 2026-11-30 (recorded) |
| ADR-007 | Parties as separate storage namespaces, with migration of the old keys | Accepted | 2026-11-30 (recorded) |
| ADR-008 | Datumprikker integration by copy-paste both ways, no API or calendar | Accepted (decided; not built) | 2026-11-30 (recorded) |
| ADR-009 | Beer bribe stored as its own `bribed` flag, not as a role change | Accepted | 2026-11-30 (recorded) |
| ADR-010 | System fonts only, no web font                                  | Accepted | 2026-11-30 (recorded) |

Dates are when the decision was written down here, not when it was taken (not recorded). All statuses reflect that the code is implemented; the specs themselves are Draft.

## ADR-001: Device-only processing

- **Status:** Accepted.
- **Context:** The app handles a roster of players and pasted WhatsApp chat text. Specs 001 (NFR-002) and 002 (NFR-002, constraint 9.2) require that this data stays on the DM's device.
- **Decision:** No backend, no network calls, no outside services. The pasted chat is the only input.
- **Consequences:** No accounts, sync or sharing between devices. No hosting or deployment is configured. Reading must be done locally (see ADR-004). See [System Scope and Context](03-system-scope-and-context.md) and [Deployment View](07-deployment-view.md).

## ADR-002: Browser localStorage for persistence

- **Status:** Accepted.
- **Context:** Data must survive reloads and stay on the device (ADR-001). The DM can keep several parties (ADR-007).
- **Decision:** `dnd-scheduler.parties` (`src/parties.js`) holds the list of parties and which is open. Each party has its own roster key, `dnd-scheduler.roster.<partyId>` (`rosterKey` in `src/roster.js`), and availability key, `dnd-scheduler.availability.<partyId>` (`availabilityKey` in `src/availability.js`). `loadRoster`/`saveRoster` and `loadAvailability`/`saveAvailability` take an optional storage key. Loaded data is validated; unreadable, invalid or blocked storage gives an empty state plus a message, and a failed save shows a warning (spec 001 NFR-003).
- **Consequences:** Data is per browser and per device. Deleting a party removes its two keys (`deletePartyData`). Two open tabs share one store and the last save wins (spec 001 EC-5). Why localStorage over alternatives: rationale not recorded.

## ADR-003: Vanilla JavaScript and Vite

- **Status:** Accepted.
- **Context:** The repo is a Vite vanilla scaffold (`package.json`: Vite `^8.4.0` as the only dev dependency, ES modules).
- **Decision:** No UI framework, no TypeScript, no linter, no test runner, no `vite.config`. `src/main.js` renders via `innerHTML`.
- **Consequences:** Minimal dependencies and tooling. No automated tests exist. Rationale not recorded.

## ADR-004: Rule-based availability reader (English and Dutch)

- **Status:** Accepted.
- **Context:** Players' availability must be extracted from pasted chat text without sending it anywhere (ADR-001). Spec 002 FR-021 requires English and Dutch.
- **Decision:** `src/reader.js` is a rule-based reader; unreadable messages are flagged for the DM rather than dropped (spec 002 NFR-003). Other languages are out of scope (spec 002, constraint 9.2).
- **Consequences:** Heuristic accuracy. The 70% reading target (spec 002 SUC-002) is unmeasured until a sample chat is provided (spec 002, open question 1). Why rules rather than another approach: rationale not recorded beyond ADR-001.

## ADR-005: Pure state mutators and whole-page re-render

- **Status:** Accepted.
- **Context:** Roster and availability state are changed by user actions.
- **Decision:** Mutators in `roster.js` and `availability.js` return new state and never mutate their input; `main.js` re-renders the whole page after each change.
- **Consequences:** Logic modules are free of DOM and easy to check in isolation. Re-render cost is acceptable for the specified volumes (10 players, 2,000 messages). Rationale not recorded. See [Building Block View](05-building-block-view.md).

## ADR-006: GitHub for issue tracker and wiki

- **Status:** Accepted.
- **Context:** `.mcp.json` registers the Atlassian MCP server, but there is no Atlassian account.
- **Decision:** Issues live in GitHub Issues (`Elanya/AIhell`); the wiki is a GitHub Pages site in `Elanya/elanya.github.io`, because the built-in wiki is disabled and not writable by the GitHub MCP server (per `CLAUDE.md`).
- **Consequences:** Atlassian is not used. Repo-root `CLAUDE.md` has been refreshed to match the current repo.

## ADR-007: Parties as separate storage namespaces

- **Status:** Accepted.
- **Context:** A DM may run several groups (story 015, spec 001 US-015, FR-015 to FR-021). Their rosters and availability must not mix.
- **Decision:** Each party (up to 10, name up to 50 characters) gets its own roster and availability key, derived from a generated party id (ADR-002). `src/parties.js` owns the list and the open party. Switching parties calls `resetUi()` in `availability-ui.js` and reloads that party's data. Data saved before parties existed is moved into a first party, "The party", and the old keys `dnd-scheduler.roster` and `dnd-scheduler.availability` are removed (`loadParties`). The same path is used when the party list is missing or unreadable.
- **Consequences:** Reason recorded: keep the DM's different groups apart. The last party cannot be deleted. Migration runs only when no valid party list exists; if storage is blocked or full during migration, the party starts empty. Alternatives considered: rationale not recorded. See [Building Block View](05-building-block-view.md) and [Runtime View](06-runtime-view.md).

## ADR-008: Datumprikker by copy-paste both ways

- **Status:** Accepted as a decision; no spec and no code yet (stories 006-014).
- **Context:** The date is to be agreed through Datumprikker.nl. The app must keep working without a backend and without data leaving the device (ADR-001; privacy rule).
- **Decision:** No Datumprikker API and no calendar integration. The DM copies ready-made poll text from the app into Datumprikker (stories 006-008), pastes the copied results back (009-012), then picks the date and copies an announcement for WhatsApp (013-014).
- **Consequences:** No network calls and no accounts, so ADR-001 stays intact. The DM does the copying by hand. Reading pasted results will need a reader like the one in ADR-004; its format handling is Not yet decided. See [System Scope and Context](03-system-scope-and-context.md).

## ADR-009: Beer bribe as its own flag

- **Status:** Accepted.
- **Context:** A player who has bribed the DM with beer counts as essential (spec 001 FR-014, SC-015). Removing the bribe must restore the player's earlier setting.
- **Decision:** Players carry a separate `bribed` boolean next to `role`. `isEssential(player)` in `src/roster.js` is true when `role` is essential or `bribed` is true. The stored `role` is never overwritten; while bribed, the role checkbox is disabled in the UI. Data saved before the flag existed loads with `bribed` false.
- **Consequences:** The essential setting is kept, so unticking the bribe restores it. Callers must use `isEssential` rather than read `role` directly (`availability-ui.js` and the allowed-missing count do).

## ADR-010: System fonts only

- **Status:** Accepted.
- **Context:** The fantasy theme in `src/style.css` needs a serif look. ADR-001 forbids third-party services.
- **Decision:** A system serif stack (`Palatino Linotype`, Palatino, `Book Antiqua`, `URW Palladio L`, Georgia, serif). No `@font-face`, no web font, no font request (`index.html` links only the local favicon).
- **Consequences:** No network request for fonts; appearance varies by operating system. Reason beyond this: rationale not recorded.
