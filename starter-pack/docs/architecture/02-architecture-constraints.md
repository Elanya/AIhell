# 2. Architecture Constraints

## Technical Constraints

| Constraint | Explanation |
| ---------- | ----------- |
| Vanilla JavaScript (ES modules), no framework | Repo scaffold choice (`package.json` has `"type": "module"`). `src/main.js` renders the page with `innerHTML`. |
| Vite `^8.4.0` is the only dependency (dev) | Provides dev server and build only. There is no `vite.config` file and no runtime dependency. |
| No TypeScript, linter or test runner | None are configured. Logic has so far been checked with throwaway scripts that are not committed. |
| No server, no network calls | The app is a static front end. Chat text and extracted data must stay on the device (NFR-002 in [spec 001](../specs/001-player-roster.md) and [spec 002](../specs/002-whatsapp-availability-import.md)). |
| Persistence only in browser `localStorage` | Keys `dnd-scheduler.roster` and `dnd-scheduler.availability`. Storage can be blocked or hold bad data, so loading is validated and falls back to an empty state with a message (NFR-003 in both specs). |
| Data volume limits | Roster up to 10 players (spec 001 NFR-004); a pasted chat up to 2,000 messages (spec 002 NFR-004). |
| Chat input is pasted WhatsApp text only | No import by file, API or integration. |
| Availability reading is rule-based and limited to English and Dutch | Spec 002 FR-021 and out-of-scope list. Other languages become unresolved notes. No external or AI service is allowed by the privacy constraint. |
| Two tabs share one `localStorage` | The last save wins (spec 001 EC-5). Accepted, not prevented. |
| Hosting and deployment | Not yet decided. `npm run build` writes to `dist/`, nothing is configured beyond that. |

## Organizational Constraints

| Constraint | Explanation |
| ---------- | ----------- |
| Spec-driven workflow | Stories go in a numbered story map (`docs/product/story-map.md`), and one feature spec per `/spec` run goes in `docs/specs/`. Features are built from these specs. |
| Skills mirrored for Claude and GitHub Copilot | `starter-pack/.claude` and `starter-pack/.github` copies must be kept in sync (per repo-root `CLAUDE.md`). |
| Issue tracker on GitHub Issues | Repo `Elanya/AIhell`. Atlassian (Jira/Confluence) is configured in `.mcp.json` but not used. |
| Wiki is a GitHub Pages site | Separate repo `Elanya/elanya.github.io`, static HTML pages at the repo root. The built-in GitHub wiki is disabled. |
| Architecture docs follow arc42 | Sections 01-12 in `starter-pack/docs/architecture/`. Filled in as decisions are made, not in separate documents. |
| Specs are in Draft status | Specs 001 and 002 are implemented but not yet approved. Stories 006-010 have no spec and no code. |
| Work is not yet committed | The current implementation is uncommitted in git. |

## Conventions

| Convention | Explanation |
| ---------- | ----------- |
| Commands from the repo root | `npm run dev`, `npm run build`, `npm run preview`. No test or lint script exists. |
| Pure state mutators | Functions in `roster.js` and `availability.js` return new state and never mutate their input. `main.js` re-renders the whole page after each change. |
| One module per concern | Pure rules (`roster.js`, `dates.js`, `chat.js`, `reader.js`, `availability.js`) are separate from rendering (`availability-ui.js`, `main.js`). See [Building Block View](05-building-block-view.md). |
| Storage keys prefixed `dnd-scheduler.` | Exported as `STORAGE_KEY` in `roster.js` and `availability.js`. |
| Documentation in English | Specs, architecture docs and wiki pages. |
| Specs use numbered IDs | Stories, FR-, NFR-, SC- and EC- identifiers are referenced in docs and code comments. |
| Spec file names `NNN-name.md` | For example `001-player-roster.md`, linked relatively from arc42 sections. |
| Wiki page names lowercase-hyphenated | `<name>.html` in `Elanya/elanya.github.io`. |
| No secrets or personal data in docs | Tokens, emails and real chat data are not copied into documentation. |
