# Feature Specification: Player Roster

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

| Field           | Value                                                                 |
| --------------- | --------------------------------------------------------------------- |
| Feature ID      | 001                                                                   |
| Stories         | 001, 002, 015                                                         |
| Status          | Draft                                                                 |
| Author          | Elanya                                                                |
| Created         | 2026-11-30                                                            |
| Last updated    | 2026-11-30                                                            |
| Epic / Parent   | D&D Session Scheduler, activity "Manage the player roster"            |
| Arc42 reference | `docs/architecture/`; see 9.3                                          |

### 1.1 Problem Statement

The DM's group has many players with limited availability, health issues and commitments to other D&D groups. The DM has no reliable list of who is in the party and how many people a session needs, so choosing a date is guesswork.

### 1.2 Goal

The DM keeps a roster of the party's players. Each player is marked essential or optional, and the roster states how many players must be present for a session to go ahead.

### 1.3 Non-Goals

- Reading availability from WhatsApp (stories 003-005).
- Calculating or ranking dates, and the date poll (spec 004) and picking and announcing the date (stories 013-014).
- Player logins or any player-facing view. Only the DM uses the app.
- Tracking why a player is unavailable (health, other groups).
- Sharing the roster across devices or browsers.

## 2. User Stories

### US-001: Add and remove players

**As a** DM,
**I want** to add and remove players,
**so that** the app knows who is in my party.

### US-002: Essential players and allowed-missing

**As a** DM,
**I want** to mark players as essential or optional and set how many players may be missing,
**so that** the app can tell which dates are playable.

### US-015: Keep several parties separate

**As a** DM,
**I want** to keep several parties separate, each with its own name, roster and availability,
**so that** I can schedule my different groups without mixing them up.

## 3. Functional Requirements

| ID     | Requirement                                                                                                                                                        | Priority | User Story     |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | -------------- |
| FR-001 | The system shall let the DM add a player by name.                                                                                                                  | Must     | US-001         |
| FR-002 | The system shall reject a player name that is empty, longer than 50 characters, or already on the roster (ignoring upper/lower case and surrounding spaces).        | Must     | US-001         |
| FR-003 | The system shall let the DM remove a player from the roster.                                                                                                       | Must     | US-001         |
| FR-004 | The system shall ask the DM to confirm before removing a player.                                                                                                   | Could    | US-001         |
| FR-005 | The system shall show the roster as a list with the total number of players.                                                                                       | Must     | US-001         |
| FR-006 | The system shall add new players as optional by default.                                                                                                           | Must     | US-002         |
| FR-007 | The system shall let the DM mark any player as essential or optional at any time.                                                                                  | Must     | US-002         |
| FR-008 | The system shall let the DM set the allowed-missing number, a whole number from 0 up to the roster size minus 1, defaulting to 1, and reject any other value.       | Must     | US-002         |
| FR-009 | The system shall show the minimum players required for a session (roster size minus allowed-missing).                                                              | Must     | US-002         |
| FR-010 | The system shall keep the roster, each player's essential/optional status and the allowed-missing number when the DM closes and reopens the app on the same device and browser. This holds for every party (FR-015). | Must | US-001, US-002 |
| FR-011 | The system shall warn the DM when the allowed-missing number is higher than the number of optional players.                                                        | Should   | US-002         |
| FR-012 | The system shall lower the allowed-missing number automatically, and tell the DM, when removing a player would leave it at or above the roster size.                | Must     | US-002         |
| FR-013 | The system shall reject adding a player when the roster already has 10 players.                                                                                    | Must     | US-001         |
| FR-014 | The system shall let the DM mark a player as having bribed the DM with beer. A player with that mark counts as essential for as long as it is set, and the DM cannot mark them optional meanwhile. The player's own essential/optional setting is kept and applies again when the mark is removed. The mark is kept like the other roster data (FR-010). | Must | US-002 |
| FR-015 | The system shall let the DM keep several parties. Each party has its own name, roster, allowed-missing number and imported availability (spec 002). Everything in this spec applies to the party that is open. | Must | US-015 |
| FR-016 | The system shall let the DM create a party by name. A party name must not be empty, longer than 50 characters, or already used by another party (ignoring upper/lower case and surrounding spaces). The new party opens empty. | Must | US-015 |
| FR-017 | The system shall let the DM rename the open party by editing its name in the party heading, under the same name rules as FR-016. | Must | US-015 |
| FR-018 | The system shall let the DM switch between parties. Only the open party's players, settings and availability are shown, and switching changes nothing in any party. | Must | US-015 |
| FR-019 | The system shall ask the DM to confirm before deleting a party, and then delete its roster and availability. The only remaining party cannot be deleted. | Must | US-015 |
| FR-020 | The system shall reject creating a party when there are already 10 parties. | Should | US-015 |
| FR-021 | The system shall keep the list of parties and reopen the party that was open last. Roster and availability saved before parties existed become the first party, named "The party". | Must | US-015 |

## 4. Acceptance Scenarios

### SC-001: Add a player (FR-001, FR-005, FR-006)

```gherkin
Given a roster with 3 players
When the DM adds a player named "Mira"
Then "Mira" appears in the roster as an optional player
  And the roster shows 4 players
```

### SC-002: Reject empty or duplicate name (FR-002)

```gherkin
Given a roster that contains "Mira"
When the DM adds a player named "mira" or a blank name
Then the player is not added
  And the DM sees a message explaining why
```

### SC-003: Remove a player (FR-003, FR-004)

```gherkin
Given a roster that contains "Mira"
When the DM removes "Mira" and confirms
Then "Mira" no longer appears in the roster
  And the player count drops by 1
```

### SC-004: Cancel a removal (FR-004)

```gherkin
Given a roster that contains "Mira"
When the DM starts removing "Mira" and cancels
Then "Mira" stays in the roster
```

### SC-005: Mark essential and back (FR-006, FR-007)

```gherkin
Given an optional player "Mira"
When the DM marks "Mira" as essential
Then "Mira" is shown as essential
  And marking her optional again returns her to optional
```

### SC-006: Default allowed-missing (FR-008, FR-009)

```gherkin
Given a roster of 5 players and no allowed-missing number set
Then the allowed-missing number is 1
  And the minimum required is shown as 4
```

### SC-007: Change allowed-missing (FR-008, FR-009)

```gherkin
Given a roster of 6 players
When the DM sets allowed-missing to 2
Then the minimum required is shown as 4
```

### SC-008: Invalid allowed-missing (FR-008)

```gherkin
Given allowed-missing is 1
When the DM enters -1, 1.5 or text
Then the value is rejected
  And allowed-missing stays 1
```

### SC-009: Minimum follows the roster (FR-009)

```gherkin
Given 5 players and allowed-missing 1
When the DM adds a player
Then the minimum required becomes 5
```

### SC-010: Persistence (FR-010)

```gherkin
Given a roster with an essential player and allowed-missing 2
When the DM closes and reopens the app in the same browser
Then the roster, the essential status and allowed-missing 2 are unchanged
```

### SC-011: Unusable tolerance warning (FR-011)

```gherkin
Given 3 optional players and allowed-missing 4
Then the DM sees a warning that the tolerance exceeds the optional players
```

### SC-012: Block allowed-missing from reaching roster size (FR-008)

```gherkin
Given a roster of 5 players
When the DM sets allowed-missing to 5
Then the value is rejected
  And the DM sees a message that the maximum is 4
```

### SC-013: Removal lowers allowed-missing (FR-012)

```gherkin
Given 5 players and allowed-missing 4
When the DM removes a player and confirms
Then allowed-missing becomes 3
  And the DM sees a message that it was lowered
```

### SC-014: Roster size limit (FR-013)

```gherkin
Given a roster with 10 players
When the DM adds another player
Then the player is not added
  And the DM sees a message that the roster is limited to 10 players
```

### SC-015: Beer bribe makes a player essential (FR-014)

```gherkin
Given an optional player "Mira"
When the DM marks "Mira" as having bribed the DM with beer
Then "Mira" is shown as essential
  And the DM cannot mark "Mira" optional
  And the warning from FR-011 counts "Mira" as essential, not optional
When the DM removes the beer mark
Then "Mira" is optional again
  And if "Mira" had been marked essential before, she is still essential
```

### SC-016: Create a party and keep it separate (FR-015, FR-016, FR-018)

```gherkin
Given a party "The party" with player "Mira"
When the DM creates a party "Tuesday group" and adds player "Joe"
Then "Tuesday group" is open and shows only "Joe"
When the DM switches back to "The party"
Then it shows only "Mira"
```

### SC-017: Rename the open party (FR-017)

```gherkin
Given the party "The party" is open
When the DM edits the party heading to "Friday crew" and saves
Then the heading and the party list show "Friday crew"
  And its players and availability are unchanged
```

### SC-018: Delete a party (FR-019)

```gherkin
Given two parties and the DM confirms deleting the open one
Then that party, its roster and its availability are gone
  And the other party opens unchanged
When only one party is left
Then it cannot be deleted
```

### SC-019: Existing data becomes the first party (FR-021)

```gherkin
Given roster and availability saved before parties existed
When the DM opens the app
Then they appear in one party named "The party"
  And nothing is lost
```

### SC-020: Reject bad party names and too many parties (FR-016, FR-020)

```gherkin
Given a party "The party"
When the DM creates a party named "the party", a blank name, or a name over 50 characters
Then no party is created and the DM sees a message explaining why
Given 10 parties
When the DM creates another
Then it is rejected with a message
```

## 5. Domain Model

### 5.1 Entities

#### Party

One group the DM schedules for.

| Attribute | Type   | Constraints                                                      | Description                  |
| --------- | ------ | ---------------------------------------------------------------- | ---------------------------- |
| id        | UUID   | PK, generated, immutable                                         |                              |
| name      | string | required, trimmed, max 50 chars, unique among parties ignoring case | Shown in the party heading |

Up to 10 parties exist. One is open at a time, and the app remembers which.


#### Roster

The player list of one party.

| Attribute      | Type           | Constraints                                          | Description                      |
| -------------- | -------------- | ---------------------------------------------------- | -------------------------------- |
| players        | list of Player | 0 to 10 players                                      | The party                        |
| allowedMissing | integer        | 0 to roster size minus 1 (0 when fewer than 2 players); default 1 | How many players may be absent |

Derived value: `minimumRequired = roster size - allowedMissing`.

#### Player

| Attribute | Type     | Constraints                                                                 | Description                      |
| --------- | -------- | --------------------------------------------------------------------------- | -------------------------------- |
| id        | UUID     | PK, generated, immutable                                                    |                                  |
| name      | string   | required, trimmed, max 50 chars, unique in roster ignoring case             |                                  |
| role      | enum     | [essential, optional]; default optional                                     | Essential players must attend    |
| bribed    | boolean  | default false                                                               | Has bribed the DM with beer; implies essential |
| addedAt   | datetime | generated, immutable                                                        |                                  |

### 5.2 Relationships

- A **Roster** has many **Players** (up to 10).
- A **Player** belongs to exactly one **Roster**.
- A **Party** has exactly one **Roster** and its own availability (spec 002). There are up to 10 parties per device and browser.

### 5.3 Domain Rules and Invariants

- **Unique names**: no two players share a name, ignoring case and surrounding spaces.
- **Roster limit**: a roster never has more than 10 players.
- **Tolerance below roster size**: allowedMissing is at most roster size minus 1, so the minimum required is never below 1 when the roster has players.
- **Beer makes a player essential**: a player is essential when `role` is essential or `bribed` is true. Removing the bribe restores the stored `role`; it is never overwritten by the bribe.
- **Essential players always attend**: a session is only playable if every essential player is present, even when allowedMissing would otherwise permit the date.
- **Automatic lowering, no restoring**: when the roster shrinks, allowedMissing is lowered to the new maximum. It does not climb back when players are added again; the DM raises it manually.

## 6. Non-Functional Requirements

| ID      | Category    | Requirement                                                                                                                                  |
| ------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-001 | Performance | Adding, removing and changing a player is reflected on screen within 100 ms for rosters of up to 10 players.                                 |
| NFR-002 | Privacy     | Roster data stays on the DM's device and is never sent to any server.                                                                        |
| NFR-003 | Reliability | If saved data is missing, unreadable or the browser blocks storage, the app starts with an empty roster and tells the DM. It never shows corrupted data. |
| NFR-004 | Volume      | The roster holds up to 10 players. Adding an 11th is rejected with a message (FR-013).                                                       |

## 7. Edge Cases and Error Scenarios

| ID   | Scenario                                                              | Expected Behavior                                                                 |
| ---- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| EC-1 | Name is blank or only spaces                                          | Rejected with a message.                                                          |
| EC-2 | Name is over 50 characters                                            | Rejected with a message.                                                          |
| EC-3 | Name differs only in case or surrounding spaces ("Mira" vs " mira ")  | Treated as a duplicate and rejected.                                              |
| EC-4 | Browser storage is full or blocked                                    | The app keeps working for the session and warns that changes won't be saved.      |
| EC-5 | The app is open in two tabs of the same browser                       | The last change saved wins. The other tab shows the new data on reload.           |
| EC-6 | The last player is removed                                            | The roster is empty, allowedMissing is 0, and the minimum required is 0.          |
| EC-7 | Every player is marked essential                                      | Allowed. The warning from FR-011 applies, because allowedMissing exceeds the 0 optional players. |
| EC-8 | The DM adds an 11th player                                            | Rejected with a message (FR-013, NFR-004).                                        |

## 8. Success Criteria

| ID      | Criterion                                                                                        |
| ------- | ------------------------------------------------------------------------------------------------ |
| SUC-001 | All acceptance scenarios (SC-001 to SC-020) pass.                                                |
| SUC-002 | A DM can build a 10-player roster, mark essential players and set allowed-missing in under 2 minutes. |
| SUC-003 | After closing and reopening the browser, 100% of roster data is unchanged.                       |

## 9. Dependencies and Constraints

### 9.1 Dependencies

- None. This is the first spec. Stories 003-010 will build on the roster and the minimum-required number.

### 9.2 Constraints

- Single user, one device and browser, no server.
- Roster capped at 10 players, and at most 10 parties.

### 9.3 Architecture References

The architecture documents in `docs/architecture/` describe how this feature is built.

| Arc42 Section                                                         | Relevance to This Feature                                              |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [3. System Scope and Context](../architecture/03-system-scope-and-context.md) | The app is device-only with no external interfaces                     |
| [5. Building Block View](../architecture/05-building-block-view.md)   | The roster and parties components (`roster.js`, `parties.js`)          |
| [8. Cross-cutting Concepts](../architecture/08-cross-cutting-concepts.md) | How data is kept on the device, one set of storage keys per party   |

## 10. Open Questions

| #   | Question | Owner | Status | Resolution |
| --- | -------- | ----- | ------ | ---------- |
| -   | None     |       |        |            |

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
