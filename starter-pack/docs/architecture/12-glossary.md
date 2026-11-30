# 12. Glossary

Domain and technical terms used in the specs and code, in alphabetical order. Definitions follow the wording of the specs (`../specs/001-player-roster.md`, `../specs/002-whatsapp-availability-import.md`, `../specs/004-date-poll.md`).

| Term | Definition |
| ---- | ---------- |
| Added by hand | A statement the DM entered manually (origin `manual`), shown with the tag "added by hand". |
| Allowed-missing | The number of players who may be absent from a session; a whole number from 0 to roster size minus 1, default 1 (`allowedMissing`). Also called tolerance. |
| arc42 | The template used for the architecture documents in this folder (sections 01-12). |
| Assign (a message) | A DM action that links a flagged message to a roster player so its statements appear under that player. |
| Availability | What a player said about when they can or cannot play, recorded per player, per date and per block. |
| Beer bribe | The `bribed` flag, "Has bribed the DM with beer": the player counts as essential while it is set; the stored role is kept, so removing the bribe restores it. |
| Block | One of the two fixed parts of a date: day (13:00-17:00) or night (19:00-23:00). The times are not configurable. |
| Blocked / Not workable | A date and block that is neither playable nor possible, for example because an essential player said no; the resolution shows the reason. |
| ChatMessage | One message from the pasted chat, with sender, sent time and text; its state is matched, unmatched or dismissed. |
| Correction | A statement the DM changed by hand (origin `corrected`); a re-paste never changes it. |
| DateCoverage | The dates a statement covers: a list of specific dates, a date range, or a recurring rule. |
| Datumprikker | No longer used (spec 003 superseded). The Dutch poll site (Datumprikker.nl) was once planned as a copy-paste channel; the plan was dropped on 2026-11-30 and replaced by the app's own date poll (spec 004). Spec 003 was never built. |
| Dismiss (a message) | A DM action that removes a flagged message without recording anything; it is not re-matched later. |
| Dismiss (a note) | A DM action that removes an unresolved note without recording any statement; it changes no dates. |
| DM | The Dungeon Master, the only user of the app. |
| Essential player | A player who must attend, by role or because they bribed the DM with beer; a session is only playable if every essential player is present. |
| Flagged message | A message the app could not match to a roster player (unmatched) or could not read, shown for the DM to review. |
| Fold | A collapsible page section (a native `details` element) whose open or closed state is remembered on the device in `dnd-scheduler.folds`; the page has "Collapse all" and "Expand all" buttons. |
| Latest statement wins | The rule that, for one player, date and block, the statement with the latest effective time decides the status. |
| localStorage | The browser storage where the app keeps its data: `dnd-scheduler.parties` for the list of parties and the open party, plus per party one roster key (`dnd-scheduler.roster.<partyId>`), one availability key (`dnd-scheduler.availability.<partyId>`) and one poll key (`dnd-scheduler.poll.<partyId>`); the open or closed state of the page sections is kept device-wide in `dnd-scheduler.folds`. |
| Minimum required | The minimum number of players needed for a session: roster size minus allowed-missing. |
| Nothing found | What the app shows for a roster player for whom no statement was extracted. |
| Open party | The party currently shown; only its players, settings, availability and poll are displayed and changed. |
| Option | One candidate slot of the poll: a date plus a block (day or night). A poll has at most 30 options, each from today up to 6 months ahead (`poll.js`). |
| Optional player | A player who may be absent; the default role for new players. |
| Party | One group of players the DM runs, with its own name, roster, allowed-missing number, imported availability and poll; the DM can keep up to 10. |
| Planning window | The dates from today up to 6 months ahead; only dates inside it are recorded or offered as poll options. |
| Playable | A poll option where every essential player is a yes and the number of yes is at least the minimum required. |
| Player | A member of a party, with a name (max 50 characters, unique ignoring case), a role, a beer-bribe flag and an id. |
| Poll | The party's own date poll: its options, the replies received and a sequence counter; one poll per party. The DM prepares it in the "Date poll" section and players answer on the voting page. |
| Poll id | An 8-hex-digit FNV-1a hash of the poll's options. It is part of every reply code; changing the options changes the id, so replies to the old poll are dropped and old codes are ignored. |
| Poll link | The address of the voting page with the poll's options encoded (base64url JSON) in the URL hash, so the poll travels inside the link and is never sent to a server. The DM sends it to the players, for example in WhatsApp. |
| Possible | A poll option that is not playable and has no essential no, but would be playable if every maybe and "no answer" became yes. |
| Range | A set of poll options added in one step: dates from a start to an end date, with an optional weekday filter and day, night or both; refused if it would pass 30 options. |
| Re-match | Re-linking flagged messages (or flagged poll replies) to a roster player when the roster changes and the sender now matches exactly one player (FR-022). Chat senders may match on a name prefix (`matchSender`, spec 002), while poll names match only on an exact full name (`matchName`, spec 004): "Anniek" and "Anniek van der Helm" can be two different players. |
| Reader | The rule-based module (`src/reader.js`) that reads availability statements from message text in English and Dutch. |
| Recurring rule | A DateCoverage of a set of weekdays from a start date until the end of the planning window, for example "no Mondays from February". |
| Reply | One player's answers to all options of the poll, read from a reply code: name, a vote per option and the time it was sent. Its state is matched, flagged or dismissed; its origin is read, corrected or manual. The latest reply per player counts. |
| Reply code | The text the voting page gives a player to send back to the DM, in the form `DND1.<poll id>.<base64url JSON of name, answers and time>`. It is not signed: the name is self-declared. |
| Resolution | The check that combines the poll votes with the WhatsApp availability to sort each poll option into playable, possible or blocked, and to suggest other dates; the poll vote wins over the chat when they disagree. |
| Roster | The list of players of one party, with 0 to 10 players, together with that party's allowed-missing number. |
| Statement | One thing a player said about their availability: status, blocks, coverage, origin and the time it takes effect. |
| Status | Whether a statement says the player is available, unavailable or tentative. |
| Suggestion (from WhatsApp) | A date not in the poll, from tomorrow up to 6 months ahead, offered when no essential player has said no in the chat and enough players have not said no; at most 10, and the DM can add one to the poll in one step. |
| Tentative | The player may not be available in that block; used for hedged wording such as "may", "might", "possibly". |
| Tolerance warning | The warning shown when allowed-missing is higher than the number of optional players. |
| Unmatched sender | A message sender that matches no roster player, or more than one; the app never guesses. |
| Unresolved note | A message that seems to be about availability but could not be turned into a statement; it changes no dates, and the DM can dismiss it or start adding a statement by hand for its player. |
| Vite | The dev server and build tool used for the app (`npm run dev`, `npm run build`); it builds two pages, `index.html` and `poll.html`. |
| Vote | One player's answer on one poll option: yes, maybe or no (stored as `yes`, `maybe`, `no`; `y`, `m`, `n` inside a reply code). The DM can set or change each vote by hand. |
| Voting page | The standalone page (`poll.html`, `src/poll-page.js`) that players open from the poll link: they enter a name, answer yes, maybe or no on every option and get a reply code. It has no roster, no storage and no network access. |
| Weekday filter | The optional choice of weekdays (for example every Saturday) that limits which dates of a range become poll options. |
| WhatsApp chat text | The exported group chat text the DM pastes into the app; the input to the availability import, and a place where reply codes can be pasted from. |

Dutch is used in the availability reader, which understands Dutch wording (for example "Ik kan niet op dinsdagavond"); the app's own terms are English.
