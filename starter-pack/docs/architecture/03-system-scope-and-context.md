# 3. System Scope and Context

The system is a single-page browser app that helps a Dungeon Master (DM) keep a player roster and read player availability out of pasted WhatsApp chat text. It has no backend and no external systems. See [Introduction and Goals](01-introduction-and-goals.md) for the goals and the specs `../specs/001-player-roster.md` and `../specs/002-whatsapp-availability-import.md` for the features.

## Business Context

The only actor is the DM. WhatsApp is a source of text, not a connected system: the DM copies chat text by hand and pastes it in.

```mermaid
flowchart LR
    DM([Dungeon Master])
    WA[WhatsApp group chat<br/>outside the system]
    App[D&D Scheduler<br/>browser app]

    WA -. "DM copies text manually" .-> DM
    DM -- "player names, roster rules,<br/>pasted chat text, corrections" --> App
    App -- "roster warnings, parsed messages,<br/>detected availability, notes" --> DM
```

| Communication Partner | Inputs | Outputs |
| --------------------- | ------ | ------- |
| Dungeon Master (user) | Players (add/remove, essential or optional), allowed-missing and minimum-required settings, pasted WhatsApp chat text, assignment or dismissal of unmatched senders, corrections to detected statements | Roster with warning when too few essential players are available, parsed messages with detected availability (English and Dutch), notes, load/save messages |
| WhatsApp (chat source) | None. Not connected | None. Only the DM's manual copy and paste links it to the system |

## Technical Context

Everything runs in the user's browser. Source is served as static files by Vite (`npm run dev`, `npm run build`, `npm run preview`); no hosting is configured in the repo. Chat text and everything extracted from it stay on the device (NFR-002 in both specs).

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
| Browser UI (DOM) | Page rendered by `src/main.js` and `src/availability-ui.js`. Chat text enters through a plain `<textarea>` the DM pastes into |
| Browser `localStorage` | Two keys: `dnd-scheduler.roster` (`src/roster.js`) and `dnd-scheduler.availability` (`src/availability.js`). JSON, validated on load. Invalid or unreadable data gives an empty state plus a message; a failed save shows a warning. Two open tabs share the same storage, last save wins |
| Static file delivery | Vite dev server or build output in `dist/` only delivers the app. No runtime dependency on it afterwards |

### Interfaces that do NOT exist

- No network calls: no `fetch`, XHR or WebSocket in `src/`. No server, API or database.
- No WhatsApp integration (no API, bot, or live connection). Input is manual paste only.
- No file upload (for example a WhatsApp export file) and no file download or export.
- No third-party services, analytics or authentication; no user accounts.
- No Jira, Confluence or other tracker integration inside the app.
- No sharing between devices or users: data lives in one browser profile only.

See [Solution Strategy](04-solution-strategy.md) and [Building Block View](05-building-block-view.md) for how the modules inside the browser are organised.
