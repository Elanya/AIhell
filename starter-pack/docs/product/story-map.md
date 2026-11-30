# User Story Map: D&D Session Scheduler

## Goal
Help a Dungeon Master turn the availability chatter in their WhatsApp group into a confirmed D&D session date, quickly and without manual spreadsheet work.

## Primary User
The DM / organizer of a D&D group, who needs to find a date that works for the party from the availability info players post in a WhatsApp group.

## Story Map

### Manage the player roster
| #   | Story                                                                          |
| --- | ------------------------------------------------------------------------------ |
| 001 | As a DM, I can add and remove players so the app knows who is in my party.     |
| 002 | As a DM, I can mark players as essential or optional and set how many players may be missing so the app can tell which dates are playable. |
| 015 | As a DM, I can keep several parties separate, each with its own name, roster and availability, so I can schedule my different groups. |

### Import WhatsApp availability
| #   | Story                                                                          |
| --- | ------------------------------------------------------------------------------ |
| 003 | As a DM, I can paste the WhatsApp group chat text so I don't have to re-enter availability by hand. |
| 004 | As a DM, I can see the dates the app extracted for each player so I know what it understood. |
| 005 | As a DM, I can fix any misread dates by hand so the availability is accurate.  |

### Prepare the date poll
_Specified in [spec 004](../specs/004-date-poll.md), implemented as a first version. The app has its own poll: the DM picks the dates and gets a link, and players vote on a standalone page. Datumprikker is no longer used (decided 2026-11-30; spec 003 is superseded)._

| #   | Story                                                                          |
| --- | ------------------------------------------------------------------------------ |
| 006 | _Dropped._ Ranking dates by how many players can attend, from the imported availability. The DM picks dates directly instead (007). |
| 007 | As a DM, I can pick which dates (single or a range) and blocks (day or night) go into the poll so players only vote on options I want. |
| 008 | As a DM, I can get a link to the poll to paste into WhatsApp so players can vote without me retyping the dates. |

### Read the poll results
_Specified in [spec 004](../specs/004-date-poll.md). Players send back a short reply code; the DM pastes the codes into the app._

| #   | Story                                                                          |
| --- | ------------------------------------------------------------------------------ |
| 009 | As a DM, I can paste the reply codes players send so I don't have to enter votes by hand. |
| 010 | As a DM, I can see each player's votes per date, matched to my roster, so I know what they answered. |
| 011 | As a DM, I can see which players haven't replied so I know who to nudge.       |
| 012 | As a DM, I can fix any vote by hand so the results are accurate.               |

### Pick and announce the date
| #   | Story                                                                          |
| --- | ------------------------------------------------------------------------------ |
| 013 | As a DM, I can select the session date and see whether it is playable so the decision is recorded and sound. |
| 014 | As a DM, I can generate an announcement message to paste back into WhatsApp so the group knows the date. |
