# 11. Risks and Technical Debt

## Risks

Ordered by priority. Probability and impact are the author's judgement, not measured.

| # | Risk | Probability | Impact | Mitigation |
| - | ---- | ----------- | ------ | ---------- |
| R1 | The availability reader (`reader.js`) is rule-based and heuristic (English and Dutch patterns, hedge words, date forms). Wrong readings may go unnoticed, and later stories (calendar, ranking) would build on them. | High | High | Keep the correction flow (edit, delete, add by hand). Build a regression corpus of anonymised sample messages and use it to extend the rules. Show uncertain readings as notes, as FR-009 requires. |
| R2 | The 70% reading target (SUC-002 in [spec 002](../specs/002-whatsapp-availability-import.md)) is unmeasured. Open question 1 (a sample of the real chat) is still open. See [Quality Requirements](10-quality-requirements.md). | High | Medium | Obtain the anonymised sample (owner: Elanya), measure the rate, record the result in section 10 and close the open question. |
| R3 | No automated tests. Logic was checked with throwaway Node scripts that are not committed. The pure modules (`roster.js`, `dates.js`, `chat.js`, `reader.js`, `availability.js`) are easy to test, but no runner is configured. | High | High | Add a test runner (Vite's ecosystem offers one, but this is Not yet decided). First turn acceptance scenarios SC-001 to SC-014 (spec 001) and SC-001 to SC-022 (spec 002) into tests. |
| R4 | The UI (`availability-ui.js`, `main.js`) has not been verified in a real browser by the author. Both specs are still Draft. | Medium | Medium | Walk through the acceptance scenarios manually in a browser, then update the spec status. Consider a browser-level test later. |
| R5 | Persistence is browser `localStorage` only (keys `dnd-scheduler.roster`, `dnd-scheduler.availability`). Clearing site data, switching browser or device loses everything. The size limit (typically a few MB) could be reached by stored messages and statements, since up to 2,000 messages per paste are kept. | Medium | High | Add export and import of the data. Measure the stored size for a realistic chat. The save-failure warning already exists (spec 001 EC-4). |
| R6 | Two open tabs share one `localStorage` and the last save wins; a stale tab can overwrite newer data (spec 001 EC-5, accepted behaviour). | Low | Medium | Accepted for a single-user tool. If it matters, listen to the `storage` event and reload state. |
| R7 | Nothing is committed in git: all the implementation, specs and docs are uncommitted work. A disk problem or a wrong `git` command would lose it. | Medium | High | Commit and push the work to `Elanya/AIhell` soon. |
| R8 | Every change re-renders the whole page through `innerHTML`. Form input, focus or scroll can be lost, and user-provided text (player names, chat text) must be escaped each time it is inserted. | Medium | Medium | Check that all inserted values are escaped. Re-render only the changed section if problems appear. |
| R9 | Stories 006 to 010 (calendar, ranking, non-repliers, pick a date, announcement) have no spec and no code. Tentative statements are skipped by the coverage expansion in `reader.js`, and spec 002 says stories 006 and 007 still need a rule for how tentative blocks count. | Medium | Medium | Decide the tentative rule when specifying stories 006 and 007. |

## Technical Debt

| Item | Description | Effort | Priority |
| ---- | ----------- | ------ | -------- |
| No tests | See R3. No test script exists in `package.json`. | Medium | High |
| Stale repo-root `CLAUDE.md` | It still describes the Vite scaffold with `counter.js` (deleted) and says `docs/product` and `docs/specs` do not exist. | Low | Medium |
| Stale spec architecture references | Section 9.3 of both specs and the unchecked checklist item say the arc42 documents are empty. They are now being filled in. | Low | Low |
| No linter or formatter | No lint or format configuration. Style consistency relies on the author. | Low | Low |
| Hard-coded limits and fixed blocks | Limits are constants (`MAX_PLAYERS = 10` in `roster.js`, `MAX_MESSAGES = 2000` in `chat.js`). Day (13:00-17:00) and night (19:00-23:00) blocks and the 6-month window are fixed by the specs. Changing them needs a code change. | Low | Low |
| No hosting or deployment | `npm run build` produces `dist/`, but no hosting is configured. The tool can only be run locally for now. | Low | Low |
| Performance targets unchecked | NFR-001 of spec 002 (2,000 messages within 5 seconds) and NFR-001 of spec 001 (100 ms) have not been measured. | Low | Medium |
| Mirrored skills must stay in sync | `.claude` and `.github` skill copies in `starter-pack/` are kept in sync by hand. | Low | Low |
