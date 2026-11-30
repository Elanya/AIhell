# 6. Runtime View

All scenarios run in the browser with no network calls. The DM app is one page; the voting page (`poll.html`, Scenario 7) is a second, standalone page. `main.js` holds the state (`parties`, plus `roster`, `avail` and `poll` of the open party), and every change ends in a full re-render of the page. See the [Building Block View](05-building-block-view.md) for the modules and specs `../specs/001-player-roster.md`, `../specs/002-whatsapp-availability-import.md` and `../specs/004-date-poll.md` for the requirements.

Storage keys used below: `dnd-scheduler.parties` (list of parties and the open one), `dnd-scheduler.roster.<partyId>` (`rosterKey`), `dnd-scheduler.availability.<partyId>` (`availabilityKey`) and `dnd-scheduler.poll.<partyId>` (`pollKey`). One more key, `dnd-scheduler.folds`, is device-wide and holds which sections are folded (Scenario 12).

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

Rename uses `renameParty` through the same path and does not reload any data. Delete asks for a `window.confirm`, then `deleteParty` refuses to remove the only party; otherwise `deletePartyData` removes that party's roster, availability and poll keys, and the first remaining party opens if the deleted one was open.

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

## Scenario 6: The DM builds a poll and copies the link

Spec `../specs/004-date-poll.md`. The poll of the open party lives in `poll` in `main.js` and is rendered by `poll-ui.js` in `<section id="poll">`.

1. The DM adds one option (`addOption`) or a range with a day/night block and an optional weekday filter (`addRange`). Dates outside today up to 6 months ahead, duplicates and more than 30 options give an error and no change. A range skips dates outside the window.
2. Every change goes through `withOptions`, which sorts the options and drops replies whose poll id no longer matches the new options. The poll id is a hash of the options.
3. `applyPoll` in `main.js` saves the poll under `dnd-scheduler.poll.<partyId>` and re-renders.
4. `poll-ui.js` builds the link with `pollLink(base, options)`: the poll page address (`poll.html` next to the app) plus `#` and the base64url-encoded options. The options are in the URL hash, so the browser never sends them to a server.
5. The DM presses the copy button (`navigator.clipboard.writeText`) and pastes the link in WhatsApp.

## Scenario 7: A player votes on the voting page

```mermaid
sequenceDiagram
    participant P as Player
    participant V as poll-page.js
    participant L as poll.js
    P->>V: opens poll.html#(encoded options)
    V->>L: decodePoll(hash)
    alt link damaged
        V-->>P: "This link is not valid"
    else valid
        V-->>P: name field and yes / maybe / no per option
        P->>V: name and an answer on every option
        V->>L: encodeReply(pollId, name, answers, now)
        L-->>V: DND1.(poll id).(payload)
        V-->>P: reply code with copy button
    end
    P->>P: sends the code to the WhatsApp group
```

- The page is standalone: no roster, no storage and no network. It only reads the URL hash.
- The submit button stays disabled until a name and an answer for every option are given. Changing the name or an answer hides the old code.
- The reply code is not signed. The name is self-declared (see [Risks and Technical Debt](11-risks-and-technical-debt.md)).

## Scenario 8: The DM pastes reply codes

```mermaid
sequenceDiagram
    participant U as poll-ui.js
    participant L as poll.js
    participant M as main.js
    participant S as localStorage
    U->>L: importReplies(state, text, roster, now)
    L->>L: findCodes(text), then decodeReply(code)
    loop each code
        alt unreadable, or wrong number of answers
            L->>L: count as invalid
        else other poll id
            L->>L: ignore
        else same name and time already read (or dismissed)
            L->>L: skip
        else
            L->>L: matchName(name, roster), exact full name
            Note over L: one match: matched. zero or several: flagged
        end
    end
    L-->>U: new state + summary and notices
    U->>M: apply(state)
    M->>S: savePoll(dnd-scheduler.poll.(partyId))
    M->>M: render()
```

1. The DM pastes one code or a whole chat; only text that fits `DND1.<8 hex>.<payload>` is taken. No poll options or no codes gives an error and no change.
2. `matchName` compares normalised full names (trim, collapsed spaces, case-insensitive). A name that matches no player or more than one player (for example "Anniek" next to "Anniek van der Helm") is flagged and never guessed. This is deliberately stricter than `matchSender` in `availability.js`, which also accepts prefixes.
3. If the player already has a reply, an older or equal code is skipped. A newer code replaces it, and the DM gets a notice when it replaces corrections or hand-set votes.
4. A flagged reply is shown with a player picker: `assignReply` matches it (keeping the newest reply per player), `dismissReply` removes it from view. A dismissed code is not re-added by a later paste.
5. The DM can also set a vote by hand (`setVote`): a read reply becomes `corrected`, and a player without a reply gets a hand-made one. Players without any answer are listed as not replied (`hasReplied`).

## Scenario 9: A roster change re-syncs the poll

1. Any roster change (add, remove, role, beer bribe, allowed missing) goes through `commit()` in `main.js`, which saves the roster and runs `syncAvailability` (Scenario 2), then `syncPoll(poll, roster)`.
2. `syncPoll` sets a matched reply of a removed player back to flagged. A flagged reply whose name now matches exactly one player is matched, so re-adding a player with the same name restores their reply (corrections made to it stay, since the reply itself is kept).
3. When nothing changed `syncPoll` returns the same object and nothing is saved. Otherwise `commit()` saves the poll and the page re-renders.
4. `loadActive()` runs the same `syncPoll` on start-up and when switching party, and saves if it changed anything.

## Scenario 10: The resolution is computed on every render

The "Resolution" section stores nothing. `render()` in `main.js` calls `renderResolution` with the current `roster`, `avail` and `poll`, so any change (a roster edit, a statement correction, a pasted chat, a reply code, a poll option) is reflected on the next render. Pure logic is in `resolution.js`, markup in `resolution-ui.js`.

```mermaid
sequenceDiagram
    participant M as main.js
    participant U as resolution-ui.js
    participant X as resolution.js
    participant A as availability.js
    M->>U: renderResolution(container, roster, avail, poll)
    alt roster has no players
        U-->>M: "Add players to the roster first."
    else
        U->>X: resolve(roster, avail, poll, now)
        X->>A: winners(avail, playerId, now), per player
        X-->>U: needed + rows (playable, possible, blocked)
        U->>X: suggest(roster, avail, poll, now, 10)
        X-->>U: up to 10 dates that are not in the poll
        U-->>M: HTML: rules, poll dates, suggestions
    end
```

1. For every poll option and player, `answerFor` takes the poll vote if the player voted. Otherwise it takes the WhatsApp winner for that date and block (available is yes, tentative is maybe, unavailable is no), otherwise "unknown". A poll yes against a chat no (or the reverse) is marked as a conflict; the poll vote is used.
2. `classify` gives each date and block a level. **Playable**: every essential player (`isEssential`, which includes the beer-bribed) is a yes and the yeses reach `minimumRequired(roster)`. **Possible**: not playable, no essential player said no, and it would be playable if all maybes and unknowns became yes. **Blocked**: otherwise, with reasons.
3. `resolve` sorts the poll's own options playable, possible, blocked. Blocked rows are shown in a fold.
4. `suggest` goes through every date from tomorrow to the end of the 6-month window, day and night, skips dates already in the poll, and counts only the WhatsApp availability (no poll votes). It keeps the non-blocked ones, sorts them playable first, then fewest no, most yes, fewest unknown, earliest, and returns at most 10.
5. Dates are classified against the current time (`new Date()`) each render, so the result changes as days pass without any stored state.

## Scenario 11: The DM adds a suggested date to the poll

1. Each suggestion has an "Add to poll" button, disabled when `canAddToPoll` is false (30 options already).
2. On click, `resolution-ui.js` reads the date and block from the row's `data-suggest` key. If the poll has replies, it asks `window.confirm`: adding a date makes a new poll and the replies so far are removed. Cancel changes nothing.
3. `addOption(poll, date, block, now)` validates (inside the window, no duplicate, at most 30). On error nothing happens.
4. `addOption` goes through the same path as Scenario 6: the options are sorted and the poll id (hash of the options) changes, so replies of the old poll id are dropped.
5. `ctx.apply` is `applyPoll` in `main.js`: it saves under `dnd-scheduler.poll.<partyId>` and re-renders, so the date moves from the suggestions into the poll's dates and the Date poll section.
6. A link that was already shared carries the old options and the old poll id. Reply codes made from it no longer match, and `importReplies` ignores them. The DM has to copy and share the new link.

## Scenario 12: Folding a section and keeping it folded

The page is redrawn with `innerHTML` after every change, which would normally reset every `<details>`. So the open or closed state is kept in `main.js` and in storage.

1. At module load `main.js` reads `dnd-scheduler.folds` (a JSON object of section name to boolean; anything else, or a read error, gives `{}`). A missing entry means open.
2. `render()` writes each section (`players`, `session`, `availability`, `poll`, `resolution`) as `<details class="fold" data-fold="...">` with `open` unless its entry is `false`.
3. After the markup is set, `render()` adds a `toggle` listener to each fold. When the open state differs from the stored one it calls `setFolds({ ...folds, [key]: d.open })`, which saves the object under `dnd-scheduler.folds`. The listener runs when the browser opens or closes a fold and, because it only saves on a difference, not when `render()` creates a fold in its remembered state.
4. The next re-render, for example after a roster change, builds the folds from `folds` again, so the section stays as the user left it. A reload does the same through step 1.
5. "Collapse all" and "Expand all" set every key in `FOLDS` to false or true, save, and call `render()`.
6. The fold state is the same for every party. If storage is blocked, the choice is kept in memory and lost on reload (the save error is swallowed, no message).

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
| Poll link damaged | `decodePoll` returns null and the voting page shows "This link is not valid". |
| Reply code unreadable, for another poll, or already read | Counted as invalid, ignored or skipped in the import summary. Nothing changes for them. |
| Reply name matches no player or several | Flagged. The DM assigns or dismisses it (`assignReply`, `dismissReply`). |
| No players on the roster | The Resolution section shows "Add players to the roster first." and `suggest` returns nothing. |
| Poll is full (30 options) | "Add to poll" is disabled on suggestions and the section says the poll is full. |
| "Add to poll" with replies present | The DM must confirm; adding changes the poll id and removes the replies. Cancel leaves the poll as it was. |
| Stored folds invalid or storage blocked | Every section starts open. The choice is kept only until reload; no message is shown. |
| Two tabs open | They share one localStorage and the last save wins (spec 001 EC-5). Not detected by the app. |
