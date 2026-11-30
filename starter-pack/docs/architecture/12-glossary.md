# 12. Glossary

Domain and technical terms used in the specs and code, in alphabetical order. Definitions follow the wording of the specs (`../specs/001-player-roster.md`, `../specs/002-whatsapp-availability-import.md`).

| Term | Definition |
| ---- | ---------- |
| Allowed-missing | The number of players who may be absent from a session; a whole number from 0 to roster size minus 1, default 1 (`allowedMissing`). Also called tolerance. |
| arc42 | The template used for the architecture documents in this folder (sections 01-12). |
| Assign (a message) | A DM action that links a flagged message to a roster player so its statements appear under that player. |
| Availability | What a player said about when they can or cannot play, recorded per player, per date and per block. |
| Block | One of the two fixed parts of a date: day (13:00-17:00) or night (19:00-23:00). The times are not configurable. |
| ChatMessage | One message from the pasted chat, with sender, sent time and text; its state is matched, unmatched or dismissed. |
| Correction | A statement the DM changed by hand (origin `corrected`); a re-paste never changes it. |
| DateCoverage | The dates a statement covers: a list of specific dates, a date range, or a recurring rule. |
| Dismiss (a message) | A DM action that removes a flagged message without recording anything; it is not re-matched later. |
| DM | The Dungeon Master, the only user of the app. |
| Essential player | A player who must attend; a session is only playable if every essential player is present. |
| Flagged message | A message the app could not match to a roster player (unmatched) or could not read, shown for the DM to review. |
| Latest statement wins | The rule that, for one player, date and block, the statement with the latest effective time decides the status. |
| localStorage | The browser storage where the roster and availability are kept, under `dnd-scheduler.roster` and `dnd-scheduler.availability`. |
| Minimum required | The minimum number of players needed for a session: roster size minus allowed-missing. |
| Nothing found | What the app shows for a roster player for whom no statement was extracted. |
| Optional player | A player who may be absent; the default role for new players. |
| Planning window | The dates from today up to 6 months ahead; only dates inside it are recorded. |
| Player | A member of the party, with a name (max 50 characters, unique ignoring case), a role and an id. |
| Re-match | Re-linking flagged messages to a roster player when the roster changes and the sender now matches exactly one player (FR-022). |
| Reader | The rule-based module (`src/reader.js`) that reads availability statements from message text in English and Dutch. |
| Recurring rule | A DateCoverage of a set of weekdays from a start date until the end of the planning window, for example "no Mondays from February". |
| Roster | The one party list on this device and browser, with 0 to 10 players and the allowed-missing number. |
| Statement | One thing a player said about their availability: status, blocks, coverage, origin and the time it takes effect. |
| Status | Whether a statement says the player is available, unavailable or tentative. |
| Tentative | The player may not be available in that block; used for hedged wording such as "may", "might", "possibly". |
| Tolerance warning | The warning shown when allowed-missing is higher than the number of optional players. |
| Unmatched sender | A message sender that matches no roster player, or more than one; the app never guesses. |
| Unresolved note | A message that seems to be about availability but could not be turned into a statement; it changes no dates. |
| Vite | The dev server and build tool used for the app (`npm run dev`, `npm run build`). |
| WhatsApp chat text | The exported group chat text the DM pastes into the app; the only input to the import. |

Dutch is used only in the availability reader, which understands Dutch wording (for example "Ik kan niet op dinsdagavond"); the app's own terms are English.
