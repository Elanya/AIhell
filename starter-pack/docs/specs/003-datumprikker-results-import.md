# Feature Specification: Datumprikker Results Import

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
| Feature ID      | 003                                                                         |
| Stories         | 009, 010, 011, 012                                                          |
| Status          | Draft                                                                       |
| Author          | Elanya                                                                      |
| Created         | 2026-11-30                                                                  |
| Last updated    | 2026-11-30                                                                  |
| Epic / Parent   | D&D Session Scheduler, activity "Read the poll results"                     |
| Arc42 reference | `docs/architecture/`; see 9.3                                               |

### 1.1 Problem Statement

After the DM creates a Datumprikker poll, the players' answers sit in Datumprikker. The DM has to read them and work out who can come on which date, check each name against the party, and notice who has not replied. Copying the results page loses the yes, maybe and no icons, so the answers cannot be read from it reliably.

### 1.2 Goal

The DM pastes the results exported from Datumprikker. The app matches the names to the party's roster and shows each player's vote and comment per date. It also shows who has not replied, and lets the DM correct anything it read wrongly.

### 1.3 Non-Goals

- Creating the poll, generating poll text, or ranking candidate dates (stories 006 to 008, not covered for now).
- Connecting to Datumprikker through an API. It is a manual paste, and nothing leaves the device.
- Reading the plain copy of the results page. It has no vote labels, so only the export is supported.
- Uploading an .xlsx or .csv file. The DM pastes copied cells.
- Poll options that have a time of day. Only whole-day options are supported.
- Choosing or announcing the session date (stories 013 and 014).
- Messaging players who have not replied. The app only shows who they are.
- Keeping a history of earlier polls. One poll per party at a time.

## 2. User Stories

### US-009: Paste the poll results

**As a** DM,
**I want** to paste the results exported from Datumprikker,
**so that** I don't have to re-enter votes by hand.

### US-010: See votes per player and date

**As a** DM,
**I want** to see each player's votes and comments per date, matched to my roster,
**so that** I know what they answered.

### US-011: See who has not replied

**As a** DM,
**I want** to see which players have not replied,
**so that** I know who to nudge.

### US-012: Fix misread votes

**As a** DM,
**I want** to fix any misread votes by hand,
**so that** the results are accurate.

## 3. Functional Requirements

A vote is one player's answer on one poll date: yes, maybe or no. The export marks a vote in words, because the colour icons do not survive copying. The accepted wordings are `Ja` and `Yes` for yes, `Misschien`, `Als het moet` and `Maybe` for maybe, and `Nee` and `No` for no, ignoring capitals.

| ID     | Requirement                                                                                                                                                                                              | Priority | User Story                         |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------- |
| FR-001 | The system shall accept pasted cells copied from a Datumprikker export.                                                                                                                                  | Must     | US-009                             |
| FR-002 | The system shall read from the paste the date options, the participant names, each participant's vote per date (yes, maybe or no, in the wordings above) and each comment per participant and date.      | Must     | US-009                             |
| FR-003 | The system shall read Dutch dates such as "za 2 januari 2027". When the year is missing it shall use the next occurrence of that day and month.                                                          | Must     | US-009                             |
| FR-004 | The system shall tell the DM, and import nothing, when the pasted text is not a readable Datumprikker export. This includes the plain page copy.                                                         | Must     | US-009                             |
| FR-005 | When the DM pastes results again, the system shall replace the votes it read earlier. It shall never change a DM correction (FR-014), and shall tell the DM where the new paste differs from a corrected vote. | Must | US-009, US-012                     |
| FR-006 | The system shall keep the pasted results and the DM's corrections when the app is closed and reopened on the same device and browser. The results belong to the open party only.                         | Must     | US-009, US-010, US-011, US-012     |
| FR-007 | The system shall match each participant to a roster player only on an exact full-name match.                                                                                                             | Must     | US-010                             |
| FR-008 | The system shall show, for each roster player, their vote on every date.                                                                                                                                 | Must     | US-010                             |
| FR-009 | The system shall show each comment next to the vote on the date it belongs to.                                                                                                                           | Must     | US-010                             |
| FR-010 | The system shall flag a participant who matches no roster player, or who matches more than one. It shall never guess.                                                                                    | Must     | US-010                             |
| FR-011 | The system shall list the roster players who have not replied: those with no answer on a date, and those who are missing from the export.                                                                | Must     | US-011                             |
| FR-012 | The system shall treat a player who answered only some of the dates as not replied. Only an answer on every date counts as a reply.                                                                      | Should   | US-011                             |
| FR-013 | The system shall let the DM assign a flagged participant to a roster player, or dismiss them.                                                                                                            | Must     | US-012                             |
| FR-014 | The system shall let the DM change any vote or comment.                                                                                                                                                  | Must     | US-012                             |
| FR-015 | The system shall let the DM set a vote for a player who has none, for example someone who answered in WhatsApp.                                                                                          | Should   | US-012                             |
| FR-016 | The system shall support whole-day poll options only. When an option has a time of day, the system shall import nothing and tell the DM why.                                                             | Must     | US-009                             |
| FR-017 | The system shall flag a vote written in a way it does not know, and never guess its meaning.                                                                                                             | Must     | US-009, US-010                     |

## 4. Acceptance Scenarios

### SC-001: Paste an export (FR-001, FR-002)

```gherkin
Given the DM pastes cells copied from a Datumprikker export with 5 participants and 3 dates
Then the app shows 3 dates and 5 participants
  And each participant has a vote (yes, maybe or no) per date
```

### SC-002: Comments are read (FR-002, FR-009)

```gherkin
Given the export has a comment "kan pas laat" for Jelmer on 20 February
Then the comment is shown next to Jelmer's vote on 20 February
  And it is not shown next to his votes on other dates
```

### SC-003: Dutch dates (FR-003)

```gherkin
Given the export has the date "za 2 januari 2027" and the date "za 5 december"
Then the dates are 2 January 2027 and the next 5 December
```

### SC-004: Not an export (FR-004)

```gherkin
Given the DM pastes the plain copy of the results page
Then nothing is imported
  And the DM sees a message that this is not a Datumprikker export
```

### SC-005: Re-paste updates votes (FR-005)

```gherkin
Given results were pasted and Nickel had no vote on 20 February
When the DM pastes the export again and Nickel now votes yes on that date
Then Nickel's vote on 20 February is yes
```

### SC-006: Correction survives a re-paste (FR-005)

```gherkin
Given the DM corrected dave's vote on 20 February to yes
When the DM pastes the export again and it still shows dave as maybe
Then dave's vote stays yes
  And the DM is told the new paste differs from the correction
```

### SC-007: Persistence (FR-006)

```gherkin
Given pasted results and a DM correction
When the DM closes and reopens the app on the same device and browser
Then both are unchanged
  And another party's roster and results are not affected
```

### SC-008: Exact name match (FR-007)

```gherkin
Given the roster has "Anniek" and "Anniek van der Helm" as two players
When the export has participants "Anniek" and "Anniek van der Helm"
Then each participant is matched to the player with exactly that name
```

### SC-009: Per-player view (FR-008)

```gherkin
Given matched results
Then every roster player shows a vote per date
```

### SC-010: Unmatched participant is flagged (FR-010)

```gherkin
Given the export has a participant "Dave K" and no roster player has that exact name
Then "Dave K" is flagged and no vote is recorded for any roster player
```

### SC-011: Ambiguous name is never guessed (FR-010)

```gherkin
Given two roster players are both named "Jelmer"
When the export has a participant "Jelmer"
Then the participant is flagged and not assigned to either player
```

### SC-012: Players who have not replied (FR-011)

```gherkin
Given the roster has 6 players and the export has votes for 5 of them
Then the sixth is listed as not replied
```

### SC-013: Partial answer counts as not replied (FR-012)

```gherkin
Given Jelmer voted on 5 December and 2 January and has no vote on 20 February
Then Jelmer is listed as not replied
```

### SC-014: Assign or dismiss a flagged participant (FR-013)

```gherkin
Given a flagged participant "Dave K"
When the DM assigns "Dave K" to roster player "dave"
Then dave's votes appear under dave
  And dismissing a flagged participant instead removes it without recording any votes
```

### SC-015: Fix a vote or comment (FR-014)

```gherkin
Given dave is shown as maybe on 20 February
When the DM changes it to yes
Then dave is yes on 20 February and his other dates are unchanged
```

### SC-016: Add a vote by hand (FR-015)

```gherkin
Given a player has no vote on 5 December
When the DM sets "yes" for that player and date
Then the player is yes on 5 December
  And the player is no longer listed as not replied once they have an answer on every date
```

### SC-017: Timed option is refused (FR-016)

```gherkin
Given the export has a poll option with a time of day
Then nothing is imported
  And the DM sees a message that only whole-day options are supported
```

### SC-018: Unknown vote wording is flagged (FR-017)

```gherkin
Given a vote cell in the export contains a word the app does not know
Then the vote is flagged for the DM
  And no answer is recorded for that player and date
```

## 5. Domain Model

This model builds on the Roster, Player and Party entities from spec 001. A Vote is an answer to a fixed poll date, so it is not a Statement from spec 002.

### 5.1 Entities

#### PollResult

The latest pasted export for a party. A party has one at a time, because a re-paste replaces it.

| Attribute | Type                | Constraints               | Description                       |
| --------- | ------------------- | ------------------------- | --------------------------------- |
| id        | UUID                | PK, generated             |                                   |
| party     | reference to Party  | required, one per party   |                                   |
| pastedAt  | datetime            | required                  | When the DM last pasted it        |

#### PollDate

One date option from the poll.

| Attribute | Type    | Constraints   | Description                |
| --------- | ------- | ------------- | -------------------------- |
| id        | UUID    | PK, generated |                            |
| date      | date    | required      | Stored as yyyy-mm-dd       |
| order     | integer | required      | The order in the export    |

#### Vote

One player's answer and comment on one date.

| Attribute | Type                  | Constraints                | Description                                               |
| --------- | --------------------- | -------------------------- | --------------------------------------------------------- |
| id        | UUID                  | PK, generated              |                                                           |
| player    | reference to Player   | required                   |                                                           |
| pollDate  | reference to PollDate | required                   |                                                           |
| answer    | enum                  | optional, [yes, maybe, no] | Empty means no answer                                     |
| comment   | string                | optional                   | The comment for this player and date                      |
| origin    | enum                  | [read, corrected, manual]  | Same meaning as in spec 002                               |

#### Participant

One name in the export and what it was matched to.

| Attribute | Type                | Constraints                    | Description                          |
| --------- | ------------------- | ------------------------------ | ------------------------------------ |
| id        | UUID                | PK, generated                  |                                      |
| name      | string              | required                       | As written in the export             |
| player    | reference to Player | optional                       | Set when matched or assigned         |
| state     | enum                | [matched, flagged, dismissed]  | Flagged names have no player         |

### 5.2 Relationships

- A **Party** has at most one **PollResult**. A **PollResult** has many **PollDates** and many **Participants**.
- A **PollDate** has many **Votes**, at most one per player.
- A **Player** has many **Votes**, and at most one **Participant**.

### 5.3 Value Objects

#### Answer

| Value | Accepted wordings                      |
| ----- | -------------------------------------- |
| yes   | Ja, Yes                                |
| maybe | Misschien, Als het moet, Maybe         |
| no    | Nee, No                                |

Capitals are ignored. Any other wording is flagged (FR-017).

### 5.4 Domain Rules and Invariants

- **Exact match**: a name matches a player only on an exact full-name match. Zero or several matches means flagged (FR-007, FR-010).
- **Complete reply**: a player has replied only when they have an answer on every poll date (FR-011, FR-012).
- **Corrections persist**: a re-paste replaces only votes with origin `read`. It never changes `corrected` or `manual` votes, and tells the DM when the new paste differs (FR-005).
- **Per party**: results and corrections belong to the open party only (spec 001 FR-018).
- **One vote per player and date**: a hand-set vote replaces any earlier one for that player and date.
- **Whole days only**: a poll option with a time of day is never imported (FR-016).

## 6. Non-Functional Requirements

| ID      | Category    | Requirement                                                                                                                                          |
| ------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-001 | Performance | Pasting an export of up to 60 dates and 8 participants shows the result within 2 seconds.                                                            |
| NFR-002 | Privacy     | The pasted results and everything read from them stay on the DM's device and are never sent to any outside service. (Same as spec 002 NFR-002.)     |
| NFR-003 | Reliability | Every participant in a paste ends up matched, flagged or dismissed, and none are dropped silently.                                                    |
| NFR-004 | Volume      | A paste of more than 60 dates or 8 participants is rejected with a message asking the DM to paste less.                                               |

## 7. Edge Cases and Error Scenarios

| ID   | Scenario                                                          | Expected Behavior                                                                                                                    |
| ---- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| EC-1 | Pasted text is empty                                              | Nothing is imported, and the DM sees a message.                                                                                      |
| EC-2 | A vote cell is empty                                              | The player has no answer on that date, so they count as not replied (FR-012).                                                        |
| EC-3 | A vote is written in a way the app does not know                  | The vote is flagged for the DM and not guessed (FR-017).                                                                             |
| EC-4 | A date option has a time of day                                   | Nothing is imported, and the DM sees a message that only whole-day options are supported (FR-016).                                   |
| EC-5 | The same player appears twice in the export                       | Flagged for the DM, and none of their votes are recorded.                                                                            |
| EC-6 | A roster player is removed after results are pasted               | Their votes are deleted and their participant is flagged. If they are added again, the participant re-matches on exact name.          |
| EC-7 | A date in the export is in the past                               | It is still shown. The poll belongs to the DM, so the planning window does not apply.                                                |
| EC-8 | A re-paste has different dates than the first                     | The old results are replaced. Corrections on dates that no longer exist are dropped, and the DM is told.                             |
| EC-9 | The export has no participants                                    | Nothing is imported, and the DM sees a message.                                                                                      |

## 8. Success Criteria

| ID      | Criterion                                                                                                                              |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| SUC-001 | All acceptance scenarios (SC-001 to SC-018) pass.                                                                                      |
| SUC-002 | A real Datumprikker export from the DM's group is read correctly with no hand correction.                                              |
| SUC-003 | 100% of participants in a paste end up matched, flagged or dismissed, and none are silently lost.                                      |
| SUC-004 | After closing and reopening the browser, 100% of the pasted results and corrections are unchanged.                                     |

## 9. Dependencies and Constraints

### 9.1 Dependencies

- Spec 001 (Player Roster): the roster and parties that participants are matched to. Results apply to the open party only (spec 001 FR-018).
- Spec 002 (WhatsApp Availability Import): the origin rule for corrections, and the exact-match flagging pattern (EC-8 there).
- A decision from the DM (2026-11-30) to use copy-paste both ways with Datumprikker. There is no API.

### 9.2 Constraints

- Device-only, with no outside services (NFR-002).
- A manual paste is the only channel to Datumprikker.
- Exact full-name matching only.
- Whole-day poll options only.
- At most 60 dates and 8 participants per paste.

### 9.3 Architecture References

The architecture documents in `docs/architecture/` describe how this feature is built.

| Arc42 Section                                                                           | Relevance to This Feature                                                    |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [3. System Scope and Context](../architecture/03-system-scope-and-context.md)           | Datumprikker as a manual paste channel, with nothing leaving the device      |
| [5. Building Block View](../architecture/05-building-block-view.md)                     | A new reader and a new store for poll results                                |
| [8. Cross-cutting Concepts](../architecture/08-cross-cutting-concepts.md)               | Dutch date reading, exact-name matching, the origin rule for corrections     |
| [9. Architecture Decisions](../architecture/09-architecture-decisions.md)               | The decision to use copy-paste both ways with Datumprikker                   |
| [10. Quality Requirements](../architecture/10-quality-requirements.md)                  | The reading target (SUC-002)                                                 |

## 10. Open Questions

| #   | Question                                                                                                                                                                                              | Owner  | Status | Resolution |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------ | ---------- |
| 1   | Provide a real Datumprikker export (copied cells, names changed) so SUC-002 can be measured and the accepted vote wordings (5.3) can be checked. `Als het moet` as the maybe wording is unverified. | Elanya | Open   |            |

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
