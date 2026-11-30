# 5. Building Block View

## Level 1: Overall System

The app has no server. Everything lives in `src/`; the blocks below are ES modules (plus one stylesheet). There are two entry pages, both built by Vite (`vite.config.js`, `base: './'`):

- `index.html` loads `src/main.js`: the DM app (roster, availability, date poll, resolution).
- `poll.html` loads `src/poll-page.js`: the standalone voting page that players open from the poll link.

Dependencies were verified from the `import` statements. The dependency graph is acyclic.

```mermaid
flowchart TD
    indexhtml["index.html"] --> main["main.js"]
    pollhtml["poll.html"] --> pollpage["poll-page.js"]
    main --> roster["roster.js"]
    main --> avail["availability.js"]
    main --> ui["availability-ui.js"]
    main --> parties["parties.js"]
    main --> poll["poll.js"]
    main --> pollui["poll-ui.js"]
    main --> resui["resolution-ui.js"]
    main --> decor["decor.js"]
    main --> css["style.css"]
    pollpage --> css
    pollpage --> poll
    pollpage --> dates["dates.js"]
    pollui --> poll
    pollui --> dates
    resui --> res["resolution.js"]
    resui --> pollui
    resui --> poll
    resui --> roster
    res --> avail
    res --> roster
    res --> poll
    res --> dates
    parties --> roster
    parties --> avail
    parties --> poll
    ui --> avail
    ui --> roster
    ui --> dates
    avail --> chat["chat.js"]
    avail --> dates
    avail --> reader["reader.js"]
    reader --> dates
    poll --> dates
    main -. "localStorage" .-> store[("Browser localStorage")]
```

| Building Block | Responsibility | Depends on |
| -------------- | -------------- | ---------- |
| `index.html` | Entry page of the DM app; loads `src/main.js`. | `src/main.js` |
| `poll.html` | Entry page of the voting page; loads `src/poll-page.js`. | `src/resolution.js` | Pure resolution rules, no DOM (see Level 2): which dates meet the roster rules, from poll votes and WhatsApp availability together; `answerFor`, `resolve`, `suggest`, `canAddToPoll`. See [spec 004](../specs/004-date-poll.md). | `availability.js` (`winners`), `roster.js`, `poll.js`, `dates.js` |
| `src/resolution-ui.js` | Renders the "Resolution" section: rules sentence, the poll's dates (playable and possible rows, blocked ones in a fold), suggestions from the WhatsApp availability with an "Add to poll" button each (asks to confirm first when replies exist, since adding an option changes the poll id), and a per-row list of each player's answer and its source. Exports `renderResolution`. | `resolution.js`, `poll.js`, `poll-ui.js` (`optionLabel`), `roster.js` |
| `src/poll-page.js` |
| `src/main.js` | App entry. Holds the parties list plus the open party's roster, availability and poll state, wires persistence (loads on start, saves after changes), renders the page (party bar, editable party heading, roster form, availability section, poll and resolution, the last three inside collapsible `<details class="fold">` blocks) via `innerHTML` and re-renders after each change. Folding: Players, Session size, WhatsApp availability, Date poll and Resolution are native `<details>` elements; because the page re-renders after every change, the open/closed state is kept in the `folds` object (a missing entry means open) and saved to `localStorage` under `dnd-scheduler.folds` (device-wide, not per party). A `toggle` handler updates it; "Collapse all" and "Expand all" set every entry at once. Renders the resolution section after the poll with `renderResolution`. On a party switch it calls `resetUi()` / `resetPollUi()` and reloads that party's data. Keeps availability and the poll in step with the roster (`syncAvailability` = `reconcile` + `rematch`; `syncPoll` after roster changes). Calls `mountDecor()` once. Guards blocked `localStorage` (`getStorage`) and owns the `escapeHtml` helper. | `roster.js`, `availability.js`, `availability-ui.js`, `poll.js`, `poll-ui.js`, `resolution-ui.js`, `parties.js`, `decor.js`, `style.css` |
| `src/parties.js` | The list of parties (up to `MAX_PARTIES` = 10) and which one is open: `createParty`, `renameParty`, `switchParty`, `deleteParty`, `activeParty`, `loadParties` / `saveParties` (key `dnd-scheduler.parties`) and `deletePartyData` (removes a party's roster, availability and poll keys). `loadParties` migrates data saved before parties existed into a first party, "The party", and removes the old keys. Pure state functions, no DOM. | `roster.js`, `availability.js`, `poll.js` (storage key helpers) |
| `src/roster.js` | Pure roster rules: add/remove player, essential/optional role, beer bribe (`setBribed`; `isEssential` is true for an essential role or a bribed player, the stored role is kept), allowed missing, minimum required, tolerance warning. Load/save helpers take an optional storage key; `rosterKey(partyId)` gives the per-party key (`dnd-scheduler.roster.<partyId>`; the bare `dnd-scheduler.roster` is the legacy key). See [spec 001](../specs/001-player-roster.md). | nothing |
| `src/availability.js` | Availability state (messages, statements, notes): sender matching (`matchSender`, accepts prefix matches), import with de-duplication, assign/dismiss, corrections, `deleteNote`, reconcile on player removal, re-match when a player is (re-)added, validation, load/save with an optional key; `availabilityKey(partyId)` gives the per-party key. See [spec 002](../specs/002-whatsapp-availability-import.md). | `chat.js`, `dates.js`, `reader.js` |
| `src/availability-ui.js` | Renders the availability section (paste, review, edit forms) and wires its events; unresolved notes offer "Add a statement" and "Dismiss". Dates are shown and typed as dd-mm-yyyy. Keeps transient UI state across re-renders; `resetUi()` clears it when the party changes. | `availability.js`, `roster.js`, `dates.js` |
| `src/poll.js` | Pure rules of the date poll, no DOM (see Level 2). Options, poll id, link and reply-code encoding, exact name matching, reply import, DM corrections, sync with the roster, load/save (key `dnd-scheduler.poll.<partyId>`). See [spec 004](../specs/004-date-poll.md). | `dates.js` |
| `src/poll-ui.js` | Renders the "Date poll" section for the DM and wires its events: add dates or ranges, option list, poll link with copy button, paste reply codes (or a whole chat), flagged names (assign/dismiss), votes table with editable cells, a "can come" row and a "not replied yet" list. Keeps transient UI state; `resetPollUi()` clears it on a party switch. Exports `optionLabel`, reused by the resolution view. Emits no `<h2>` of its own (`main.js` supplies the fold heading). | `poll.js`, `dates.js` |
| `src/poll-page.js` | The standalone voting page (`poll.html`). Reads the poll from the URL hash, asks for a name, requires yes/maybe/no on every option and shows a reply code with a copy button. No roster, no storage, no network. | `poll.js`, `dates.js`, `style.css` |
| `src/decor.js` | Margin art: original inline-SVG fantasy figures (wizard, d20 and d6, dragon, knight) mounted once by `mountDecor()` into `.decor` side columns. Shown only at widths of 1180px and up, `aria-hidden`, no pointer events; colours come from `--d-*` CSS variables so it follows the light/dark theme. No external images. | nothing |
| `src/chat.js` | Parses pasted WhatsApp chat text into messages (capped at `MAX_MESSAGES` = 2000). | nothing |
| `src/reader.js` | Rule-based reader that extracts availability statements from message text (English and Dutch). Heuristic, not exact. | `dates.js` |
| `src/dates.js` | Planning window (6 months ahead), ISO date helpers (stored format yyyy-mm-dd), dd-mm-yyyy conversion (`toDMY`, `parseDMY`), day/night blocks, coverage expansion and description. | nothing |
| `src/style.css` | All styling: fantasy theme, parchment light and candlelit dark via `prefers-color-scheme`, system fonts only, margin-art and poll/voting-page styles. The dark theme has not been viewed visually. | nothing |

Design rules visible in the structure:

- Domain modules (`roster.js`, `availability.js`, `parties.js`, `poll.js`, `resolution.js`, `chat.js`, `reader.js`, `dates.js`) do not touch the DOM. Only `main.js`, `availability-ui.js`, `poll-ui.js`, `resolution-ui.js`, `poll-page.js` and `decor.js` render.
- Mutators in `roster.js`, `availability.js`, `parties.js` and `poll.js` return new state and never mutate their input. `main.js` owns the current state.
- Storage is passed in as a parameter to the load/save functions (`loadRoster(storage, key)`, `saveAvailability(storage, state, key)`, `savePoll(storage, state, key)`, `loadParties(storage)`); only `main.js` obtains `window.localStorage`. The voting page uses no storage. Per-party keys come from `rosterKey(id)`, `availabilityKey(id)` and `pollKey(id)`; see [Cross-cutting Concepts](08-cross-cutting-concepts.md).
- The two chat-name matchers differ on purpose: `matchSender` (availability) accepts prefix matches, `matchName` (poll) accepts only an exact full name, so "Anniek" is never taken for "Anniek van der Helm".
- No external interfaces at runtime: no network calls. See [Context and Scope](03-system-scope-and-context.md).

## Level 2: Component Details

Only the three blocks with a real internal flow are decomposed: the availability import, the date poll and the resolution. `roster.js` and the others are flat collections of functions.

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

Interfaces to the rest of the app: `main.js` calls `loadAvailability`, `saveAvailability` (with `availabilityKey(partyId)`), `reconcile` and `rematch`, and `renderAvailability` / `pushFeedback` / `resetUi` from `availability-ui.js`. Roster changes reach this block through `reconcile` (drop data of removed players) and `rematch` (flagged messages when a matching player is added again).

### Date poll (`poll.js`, `poll-ui.js`, `poll-page.js`)

Purpose: let the DM offer dates and collect each player's yes/maybe/no without a server ([spec 004](../specs/004-date-poll.md)). One poll per party. The poll itself travels in the link (URL hash) and the answers travel back as reply codes pasted by the DM; the imported availability of spec 002 is not used by the poll.

Responsibilities inside `poll.js`:

| Part | Functions |
| ---- | --------- |
| Options (date plus day/night block, max `MAX_OPTIONS` = 30, within the planning window) | `addOption`, `addRange` (optional weekday filter), `removeOption` |
| Poll id and link | `pollId` (hash of the options, so changing options drops the replies of the old poll), `encodePoll` / `decodePoll`, `pollLink` |
| Reply codes (`DND1.<poll id>.<payload>`) | `encodeReply`, `decodeReply`, `findCodes` |
| Name matching | `matchName`: exact full-name match after normalisation; zero or several matches flag the reply, never a guess |
| Import and corrections | `importReplies` (ignores codes of other polls and already-read or older codes; a newer code replaces an older one), `assignReply`, `dismissReply`, `setVote`, `hasReplied`, `replyOf` |
| Roster sync | `syncPoll` (a removed player flags the reply; a flagged reply matching exactly one player is re-matched) |
| Persistence | `loadPoll` / `savePoll` with validation, `pollKey(partyId)` |

```mermaid
flowchart LR
    dm["DM: poll-ui.js"] -- "options" --> poll["poll.js"]
    poll -- "pollLink (URL hash)" --> link["Poll link"]
    link -- "WhatsApp" --> page["poll-page.js"]
    page -- "encodeReply" --> code["Reply code"]
    code -- "WhatsApp, paste" --> dm
    dm -- "importReplies, matchName" --> poll
    poll --> view["Votes table in poll-ui.js"]
```

Interfaces to the rest of the app: `main.js` calls `loadPoll` / `savePoll` (with `pollKey(partyId)`), `syncPoll` after roster changes and `renderPoll` / `pushPollFeedback` / `resetPollUi` from `poll-ui.js`. `parties.js` uses `pollKey` so `deletePartyData` also removes the poll. `poll-page.js` uses only `decodePoll`, `encodeReply`, `pollId` and `MAX_NAME_LENGTH` from `poll.js`, and shares no state with the DM app. Reply codes are not signed, so the name in a code is self-declared; see [Risks and Technical Debt](11-risks-and-technical-debt.md).

### Resolution (`resolution.js`, `resolution-ui.js`)

Purpose: show which dates are playable under the roster rules, combining poll votes with imported WhatsApp availability ([spec 004](../specs/004-date-poll.md)).

Answer per player and option (`answerFor`): the poll vote if the player voted; else the WhatsApp winner for that date and block (available is yes, tentative is maybe, unavailable is no); else unknown. A yes against a chat no (or the reverse) is flagged as a conflict; the poll vote wins.

Rules (one `classify` function, used for both poll options and suggestions):

| Level | Rule |
| ----- | ---- |
| playable | Every essential player (`isEssential`: essential role or beer bribe) is yes, and yes count is at least `minimumRequired(roster)` |
| possible | Not playable, no essential player said no, and it would be playable if every maybe and unknown became yes |
| blocked | Otherwise, with reasons |

| Function | Role |
| -------- | ---- |
| `resolve` | The poll's own options, sorted playable, possible, blocked |
| `suggest` | Dates not in the poll, from tomorrow to the end of the planning window, day and night, from WhatsApp availability only (no essential no, enough players not saying no, since chat messages are mostly "can't" messages); best first, limited to 10 |
| `canAddToPoll` | True while the poll is below `MAX_OPTIONS` |

Interfaces: `main.js` calls `renderResolution(container, { roster, avail, poll, apply, rerender })`; "Add to poll" goes through `addOption` and `main.js`'s `applyPoll`, so it saves and syncs like any poll change. Adding or removing an option changes the poll id and so drops the replies; the UI confirms first.

## Level 3: Internal Structure (if needed)

Not needed at this stage. Stories 013-014 (picking and announcing the date) are not specced; add blocks here when they are built.
