# 5. Building Block View

## Level 1: Overall System

The app is a single browser page with no server. Everything lives in `src/`; the blocks below are ES modules (plus one stylesheet). Dependencies were verified from the `import` statements. The dependency graph is acyclic.

```mermaid
flowchart TD
    main["main.js"] --> roster["roster.js"]
    main --> avail["availability.js"]
    main --> ui["availability-ui.js"]
    main --> parties["parties.js"]
    main --> css["style.css"]
    parties --> roster
    parties --> avail
    ui --> avail
    ui --> roster
    ui --> dates["dates.js"]
    avail --> chat["chat.js"]
    avail --> dates
    avail --> reader["reader.js"]
    reader --> dates
    main -. "localStorage" .-> store[("Browser localStorage")]
```

| Building Block | Responsibility | Depends on |
| -------------- | -------------- | ---------- |
| `src/main.js` | App entry. Holds the parties list plus the open party's roster and availability state, wires persistence (loads on start, saves after changes), renders the page (party bar with select, New party, Delete party; editable party heading) via `innerHTML` and re-renders after each change. On a party switch it calls `resetUi()` and reloads that party's data. Keeps availability in step with the roster (`syncAvailability` = `reconcile` + `rematch`). Guards blocked `localStorage` (`getStorage`) and owns the `escapeHtml` helper; the roster form and session size are rendered here too. | `roster.js`, `availability.js`, `availability-ui.js`, `parties.js`, `style.css` |
| `src/parties.js` | The list of parties (up to `MAX_PARTIES` = 10) and which one is open: `createParty`, `renameParty`, `switchParty`, `deleteParty`, `activeParty`, `loadParties` / `saveParties` (key `dnd-scheduler.parties`) and `deletePartyData` (removes a party's roster and availability keys). `loadParties` migrates data saved before parties existed into a first party, "The party", and removes the old keys. Pure state functions, no DOM. | `roster.js`, `availability.js` (storage key helpers) |
| `src/roster.js` | Pure roster rules: add/remove player, essential/optional role, beer bribe (`setBribed`; `isEssential` is true for an essential role or a bribed player, the stored role is kept), allowed missing, minimum required, tolerance warning. Load/save helpers take an optional storage key; `rosterKey(partyId)` gives the per-party key (`dnd-scheduler.roster.<partyId>`; the bare `dnd-scheduler.roster` is the legacy key). See [spec 001](../specs/001-player-roster.md). | nothing |
| `src/availability.js` | Availability state (messages, statements, notes): sender matching, import with de-duplication, assign/dismiss, corrections, `deleteNote` (dismiss an unresolved note), reconcile on player removal, re-match when a player is (re-)added, validation, load/save with an optional key; `availabilityKey(partyId)` gives the per-party key (`dnd-scheduler.availability.<partyId>`; the bare key is the legacy one). See [spec 002](../specs/002-whatsapp-availability-import.md). | `chat.js`, `dates.js`, `reader.js` |
| `src/availability-ui.js` | Renders the availability section (paste, review, edit forms) and wires its events; unresolved notes offer "Add a statement" (opens the add-by-hand form) and "Dismiss" (`deleteNote`). Dates are shown and typed as dd-mm-yyyy (`toDMY` / `parseDMY`); the statement editor's From/To fields are native date pickers. Keeps transient UI state (feedback, paste text, editing id) across re-renders; `resetUi()` clears it when the party changes. Uses `isEssential` for display. | `availability.js`, `roster.js`, `dates.js` |
| `src/chat.js` | Parses pasted WhatsApp chat text into messages (capped at `MAX_MESSAGES` = 2000). | nothing |
| `src/reader.js` | Rule-based reader that extracts availability statements from message text (English and Dutch). Heuristic, not exact. | `dates.js` |
| `src/dates.js` | Planning window (6 months ahead), ISO date helpers (stored format yyyy-mm-dd), dd-mm-yyyy conversion (`toDMY`, `parseDMY`), day/night blocks, coverage expansion and description. | nothing |
| `src/style.css` | All styling: fantasy theme, parchment light and candlelit dark via `prefers-color-scheme`, system serif fonts only. The dark theme has not been viewed visually. | nothing |

Design rules visible in the structure:

- Domain modules (`roster.js`, `availability.js`, `parties.js`, `chat.js`, `reader.js`, `dates.js`) do not touch the DOM. Only `main.js` and `availability-ui.js` render.
- Mutators in `roster.js`, `availability.js` and `parties.js` return new state and never mutate their input. `main.js` owns the current state.
- Storage is passed in as a parameter to the load/save functions (`loadRoster(storage, key)`, `saveAvailability(storage, state, key)`, `loadParties(storage)`); only `main.js` obtains `window.localStorage`. Per-party keys come from `rosterKey(id)` and `availabilityKey(id)`; see [Cross-cutting Concepts](08-cross-cutting-concepts.md).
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

Interfaces to the rest of the app: `main.js` calls `loadAvailability`, `saveAvailability` (with `availabilityKey(partyId)`), `reconcile` and `rematch`, and `renderAvailability` / `pushFeedback` / `resetUi` from `availability-ui.js`. Unresolved notes can be dismissed with `deleteNote` or turned into a hand-added statement from the UI. Roster changes reach this block through `reconcile` (drop data of removed players) and `rematch` (flagged messages when a matching player is added again).

### Planned (spec 003, not built)

Nothing below exists in `src/` yet. [Spec 003](../specs/003-datumprikker-results-import.md) (Draft, stories 009-012) plans two new blocks:

| Planned block | Intended responsibility |
| ------------- | ----------------------- |
| Poll-results reader (new module, name not yet decided) | Parses cells the DM pastes from the Datumprikker Excel export (whole-day options only; a plain copy of the results page is not supported) into participants and their yes/maybe/no votes per date. Limits: 60 dates, 8 participants. |
| Poll-results store (name not yet decided) | Keeps one poll per party, loaded and saved per party like the other state, and matches participants to roster players by exact full name. |

Risk: the existing `matchSender` in `availability.js` also accepts prefix matches, which spec 003 FR-007 (exact full-name matching only) does not allow, so it cannot be reused as is. See [Risks and Technical Debt](11-risks-and-technical-debt.md).

## Level 3: Internal Structure (if needed)

Not needed at this stage. Stories 006-008 (preparing the poll) are deferred and 013-014 (picking and announcing the date) are not specced; add blocks here when they are built.
