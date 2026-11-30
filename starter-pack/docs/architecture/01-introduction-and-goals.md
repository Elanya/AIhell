# 1. Introduction and Goals

## Requirements Overview

The D&D Session Scheduler helps a Dungeon Master (DM) turn the availability chatter in a WhatsApp group into a confirmed session date, without manual spreadsheet work. It is a browser-only app for one DM: the DM pastes chat text, the app reads it, and the DM checks and corrects the result. The DM then picks candidate dates, shares a poll link in WhatsApp, and pastes back the reply codes the players send. A resolution combines the poll votes with the chat availability to show which dates are playable.

Source: [story map](../product/story-map.md) (stories 001-015). Three specs cover the implemented part (001, 002, 004). The group vote is the app's own date poll: the poll lives in a link, the replies live in short codes sent via WhatsApp, and there is no server or database. An earlier plan to use Datumprikker.nl (spec 003) was dropped on 2026-11-30 and is superseded by spec 004.

| Activity                      | Stories  | Spec                                                          | Status                    |
| ----------------------------- | -------- | ------------------------------------------------------------- | ------------------------- |
| Manage the player roster (incl. several parties) | 001, 002, 015 | [001 Player Roster](../specs/001-player-roster.md)  | Implemented               |
| Import WhatsApp availability  | 003-005  | [002 WhatsApp Availability Import](../specs/002-whatsapp-availability-import.md) | Implemented |
| Prepare the poll              | 006-008  | [004 Date Poll](../specs/004-date-poll.md)                    | Implemented (first version); story 006 is now the resolution |
| Read the poll results         | 009-012  | [004 Date Poll](../specs/004-date-poll.md)                    | Implemented (first version) |
| Pick and announce the date    | 013-014  | None yet                                                      | Planned, no spec, no code |

Spec 003 ([Datumprikker Results Import](../specs/003-datumprikker-results-import.md)) is superseded by spec 004 and was never built. Spec 004 covers stories 006-012.

Key functions in the current build:

- **Parties**: keep up to 10 parties, each with its own name, roster, allowed-missing number, imported availability and poll. Create, rename, switch and delete; the open party is remembered.
- **Roster**: add and remove players (max 10 per party), mark each essential or optional (a player who has bribed the DM with beer counts as essential), set how many players may be missing, and see the minimum players required.
- **Import**: paste WhatsApp chat text (max 2,000 messages), split it into messages, match senders to roster players, and read availability statements in English and Dutch (specific dates, ranges, recurring weekdays, day/night blocks, tentative wording) within a 6-month planning window.
- **Review and correct**: see what was extracted per player, resolve unmatched senders, dismiss unresolved notes, and edit, delete or add statements by hand. Corrections survive a re-paste.
- **Date poll**: the DM adds up to 30 options (a date or a range with an optional weekday filter, day and/or night block) and copies a poll link. Players open the link on the standalone voting page, enter their name, vote yes, maybe or no on every option and copy a reply code. The DM pastes codes (or a whole chat) into the app, sees each player's votes per option, who has not replied, and can assign flagged names and change any vote. Names are matched exactly (full name), never guessed.
- **Resolution** (story 006): for each poll option and player the answer is the poll vote, else the WhatsApp availability for that date and block, else unknown. A date and block is *playable* when every essential player is a yes and the yes count reaches the minimum required, *possible* when it would be playable if every maybe and unknown became yes, and *blocked* otherwise, with reasons. A poll-versus-chat yes/no disagreement is flagged and the poll vote wins. The app also suggests dates not in the poll (tomorrow to the end of the 6-month window, from the chat only, at most 10) with an "Add to poll" button.
- **Foldable sections**: Players, Session size, WhatsApp availability, Date poll and Resolution can be folded, with "Collapse all" and "Expand all". The folded state is remembered on the device, not per party.
- **Persistence**: parties, rosters, availability, polls and the folded state are kept on the device between sessions.

Not yet built: **pick and announce (013-014)** is not specced. Select the session date, check it is playable, and generate an announcement to paste into WhatsApp. The poll's options are picked directly by the DM; the imported availability feeds the resolution and its suggestions, not the poll itself.

## Quality Goals

Taken from the non-functional requirements of the specs (001, 002, 004) and ordered by priority.

| Priority | Quality Goal                | Motivation                                                                                                                                                                                  |
| -------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1        | Privacy                     | The DM's roster, chat text and everything extracted from it must stay on the DM's device and never go to a server or outside service (NFR-002 in specs 001 and 002, NFR-001 in spec 004). The poll link holds only the options, and a reply code only a name and votes. |
| 2        | Reliability / no silent loss | No pasted message or code may be silently dropped: each ends as a statement, a note, a flag, a read reply or ignored (spec 002 NFR-003, spec 004 NFR-002). Missing, unreadable or blocked storage yields an empty state plus a message, never corrupted data (spec 001 NFR-003). |
| 3        | Correctability of the reading | The rule-based reader is heuristic (target: 70% of availability messages read correctly, spec 002 SUC-002, not yet measured), and reply-code names are self-declared and unsigned. The DM is the final check, so every result must be visible and fixable, and corrections must persist. |

Usability of the voting page on a phone without sign-in (spec 004 NFR-003) and the performance targets (screen update within 100 ms for the roster, import of 2,000 messages within 5 seconds) are secondary goals; see [Quality Requirements](10-quality-requirements.md).

## Stakeholders

| Role/Name                  | Expectations                                                                                                                                              |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DM / organizer (primary user) | Fast path from pasted WhatsApp chat to a playable date. Sees what the app understood, can fix misreadings and votes, and trusts that data stays on their device. The only user of the DM app. |
| Players of the D&D group   | Do not use the DM app (no logins, no player view). They open the poll link on the voting page, vote without signing in (on a phone), and send back a reply code. They expect their messages to be read fairly and not shared outside the DM's device, and cannot see each other's votes. |
| Author / maintainer (Elanya) | Keeps the specs and arc42 documents current, and a small codebase (vanilla JavaScript, Vite, no framework) that is easy to change. Owns the open questions: measuring the 70% reading target and switching on hosting (GitHub Pages) for the voting page. |
