# 7. Deployment View

## Infrastructure Level 1

The app is a static site: `npm run build` produces `dist/` with two pages, `index.html` (the DM's app) and `poll.html` (the standalone voting page for players). `vite.config.js` sets `base: './'` (relative asset paths, so the site works from a GitHub Pages subpath) and lists both pages as build inputs. At runtime everything happens in the user's browser; there is no server and no network call (see [Context and Scope](03-system-scope-and-context.md)).

A GitHub Actions workflow (`.github/workflows/deploy.yml`, "Deploy to GitHub Pages") builds and deploys `dist/` on every push to `main` and on manual start (`workflow_dispatch`). The build job uses Node 22, `npm ci` and `npm run build`, then uploads `dist/` as the Pages artifact; the deploy job publishes it with `actions/deploy-pages`.

**Status: live.** GitHub Pages is switched on (Settings, Pages, Source: GitHub Actions) and the workflow publishes `dist/` on every push to `main`. On 2026-11-30 both pages and all their script, style and icon files answered 200, and a headless browser rendered the DM page (with the date poll section) and the voting page from a real poll link.

Addresses:

- DM app: https://elanya.github.io/AIhell/
- Voting page: https://elanya.github.io/AIhell/poll.html

```mermaid
flowchart LR
    subgraph Dev["Developer machine"]
        Src["index.html, poll.html, src/"] -->|npm run dev| DevServer["Vite dev server"]
        Src -->|npm run build| Dist["dist/ (index.html + poll.html)"]
        Dist -->|npm run preview| Preview["Vite preview server"]
    end
    Src -->|push to main| GHA["GitHub Actions: deploy.yml"]
    GHA -->|deploy dist/| Pages["GitHub Pages (live)"]
    DevServer --> Browser
    Preview --> Browser
    Pages -.-> Browser
    subgraph Browser["Browser (DM or player)"]
        App["App or voting page (JavaScript)"]
        App --> LS[("localStorage (DM app only)")]
    end
```

| Node | Description |
| ---- | ----------- |
| Developer machine | Runs `npm run dev` (Vite dev server with HMR), `npm run build` (production build to `dist/`) and `npm run preview` (serves the built output). Only dev dependency is Vite ^8.4.0. |
| GitHub Actions | Runs `deploy.yml` on push to `main` or manually: Node 22, `npm ci`, `npm run build`, upload and deploy `dist/`. |
| GitHub Pages | Public host of the static files at `https://elanya.github.io/AIhell/`. Switched on and live. |
| DM's browser | Runs the app and holds all data in `localStorage`. |
| Player's browser | Opens the voting page from the poll link; the poll is read from the URL hash and nothing is stored or sent. The player returns a reply code by WhatsApp. |

## Infrastructure Level 2 (if needed)

Data on the DM's device, in browser `localStorage` (per browser profile and origin):

| Key | Written by | Content |
| --- | ---------- | ------- |
| `dnd-scheduler.parties` | `parties.js` (`saveParties`) | The list of parties (id and name each, at most 10) and which one is open |
| `dnd-scheduler.roster.<partyId>` | `roster.js` (`rosterKey`) | One party's player roster and roster rules |
| `dnd-scheduler.availability.<partyId>` | `availability.js` (`availabilityKey`) | One party's imported messages, extracted statements, notes |
| `dnd-scheduler.poll.<partyId>` | `poll.js` (`pollKey`, `savePoll`) | One party's date poll: options, replies and a counter. One poll per party |
| `dnd-scheduler.folds` | `main.js` (`FOLD_KEY`, `setFolds`) | Which page sections (players, session, availability, poll, resolution) are open or folded. Device-wide, not per party; a missing entry means open |

`<partyId>` is a UUID generated with `crypto.randomUUID()` when the party is created. Deleting a party removes its roster, availability and poll keys (`deletePartyData` in `parties.js`); the `dnd-scheduler.folds` key is not party data and stays. Switching parties reloads that party's keys; the other parties' data stays untouched in `localStorage`.

The poll itself also travels in the poll link (URL hash), and players' replies live in the reply codes they send back via WhatsApp. Neither passes through a server or database. The voting page has no storage of its own.

**One-time migration.** Before parties existed, the app used two fixed keys, `dnd-scheduler.roster` and `dnd-scheduler.availability`. When `loadParties` finds no usable party list, it creates one party, "The party", copies any data under the old keys into that party's new keys and removes the old keys. After that the old keys no longer exist. If storage is blocked or full during the move, the party simply starts empty.

- Loaded data is validated; invalid or unreadable data gives an empty state plus a message. A failed save shows a warning (`main.js` also guards against browsers that block storage).
- Because the origin is part of the storage scope, data saved under the dev server origin is not visible from a preview or the hosted origin.
- Two tabs on the same origin share one `localStorage`; the last save wins.
- Clearing browser site data deletes all app data. There is no backup or sync.

## Mapping: Building Blocks to Infrastructure

See [Building Block View](05-building-block-view.md) for the modules.

| Building Block | Infrastructure Node |
| -------------- | ------------------- |
| `index.html`, `poll.html`, `src/*.js`, `src/style.css`, `vite.config.js` | Source on developer machine and in the repo; built by Vite locally or by GitHub Actions into `dist/` |
| `public/` static assets | Copied to `dist/` |
| `main.js`, `roster.js`, `dates.js`, `chat.js`, `reader.js`, `availability.js`, `availability-ui.js`, `parties.js`, `poll.js`, `poll-ui.js`, `resolution.js`, `resolution-ui.js`, `decor.js` | DM's browser (client-side only) |
| `poll-page.js` (with `poll.js`, `dates.js`) | Player's browser, served as `poll.html` |
| Party list, per-party roster, availability and poll data, and the folded-section state | DM's browser `localStorage` |
