# 3. System Scope and Context

The system is a single-page browser app that helps a Dungeon Master (DM) keep one or more parties (up to 10), each with a player roster, and read player availability out of pasted WhatsApp chat text. It has no backend and no external systems. See [Introduction and Goals](01-introduction-and-goals.md) for the goals and the specs `../specs/001-player-roster.md` and `../specs/002-whatsapp-availability-import.md` for the features.

## Business Context

The only actor is the DM. WhatsApp is a source of text, not a connected system: the DM copies chat text by hand and pastes it in. Datumprikker.nl is planned to be used the same way in both directions (see below), but is not built.

```mermaid
flowchart LR
    DM([Dungeon Master])
    WA[WhatsApp group chat<br/>outside the system]
    App[D&D Scheduler<br/>browser app]

    WA -. "DM copies text manually" .-> DM
    DM -- "party names, player names, roster rules,<br/>pasted chat text, corrections" --> App
    App -- "roster warnings, parsed messages,<br/>detected availability, notes" --> DM
```

| Communication Partner | Inputs | Outputs |
| --------------------- | ------ | ------- |
| Dungeon Master (user) | Parties (create, rename, switch, delete), players (add/remove, essential or optional, "bribed with beer"), allowed-missing setting, pasted WhatsApp chat text, assignment or dismissal of unmatched senders, unresolved notes dismissed or turned into hand-added statements, corrections to detected statements, dates typed as dd-mm-yyyy | Roster with warning when too few essential players are available (the minimum required is derived from roster size and allowed-missing), parsed messages with detected availability (English and Dutch), notes, load/save messages |
| WhatsApp (chat source) | None. Not connected | None. Only the DM's manual copy and paste links it to the system |
| Datumprikker.nl (poll service) | **Planned, not built.** Poll results: the DM pastes cells copied from the Datumprikker Excel export (specced as draft in `../specs/003-datumprikker-results-import.md`, stories 009-012). A plain copy of the results page loses the yes/maybe/no icons and is not supported | **Planned, not built.** Poll text the DM copies out of the app and pastes into Datumprikker (stories 006-008, deferred, no spec). Not connected: no API call, only the DM's manual copy and paste |

### Planned: Datumprikker.nl via copy-paste

Decision recorded in the story map: Datumprikker.nl is used by copy-paste both ways, with no API, no backend, and nothing leaving the device other than what the DM pastes by hand. Spec 003 (Draft) covers only the inbound results import: whole-day options, one poll per party, exact full-name matching of participants to roster players. Stories 013-014 are not specced. Nothing of this exists in `src/` yet.

```mermaid
flowchart LR
    DM([DM])
    App[D&D Scheduler<br/>browser app]
    DP[Datumprikker.nl<br/>outside the system]

    App -. "PLANNED: poll text" .-> DM
    DM -. "PLANNED: DM pastes poll text" .-> DP
    DP -. "PLANNED: DM copies cells from Excel export" .-> DM
    DM -. "PLANNED: pasted results" .-> App
```

## Technical Context

Everything runs in the user's browser. Source is served as static files by Vite (`npm run dev`, `npm run build`, `npm run preview`); no hosting is configured in the repo. Chat text and everything extracted from it stay on the device (NFR-002 in both specs). The fantasy theme uses system fonts only, so the page makes no font or other network request.

```mermaid
flowchart LR
    DM([DM])
    subgraph Browser
        UI[index.html + src/main.js<br/>UI via innerHTML]
        LS[(localStorage)]
    end

    DM -- "keyboard, mouse, paste into textarea" --> UI
    UI -- "read/write JSON" --> LS
```

| Technical Interface | Description |
| ------------------- | ----------- |
| Browser UI (DOM) | Page rendered by `src/main.js` and `src/availability-ui.js`, including the party bar and party heading. Chat text enters through a plain `<textarea>` the DM pastes into |
| Browser `localStorage` | Per-party layout. `dnd-scheduler.parties` (`src/parties.js`) holds the list of parties and which is open. Each party has its own roster key `dnd-scheduler.roster.<partyId>` (`rosterKey` in `src/roster.js`) and availability key `dnd-scheduler.availability.<partyId>` (`availabilityKey` in `src/availability.js`). Data saved before parties existed (the old keys `dnd-scheduler.roster` and `dnd-scheduler.availability`) is moved into the first party, "The party", and the old keys are removed. Deleting a party removes its two keys. JSON, validated on load. Invalid or unreadable data gives an empty state plus a message; a failed save shows a warning. Two open tabs share the same storage, last save wins |
| Static file delivery | Vite dev server or build output in `dist/` only delivers the app. No runtime dependency on it afterwards |

### Interfaces that do NOT exist

- No network calls: no `fetch`, XHR or WebSocket in `src/`. No server, API or database.
- No WhatsApp integration (no API, bot, or live connection). Input is manual paste only.
- No Datumprikker.nl integration: no API call and no poll text generation or result reading yet (spec 003 is a draft). The planned channel is manual copy-paste only, never an API.
- No file upload (for example a WhatsApp export file) and no file download or export.
- No third-party services, analytics or authentication; no user accounts.
- No Jira, Confluence or other tracker integration inside the app.
- No sharing between devices or users: data lives in one browser profile only.

See [Solution Strategy](04-solution-strategy.md) and [Building Block View](05-building-block-view.md) for how the modules inside the browser are organised.
