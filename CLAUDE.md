# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Layout

The git repo root is `my-project/` (the parent of this `starter-pack/` directory). It holds two distinct things:

- **App** (repo root): a vanilla JavaScript + Vite scaffold (no framework, no TypeScript, no linter, no tests configured). Entry is `index.html` → `src/main.js`, which renders the whole page via `innerHTML` and wires up `src/counter.js`. Static assets are in `public/` (served at `/`) and `src/assets/`.
- **Planning/docs workspace** (`starter-pack/`): spec-driven workflow scaffolding, no application code.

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
- `docs/architecture/` is an arc42 template (sections 01–12, currently empty placeholders). Fill these in as architecture decisions are made, rather than creating separate docs.
- `docs/product/` and `docs/specs/` do not exist yet; the skills create them.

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
