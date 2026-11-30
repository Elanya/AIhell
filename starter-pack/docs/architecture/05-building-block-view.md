# 5. Building Block View

## Level 1: Overall System

The app is a single browser page with no server. Everything lives in `src/`; the blocks below are ES modules (plus one stylesheet). Dependencies were verified from the `import` statements. The dependency graph is acyclic.

```mermaid
flowchart TD
    main["main.js"] --> roster["roster.js"]
    main --> avail["availability.js"]
    main --> ui["availability-ui.js"]
    main --> css["style.css"]
    ui --> avail
    ui --> dates["dates.js"]
    avail --> chat["chat.js"]
    avail --> dates
    avail --> reader["reader.js"]
    reader --> dates
    main -. "localStorage" .-> store[("Browser localStorage")]
```

| Building Block | Responsibility | Depends on |
| -------------- | -------------- | ---------- |
| `src/main.js` | App entry. Holds the roster and availability state, wires persistence (loads on start, saves after changes), renders the whole page via `innerHTML` and re-renders after each change. Keeps availability in step with the roster. | `roster.js`, `availability.js`, `availability-ui.js`, `style.css` |
| `src/roster.js` | Pure roster rules: add/remove player, essential/optional role, allowed missing, minimum required, tolerance warning. Load/save helpers (key `dnd-scheduler.roster`). See [spec 001](../specs/001-player-roster.md). | nothing |
| `src/availability.js` | Availability state (messages, statements, notes): sender matching, import with de-duplication, assign/dismiss, corrections, reconcile on player removal, re-match when a player is (re-)added, validation, load/save (key `dnd-scheduler.availability`). See [spec 002](../specs/002-whatsapp-availability-import.md). | `chat.js`, `dates.js`, `reader.js` |
| `src/availability-ui.js` | Renders the availability section (paste, review, edit forms) and wires its events; keeps transient UI state (feedback, paste text, editing id) across re-renders. | `availability.js`, `dates.js` |
| `src/chat.js` | Parses pasted WhatsApp chat text into messages (capped at `MAX_MESSAGES` = 2000). | nothing |
| `src/reader.js` | Rule-based reader that extracts availability statements from message text (English and Dutch). Heuristic, not exact. | `dates.js` |
| `src/dates.js` | Planning window (6 months ahead), ISO date helpers, day/night blocks, coverage expansion and description. | nothing |
| `src/style.css` | All styling, light and dark. | nothing |

Design rules visible in the structure:

- Domain modules (`roster.js`, `availability.js`, `chat.js`, `reader.js`, `dates.js`) do not touch the DOM. Only `main.js` and `availability-ui.js` render.
- Mutators in `roster.js` and `availability.js` return new state and never mutate their input. `main.js` owns the current state.
- Storage is passed in as a parameter to the load/save functions (`loadRoster(storage)`, `saveAvailability(storage, state)`); only `main.js` obtains `window.localStorage`.
- No external interfaces: no network calls. See [Context and Scope](03-system-scope-and-context.md).

## Level 2: Component Details

Only the availability import is decomposed, since it is the one block with a real internal pipeline. `roster.js` and the others are flat collections of functions.

### Availability import (`availability.js`, `chat.js`, `reader.js`, `dates.js`, `availability-ui.js`)

Purpose: turn pasted chat text into reviewable availability statements per player.

Flow of `importChat(state, text, roster, now)` in `availability.js`:

1. `chat.js` `parseChat` splits the text into messages.
2. `matchSender` links each sender to a roster player.
3. `reader.js` `readMessage` extracts statements; `dates.js` resolves dates and expands coverage within the planning window.
4. Messages are stored with de-duplication; unmatched senders are kept for manual `assignMessage` or `dismissMessage`.
5. `availability-ui.js` shows the result for review, with corrections via `updateStatement`, `deleteStatement` and `addManualStatement`.

```mermaid
flowchart LR
    text["Pasted chat text"] --> parse["chat.js parseChat"]
    parse --> match["availability.js matchSender / importChat"]
    match --> read["reader.js readMessage"]
    read --> dates["dates.js"]
    match --> state["Availability state"]
    state --> view["availability-ui.js"]
    view -- "corrections" --> state
```

Interfaces to the rest of the app: `main.js` calls `loadAvailability`, `saveAvailability`, `reconcile` and `rematch`, and `renderAvailability` / `pushFeedback` from `availability-ui.js`. Roster changes reach this block through `reconcile` (drop data of removed players) and `rematch` (flagged messages when a matching player is added again).

## Level 3: Internal Structure (if needed)

Not needed at this stage. Stories 006-010 (calendar, ranking, non-repliers, pick date, announcement) have no spec or code yet; add blocks here when they are built.
