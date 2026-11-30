# 2. Architecture Constraints

## Technical Constraints

| Constraint | Explanation |
| ---------- | ----------- |
| Vanilla JavaScript (ES modules), no framework | Repo scaffold choice (`package.json` has `"type": "module"`). `src/main.js` renders the page with `innerHTML`. |
| Vite `^8.4.0` is the only dependency (dev) | Provides dev server and build only. There is no `vite.config` file and no runtime dependency. |
| No TypeScript, linter or test runner | None are configured. Logic has so far been checked with throwaway scripts that are not committed. |
| No server, no network calls | The app is a static front end. Chat text and extracted data must stay on the device (NFR-002 in [spec 001](../specs/001-player-roster.md) and [spec 002](../specs/002-whatsapp-availability-import.md)). |
| System fonts only | `style.css` uses system serif fonts, no web font, no CDN, no `@import`. This keeps the "no network request" rule true for styling as well. |
| Datumprikker.nl is reached by copy-paste only | The planned poll flow prepares poll text for the DM to paste into Datumprikker.nl and reads results the DM pastes back. No API, no backend, nothing leaves the device. Only [spec 003](../specs/003-datumprikker-results-import.md) (results import, stories 009-012, Draft) exists, and it is not built. Stories 006-008 are deferred, 013-014 are not specced. |
| Datumprikker results come from the Excel export (planned) | Spec 003: the DM pastes cells copied from the Datumprikker Excel export. A plain copy of the results page loses the yes/maybe/no icons and is not supported. The accepted vote wordings are unverified because no real export sample exists yet. |
| Persistence only in browser `localStorage` | One key `dnd-scheduler.parties` (list of parties and the open party) plus, per party, `dnd-scheduler.roster.<id>` and `dnd-scheduler.availability.<id>` (`rosterKey`, `availabilityKey`). Data saved before parties existed is moved into the first party, "The party", and the old unsuffixed keys are removed (`loadParties` in `parties.js`). Storage can be blocked or hold bad data, so loading is validated and falls back to an empty state with a message (NFR-003 in both specs). |
| Data volume limits | At most 10 parties (`MAX_PARTIES` in `parties.js`, spec 001 FR-015 to FR-021); roster up to 10 players per party (`MAX_PLAYERS`, spec 001 NFR-004); a pasted chat up to 2,000 messages (`MAX_MESSAGES`, spec 002 NFR-004). |
| Chat input is pasted WhatsApp text only | No import by file, API or integration. |
| Availability reading is rule-based and limited to English and Dutch | Spec 002 FR-021 and out-of-scope list. Other languages become unresolved notes. No external or AI service is allowed by the privacy constraint. |
| Two tabs share one `localStorage` | The last save wins (spec 001 EC-5). Accepted, not prevented. |
| Hosting and deployment | Not yet decided. `npm run build` writes to `dist/`, no hosting or deployment is configured for the app. |

## Organizational Constraints

| Constraint | Explanation |
| ---------- | ----------- |
| Spec-driven workflow | Stories go in a numbered story map (`docs/product/story-map.md`), and one feature spec per `/spec` run goes in `docs/specs/`. Features are built from these specs. |
| Skills mirrored for Claude and GitHub Copilot | `starter-pack/.claude` and `starter-pack/.github` copies must be kept in sync (per repo-root `CLAUDE.md`, which has been refreshed to match the current repo). |
| Issue tracker on GitHub Issues | Repo `Elanya/AIhell` (accessed through the GitHub MCP server). Atlassian (Jira/Confluence) is registered in `.mcp.json` but not used, there is no Atlassian account. |
| Wiki is a GitHub Pages site | Separate repo `Elanya/elanya.github.io`, static HTML pages at the repo root. The built-in GitHub wiki is disabled. |
| Architecture docs follow arc42 | Sections 01-12 in `starter-pack/docs/architecture/`. Filled in as decisions are made, not in separate documents. |
| Specs are in Draft status | Specs 001 and 002 are implemented but not yet approved. Spec 003 (Datumprikker results import) is Draft and not built. Stories 006-008 are deferred and 013-014 have no spec. |
| Behaviour changes update spec and issue | Per `CLAUDE.md`, the matching spec and the GitHub issue are updated when behaviour changes. |
| Uncommitted work | At the last check, `CLAUDE.md`, the story map and the new spec 003 were modified or untracked. The app code and specs 001 and 002 were committed ("Add parties, beer bribe, fantasy theme and note actions; refresh specs and docs"). |

## Conventions

| Convention | Explanation |
| ---------- | ----------- |
| Commands from the repo root | `npm run dev`, `npm run build`, `npm run preview`. No test or lint script exists. |
| Pure state mutators | Functions in `roster.js` and `availability.js` return new state and never mutate their input. `main.js` re-renders the whole page after each change. |
| One module per concern | Pure rules (`roster.js`, `dates.js`, `chat.js`, `reader.js`, `availability.js`) are separate from rendering (`availability-ui.js`, `main.js`). See [Building Block View](05-building-block-view.md). |
| Storage keys prefixed `dnd-scheduler.` | `STORAGE_KEY` is exported from `roster.js`, `availability.js` and `parties.js`. Per-party keys append `.<partyId>`; `loadRoster`/`saveRoster` and `loadAvailability`/`saveAvailability` take an optional key. |
| Dates typed as dd-mm-yyyy, stored as yyyy-mm-dd | `toDMY` / `parseDMY` in `dates.js`. |
| Documentation in English | Specs, architecture docs and wiki pages. |
| Specs use numbered IDs | Stories, FR-, NFR-, SC- and EC- identifiers are referenced in docs and code comments. |
| Spec file names `NNN-name.md` | For example `001-player-roster.md`, linked relatively from arc42 sections. |
| Wiki page names lowercase-hyphenated | `<name>.html` in `Elanya/elanya.github.io`. |
| No secrets or personal data in docs | Tokens, emails and real chat data are not copied into documentation. |
