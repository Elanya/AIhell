# Feature Specification: WhatsApp Availability Import

<!--
  TEMPLATE INSTRUCTIONS
  =====================
  Fill in each section focusing on WHAT the feature does and WHY - not HOW it should
  be implemented.

  Usage:
  - One spec per feature or functional slice; a spec may cover one or more stories
  - Feature ID: the next free spec number in docs/specs/, independent of story numbers
  - Store in docs/specs/ and version-control alongside your code
  - Use [NEEDS CLARIFICATION: question] markers for unresolved decisions (max 3)
  - Remove optional sections that don't apply - don't leave them as N/A
  - Reference your arc42 architecture docs where relevant rather than duplicating them
-->

## 1. Overview

| Field           | Value                                                                       |
| --------------- | --------------------------------------------------------------------------- |
| Feature ID      | 002                                                                         |
| Stories         | 003, 004, 005                                                               |
| Status          | Draft                                                                       |
| Author          | Elanya                                                                      |
| Created         | 2026-11-30                                                                  |
| Last updated    | 2026-11-30                                                                  |
| Epic / Parent   | D&D Session Scheduler, activity "Import WhatsApp availability"              |
| Arc42 reference | `docs/architecture/`; see 9.3                                               |

### 1.1 Problem Statement

Players state their availability in the WhatsApp group by picking dates, then keep revising it in free-form messages such as "I may have office days on Tuesdays from February, and maybe one more". The DM has to read the whole chat and mentally work out who is really free when, which is slow and easy to get wrong.

### 1.2 Goal

The DM pastes the group chat text. The app reads each player's availability from it, including recurring rules, time of day and uncertain statements, and shows the result for the DM to check and correct.

### 1.3 Non-Goals

- Connecting to WhatsApp directly. The DM pastes text and that is all.
- Comparing players or ranking dates, and the date poll (spec 004) and picking and announcing the date (stories 013-014).
- Replying to players or asking them to clarify.
- Guaranteeing a perfect reading. The app proposes and the DM is the final check (story 005).
- Recording why a player is unavailable.
- Configurable block times. The day and night blocks are fixed.
- Languages other than English and Dutch.
- Sending chat text to any outside service.

## 2. User Stories

### US-003: Paste the WhatsApp chat

**As a** DM,
**I want** to paste the WhatsApp group chat text,
**so that** I don't have to re-enter availability by hand.

### US-004: See what the app understood

**As a** DM,
**I want** to see the dates the app extracted for each player,
**so that** I know what it understood.

### US-005: Fix misread dates

**As a** DM,
**I want** to fix any misread dates by hand,
**so that** the availability is accurate.

## 3. Functional Requirements

Each date has two blocks: **day** (13:00-17:00) and **night** (19:00-23:00). Availability is recorded per player, per date and per block. "Tentative" means the player may not be available in that block.

| ID     | Requirement                                                                                                                                                                   | Priority | User Story             |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------- |
| FR-001 | The system shall accept pasted WhatsApp group chat text.                                                                                                                      | Must     | US-003                 |
| FR-002 | The system shall split the pasted text into messages, each with a sender and the message text.                                                                                | Must     | US-003                 |
| FR-003 | The system shall match each sender to a roster player by name.                                                                                                                | Must     | US-003                 |
| FR-004 | The system shall read availability statements from messages: specific dates, date ranges, recurring weekdays (for example "no Mondays from February"), and which block each applies to (day, night or both). | Must | US-003 |
| FR-005 | The system shall record each statement as available, unavailable or tentative per block, treating hedged wording ("may", "might", "possibly") as tentative.                  | Must     | US-003                 |
| FR-006 | The system shall only record dates from today up to 6 months ahead, and ignore anything outside that window.                                                                  | Must     | US-003                 |
| FR-007 | When a player's later message changes a date and block they covered earlier, the system shall use the later message.                                                          | Must     | US-003                 |
| FR-008 | The system shall ignore messages that contain no availability statement.                                                                                                      | Must     | US-003                 |
| FR-009 | The system shall show a message as an unresolved note, without changing any dates, when it seems to be about availability but names no specific day or rule, or cannot be read confidently. | Must | US-003 |
| FR-010 | The system shall show, for each roster player, the statements it extracted, each with its status, blocks, covered dates and the original message.                              | Must     | US-004                 |
| FR-011 | The system shall show roster players for whom nothing was extracted as "nothing found".                                                                                       | Must     | US-004                 |
| FR-012 | The system shall flag messages from senders it could not match to a roster player.                                                                                            | Must     | US-004                 |
| FR-013 | The system shall let the DM assign a flagged message to a roster player, or dismiss it.                                                                                       | Must     | US-005                 |
| FR-014 | The system shall let the DM change the status, blocks or dates of an extracted statement.                                                                                     | Must     | US-005                 |
| FR-015 | The system shall let the DM delete an extracted statement.                                                                                                                    | Must     | US-005                 |
| FR-016 | The system shall let the DM add a statement by hand for a player.                                                                                                             | Should   | US-005                 |
| FR-017 | The system shall keep the imported availability and the DM's corrections when the app is closed and reopened on the same device and browser.                                  | Must     | US-003, US-004, US-005 |
| FR-018 | The system shall treat a statement with no time of day, such as "I can't do Mondays", as covering both blocks.                                                                | Must     | US-003                 |
| FR-019 | When the DM pastes a longer version of a chat already imported, the system shall add only messages it has not imported before.                                                | Must     | US-003                 |
| FR-020 | The system shall never change a DM correction or hand-added statement on a re-paste. A correction is replaced only by a newer message from the same player about the same date and block, and the system shall tell the DM when that happens. | Must | US-005 |
| FR-021 | The system shall read availability statements written in English and Dutch.                                                                                                   | Must     | US-003                 |
| FR-022 | When the roster changes (spec 001), the system shall re-match flagged messages whose sender now matches exactly one roster player, assign them to that player and read them. It shall not re-match messages flagged for an unreadable time, or messages the DM dismissed. The check also runs when the app is opened. | Must | US-004, US-005 |
| FR-023 | The system shall let the DM dismiss an unresolved note, and start adding a statement by hand for the note's player. Dismissing a note changes no dates.                      | Must     | US-005                 |

## 4. Acceptance Scenarios

### SC-001: Paste a chat (FR-001, FR-002)

```gherkin
Given the DM pastes 3 WhatsApp messages from two senders
Then the app lists 3 messages, each with its sender
```

### SC-002: Match sender to roster (FR-003)

```gherkin
Given the roster has "Mira" and a message from "Mira"
Then the message is linked to player "Mira"
```

### SC-003: Specific date, no time of day (FR-004, FR-005, FR-018)

```gherkin
Given Mira writes "I can't do the 20th"
Then Mira is unavailable on the 20th for both the day and night blocks
```

### SC-004: Recurring weekday, night only (FR-004, FR-005)

```gherkin
Given Mira writes "no Monday and Tuesday nights from February"
Then Mira's night blocks on every Monday and Tuesday from 1 February
     through the end of the planning window are unavailable
  And her day blocks are unchanged
```

### SC-005: Hedged wording is tentative (FR-005)

```gherkin
Given Mira writes "I may have office days on Tuesdays"
Then Mira's Tuesday day blocks are tentative
```

### SC-006: Outside the planning window (FR-006)

```gherkin
Given Mira writes "I'm away on 3 July" and 3 July is more than 6 months ahead
Then no availability is recorded for that date
```

### SC-007: Later message wins (FR-007)

```gherkin
Given Mira wrote "I can do the 12th" and later writes "sorry, I can't do the 12th after all"
Then the 12th is unavailable for Mira
```

### SC-008: Chatter ignored (FR-008)

```gherkin
Given a message "see you all soon!"
Then no availability is recorded and the message is not flagged
```

### SC-009: Unresolved note (FR-009)

```gherkin
Given Mira writes "I might get another office day"
Then it is shown as an unresolved note for Mira
  And none of Mira's dates change
```

### SC-010: Per-player view (FR-010, FR-011)

```gherkin
Given Mira has 2 extracted statements and Joe has none
Then Mira's statements show status, blocks, covered dates and the original message
  And Joe is shown as "nothing found"
```

### SC-011: Unmatched sender flagged (FR-012)

```gherkin
Given a message from "Mira ❤️" and no roster player matches
Then the message is flagged as unmatched
```

### SC-012: Assign or dismiss a flagged message (FR-013)

```gherkin
Given a flagged message from "Mira ❤️"
When the DM assigns it to roster player "Mira"
Then its statements appear under Mira
  And dismissing a flagged message instead removes it without recording anything
```

### SC-013: Edit a statement (FR-014)

```gherkin
Given a statement read as unavailable on the 21st
When the DM changes it to available on the 12th
Then the 12th is available and the 21st is not changed
```

### SC-014: Delete a statement (FR-015)

```gherkin
When the DM deletes a statement
Then its dates are no longer recorded for the player
```

### SC-015: Add a statement by hand (FR-016)

```gherkin
When the DM adds "available, 14 March, night" for Mira
Then Mira is available on 14 March for the night block
```

### SC-016: Persistence (FR-017)

```gherkin
Given imported availability and a DM correction
When the DM closes and reopens the app on the same device and browser
Then both are unchanged
```

### SC-017: Re-paste adds only new messages (FR-019)

```gherkin
Given a chat already imported
When the DM pastes the same chat with 2 new messages at the end
Then only the 2 new messages are added
```

### SC-018: Correction survives re-paste (FR-020)

```gherkin
Given the DM corrected a statement and then re-pastes the chat
Then the correction is unchanged
```

### SC-019: Newer message beats a correction (FR-020)

```gherkin
Given the DM corrected Mira's 12th to available
When a newer message from Mira says she can't do the 12th
Then the 12th becomes unavailable
  And the DM is told it changed
```

### SC-020: Dutch message (FR-021)

```gherkin
Given Mira writes "Ik kan niet op dinsdagavond"
Then Mira's night blocks on Tuesdays are unavailable
```

### SC-021: Unconfident reading becomes a note (FR-009)

```gherkin
Given a message that seems to be about availability but the app cannot read confidently
Then it is shown as an unresolved note
  And no dates are changed
```

### SC-022: Re-added player gets their messages back (FR-022)

```gherkin
Given Joe was removed from the roster and his messages are flagged as unmatched
When the DM adds "Joe" to the roster again
Then Joe's messages are assigned to him
  And their statements appear under Joe again
  And no message flagged for an unreadable time or dismissed by the DM is changed
```

### SC-023: Deal with an unresolved note (FR-023)

```gherkin
Given Thorin has an unresolved note "I might get another office day"
When the DM chooses to add a statement by hand
Then the add-statement form for Thorin opens
  And the note stays until the DM dismisses it
When the DM dismisses the note
Then the note is gone and none of Thorin's dates change
```

## 5. Domain Model

This model builds on the Roster and Player entities from spec 001.

### 5.1 Entities

#### ChatMessage

One message from the pasted chat.

| Attribute | Type                | Constraints                      | Description                                          |
| --------- | ------------------- | -------------------------------- | ---------------------------------------------------- |
| id        | UUID                | PK, generated                    |                                                      |
| sender    | string              | required                         | Name as shown in WhatsApp                            |
| sentAt    | datetime            | required                         | When the message was written                         |
| text      | string              | required                         |                                                      |
| player    | reference to Player | optional                         | Set when the sender is matched or the DM assigns it  |
| state     | enum                | [matched, unmatched, dismissed]  | Unmatched messages are flagged                       |

A message counts as already imported when sender, sentAt and text all match an existing one.

#### Statement

One thing a player said about their availability.

| Attribute   | Type                     | Constraints                        | Description                                                        |
| ----------- | ------------------------ | ---------------------------------- | ------------------------------------------------------------------ |
| id          | UUID                     | PK, generated                      |                                                                    |
| player      | reference to Player      | required                           |                                                                    |
| message     | reference to ChatMessage | optional                           | Empty when the DM adds it by hand                                  |
| status      | enum                     | [available, unavailable, tentative] |                                                                   |
| blocks      | set of Block             | at least 1                         | Day, night or both                                                 |
| coverage    | DateCoverage             | required                           |                                                                    |
| effectiveAt | datetime                 | required                           | The message's sentAt, or the time the DM added it by hand          |
| origin      | enum                     | [read, corrected, manual]          |                                                                    |

#### UnresolvedNote

A message that seems to be about availability but could not be turned into a statement.

| Attribute | Type                     | Constraints   | Description |
| --------- | ------------------------ | ------------- | ----------- |
| id        | UUID                     | PK, generated |             |
| player    | reference to Player      | required      |             |
| message   | reference to ChatMessage | required      |             |

### 5.2 Relationships

- A **Player** has many **Statements** and many **UnresolvedNotes**.
- A **ChatMessage** is linked to at most one **Player**, and may produce several **Statements**.
- A **Statement** comes from at most one **ChatMessage**.

### 5.3 Value Objects

#### Block

| Value | Time        |
| ----- | ----------- |
| day   | 13:00-17:00 |
| night | 19:00-23:00 |

The times are fixed.

#### DateCoverage

One of three shapes:

- a list of specific dates;
- a date range;
- a recurring rule: a set of weekdays, from a start date until the end of the planning window.

### 5.4 Domain Rules and Invariants

- **Planning window**: only dates from today to 6 months ahead count (FR-006).
- **Dates without a year**: a date such as "12 March" means its next occurrence inside the window.
- **No time of day means both blocks** (FR-018).
- **Latest statement wins**: for one player, date and block, the Statement with the latest `effectiveAt` decides the status. A correction keeps its original message's time, and a hand-added statement uses the moment the DM added it.
- **Corrections persist**: a re-paste never changes corrected or manual statements. Only a newer message about the same player, date and block replaces them, and the DM is told.
- **Per party**: a message, statement or note belongs to the open party only. Importing, matching, re-matching and corrections never read or change another party's data (spec 001 FR-018).
- **No double import**: a message that was already imported is never added twice.
- **Unmatched stays flagged until resolved or re-matched**: an unmatched message stays flagged until the DM assigns or dismisses it, or until a roster change makes its sender match exactly one roster player (FR-022). Messages whose time could not be read (EC-4) are never re-matched automatically.

## 6. Non-Functional Requirements

| ID      | Category    | Requirement                                                                                                                                                  |
| ------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| NFR-001 | Performance | Importing a pasted chat of up to 2,000 messages shows the extracted result within 5 seconds.                                                                 |
| NFR-002 | Privacy     | Chat text and everything extracted from it stay on the DM's device and are never sent to any outside service.                                                |
| NFR-003 | Reliability | A message the app cannot read is flagged for the DM and never dropped silently. Every pasted message ends up as a statement, a note, a flag or ignored chatter. |
| NFR-004 | Volume      | A paste of more than 2,000 messages is rejected with a message asking the DM to paste less.                                                                  |

## 7. Edge Cases and Error Scenarios

| ID    | Scenario                                                                              | Expected Behavior                                                                      |
| ----- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| EC-1  | Pasted text is empty or is not WhatsApp chat text                                     | Nothing is imported, and the DM sees a message.                                        |
| EC-2  | A message spans several lines                                                         | The extra lines belong to the previous message.                                        |
| EC-3  | WhatsApp system lines ("Mira joined", "messages are end-to-end encrypted", "media omitted") | Ignored.                                                                         |
| EC-4  | A message's timestamp cannot be read                                                  | The message is flagged for review.                                                     |
| EC-5  | One message contradicts itself ("I can do the 12th but not the 12th")                | Shown as flagged for review, and no dates are recorded.                                |
| EC-6  | A statement names a date in the past or beyond 6 months                               | Ignored (FR-006).                                                                      |
| EC-7  | Two messages have the same timestamp                                                  | The one later in the pasted text wins.                                                 |
| EC-8  | A sender matches two roster players ("Mira" and "Mira B")                             | Flagged as unmatched. The app never guesses.                                           |
| EC-9  | The DM removes a player (spec 001) who has statements                                 | Their statements and notes are deleted, and their messages go back to unmatched and flagged. If the player is added again, the messages are re-matched (FR-022). |
| EC-10 | Nothing at all is extracted                                                           | The DM sees "nothing found" for every player.                                          |
| EC-11 | A message is in a language other than English or Dutch                                | Shown as an unresolved note (FR-009).                                                  |

## 8. Success Criteria

| ID      | Criterion                                                                                                                       |
| ------- | ------------------------------------------------------------------------------------------------------------------------------- |
| SUC-001 | All acceptance scenarios (SC-001 to SC-023) pass.                                                                               |
| SUC-002 | On a sample of the DM's real chat, at least 70% of availability messages are read correctly without a hand correction.          |
| SUC-003 | 100% of pasted messages end up as a statement, a note, a flag or ignored chatter, and none are silently lost.                   |
| SUC-004 | After closing and reopening the browser, 100% of imported availability and corrections are unchanged.                           |

## 9. Dependencies and Constraints

### 9.1 Dependencies

- Spec 001 (Player Roster): the Roster and Players that messages are matched to. Parties (spec 001 FR-015) keep availability separate: everything in this spec applies to the open party only, and each party has its own imported messages, statements and notes.
- Stories 006 and 007 (ranked candidate dates and choosing dates for the poll) will need a rule for how tentative blocks count.

### 9.2 Constraints

- Device-only, with no outside services (NFR-002).
- A 6-month planning window.
- Fixed day (13:00-17:00) and night (19:00-23:00) blocks.
- English and Dutch only.
- At most 2,000 messages per paste.

### 9.3 Architecture References

The architecture documents in `docs/architecture/` describe how this feature is built.

| Arc42 Section                                                                           | Relevance to This Feature                                          |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [3. System Scope and Context](../architecture/03-system-scope-and-context.md)           | No outside services, the pasted chat is the only input             |
| [5. Building Block View](../architecture/05-building-block-view.md)                     | The chat parser, the reader and the statement store                |
| [8. Cross-cutting Concepts](../architecture/08-cross-cutting-concepts.md)               | The reading rules, planning window and supported languages         |
| [9. Architecture Decisions](../architecture/09-architecture-decisions.md)               | The decisions to read chats on the device only, with a rule-based reader |
| [10. Quality Requirements](../architecture/10-quality-requirements.md)                  | The 70% reading target (SUC-002)                                   |

## 10. Open Questions

| #   | Question                                                                                          | Owner  | Status | Resolution |
| --- | ------------------------------------------------------------------------------------------------- | ------ | ------ | ---------- |
| 1   | Provide a sample of the real chat, with names removed, so SUC-002 can be measured.                | Elanya | Open   |            |

---

<!--
  CHECKLIST
  =========
  - [x] Problem statement is clear and concise
  - [x] Every US-NNN matches a story map number listed in the Stories row
  - [x] All user stories have acceptance scenarios
  - [x] Each functional requirement traces to a user story
  - [x] Domain model covers all entities mentioned in the requirements
  - [x] Domain rules and invariants are listed
  - [x] Edge cases cover failure modes, not just happy paths
  - [x] Non-functional requirements are specific and measurable
  - [x] Arc42 references point to the right sections
  - [x] No more than 3 [NEEDS CLARIFICATION] markers remain
  - [x] Open questions are assigned and have a resolution path
-->
