# 10. Quality Requirements

Sources: the non-functional requirements and success criteria of [spec 001](../specs/001-player-roster.md) and [spec 002](../specs/002-whatsapp-availability-import.md). Context and constraints: [Introduction and Goals](01-introduction-and-goals.md), [Constraints](02-architecture-constraints.md).

## Quality Tree

```
Quality
├── Privacy
│   └── Q-01 Data never leaves the device
├── Reliability
│   ├── Q-02 Bad or blocked storage never shows corrupted data
│   ├── Q-03 No pasted message is silently lost
│   └── Q-04 Data survives close and reopen
├── Correctness / Accuracy
│   ├── Q-05 Acceptance scenarios pass
│   └── Q-06 Availability reader reaches 70%
├── Performance
│   ├── Q-07 Roster changes appear within 100 ms
│   └── Q-08 Import of 2,000 messages within 5 s
├── Capacity limits
│   ├── Q-09 Roster capped at 10 players
│   ├── Q-10 Paste capped at 2,000 messages
│   └── Q-14 Parties capped at 10
├── Data separation
│   ├── Q-12 Parties never mix data
│   └── Q-13 Pre-parties data is migrated, not lost
├── Usability
│   └── Q-11 10-player roster set up in under 2 minutes
└── Planned (spec 003, not built)
    ├── Q-15 Datumprikker paste of 60 dates and 8 participants within 2 s
    ├── Q-16 No participant silently dropped
    ├── Q-17 Paste capped at 60 dates and 8 participants
    ├── Q-18 Exact full-name matching only
    └── Q-19 Real export read without hand correction
```

## Quality Scenarios

Verification status: **Enforced in code** means the rule exists in the source but no test or check covers it. **Checked ad hoc** means the author exercised it once: logic with throwaway Node scripts, UI flows (parties, beer checkbox, days-of-the-week editor, note actions) by driving headless Chrome through the DevTools protocol. Those scripts are not committed and cannot be rerun. **Stated only** means nobody has verified it. The repository has no test runner, no linter and no CI, so no scenario below is covered by a repeatable automated check. Dark mode, the timing targets (Q-07, Q-08) and the 70% reading target (Q-06) are unverified.

| ID   | Quality Goal | Scenario | Expected Response | Priority | Source | Verification |
| ---- | ------------ | -------- | ----------------- | -------- | ------ | ------------ |
| Q-01 | Privacy | The DM pastes chat text and edits the roster. | No network call is made and no data leaves the browser. Everything is stored in `localStorage`. | High | 001 NFR-002, 002 NFR-002 | Enforced in code: no `fetch`, XHR or similar call exists in `src/`. The theme uses system fonts only, so no font request either. No automated check. |
| Q-02 | Reliability | Saved data is missing, unreadable or invalid, or the browser blocks storage. | The app starts with an empty state and a message, never shows corrupted data, and warns when a save fails. | High | 001 NFR-003, EC-4 | Enforced in code: load validation and `try/catch` around storage in `roster.js`, `availability.js`, `parties.js` and `main.js`. Checked ad hoc for the logic only (Node); blocked storage not tried in a browser. |
| Q-03 | Reliability | A pasted message cannot be read. | It becomes a note or a flag. Every message ends as a statement, a note, a flag or ignored chatter. | High | 002 NFR-003, SUC-003 | Stated only. No check counts outcomes against pasted messages. |
| Q-04 | Reliability | The DM closes and reopens the app in the same browser. | Roster, essential status, allowed-missing, imported availability and corrections are unchanged (100%). | High | 001 FR-010, SUC-003; 002 FR-017, SUC-004 | Checked ad hoc for save/load logic in Node. Reopen across a real browser restart not verified. |
| Q-05 | Correctness | All acceptance scenarios are run. | Spec 001 SC-001 to SC-020 and spec 002 SC-001 to SC-023 pass. | High | 001 SUC-001, 002 SUC-001 | Partly checked ad hoc: logic in Node, main UI flows in headless Chrome. No committed or repeatable test suite, and no record of which scenarios were covered. |
| Q-06 | Accuracy | The reader is run on a sample of the DM's real chat. | At least 70% of availability messages are read correctly without a hand correction. | Medium | 002 SUC-002 | Stated only. Unmeasured: no sample chat yet (spec 002 open question 1). The reader is heuristic and rule-based (English and Dutch). |
| Q-07 | Performance | The DM adds, removes or edits a player in a roster of up to 10. | The change is on screen within 100 ms. | Low | 001 NFR-001 | Stated only. Not measured. The page is fully re-rendered via `innerHTML` after each change. Unverified. |
| Q-08 | Performance | The DM pastes a chat of up to 2,000 messages. | The extracted result appears within 5 seconds. | Medium | 002 NFR-001 | Stated only. Not measured. |
| Q-09 | Capacity | The DM adds an 11th player. | It is rejected with a message ("limited to 10 players"). | Medium | 001 NFR-004, FR-013 | Enforced in code (`MAX_PLAYERS = 10` in `roster.js`). No automated test. |
| Q-10 | Capacity | The DM pastes more than 2,000 messages. | The paste is rejected with a message asking for less. | Medium | 002 NFR-004 | Enforced in code (`MAX_MESSAGES = 2000` in `chat.js`). No automated test. |
| Q-11 | Usability | A DM builds a 10-player roster, marks essential players and sets allowed-missing. | It takes under 2 minutes. | Low | 001 SUC-002 | Stated only. No user test done. |
| Q-12 | Data separation | The DM keeps two parties, adds players and imports a chat in one, then switches to the other, renames one, or deletes one. | Only the open party's roster, settings and availability are shown. Switching changes nothing. Deleting a party removes only its own data, and the last party cannot be deleted. | High | 001 FR-015, FR-018, FR-019, SC-016 to SC-018 | Enforced in code: one roster key and one availability key per party (`rosterKey(id)`, `availabilityKey(id)`), `deletePartyData` removes only that party's keys, `resetUi()` runs on switch. Checked ad hoc: logic in Node, switch/create/rename/delete in headless Chrome. Not repeatable. |
| Q-13 | Data separation | Data saved before parties existed (keys `dnd-scheduler.roster` and `dnd-scheduler.availability`) is present and the app starts. | Both become the first party, "The party", unchanged. The old keys are removed. The DM loses nothing. | High | 001 FR-021, SC-019, FR-010 | Enforced in code: migration in `loadParties` (`parties.js`) copies each old key to the party's key, then removes it. Checked ad hoc in Node. If storage is blocked during migration, the party starts empty (no data loss, since nothing was moved). Real browser upgrade from old data not verified. |
| Q-14 | Capacity | The DM creates an 11th party, or a party with an empty, over-50-character or duplicate name. | It is rejected with a message. | Medium | 001 FR-016, FR-020, SC-020 | Enforced in code (`MAX_PARTIES = 10` in `parties.js`, name rules in create/rename, list validation on load). Checked ad hoc in Node and headless Chrome. No committed test. |

### Planned scenarios (spec 003, not built)

[Spec 003](../specs/003-datumprikker-results-import.md) is a Draft and has no code. These scenarios are targets only. Nothing here is verified. Privacy (Q-01) and reload persistence (Q-04) are expected to apply to 003 as well (003 NFR-002, SUC-004).

| ID   | Quality Goal | Scenario | Expected Response | Priority | Source | Verification |
| ---- | ------------ | -------- | ----------------- | -------- | ------ | ------------ |
| Q-15 | Performance | The DM pastes an export of up to 60 dates and 8 participants. | The result is shown within 2 seconds. | Low | 003 NFR-001 | Planned. Not built, not measured. |
| Q-16 | Reliability | A participant in the paste cannot be matched to a player. | Every participant ends up matched, flagged or dismissed, and none are dropped silently (100%). | High | 003 NFR-003, SUC-003 | Planned. Not built. |
| Q-17 | Capacity | The DM pastes more than 60 dates or 8 participants. | The paste is rejected with a message asking for less. | Medium | 003 NFR-004 | Planned. Not built. |
| Q-18 | Correctness | A participant is named "Anniek" and the roster has "Anniek van der Helm". | They are different players: matching is on the exact full name only. | High | 003 FR-007 | Planned. Risk: `matchSender` in `availability.js` also accepts a prefix match, so reusing it as is would not meet this. |
| Q-19 | Accuracy | A real Datumprikker Excel export from the DM's group is pasted. | It is read correctly with no hand correction. | Medium | 003 SUC-002 | Stated only. No real export sample yet, and the accepted vote wordings (for example "Als het moet" as maybe) are unverified (spec 003 open question 1). |

## Gaps

- No scenario is verified by a committed, repeatable check. No test runner is set up.
- Q-06 depends on a real chat sample (spec 002 open question 1).
- Performance scenarios Q-07 and Q-08 need a measurement before they can be called met.
- Ad hoc checks (Node scripts, headless Chrome) were run once and not committed, so Q-12 to Q-14 and the rest cannot be rerun after a change.
- The dark theme (`prefers-color-scheme`) has never been viewed, so readability there is unverified.
- Migration (Q-13) has not been tried against real data from a real browser profile.
- Spec 003 quality targets (Q-15 to Q-19) have no code yet. Q-18 conflicts with the current `matchSender` prefix matching, and Q-19 needs a real export sample.
- Two tabs sharing one `localStorage` give last-write-wins (spec 001 EC-5). This is accepted behaviour, not a quality goal.
