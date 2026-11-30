# 1. Introduction and Goals

## Requirements Overview

The D&D Session Scheduler helps a Dungeon Master (DM) turn the availability chatter in a WhatsApp group into a confirmed session date, without manual spreadsheet work. It is a single-user, browser-only app: the DM pastes chat text, the app reads it, and the DM checks and corrects the result.

Source: [story map](../product/story-map.md) (stories 001-010). Two specs cover the implemented part.

| Activity                      | Stories  | Spec                                                          | Status                    |
| ----------------------------- | -------- | ------------------------------------------------------------- | ------------------------- |
| Manage the player roster      | 001, 002 | [001 Player Roster](../specs/001-player-roster.md)            | Draft spec, implemented   |
| Import WhatsApp availability  | 003-005  | [002 WhatsApp Availability Import](../specs/002-whatsapp-availability-import.md) | Draft spec, implemented |
| Compare availability          | 006-008  | None yet                                                      | Not specified, no code    |
| Pick and announce the date    | 009-010  | None yet                                                      | Not specified, no code    |

Key functions in the current build:

- **Roster**: add and remove players (max 10), mark each essential or optional, set how many players may be missing, and see the minimum players required.
- **Import**: paste WhatsApp chat text (max 2,000 messages), split it into messages, match senders to roster players, and read availability statements in English and Dutch (specific dates, ranges, recurring weekdays, day/night blocks, tentative wording) within a 6-month planning window.
- **Review and correct**: see what was extracted per player, resolve unmatched senders, and edit, delete or add statements by hand. Corrections survive a re-paste.
- **Persistence**: roster and availability are kept on the device between sessions.

Not yet built: calendar, ranking, non-repliers, date selection and announcement (stories 006-010).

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
