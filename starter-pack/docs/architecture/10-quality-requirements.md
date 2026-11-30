# 10. Quality Requirements

Sources: the non-functional requirements and success criteria of [spec 001](../specs/001-player-roster.md), [spec 002](../specs/002-whatsapp-availability-import.md) and [spec 004](../specs/004-date-poll.md). Spec 003 (Datumprikker import) was superseded by spec 004 and never built, so its planned scenarios are gone. Context and constraints: [Introduction and Goals](01-introduction-and-goals.md), [Constraints](02-architecture-constraints.md).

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
└── Date poll (spec 004)
    ├── Q-15 Link and codes hold only options, names and votes
    ├── Q-16 No pasted reply code silently lost
    ├── Q-17 Exact full-name matching only
    ├── Q-18 Voting page usable on a phone
    ├── Q-19 Poll capped at 30 options
    ├── Q-20 Resolution classifies dates correctly
    ├── Q-21 Suggestions come from WhatsApp availability only
    └── Q-22 Folded sections keep their state
```

## Quality Scenarios

Verification status: **Enforced in code** means the rule exists in the source but no test or check covers it. **Checked ad hoc** means the author exercised it once: logic with throwaway Node scripts, UI flows (parties, beer checkbox, days-of-the-week editor, note actions) by driving headless Chrome through the DevTools protocol. Those scripts are not committed and cannot be rerun. **Stated only** means nobody has verified it. The repository has no test runner and no linter. The only workflow (`.github/workflows/deploy.yml`) builds and deploys; it runs no checks. So no scenario below is covered by a repeatable automated check. Dark mode (including the poll section), the timing targets (Q-07, Q-08), the 70% reading target (Q-06) and the voting flow end to end in a browser are unverified. The `poll.js` logic behind Q-15 to Q-19 was checked with about 33 throwaway Node checks that are not committed. The `resolution.js` logic behind Q-20 and Q-21 was checked with about 17 throwaway Node checks (not committed) plus screenshots in a headless browser. The foldable sections (Q-22) were not clicked through.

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

### Date poll scenarios (spec 004, implemented)

[Spec 004](../specs/004-date-poll.md) is implemented as a first version. Q-01 (no network) applies to the DM's app only: the voting page is a public static page, but the code in `src/` makes no `fetch` or XHR call. Q-04 (reload persistence) is also expected for the poll (004 FR-015, SC-008); it is stored under `dnd-scheduler.poll.<partyId>`.

| ID   | Quality Goal | Scenario | Expected Response | Priority | Source | Verification |
| ---- | ------------ | -------- | ----------------- | -------- | ------ | ------------ |
| Q-15 | Privacy | The DM shares the poll link and players send reply codes. | The DM's roster, chat and availability never leave the device. The link holds only the options (in the URL hash, which a browser does not send to a server) and a code holds only a name, votes and a time. | High | 004 NFR-001 | Enforced in code: `encodePoll` and `encodeReply` in `poll.js` carry only those fields, and `poll-page.js` has no roster, storage or network access. Checked ad hoc: encode/decode round trips in Node. Not checked in a browser. Known limit: codes are not signed, so anyone with the link can send a code under another player's name. Only the DM's review and corrections mitigate this. |
| Q-16 | Reliability | The DM pastes codes or a whole chat, including a code for an old poll, a damaged code, a repeat from the same player and a name matching no one. | Every code ends up read, flagged or ignored (counted in a message), never lost silently. A later code replaces an earlier one, and a DM correction is not replaced by an older re-paste. | High | 004 NFR-002, SUC-003, FR-008, FR-009, FR-014, EC-2, EC-3 | Enforced in code: `importReplies`, `findCodes`, `decodeReply`. Checked ad hoc in Node (part of the 33 checks). No count of outcomes against pasted codes in a real chat. |
| Q-17 | Correctness | A code arrives for "Anniek" and the roster has "Anniek" and "Anniek van der Helm", or only the latter. | Matching is on the exact full name only (trimmed, spaces collapsed, case-insensitive). No match or several matches is flagged, never guessed. | High | 004 FR-010, SC-005 | Enforced in code: `matchName` in `poll.js`, deliberately separate from the prefix-tolerant `matchSender` in `availability.js` (002 EC-8). Checked ad hoc in Node. |
| Q-18 | Usability | A player opens the link on a phone. | The voting page works without sign-in, shows every option, and gives a copyable code only after every option has a vote. | Medium | 004 NFR-003, FR-005, FR-006, SC-003 | Stated only for the phone part: `poll.html` has a viewport meta tag and `style.css` has a narrow-width rule, but it was never opened on a phone or in a narrow window, and the voting flow was not clicked through end to end. |
| Q-19 | Capacity | The DM adds a 31st option, or a range that would pass 30. | It is refused with a message. A link with more than 30 options is also rejected when decoded. | Medium | 004 FR-003, 9.2 | Enforced in code (`MAX_OPTIONS = 30` in `poll.js`, checked in `addOption`, `addRange`, `decodePoll` and `loadPoll`). Checked ad hoc in Node. |

### Resolution and foldable sections (spec 004, implemented)

The resolution (`resolution.js`, rendered by `resolution-ui.js`) combines poll votes and WhatsApp availability against the roster rules. Marking: **Verified** = exercised by the throwaway checks named above; **Stated only** = nobody has checked it.

| ID   | Quality Goal | Scenario | Expected Response | Priority | Source | Verification |
| ---- | ------------ | -------- | ----------------- | -------- | ------ | ------------ |
| Q-20 | Correctness | The roster has essential players (marked or beer-bribed) and an allowed-missing setting. Poll votes and chat availability are mixed, including a yes against a no for the same player. | A date and block is playable only if every essential player is a yes and the yes count reaches roster size minus allowed-missing. It is possible if not playable, no essential player said no, and it would be playable with every maybe and unknown as yes. Otherwise it is blocked, with reasons. The poll vote wins over chat, and a yes-versus-no disagreement is flagged. Order: playable, possible, blocked. | High | 004 FR-001, FR-002, FR-016, FR-017, SC-001 | Verified (checked ad hoc): about 17 throwaway Node checks, not committed, so not repeatable. Also screenshots in a headless browser. Not clicked through in a real browser. Dark mode not checked. |
| Q-21 | Correctness | The DM looks at suggestions for dates not in the poll. | At most 10 dates from tomorrow to the end of the 6-month window, day and night, from WhatsApp availability only, where no essential player said no and enough players have not said no. Playable first, then fewest no, most yes, fewest unknown, earliest. "Add to poll" confirms first if replies exist, because it changes the poll id and removes them. No suggestion can push the poll past 30 options (`canAddToPoll`). | High | 004 FR-018, FR-019, SC-009 | Verified (checked ad hoc) for the ordering and limit in Node, same 17 checks. The confirm and the removal of replies were not clicked through. Known behaviour: when nobody has posted positive messages, quiet dates can fill the list as "possible". |
| Q-22 | Usability | The DM folds some of the five sections (Players, Session size, WhatsApp availability, Date poll, Resolution), changes something and reloads. | Each section keeps its open or closed state across the full re-render and a reload. A missing entry means open. "Collapse all" and "Expand all" work. | Low | Not in a spec | Stated only. Enforced in code: native `<details class="fold">` in `main.js`, state kept under `dnd-scheduler.folds` (device-wide, not per party). Not clicked through, no check run, dark mode not viewed. |

## Gaps

- No scenario is verified by a committed, repeatable check. No test runner is set up.
- Q-06 depends on a real chat sample (spec 002 open question 1).
- Performance scenarios Q-07 and Q-08 need a measurement before they can be called met.
- Ad hoc checks (Node scripts, headless Chrome) were run once and not committed, so Q-12 to Q-14 and the rest cannot be rerun after a change.
- The dark theme (`prefers-color-scheme`) has never been viewed, so readability there is unverified.
- Migration (Q-13) has not been tried against real data from a real browser profile.
- Date poll (Q-15 to Q-19): only the `poll.js` logic was checked (throwaway Node scripts, not committed). The voting page was never clicked through end to end, never tried on a phone, and the poll section was never viewed in dark mode.
- Reply codes are not signed (Q-15): a name is self-declared, so a forged or mistaken code can only be caught by the DM.
- The site is public on GitHub Pages and the voting page renders from a real poll link (checked in a headless browser, 2026-11-30). Nobody has yet voted end to end on a phone.
- Resolution (Q-20, Q-21): logic checked once with throwaway scripts, not committed. Not clicked through in a real browser, dark mode of the poll, resolution and folded sections not checked. Known behaviours: the chat reader attributes a "can't" only to the sender ("Joe can't, Thorin neither" counts only Joe), and "Add to poll" or removing an option changes the poll id, which invalidates a shared link and removes replies (with a confirm).
- Foldable sections (Q-22) are stated only.
- Two tabs sharing one `localStorage` give last-write-wins (spec 001 EC-5). This is accepted behaviour, not a quality goal.
