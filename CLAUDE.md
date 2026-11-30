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
- `.github/skills/` and `.github/agents/` mirror these for GitHub Copilot; keep the `.claude` and `.github` copies in sync when editing one.
- `docs/architecture/` is an arc42 template (sections 01–12, currently empty placeholders). Fill these in as architecture decisions are made, rather than creating separate docs.
- `docs/product/` and `docs/specs/` do not exist yet; the skills create them.

## MCP

`.mcp.json` (repo root, shared with the team) registers the Atlassian MCP server (Jira + Confluence) over HTTP. Auth is OAuth and lazy: a browser sign-in opens on the first tool call. Add only servers that are actually needed.
