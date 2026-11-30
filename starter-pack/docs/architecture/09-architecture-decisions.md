# 9. Architecture Decisions

Decisions below are evidenced by the code, the specs or the repo-root `CLAUDE.md`. Where the reason is not written down anywhere it says "Rationale not recorded". No separate ADR files exist yet (no `adr/` or `decisions/` directory); the ADRs are kept in this file.

## Decision Log

| ID      | Decision                                                        | Status   | Date |
| ------- | --------------------------------------------------------------- | -------- | ---- |
| ADR-001 | Device-only: no server, no network calls, no third-party services | Accepted | 2026-11-30 (recorded) |
| ADR-002 | Browser `localStorage` as the only persistence                  | Accepted | 2026-11-30 (recorded) |
| ADR-003 | Vanilla JavaScript with Vite, no framework, no TypeScript       | Accepted | 2026-11-30 (recorded) |
| ADR-004 | Rule-based (heuristic) reader for availability statements       | Accepted | 2026-11-30 (recorded) |
| ADR-005 | Pure state functions plus full-page re-render                   | Accepted | 2026-11-30 (recorded) |
| ADR-006 | Issue tracker and wiki on GitHub, not Atlassian                 | Accepted | 2026-11-30 (recorded) |

Dates are when the decision was written down here, not when it was taken (not recorded). All statuses reflect that the code is implemented; the specs themselves are Draft.

## ADR-001: Device-only processing

- **Status:** Accepted.
- **Context:** The app handles a roster of players and pasted WhatsApp chat text. Specs 001 (NFR-002) and 002 (NFR-002, constraint 9.2) require that this data stays on the DM's device.
- **Decision:** No backend, no network calls, no outside services. The pasted chat is the only input.
- **Consequences:** No accounts, sync or sharing between devices. No hosting or deployment is configured. Reading must be done locally (see ADR-004). See [System Scope and Context](03-system-scope-and-context.md) and [Deployment View](07-deployment-view.md).

## ADR-002: Browser localStorage for persistence

- **Status:** Accepted.
- **Context:** Data must survive reloads and stay on the device (ADR-001).
- **Decision:** Two keys: `dnd-scheduler.roster` (`src/roster.js`) and `dnd-scheduler.availability` (`src/availability.js`). Loaded data is validated; unreadable, invalid or blocked storage gives an empty state plus a message, and a failed save shows a warning (spec 001 NFR-003).
- **Consequences:** Data is per browser and per device. Two open tabs share one store and the last save wins (spec 001 EC-5). Why localStorage over alternatives: rationale not recorded.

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
- **Consequences:** Atlassian is not used. Repo-root `CLAUDE.md` is partly stale (still describes `counter.js`, says `docs/product` and `docs/specs` do not exist).
