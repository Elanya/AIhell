# Feature Specification: Date Poll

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
| Feature ID      | 004                                                                         |
| Stories         | 006 (as the resolution), 007, 008, 009, 010, 011, 012                       |
| Status          | Implemented (first version)                                                 |
| Author          | Elanya                                                                      |
| Created         | 2026-11-30                                                                  |
| Last updated    | 2026-11-30                                                                  |
| Epic / Parent   | D&D Session Scheduler, activities "Prepare the poll" and "Read the poll results" |
| Arc42 reference | `docs/architecture/`; see 9.3                                               |

This spec replaces [spec 003](003-datumprikker-results-import.md). The app has its own small poll, so Datumprikker is no longer used. It was written quickly, with defaults chosen by the author and listed in section 10.

### 1.1 Problem Statement

The DM knows from the WhatsApp chat roughly who is free when, but still has to ask the players to pick dates. Doing that in an outside poll tool means retyping the dates and then reading the answers back by hand.

### 1.2 Goal

The DM picks the dates and blocks directly in the app (no ranking, no imported availability) and gets a link. Players open the link, vote on each date, and send back a short reply code in WhatsApp. The DM pastes the codes into the app, which shows each player's votes and who has not replied.

### 1.3 Non-Goals

- A server, accounts or live results. The poll lives in the link and the replies live in the codes.
- Choosing or announcing the final date (stories 013 and 014).
- Messaging players. The app only shows who has not replied.
- Importing Datumprikker results (spec 003).
- Players seeing each other's votes.

## 2. User Stories

### US-006: See which poll dates meet the requirements (the resolution)
**As a** DM, **I want** to see which of the poll's dates meet the essential-player and minimum-player requirements, combining the poll votes with the WhatsApp availability, **so that** I can pick a date that works.

The DM picks the poll's dates directly (US-007). The resolution checks those dates and also suggests other dates from the WhatsApp availability, which the DM can add to the poll.

### US-007: Choose the poll options
**As a** DM, **I want** to pick which dates and blocks (day or night) go into the poll, **so that** players only vote on options I want.

### US-008: Get the poll link
**As a** DM, **I want** a link to the poll that I can paste into WhatsApp, **so that** players can vote without me retyping anything.

### US-009: Paste the replies
**As a** DM, **I want** to paste the reply codes players send, **so that** I don't have to enter votes by hand.

### US-010: See votes per player and date
**As a** DM, **I want** to see each player's votes per date, matched to my roster, **so that** I know what they answered.

### US-011: See who has not replied
**As a** DM, **I want** to see which players have not replied, **so that** I know who to nudge.

### US-012: Fix votes
**As a** DM, **I want** to fix any vote by hand, **so that** the results are accurate.

## 3. Functional Requirements

An option is a date plus a block (day 13:00-17:00 or night 19:00-23:00), as in spec 002. A vote is yes, maybe or no.

| ID     | Requirement                                                                                                                                                         | Priority | User Story     |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------------- |
| FR-001 | For each poll option and player the system shall use the player's poll vote; when there is none, the WhatsApp availability for that date and block (available is yes, tentative is maybe, unavailable is no); when there is neither, "no answer". | Must | US-006 |
| FR-002 | The system shall mark an option **playable** when every essential player (spec 001, including beer-bribed players) is a yes and the number of yes is at least the minimum players required; **possible** when it is not playable, no essential player said no, and it would be playable if every maybe and "no answer" became yes; and **blocked** otherwise, with the reason. | Must | US-006 |
| FR-016 | The system shall list playable options first, then possible, then blocked, and shall show for each option the counts of yes, maybe, no and no answer, and for every player the answer and whether it came from the poll or the chat. | Must | US-006 |
| FR-018 | The system shall suggest dates that are not in the poll, from tomorrow up to 6 months ahead, using the WhatsApp availability only: a day or night block is suggested when no essential player has said no and enough players have not said no. Most chat messages are "can't do" messages, so a date nobody has ruled out counts. Suggestions are ordered playable first, then by fewest no, most yes and earliest date, and limited to 10. | Must | US-006 |
| FR-019 | The system shall let the DM add a suggested date to the poll in one step. Because this changes the poll, the system shall warn that replies so far will be removed. | Should | US-006 |
| FR-017 | When a poll vote and the WhatsApp availability disagree (one yes, the other no), the system shall use the poll vote and tell the DM. | Should | US-006 |
| FR-003 | The system shall let the DM add up to 30 options and remove them. The DM adds a specific date, or a range of dates with an optional weekday filter (for example every Saturday in March), each with day, night or both. Dates must be from today up to 6 months ahead, and a range that would pass 30 options is refused.                                     | Must     | US-007         |
| FR-004 | The system shall generate a poll link that holds the poll's options, and shall let the DM copy it. Changing the options makes a new poll and removes the replies to the old one. The link points to the voting page on the same site as the app.                 | Must     | US-008         |
| FR-005 | The voting page shall open from the link on its own, with no roster, no sign-in and no data from the DM's app. It shall show the options and ask for the player's name. | Must | US-008         |
| FR-006 | The voting page shall require a vote on every option, then show a reply code with a button to copy it.                                                               | Must     | US-008         |
| FR-007 | The system shall find reply codes in pasted text, so the DM can paste one code, several, or a whole WhatsApp chat.                                                   | Must     | US-009         |
| FR-008 | The system shall ignore a code that belongs to a different poll, and tell the DM how many were ignored.                                                              | Must     | US-009         |
| FR-009 | When a player sends a second code, the system shall use the later one.                                                                                               | Must     | US-009         |
| FR-010 | The system shall match each code's name to a roster player only on an exact full-name match, and flag a name that matches none or several, never guessing.          | Must     | US-010         |
| FR-011 | The system shall show each player's vote on every option.                                                                                                            | Must     | US-010         |
| FR-012 | The system shall list the roster players who have not replied.                                                                                                       | Must     | US-011         |
| FR-013 | The system shall let the DM assign a flagged name to a roster player, or dismiss it.                                                                                 | Must     | US-012         |
| FR-014 | The system shall let the DM change any vote. A DM change is never replaced by a re-paste of an older code.                                                           | Must     | US-012         |
| FR-015 | The system shall keep the poll, replies and corrections when the app is closed and reopened on the same device and browser, per party.                               | Must     | US-008 to US-012 |

## 4. Acceptance Scenarios

### SC-001: Resolution (FR-001, FR-002, FR-016, FR-017)
```gherkin
Given 5 players with Mira essential and 1 allowed missing (4 needed)
  And 4 players voted yes for 5 December night, and Nickel's chat says he cannot do it
Then 5 December night is playable
Given Mira voted no for 12 December day
Then 12 December day is blocked because an essential player cannot come
Given 3 yes and 1 maybe for 20 February night
Then it is possible, and one more yes is needed
Given Thorin voted yes but his chat says he cannot do 2 January
Then his poll vote is used and the disagreement is shown
```

### SC-009: Suggestions from WhatsApp (FR-018, FR-019)
```gherkin
Given Mira (essential) is away 4 to 10 December and three other players say they are free on 11 December night
Then 11 December night is the first suggestion
  And no date from 4 to 10 December is suggested
  And dates already in the poll are not suggested
When the DM adds the suggestion to the poll
Then it becomes a poll option and the replies so far are removed after a warning
```

### SC-002: Choose options and get a link (FR-003, FR-004)
```gherkin
Given the DM has added 3 options
Then a link is shown with a copy button
  And removing an option makes a new poll and removes the replies to the old one
```

### SC-003: Vote on the page (FR-005, FR-006)
```gherkin
Given a player opens the link
When they enter "Mira" and vote on all 3 options
Then a reply code is shown with a copy button
  And the page cannot give a code until every option has a vote
```

### SC-004: Paste replies (FR-007, FR-008, FR-009)
```gherkin
Given the DM pastes a WhatsApp chat containing 2 codes for this poll and 1 for an old poll
Then 2 replies are read and 1 is ignored with a message
  And if Mira sent two codes, her later code is used
```

### SC-005: Exact name match (FR-010)
```gherkin
Given the roster has "Anniek" and "Anniek van der Helm"
When codes arrive for "Anniek" and for "Anniek van der Helm"
Then each is matched to the player with exactly that name
  And a code for "Dave K", which no player has, is flagged
```

### SC-006: Votes and non-repliers (FR-011, FR-012)
```gherkin
Given 5 roster players and replies from 4
Then the 4 show a vote per option
  And the fifth is listed as not replied
```

### SC-007: Fix a vote (FR-013, FR-014)
```gherkin
Given the DM changed dave's vote on 20 February to yes
When an older code from dave is pasted again
Then dave's vote stays yes
  And a flagged name can be assigned to a roster player or dismissed
```

### SC-008: Persistence (FR-015)
```gherkin
Given a poll, replies and a correction
When the DM closes and reopens the app on the same device and browser
Then all three are unchanged
```

## 5. Domain Model

This builds on Player and Party (spec 001) and the availability and block rules (spec 002).

| Entity       | Key attributes                                                                                             |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| Poll         | id (hash of the options), party, options (date and block, 1 to 30), createdAt. One per party.            |
| Reply        | poll id, name as typed, votes (yes, maybe or no per option), sentAt, player (optional), state (matched, flagged, dismissed), origin (read, corrected). |

### Domain rules
- **Poll in the link**: the options travel inside the link and are never sent to a server. Replies travel inside the code.
- **Poll id**: a code is for this poll only when its poll id matches (FR-008).
- **Complete replies**: the voting page needs a vote on every option, so a reply is always complete.
- **Exact name match** and **corrections persist**: as in spec 003 and spec 002.
- **One poll per party**: a new poll replaces the old one and its replies.

## 6. Non-Functional Requirements

| ID      | Category    | Requirement                                                                                              |
| ------- | ----------- | -------------------------------------------------------------------------------------------------------- |
| NFR-001 | Privacy     | The DM's roster, chat and availability never leave the device. The link holds only the options, and a code holds only a name and votes. |
| NFR-002 | Reliability | Every pasted code ends up read, flagged or ignored, and none are lost silently.                          |
| NFR-003 | Usability   | The voting page works on a phone and needs no sign-in.                                                   |

## 7. Edge Cases and Error Scenarios

| ID   | Scenario                                          | Expected Behavior                                                         |
| ---- | ------------------------------------------------- | ------------------------------------------------------------------------- |
| EC-1 | The link is damaged or cut off                    | The voting page says the link is not valid and asks for a new one.        |
| EC-2 | A pasted code is damaged or cut off               | It is ignored and counted in the message to the DM.                       |
| EC-3 | The same name appears twice in one paste          | The later code wins (FR-009).                                             |
| EC-4 | A roster player is removed after replies          | Their replies are removed and the name is flagged until re-matched.       |
| EC-5 | No options are selected                           | No link is made, and the DM sees a message.                               |
| EC-6 | A player votes "maybe" on every option            | Accepted as it is.                                                        |
| EC-7 | The DM changes the options after sharing the link | A new poll is made and old codes no longer match (FR-008).                |

## 8. Success Criteria

| ID      | Criterion                                                                                       |
| ------- | ----------------------------------------------------------------------------------------------- |
| SUC-001 | All acceptance scenarios (SC-001 to SC-009) pass.                                               |
| SUC-002 | A DM can go from picking dates to a pasted link to reading the replies without retyping a date or a vote. |
| SUC-003 | 100% of pasted codes end up read, flagged or ignored, and none are lost silently.               |

## 9. Dependencies and Constraints

### 9.1 Dependencies
- Spec 001 (roster and parties) and the day and night blocks from spec 002. Imported availability is not used.
- The voting page is a second page of the same site (`poll.html`), so it is hosted wherever the app is hosted. No hosting is set up yet.

### 9.2 Constraints
- No server, accounts or database. Static hosting only.
- Up to 30 options per poll.
- Exact full-name matching.

### 9.3 Architecture References

| Arc42 Section                                                                           | Relevance to This Feature                                    |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| [3. System Scope and Context](../architecture/03-system-scope-and-context.md)           | A new standalone voting page, replacing Datumprikker         |
| [5. Building Block View](../architecture/05-building-block-view.md)                     | Ranking, poll link, reply reader, voting page                |
| [7. Deployment View](../architecture/07-deployment-view.md)                             | The voting page needs static hosting                         |
| [9. Architecture Decisions](../architecture/09-architecture-decisions.md)               | Supersedes the Datumprikker decision (ADR-008)               |

## 10. Open Questions

| #   | Question                                                                                                              | Owner  | Status | Resolution |
| --- | --------------------------------------------------------------------------------------------------------------------- | ------ | ------ | ---------- |
| 1   | Where is the site hosted (for example GitHub Pages)? The link works only once the app and `poll.html` are on a public address.                          | Elanya | Closed | GitHub Pages, live at https://elanya.github.io/AIhell/ |
| 2   | Ranking by availability (tentative counts 0.5) is dropped.                                                            | Elanya | Closed | Dropped    |
| 3   | Should the DM also be able to paste a whole WhatsApp chat to find codes (FR-007)?                                      | Elanya | Closed | Yes, built |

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
