# 3. System Scope and Context

The system is a browser-only app with two pages. The DM page (`index.html`) lets a Dungeon Master (DM) keep one or more parties (up to 10), each with a player roster, read player availability out of pasted WhatsApp chat text, and build a date poll. The voting page (`poll.html`) is opened by players from a link and produces a reply code. There is no backend and no external system. See [Introduction and Goals](01-introduction-and-goals.md) for the goals and the specs `../specs/001-player-roster.md`, `../specs/002-whatsapp-availability-import.md` and `../specs/004-date-poll.md` for the features.

## Business Context

Two kinds of people use the system: the DM (on the DM page) and the players (on the voting page). WhatsApp is the only channel between them, and it is not connected to the system: the DM and the players copy and paste text by hand. Datumprikker.nl is no longer used; the earlier plan (spec 003) was replaced by the app's own date poll (spec 004).

```mermaid
flowchart LR
    DM([Dungeon Master])
    P([Players])
    WA[WhatsApp group chat<br/>outside the system]
    App[D&D Scheduler<br/>DM page]
    Vote[Voting page<br/>poll.html]

    WA -. "DM copies chat text" .-> DM
    DM -- "roster, pasted chat text,<br/>pasted reply codes, corrections" --> App
    App -- "warnings, availability,<br/>poll link, votes table" --> DM
    DM -. "DM pastes poll link into chat" .-> WA
    WA -. "players open the link" .-> P
    P -- "name and yes/maybe/no per option" --> Vote
    Vote -- "reply code" --> P
    P -. "players paste reply code into chat" .-> WA
```

| Communication Partner | Inputs | Outputs |
| --------------------- | ------ | ------- |
| Dungeon Master (user of the DM page) | Parties (create, rename, switch, delete), players (add/remove, essential or optional, "bribed with beer"), allowed-missing setting, pasted WhatsApp chat text, assignment or dismissal of unmatched senders, notes dismissed or turned into statements, corrections, poll dates or ranges (dd-mm-yyyy, day or night block), pasted reply codes (or a whole chat), assignment or dismissal of flagged names, edited votes | Roster with warning when too few essential players are available, parsed messages with detected availability (English and Dutch), notes, poll link (with copy button), votes table with a "can come" row, list of players who have not replied |
| Players (users of the voting page) | Their name and a yes/maybe/no answer for every poll option | A reply code `DND1.<poll id>.<payload>` with a copy button, which the player sends back through WhatsApp |
| WhatsApp (channel and chat source) | None. Not connected | None. Only manual copy and paste: the DM copies chat text and reply codes in, and pastes the poll link out |

The poll travels in the link (URL hash) and the replies travel in the reply codes, so no server holds either. Reply codes are not signed: the name in a code is self-declared, so anyone with the link can send a code under another player's name. The DM's review and corrections are the only mitigation (see [Risks and Technical Debt](11-risks-and-technical-debt.md)).

## Technical Context

Everything runs in the user's browser. The built files (`index.html`, `poll.html` and assets in `dist/`) are static and are meant to be published on GitHub Pages so players can open the voting page. The page makes no runtime network request: no fetch, XHR or WebSocket, system fonts only, no external images. Chat text, rosters, availability and polls stay on the DM's device (NFR-002 in the specs); the poll options only leave it inside the link the DM chooses to share.

```mermaid
flowchart LR
    DM([DM])
    P([Player])
    subgraph Host["GitHub Pages (static files)"]
        Files[index.html, poll.html, assets]
    end
    subgraph DMB["DM's browser"]
        UI[index.html + src/main.js]
        LS[(localStorage)]
    end
    subgraph PB["Player's browser"]
        Vote[poll.html + src/poll-page.js]
    end

    Files -. "page load only" .-> UI
    Files -. "page load only" .-> Vote
    DM -- "keyboard, mouse, paste" --> UI
    UI -- "read/write JSON" --> LS
    P -- "name and answers" --> Vote
    Vote -. "poll read from URL hash, nothing sent" .- Files
```

| Technical Interface | Description |
| ------------------- | ----------- |
| Browser UI (DOM) | DM page rendered by `src/main.js`, `src/availability-ui.js` and `src/poll-ui.js`; voting page rendered by `src/poll-page.js`. Chat text and reply codes enter through plain `<textarea>` or input fields. The copy buttons use `navigator.clipboard` |
| Browser `localStorage` (DM page only) | `dnd-scheduler.parties` holds the list of parties and which is open. Each party has `dnd-scheduler.roster.<partyId>`, `dnd-scheduler.availability.<partyId>` and `dnd-scheduler.poll.<partyId>` (one poll per party: options, replies, seq). Data saved before parties existed is moved into the first party, "The party". Deleting a party removes its keys, including the poll key. JSON, validated on load; invalid data gives an empty state plus a message; a failed save shows a warning. Two open tabs share the same storage, last save wins. The voting page uses no storage |
| URL hash (poll link) | The poll (options) is base64url JSON in the hash of the `poll.html` link, built by `pollLink` in `src/poll.js`. The hash is never sent to a server |
| Reply code (text) | `DND1.<8-hex poll id>.<base64url JSON>` with name, yes/maybe/no answers and time. Produced by the voting page, read by `importReplies` on the DM page. A code for another poll is ignored |
| Static hosting (GitHub Pages) | `.github/workflows/deploy.yml` builds with Node 22 and deploys `dist/` on every push to `main` (and manually). Live address: `https://elanya.github.io/AIhell/`, voting page `https://elanya.github.io/AIhell/poll.html`. `vite.config.js` sets `base: './'` so the app works from that subpath. GitHub Pages is switched on and both pages answer (checked 2026-11-30). Hosting only delivers files; there is no runtime dependency on it afterwards |

### Interfaces that do NOT exist

- No server, no database and no API: no `fetch`, XHR or WebSocket in `src/`. Hosting is static files only.
- No Datumprikker.nl integration, neither by API nor by copy-paste. It is no longer used (spec 003 is superseded by spec 004).
- No WhatsApp integration (no API, bot, or live connection). Chat text, poll link and reply codes move by manual copy and paste only.
- No shared storage between DM and players: the DM's data lives in one browser profile; players store nothing.
- No authentication, accounts or signed replies; no third-party services or analytics.
- No file upload (for example a WhatsApp export file) and no file download or export.
- No Jira, Confluence or other tracker integration inside the app.

See [Solution Strategy](04-solution-strategy.md) and [Building Block View](05-building-block-view.md) for how the modules are organised.
