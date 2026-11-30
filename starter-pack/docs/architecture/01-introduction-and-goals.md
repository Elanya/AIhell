# 1. Introduction and Goals

## Requirements Overview

The D&D Session Scheduler helps a Dungeon Master (DM) turn the availability chatter in a WhatsApp group into a confirmed session date, without manual spreadsheet work. It is a single-user, browser-only app: the DM pastes chat text, the app reads it, and the DM checks and corrects the result.

Source: [story map](../product/story-map.md) (stories 001-015). Two specs cover the implemented part and a third (draft) covers the poll results. The remaining stories follow a decision to use Datumprikker.nl for the group vote through copy-paste in both directions: no API, no backend, and nothing leaves the device except what the DM copies out by hand.

| Activity                      | Stories  | Spec                                                          | Status                    |
| ----------------------------- | -------- | ------------------------------------------------------------- | ------------------------- |
| Manage the player roster (incl. several parties) | 001, 002, 015 | [001 Player Roster](../specs/001-player-roster.md)  | Draft spec, implemented   |
| Import WhatsApp availability  | 003-005  | [002 WhatsApp Availability Import](../specs/002-whatsapp-availability-import.md) | Draft spec, implemented |
| Prepare the Datumprikker poll | 006-008  | None                                                          | Deferred (the DM creates the poll in Datumprikker by hand) |
| Read the poll results         | 009-012  | [003 Datumprikker Results Import](../specs/003-datumprikker-results-import.md) | Draft spec, not built |
| Pick and announce the date    | 013-014  | None yet                                                      | Planned, no spec, no code |

Key functions in the current build:

- **Parties**: keep up to 10 parties, each with its own name, roster, allowed-missing number and imported availability. Create, rename, switch and delete; the open party is remembered.
- **Roster**: add and remove players (max 10 per party), mark each essential or optional (a player who has bribed the DM with beer counts as essential), set how many players may be missing, and see the minimum players required.
- **Import**: paste WhatsApp chat text (max 2,000 messages), split it into messages, match senders to roster players, and read availability statements in English and Dutch (specific dates, ranges, recurring weekdays, day/night blocks, tentative wording) within a 6-month planning window.
- **Review and correct**: see what was extracted per player, resolve unmatched senders, dismiss unresolved notes, and edit, delete or add statements by hand. Corrections survive a re-paste.
- **Persistence**: parties, rosters and availability are kept on the device between sessions.

Planned, not built (stories 006-014):

- **Results import (009-012)**: specified in draft spec 003, no code yet. The DM pastes cells copied from the Datumprikker Excel export (a plain copy of the results page loses the vote icons and is not supported), sees votes per player matched to the roster, sees who has not replied, and can fix votes by hand.
- **Poll preparation (006-008)**: deferred. Ranking dates by attendance, choosing dates and blocks, and copying poll text are not specced.
- **Pick and announce (013-014)**: not specced. Select the session date, check it is playable, and generate an announcement to paste into WhatsApp.

## Quality Goals

Taken from the non-functional requirements of both specs and ordered by priority.

| Priority | Quality Goal                | Motivation                                                                                                                                                                                  |
| -------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1        | Privacy                     | Chat text and everything extracted from it must stay on the DM's device and never go to a server or outside service (NFR-002 in both specs). Players' messages are personal.                  |
| 2        | Reliability / no silent loss | No pasted message may be silently dropped: each ends as a statement, a note, a flag or ignored chatter (spec 002 NFR-003). Missing, unreadable or blocked storage yields an empty state plus a message, never corrupted data (spec 001 NFR-003). |
| 3        | Correctability of the reading | The rule-based reader is heuristic (target: 70% of availability messages read correctly, spec 002 SUC-002, not yet measured). The DM is the final check, so every result must be visible and fixable, and corrections must persist. |

Performance targets (screen update within 100 ms for the roster, import of 2,000 messages within 5 seconds) are secondary goals; see [Quality Requirements](10-quality-requirements.md).

## Stakeholders

| Role/Name                  | Expectations                                                                                                                                              |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DM / organizer (primary user) | Fast path from pasted WhatsApp chat to a playable date. Sees what the app understood, can fix misreadings, and trusts that data stays on their device. The only user of the app. |
| Players of the D&D group   | No direct use of the app (no logins, no player view). Expect their messages to be read fairly and not shared outside the DM's device.                      |
| Author / maintainer (Elanya) | Keeps the specs and arc42 documents current, and a small codebase (vanilla JavaScript, Vite, no framework) that is easy to change. Owns the open question on measuring the 70% reading target. |
