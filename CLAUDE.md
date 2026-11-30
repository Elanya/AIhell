# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Layout

The git repo root is `my-project/` (the parent of this `starter-pack/` directory). It holds two distinct things:

- **App** (repo root): the D&D Session Scheduler, a browser-only app in vanilla JavaScript + Vite (no framework, no TypeScript, no linter, no tests configured). Entry is `index.html` → `src/main.js`, which renders the whole page via `innerHTML` and re-renders it after every change. Static assets are in `public/` (served at `/`). Nothing leaves the device: no server, no network calls, system fonts only.
- **Planning/docs workspace** (`starter-pack/`): the story map, specs, arc42 docs and the workflow skills. No application code.

### App modules (`src/`)

| File | Role |
| ---- | ---- |
| `roster.js` | Roster rules (players, essential/optional, beer bribe, allowed-missing) and load/save. No DOM. |
| `parties.js` | The list of parties (up to 10), which one is open, and migration of pre-parties data. |
| `dates.js` | Planning window (6 months), date helpers, dd-mm-yyyy ↔ yyyy-mm-dd. |
| `chat.js` | Parses pasted WhatsApp chat text. |
| `reader.js` | Rule-based reader of availability statements (English and Dutch). |
| `availability.js` | Messages, statements and notes per party: import, matching, corrections, load/save. |
| `availability-ui.js` | Renders the availability section. |
| `poll.js` | Date poll rules (spec 004): options, poll link, reply codes, exact-name matching, corrections, load/save. No DOM. |
| `poll-ui.js` | Renders the date poll section for the DM. |
| `resolution.js` | Combines poll votes, WhatsApp availability and the roster rules into playable / possible / blocked per poll date, and suggests other dates from the chat alone. No DOM. |
| `resolution-ui.js` | Renders the Resolution section. |
| `poll-page.js` | The standalone voting page players open from the link (`poll.html`, second page of the same site). No roster, no storage. |
| `decor.js` | Original inline-SVG fantasy art (wizard, dragon, knight, dice) shown in the side margins on wide screens. Decorative only, no network. |
| `main.js` | Entry: state, persistence wiring, page render. |
| `style.css` | Fantasy theme (parchment light, dungeon dark). |

Data is saved in `localStorage`: `dnd-scheduler.parties` plus one roster, one availability and one poll key per party (`dnd-scheduler.roster.<id>`, `dnd-scheduler.availability.<id>`, `dnd-scheduler.poll.<id>`), and `dnd-scheduler.folds` for which page sections are folded away (device-wide, not per party). Domain logic modules are pure; mutators return new state. Dates are typed as dd-mm-yyyy and stored as yyyy-mm-dd.

### Status

Implemented: specs 001 (roster, beer bribe, parties) and 002 (WhatsApp availability import). Implemented (first version): spec 004 (date poll, stories 007-012): the DM picks dates and blocks, copies a link, players vote on `poll.html` and send back a reply code, and the DM pastes the codes into the app. It replaces spec 003 (Datumprikker import, superseded); Datumprikker is no longer used. Ranking dates from imported availability (story 006) is dropped. Stories 013-014 are not specced yet. The site is live on GitHub Pages at https://elanya.github.io/AIhell/ (voting page: /poll.html), deployed by `.github/workflows/deploy.yml` on every push to `main`.

## Commands (run from the repo root)

- `npm run dev` — Vite dev server with HMR
- `npm run build` — production build to `dist/`
- `npm run preview` — serve the built output

There is no test or lint script.

## Spec-driven workflow (`starter-pack/`)

- `.claude/skills/story-mapping` — interviews the user and writes a numbered story map to `docs/product/story-map.md`.
- `.claude/skills/spec` (`/spec <story numbers or name>`) — produces exactly one feature spec in `docs/specs/` from stories in the story map, using `spec-template.md`. It is user-invoked only.
- `.claude/skills/update-arc42` (`/update-arc42 [section numbers]`) — surveys the code and specs, then updates `docs/architecture/` with one parallel subagent per arc42 section. It is user-invoked only, and it edits only `docs/architecture/`.
- `.github/skills/` and `.github/agents/` mirror these for GitHub Copilot; keep the `.claude` and `.github` copies in sync when editing one.
- `docs/architecture/` is the arc42 documentation (sections 01–12, filled in). Keep it in step with the code by running `/update-arc42` after changes, rather than creating separate docs.
- `docs/product/story-map.md` is the numbered story map and `docs/specs/` holds one spec per feature (001 Player Roster, 002 WhatsApp Availability Import, 003 Datumprikker Results Import). Update the matching spec and the GitHub issue when behaviour changes.

## MCP

`.mcp.json` (repo root, shared with the team) registers the Atlassian MCP server (Jira + Confluence) over HTTP. Auth is OAuth and lazy: a browser sign-in opens on the first tool call. Add only servers that are actually needed.

The Atlassian server is **not used** in practice (no Atlassian account). The issue tracker and wiki are both on GitHub, via the GitHub MCP server (`mcp__github__*` tools). Its personal access token is fine-grained, so a 403 "Resource not accessible by personal access token" means the token lacks the repo or permission, not that the call is wrong. Fix it in GitHub token settings, then reconnect with `/mcp`.

## Repository (GitHub)

- Full name: `Elanya/AIhell`. The owner is the personal account `Elanya`; there is no organization or project name beyond that.
- Clone URL: `https://github.com/Elanya/AIhell.git` (matches local `origin`). Web: `https://github.com/Elanya/AIhell`.
- Default branch: `main`. Visibility: public (was switched from private). Repo id: `1477677559`.
- Use `owner: Elanya`, `repo: AIhell` for `mcp__github__*` calls; no discovery needed.
- The built-in GitHub wiki is disabled (`has_wiki: false`); see Wiki below.
- The account's only other repo is `Elanya/elanya.github.io` (the Pages site, below).

## Issue tracker (GitHub Issues)

- Repo: `Elanya/AIhell` (this repo's `origin`). GitHub has no project keys; the repo is the project. Needs the token's **Issues: Read and write**.
- Create issues with `mcp__github__issue_write` (`method: create`, `owner: Elanya`, `repo: AIhell`).
- Issue #1 is the workshop dummy ("Workshop test - please ignore").

## Wiki (GitHub Pages)

There is no Confluence space key. The "wiki" is a GitHub Pages site in a separate repo, not the repo's built-in wiki (the GitHub MCP server cannot write to that).

- Repo: `Elanya/elanya.github.io`, branch `main`, published at `https://elanya.github.io/`.
- A page is a static HTML file at the repo root. `<name>.html` is served at `https://elanya.github.io/<name>.html`. Use lowercase-hyphenated file names (title "Workshop test page" → `workshop-test-page.html`).
- Create a page with `mcp__github__create_or_update_file` (`owner: Elanya`, `repo: elanya.github.io`, `branch: main`, `path: <name>.html`). To update an existing page, pass its blob `sha` from `mcp__github__get_file_contents`.
- Page template: minimal HTML5 (`<!DOCTYPE html>`, `lang="en"`, charset and viewport meta, `<title>` and `<h1>` both set to the page title, then body paragraphs). See `workshop-test-page.html` for the pattern.
- Needs the token's **Contents: Read and write** on `Elanya/elanya.github.io`. The site is public and Pages takes a minute or two to build, so a new URL may 404 briefly.
- Existing pages: `workshop-test-page.html` (placeholder, safe to delete); the repo also has a `README.md`.
- After creating a page, report its URL to the user.
