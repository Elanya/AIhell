# 2. Architecture Constraints

## Technical Constraints

| Constraint | Explanation |
| ---------- | ----------- |
| Vanilla JavaScript (ES modules), no framework | Repo scaffold choice (`package.json` has `"type": "module"`). `src/main.js` renders the page with `innerHTML` and re-renders it after each change. |
| Vite `^8.4.0` is the only dependency (dev) | Provides dev server and build only. No runtime dependency. `vite.config.js` sets `base: './'` and builds two pages: `index.html` (DM app) and `poll.html` (voting page). |
| No TypeScript, linter or committed tests | None are configured and there is no test or lint script. Logic (for example `poll.js`) has been checked with throwaway Node scripts that are not committed. |
| No server, no network calls at runtime | The app is a static front end: no `fetch`/XHR, no third-party services. Chat text and extracted data stay on the device (NFR-002 in [spec 001](../specs/001-player-roster.md) and [spec 002](../specs/002-whatsapp-availability-import.md)). |
| Static hosting only | The built `dist/` must work as plain static files from any address, including a subpath. Hence relative asset paths (`base: './'`, intended address `https://elanya.github.io/AIhell/`). The voting page must be reachable by players, so it is served from a public static page. See [Deployment View](07-deployment-view.md). |
| System fonts and no external images | `style.css` uses system serif fonts, no web font, no CDN, no `@import`. The margin art in `decor.js` is inline SVG. |
| The poll lives in the link, replies live in codes | No database. The poll is encoded in the URL hash of `poll.html` (never sent to a server) and replies come back as `DND1.` codes that players paste into WhatsApp and the DM pastes into the app ([spec 004](../specs/004-date-poll.md)). Codes are not signed, so the name in a code is self-declared. |
| Poll limit: at most 30 options | `MAX_OPTIONS` in `poll.js`; an option is a date plus a day/night block, dated from today up to 6 months ahead. Also bounds the link and code size. Changing the options changes the poll id, which drops replies to the old poll. |
| Poll names matched exactly | `matchName` in `poll.js` accepts only an exact full-name match (trimmed, spaces collapsed, case-insensitive). Zero or several matches are flagged for the DM, never guessed. This deliberately differs from the prefix matching of `matchSender` in `availability.js` (spec 002 EC-8), because "Anniek" and "Anniek van der Helm" can be two different players. |
| Persistence only in browser `localStorage` | Key `dnd-scheduler.parties` (list of parties and the open party) plus, per party, `dnd-scheduler.roster.<id>`, `dnd-scheduler.availability.<id>` and `dnd-scheduler.poll.<id>` (`rosterKey`, `availabilityKey`, `pollKey`). Data saved before parties existed is moved into the first party, "The party", and the old unsuffixed keys are removed (`loadParties` in `parties.js`). Storage can be blocked or hold bad data, so loading is validated and falls back to an empty state with a message (NFR-003 in the specs). |
| Data volume limits | At most 10 parties (`MAX_PARTIES`, spec 001 FR-015 to FR-021); roster up to 10 players per party (`MAX_PLAYERS`, spec 001 NFR-004); a pasted chat up to 2,000 messages (`MAX_MESSAGES`, spec 002 NFR-004); a poll up to 30 options (`MAX_OPTIONS`, spec 004). |
| Chat input is pasted WhatsApp text only | No import by file, API or integration. Poll replies are also pasted text (codes or a whole chat). |
| Availability reading is rule-based and limited to English and Dutch | Spec 002 FR-021 and out-of-scope list. Other languages become unresolved notes. No external or AI service is allowed by the privacy constraint. |
| Two tabs share one `localStorage` | The last save wins (spec 001 EC-5). Accepted, not prevented. |

## Organizational Constraints

| Constraint | Explanation |
| ---------- | ----------- |
| Spec-driven workflow | Stories go in a numbered story map (`docs/product/story-map.md`), and one feature spec per `/spec` run goes in `docs/specs/`. Features are built from these specs. |
| Skills mirrored for Claude and GitHub Copilot | `starter-pack/.claude` and `starter-pack/.github` copies must be kept in sync (per repo-root `CLAUDE.md`). |
| Issue tracker on GitHub Issues | Repo `Elanya/AIhell` (accessed through the GitHub MCP server). Atlassian (Jira/Confluence) is registered in `.mcp.json` but not used, there is no Atlassian account. |
| Wiki is a GitHub Pages site | Separate repo `Elanya/elanya.github.io`, static HTML pages at the repo root. The built-in GitHub wiki is disabled. |
| Deployment through GitHub Actions to GitHub Pages | `.github/workflows/deploy.yml` builds with Node 22 (`npm ci`, `npm run build`) and deploys `dist/` on every push to `main` and manually. GitHub Pages is switched on (Source: GitHub Actions) and the site is live at `https://elanya.github.io/AIhell/`. |
| Architecture docs follow arc42 | Sections 01-12 in `starter-pack/docs/architecture/`. Kept in step with the code via `/update-arc42`, not in separate documents. |
| Specs are in Draft status | Specs 001 and 002 are implemented but not yet approved. Spec 004 (date poll) is implemented as a first version. Spec 003 (Datumprikker results import) is superseded by spec 004 and was never built. Stories 013-014 (pick and announce the date) have no spec. |
| Behaviour changes update spec and issue | Per `CLAUDE.md`, the matching spec and the GitHub issue are updated when behaviour changes. |

## Conventions

| Convention | Explanation |
| ---------- | ----------- |
| Commands from the repo root | `npm run dev`, `npm run build` (writes `index.html` and `poll.html` to `dist/`), `npm run preview`. No test or lint script exists. |
| Pure state mutators | Functions in `roster.js`, `availability.js` and `poll.js` return new state and never mutate their input. `main.js` re-renders the whole page after each change. |
| One module per concern | Pure rules (`roster.js`, `parties.js`, `dates.js`, `chat.js`, `reader.js`, `availability.js`, `poll.js`) are separate from rendering (`availability-ui.js`, `poll-ui.js`, `poll-page.js`, `decor.js`, `main.js`). See [Building Block View](05-building-block-view.md). |
| Storage keys prefixed `dnd-scheduler.` | `STORAGE_KEY` is exported from `roster.js`, `availability.js`, `parties.js` and `poll.js`. Per-party keys append `.<partyId>`. |
| Dates typed as dd-mm-yyyy, stored as yyyy-mm-dd | `toDMY` / `parseDMY` in `dates.js`. |
| Documentation in English | Specs, architecture docs and wiki pages. |
| Specs use numbered IDs | Stories, FR-, NFR-, SC- and EC- identifiers are referenced in docs and code comments. |
| Spec file names `NNN-name.md` | For example `001-player-roster.md`, linked relatively from arc42 sections. |
| Wiki page names lowercase-hyphenated | `<name>.html` in `Elanya/elanya.github.io`. |
| No secrets or personal data in docs | Tokens, emails and real chat data are not copied into documentation. |
