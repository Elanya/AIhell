# 9. Architecture Decisions

Decisions below are evidenced by the code, the specs or the repo-root `CLAUDE.md`. Where the reason is not written down anywhere it says "Rationale not recorded". No separate ADR files exist yet (no `adr/` or `decisions/` directory); the ADRs are kept in this file.

## Decision Log

| ID      | Decision                                                        | Status   | Date |
| ------- | --------------------------------------------------------------- | -------- | ---- |
| ADR-001 | Device-only for the DM app: no server, no network calls, no third-party services | Accepted (amended by ADR-012) | 2026-11-30 (recorded) |
| ADR-002 | Browser `localStorage` as the only persistence, one roster, one availability and one poll key per party | Accepted | 2026-11-30 (recorded) |
| ADR-003 | Vanilla JavaScript with Vite, no framework, no TypeScript       | Accepted | 2026-11-30 (recorded) |
| ADR-004 | Rule-based (heuristic) reader for availability statements       | Accepted | 2026-11-30 (recorded) |
| ADR-005 | Pure state functions plus full-page re-render                   | Accepted | 2026-11-30 (recorded) |
| ADR-006 | Issue tracker and wiki on GitHub, not Atlassian                 | Accepted | 2026-11-30 (recorded) |
| ADR-007 | Parties as separate storage namespaces, with migration of the old keys | Accepted | 2026-11-30 (recorded) |
| ADR-008 | Datumprikker integration by copy-paste both ways, no API or calendar | Superseded by ADR-012 | 2026-11-30 |
| ADR-009 | Beer bribe stored as its own `bribed` flag, not as a role change | Accepted | 2026-11-30 (recorded) |
| ADR-010 | System fonts only, no web font                                  | Accepted | 2026-11-30 (recorded) |
| ADR-011 | Exact full-name matching for poll participants | Accepted (implemented in `poll.js`) | 2026-11-30 (recorded) |
| ADR-012 | Own date poll: poll in a link, reply codes via WhatsApp, no server, standalone voting page on GitHub Pages | Accepted | 2026-11-30 |
| ADR-013 | Resolution as a derived view, stored nowhere: poll vote beats chat availability; chat-only suggestions treat "nobody ruled it out" as workable | Accepted (implemented in `resolution.js`) | 2026-11-30 |
| ADR-014 | Native `<details>` sections with the folded state remembered in `localStorage` | Accepted | 2026-11-30 |

Dates are when the decision was written down here, not when it was taken (not recorded). Statuses reflect the code, except ADR-008 (never built, superseded) (the hosting part of ADR-012 is live). The specs themselves are Draft.

## ADR-001: Device-only processing

- **Status:** Accepted. Amended by ADR-012: the voting page is served from a public static host, but still no server code and no runtime network calls.
- **Context:** The app handles a roster of players and pasted WhatsApp chat text. Specs 001 (NFR-002) and 002 (NFR-002, constraint 9.2) require that this data stays on the DM's device.
- **Decision:** No backend, no network calls, no outside services. The pasted chat is the only input.
- **Consequences:** No accounts, sync or sharing between devices. The DM app itself makes no network calls; the static hosting of the voting page is described in ADR-012. Reading must be done locally (see ADR-004). See [System Scope and Context](03-system-scope-and-context.md) and [Deployment View](07-deployment-view.md).

## ADR-002: Browser localStorage for persistence

- **Status:** Accepted.
- **Context:** Data must survive reloads and stay on the device (ADR-001). The DM can keep several parties (ADR-007).
- **Decision:** `dnd-scheduler.parties` (`src/parties.js`) holds the list of parties and which is open. Each party has its own roster key, `dnd-scheduler.roster.<partyId>` (`rosterKey` in `src/roster.js`), availability key, `dnd-scheduler.availability.<partyId>` (`availabilityKey` in `src/availability.js`) and poll key, `dnd-scheduler.poll.<partyId>` (`pollKey` in `src/poll.js`). `loadRoster`/`saveRoster` and `loadAvailability`/`saveAvailability` take an optional storage key. Loaded data is validated; unreadable, invalid or blocked storage gives an empty state plus a message, and a failed save shows a warning (spec 001 NFR-003).
- **Consequences:** Data is per browser and per device. Deleting a party removes its keys, including the poll (`deletePartyData`). Two open tabs share one store and the last save wins (spec 001 EC-5). Why localStorage over alternatives: rationale not recorded.

## ADR-003: Vanilla JavaScript and Vite

- **Status:** Accepted.
- **Context:** The repo is a Vite vanilla scaffold (`package.json`: Vite `^8.4.0` as the only dev dependency, ES modules).
- **Decision:** No UI framework, no TypeScript, no linter, no test runner. `vite.config.js` only sets `base: './'` and builds two pages (`index.html`, `poll.html`). `src/main.js` renders via `innerHTML`.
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

- **Status:** Superseded by ADR-012 (2026-11-30). Never built; no code exists. Spec 003 is "Superseded by spec 004".
- **Context:** The date was to be agreed through Datumprikker.nl, keeping the app free of a backend and of data leaving the device (ADR-001). Copying the Datumprikker results page loses the yes/maybe/no icons, so only the Excel export carried readable votes (spec 003, 1.1).
- **Decision (original):** Copy-paste both ways, no Datumprikker API and no calendar integration: poll text copied into Datumprikker, results pasted back from the Excel export, then an announcement copied to WhatsApp.
- **Why superseded:** Decided on 2026-11-30. The vote icons do not survive copying, and the DM chose to build the app's own poll instead. Further reasoning: rationale not recorded.
- **Consequences:** Datumprikker is no longer used by the app. Its exact full-name matching rule lives on in ADR-011. See [System Scope and Context](03-system-scope-and-context.md).

## ADR-011: Exact full-name matching for poll participants

- **Status:** Accepted. Implemented as `matchName` in `src/poll.js`.
- **Context:** Spec 003 FR-007 and FR-010 (now superseded; the rule was carried into the date poll, spec 004) require that a participant matches a roster player only on an exact full-name match, and that no match or several matches are flagged, never guessed ("Anniek" and "Anniek van der Helm" are different players).
- **Decision:** `matchName` compares names after normalising (trim, collapse spaces, case-insensitive, NFC). Zero or several matches flag the reply for the DM; nothing is guessed.
- **Consequences:** `matchSender` in `src/availability.js` (WhatsApp senders, spec 002 EC-8) still accepts prefix matches. The two matchers differ deliberately: the poll does not use `matchSender`. Why exact matching was chosen beyond the Anniek case: rationale not recorded.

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

## ADR-012: Own date poll in a link, reply codes via WhatsApp

- **Status:** Accepted for the code (spec 004, implemented as a first version). Hosting is live: `.github/workflows/deploy.yml` deploys to GitHub Pages, which the repo owner switched on on 2026-11-30.
- **Context:** Supersedes ADR-008 (decided 2026-11-30). Players must be able to vote without an account and without a server (ADR-001). See [`../specs/004-date-poll.md`](../specs/004-date-poll.md).
- **Decision:**
  - The poll lives in a link: `encodePoll`/`pollLink` in `src/poll.js` put the options (base64url JSON) in the URL hash, which is never sent to a server.
  - Players open the link on a second standalone page, `poll.html` (entry `src/poll-page.js`), enter a name, answer yes/maybe/no on every option and get a reply code (`DND1.<poll id>.<payload>`) to send to the DM via WhatsApp. The page has no roster, no storage and no network.
  - The DM pastes codes (or a whole chat) into the app; `importReplies` matches names with ADR-011. The poll and replies are stored per party under `dnd-scheduler.poll.<partyId>` (ADR-002).
  - Hosting: static files only. `deploy.yml` builds with Node 22 and deploys `dist/` to GitHub Pages on every push to `main` (and manually). Intended address `https://elanya.github.io/AIhell/` (voting page `poll.html`). `vite.config.js` sets `base: './'` so the build works from a subpath.
- **Consequences:**
  - No server or database; the DM app still makes no network calls.
  - Reply codes are not signed: the name is self-declared, so anyone with the link can send a code under another player's name. Mitigation is only the DM's review and corrections.
  - The poll id is a hash of the options, so changing options drops replies of the old poll.
  - The flow was checked with throwaway Node scripts for `poll.js` only; the voting page was not clicked through end to end in a browser.
  - Why a link plus codes rather than other options: rationale not recorded. See [Deployment View](07-deployment-view.md) and [Runtime View](06-runtime-view.md).

## ADR-013: Resolution as a derived view; poll vote over chat; chat-only suggestions

- **Status:** Accepted. Implemented in `src/resolution.js` (pure) and `src/resolution-ui.js`. Covered by spec 004 as story 006 (FR-001, FR-002, FR-016 to FR-019, SC-001, SC-009); see [`../specs/004-date-poll.md`](../specs/004-date-poll.md).
- **Context:** The DM needs to see which dates work, combining WhatsApp availability (spec 002) and poll votes (ADR-012). The DM's earlier idea of ranking dates from imported availability was dropped in favour of picking dates directly; the resolution checks those dates and also suggests others (spec 004, US-006).
- **Decision:**
  - The resolution is computed on every render from the roster, the availability and the poll, and is not stored anywhere (no storage key of its own; see ADR-002 and ADR-005). Exports include `answerFor`, `resolve` and `suggest`.
  - Per option and player the answer is the poll vote if the player voted; otherwise the WhatsApp availability winner for that date and block (available is yes, tentative is maybe, unavailable is no); otherwise unknown. A yes-versus-no disagreement between poll and chat is flagged as a conflict, and the poll vote wins.
  - A date and block is playable when every essential player (`isEssential`, ADR-009) is yes and the yes count reaches `minimumRequired(roster)`; possible when not playable, no essential player said no and it would be playable if every maybe and unknown became yes; otherwise blocked, with reasons.
  - `suggest` proposes dates that are not in the poll, from tomorrow to the end of the 6-month window, day and night, from the chat availability only: no essential player said no and enough players have not said no. Sorted playable first, then fewest no, most yes, fewest unknown, earliest; limited to 10. Reason for treating "nobody ruled it out" as workable: chat messages are mostly "can't do" messages, so positive statements are rare. Why the poll vote wins over chat: rationale not recorded.
- **Consequences:**
  - Nothing to migrate or keep in sync; the view always reflects current data.
  - Quiet dates (nobody said anything) can fill the suggestion list as "possible" when nobody has posted positive messages.
  - The chat reader attributes a "can't" only to the sender, so "Joe can't, Thorin neither" counts only Joe.
  - "Add to poll" changes the poll id (ADR-012) and removes existing replies, so the UI confirms first when replies exist.
  - Checked with throwaway Node scripts (about 17 checks, not committed) and headless-browser screenshots; not clicked through in a real browser.
  - Alternatives considered: rationale not recorded. See [Building Block View](05-building-block-view.md).

## ADR-014: Native details elements, fold state kept in localStorage

- **Status:** Accepted. Implemented in `src/main.js`.
- **Context:** The page has five sections (Players, Session size, WhatsApp availability, Date poll, Resolution) and is fully re-rendered after every change (ADR-005), which would reset any open/closed state held only in the DOM.
- **Decision:** Each section is a native `<details class="fold">` with a `data-fold` key. The open/closed state is stored in `dnd-scheduler.folds` (device-wide, not per party; a missing entry means open) and re-applied on each render. "Collapse all" and "Expand all" buttons set all sections. The section modules (`availability-ui.js`, `poll-ui.js`) no longer emit their own `<h2>`. The user asked for collapsible sections that remember their state; why native `<details>` over a scripted accordion: rationale not recorded.
- **Consequences:** No toggle script is needed for opening and closing; only the state sync. One more storage key beyond ADR-002's per-party keys, and it is shared by all parties. Dark mode of the folded sections was not checked.
