# 6. Runtime View

All scenarios run in the browser, in one page, with no network calls. `main.js` holds the state (`roster`, `avail`), and every change ends in a full re-render of the page. See the [Building Block View](05-building-block-view.md) for the modules and specs `../specs/001-player-roster.md` and `../specs/002-whatsapp-availability-import.md` for the requirements.

## Scenario 1: Start-up and loading

On page load `main.js` reads both stores, validates them, brings availability in step with the roster, and renders.

```mermaid
sequenceDiagram
    participant M as main.js
    participant R as roster.js
    participant A as availability.js
    participant S as localStorage
    M->>R: loadRoster(storage)
    R->>S: getItem(roster key)
    R-->>M: roster (+ error if unreadable or invalid)
    M->>A: loadAvailability(storage)
    A->>S: getItem("dnd-scheduler.availability")
    A-->>M: state (+ error if unreadable or invalid)
    M->>A: reconcile(state, roster)
    M->>A: rematch(state, roster)
    A-->>M: synced state + notices
    M->>S: saveAvailability, only if the state changed
    M->>M: render()
```

- Invalid or unreadable data gives an empty state plus an error message; it is not repaired.
- If browser storage is blocked, `getStorage()` falls back to a stub whose calls throw, so loading reports an error and saving fails softly.

## Scenario 2: Adding a player

1. The DM submits the add form. `main.js` calls `addPlayer(roster, name)`.
2. On a validation error, `commit()` shows the message and the roster is unchanged.
3. Otherwise `commit()` stores the new roster, calls `saveRoster`, and shows a warning if saving fails.
4. `commit()` then calls `syncAvailability`, which runs `reconcile` and `rematch`. Flagged messages whose sender now matches exactly one player are assigned and read, and the DM is told through notices.
5. If availability changed it is saved, then the page re-renders.

## Scenario 3: Importing a chat

```mermaid
sequenceDiagram
    participant U as availability-ui.js
    participant A as availability.js
    participant C as chat.js
    participant D as reader.js
    participant M as main.js
    participant S as localStorage
    U->>A: importChat(state, text, roster, now)
    A->>C: parseChat(text)
    C-->>A: messages (or error)
    loop each new message
        A->>A: skip if already imported (messageKey)
        A->>A: matchSender(sender, roster)
        alt time unreadable or no single player match
            A->>A: flag as unmatched with a reason
        else matched
            A->>D: readMessage(text, now)
            D-->>A: statements + notes
        end
    end
    A-->>U: new state + summary
    U->>M: apply(state)
    M->>S: saveAvailability
    M->>M: render()
```

- Re-pasting the same chat adds nothing: duplicates are skipped by sender, time and text.
- Parse errors are shown as feedback and the state is unchanged.
- The imported text and everything extracted from it stay on the device.

## Scenario 4: Correcting a statement

1. The DM opens the editor on a statement in `availability-ui.js` and submits it.
2. `updateStatement` runs `validateFields` (status, blocks, coverage, and at least one date inside the planning window of today up to 6 months ahead). On error the message is shown and the state is unchanged.
3. On success the statement's fields change, and a `read` statement becomes `corrected`. It keeps the original message time.
4. `apply()` in `main.js` saves and re-renders.
5. When several statements cover the same date and block, the newest `effectiveAt` wins, then the latest paste order (`winners`, `supersededIds`).
6. A later imported message replaces a correction only for the same player, date and block, and the DM is told through a notice.

Delete and hand-added statements follow the same path (`deleteStatement`, `addManualStatement`).

## Scenario 5: Removing and re-adding a player

```mermaid
sequenceDiagram
    participant U as User
    participant M as main.js
    participant R as roster.js
    participant A as availability.js
    U->>M: click Remove, confirm dialog
    M->>R: removePlayer(roster, id)
    M->>A: reconcile(avail, roster)
    A-->>M: player's statements and notes dropped, messages back to unmatched
    Note over M: state saved, page re-rendered
    U->>M: add a player with the same name
    M->>R: addPlayer(roster, name)
    M->>A: reconcile then rematch
    A-->>M: flagged messages assigned and read again, plus notices
```

- Removal needs a `window.confirm`.
- `reconcile` deletes the removed player's statements and notes, and returns their messages to flagged `unmatched` with a reason (spec 002 EC-9).
- Corrections and hand-added statements of the removed player are lost. Rematching re-reads the original message text, so these are not restored.
- Messages with an unreadable time are never auto-matched.
- If the new name matches more than one player (for example "Mira" and "Mira B"), the message stays flagged. The app never guesses.

## Error/Edge Case Scenarios

| Case | Handling |
|---|---|
| Stored data invalid or unreadable | Empty state plus an error message (roster and availability separately). |
| Save fails (storage blocked or full) | `saveRoster` or `saveAvailability` returns false. The page shows a warning that changes are lost on close. |
| Pasted text cannot be parsed | `importChat` returns an error. Nothing is imported. |
| Sender matches no player, or several | Message is flagged. The DM can assign it to a player or dismiss it (`assignMessage`, `dismissMessage`). |
| Message time unreadable | Flagged, even if the sender matches. |
| Invalid correction | `validateFields` error is shown and the state is unchanged. |
| Two tabs open | They share one localStorage and the last save wins (spec 001 EC-5). Not detected by the app. |
