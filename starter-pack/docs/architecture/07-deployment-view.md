# 7. Deployment View

## Infrastructure Level 1

No deployment or hosting is set up yet. The repo has no CI workflow, no Dockerfile, no hosting config and no `vite.config` file. The app runs only on a developer machine (Vite dev server) or as a static build that is opened or served locally. At runtime everything happens in the user's browser; there is no server and no network call (see [Context and Scope](03-system-scope-and-context.md)).

```mermaid
flowchart LR
    subgraph Dev["Developer machine"]
        Src["index.html + src/"] -->|npm run dev| DevServer["Vite dev server"]
        Src -->|npm run build| Dist["dist/ (static files)"]
        Dist -->|npm run preview| Preview["Vite preview server"]
    end
    DevServer --> Browser
    Preview --> Browser
    subgraph Browser["User's browser"]
        App["App (JavaScript)"] --> LS[("localStorage")]
    end
```

| Node | Description |
| ---- | ----------- |
| Developer machine | Runs `npm run dev` (Vite dev server with HMR), `npm run build` (production build to `dist/`) and `npm run preview` (serves the built output). Only dev dependency is Vite ^8.4.0. |
| User's browser | Runs the app and holds all data in `localStorage`. |
| Hosting | Not yet decided. `dist/` is plain static files, so any static host would work, but none is configured. |

## Infrastructure Level 2 (if needed)

Data on the user's device, in browser `localStorage` (per browser profile and origin):

| Key | Written by | Content |
| --- | ---------- | ------- |
| `dnd-scheduler.parties` | `parties.js` (`saveParties`) | The list of parties (id and name each, at most 10) and which one is open |
| `dnd-scheduler.roster.<partyId>` | `roster.js` (`rosterKey`) | One party's player roster and roster rules |
| `dnd-scheduler.availability.<partyId>` | `availability.js` (`availabilityKey`) | One party's imported messages, extracted statements, notes |

`<partyId>` is a UUID generated with `crypto.randomUUID()` when the party is created. Deleting a party removes its roster and availability keys (`deletePartyData` in `parties.js`). Switching parties reloads that party's keys; the other parties' data stays untouched in `localStorage`.

**One-time migration.** Before parties existed, the app used two fixed keys, `dnd-scheduler.roster` and `dnd-scheduler.availability`. When `loadParties` finds no usable party list, it creates one party, "The party", copies any data under the old keys into that party's new keys and removes the old keys. After that the old keys no longer exist. If storage is blocked or full during the move, the party simply starts empty.

- Loaded data is validated; invalid or unreadable data gives an empty state plus a message. A failed save shows a warning (`main.js` also guards against browsers that block storage).
- Because the origin is part of the storage scope, data saved under the dev server origin is not visible from a preview or hosted origin.
- Two tabs on the same origin share one `localStorage`; the last save wins.
- Clearing browser site data deletes all app data. There is no backup or sync.

## Mapping: Building Blocks to Infrastructure

See [Building Block View](05-building-block-view.md) for the modules.

| Building Block | Infrastructure Node |
| -------------- | ------------------- |
| `index.html`, `src/*.js`, `src/style.css` | Source on developer machine; served by Vite dev server, or built into `dist/` |
| `public/` static assets | Copied to `dist/`, served at `/` |
| `main.js`, `roster.js`, `dates.js`, `chat.js`, `reader.js`, `availability.js`, `availability-ui.js`, `parties.js` | User's browser (client-side only) |
| Party list, and per-party roster and availability data | User's browser `localStorage` |
