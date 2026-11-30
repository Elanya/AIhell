# 6. Runtime View

All scenarios run in the browser, in one page, with no network calls. `main.js` holds the state (`parties`, plus `roster` and `avail` of the open party), and every change ends in a full re-render of the page. See the [Building Block View](05-building-block-view.md) for the modules and specs `../specs/001-player-roster.md` and `../specs/002-whatsapp-availability-import.md` for the requirements.

Storage keys used below: `dnd-scheduler.parties` (list of parties and the open one), `dnd-scheduler.roster.<partyId>` (`rosterKey`) and `dnd-scheduler.availability.<partyId>` (`availabilityKey`).

## Scenario 1: Start-up and loading

On page load `main.js` first loads the list of parties, then loads the roster and availability of the open party, validates them, brings availability in step with the roster, and renders.

```mermaid
sequenceDiagram
    participant M as main.js
    participant P as parties.js
    participant R as roster.js
    participant A as availability.js
    participant S as localStorage
    M->>P: loadParties(storage)
    P->>S: getItem("dnd-scheduler.parties")
    opt no usable party list
        P->>S: move old roster and availability keys into the first party, remove old keys
    end
    P-->>M: parties + open party (+ error if unreadable or invalid)
    M->>P: saveParties
    Note over M: loadActive() for the open party
    M->>R: loadRoster(storage, rosterKey(id))
    R-->>M: roster (+ error if unreadable or invalid)
    M->>A: loadAvailability(storage, availabilityKey(id))
    A-->>M: state (+ error if unreadable or invalid)
    M->>A: reconcile(state, roster)
    M->>A: rematch(state, roster)
    A-->>M: synced state + notices
    M->>S: saveAvailability, only if the state changed
    M->>M: render()
```

- Migration: when there is no valid party list, `loadParties` creates one party, "The party". Data saved before parties existed (keys `dnd-scheduler.roster` and `dnd-scheduler.availability`) is copied to that party's keys and the old keys are removed. A first run has nothing to move and starts empty.
- Invalid or unreadable data gives an empty state plus an error message; it is not repaired. An unreadable party list gives one fresh party and a message.
- If browser storage is blocked, `getStorage()` falls back to a stub whose calls throw, so loading reports an error and saving fails softly.

## Scenario 1b: Creating or switching a party

1. The DM picks another party in the party bar, or opens "New party", enters a name and submits. `main.js` calls `switchParty` or `createParty`, and `commitParties` applies the result.
2. On a validation error (empty or duplicate name, longer than 50 characters, more than 10 parties) the message is shown and nothing changes.
3. Otherwise `commitParties` stores the new list with `saveParties`. A new party becomes the open party.
4. If the open party changed, `resetUi()` in `availability-ui.js` clears everything typed or open for the old party, and `loadActive()` loads the roster and availability of the new party as in Scenario 1 (reload, `reconcile`, `rematch`). A new party has no stored data and starts empty.
5. The page re-renders.

Rename uses `renameParty` through the same path and does not reload any data. Delete asks for a `window.confirm`, then `deleteParty` refuses to remove the only party; otherwise `deletePartyData` removes that party's roster and availability keys, and the first remaining party opens if the deleted one was open.

## Scenario 2: Adding a player

1. The DM submits the add form. `main.js` calls `addPlayer(roster, name)`.
2. On a validation error, `commit()` shows the message and the roster is unchanged.
3. Otherwise `commit()` stores the new roster, calls `saveRoster`, and shows a warning if saving fails.
4. `commit()` then calls `syncAvailability`, which runs `reconcile` and `rematch`. Flagged messages whose sender now matches a single player (`matchSender`) are assigned and read, and the DM is told through notices.
5. If availability changed (`reconcile` and `rematch` return the same object when nothing changed) it is saved under the open party's availability key, then the page re-renders. The roster is saved under the open party's roster key.

Every roster change (add, remove, role, beer bribe, allowed missing) goes through the same `commit()` and so the same sync. See Scenario 5 for removal.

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
    M->>S: saveAvailability(availabilityKey(open party))
    M->>M: render()
```

- Re-pasting the same chat adds nothing: duplicates are skipped by sender, time and text.
- Parse errors are shown as feedback and the state is unchanged.
- The imported text and everything extracted from it stay on the device.

## Scenario 4: Correcting a statement

1. The DM opens the editor on a statement in `availability-ui.js` and submits it.
2. `updateStatement` runs `validateFields` (status, blocks, coverage, and at least one date inside the planning window of today up to 6 months ahead). On error the message is shown and the state is unchanged.
3. On success the statement's fields change, and a `read` statement becomes `corrected`. It keeps the original message time.
4. `applyAvailability()` in `main.js` saves under the open party's availability key and re-renders.
5. When several statements cover the same date and block, the newest `effectiveAt` wins, then the latest paste order (`winners`, `supersededIds`).
6. A later imported message replaces a correction only for the same player, date and block, and the DM is told through a notice.

Delete and hand-added statements follow the same path (`deleteStatement`, `addManualStatement`).

An unresolved note offers two actions: dismiss it (`deleteNote`, the note is removed and saved) or turn it into a hand-added statement, which opens that player's add-by-hand form (`addManualStatement`).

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

## Scenario 6 (Planned, spec 003, not built): Pasting poll results

Not implemented. This is the intended flow from the draft spec `../specs/003-datumprikker-results-import.md`. No module for it exists yet. Datumprikker is reached by manual copy-paste both ways, with no API and no network call.

1. The DM copies the cells from the Datumprikker Excel export and pastes them into the open party (FR-001). A plain copy of the results page loses the vote icons and is not supported.
2. A new reader parses dates (Dutch, for example "za 2 januari 2027"), participant names, votes and comments (FR-002, FR-003).
3. If the text is not a readable export, or an option has a time of day, nothing is imported and the DM is told why (FR-004, FR-016).
4. Each participant is matched to a roster player on an exact full-name match only. Zero or several matches are flagged, never guessed (FR-007, FR-010). Unknown vote wordings are flagged too (FR-017).
5. A re-paste replaces only votes read earlier. DM corrections and hand-set votes stay, and the DM is told where the new paste differs (FR-005).
6. Results and corrections are saved for the open party only (FR-006). Players without an answer on every date are listed as not replied (FR-011, FR-012).

Note: the existing `matchSender` in `availability.js` also accepts a prefix match, so it cannot be reused as is for step 4. See [Risks and Technical Debt](11-risks-and-technical-debt.md).

## Error/Edge Case Scenarios

| Case | Handling |
|---|---|
| Stored data invalid or unreadable | Empty state plus an error message (party list, roster and availability separately). |
| Invalid party action (empty or duplicate name, over 10 parties, deleting the only party) | Error message is shown and the party list is unchanged. |
| Save fails (storage blocked or full) | `saveParties`, `saveRoster` or `saveAvailability` returns false. The page shows a warning that changes are lost on close. |
| Pasted text cannot be parsed | `importChat` returns an error. Nothing is imported. |
| Sender matches no player, or several | Message is flagged. The DM can assign it to a player or dismiss it (`assignMessage`, `dismissMessage`). |
| Message time unreadable | Flagged, even if the sender matches. |
| Unresolved note not useful | The DM dismisses it (`deleteNote`) or enters the statement by hand. |
| Invalid correction | `validateFields` error is shown and the state is unchanged. |
| Two tabs open | They share one localStorage and the last save wins (spec 001 EC-5). Not detected by the app. |
