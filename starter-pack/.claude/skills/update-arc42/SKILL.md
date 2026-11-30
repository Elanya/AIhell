---
name: update-arc42
description: >
  Updates the arc42 architecture documentation in docs/architecture/ so it matches
  the current state of the codebase. Surveys the code, specs and story map once,
  then launches one parallel subagent per arc42 section (01-12) to update its own
  file. Use after code or spec changes, or when the architecture docs are empty
  or out of date. Invoke with no arguments to update all sections, or with section
  numbers (e.g. 5 or 5,6,8) to update only those.
disable-model-invocation: true
allowed-tools: Read, Write, Edit, Glob, Grep, Agent, Bash(ls *), Bash(cat *), Bash(git rev-parse *), Bash(git log *), Bash(git status *)
---

# Update arc42 Architecture Documentation

You are the **orchestrator**. Your job is to bring `docs/architecture/` in line with the
code as it is now, by running one subagent per arc42 section **in parallel**. You do not
write the sections yourself; you survey, brief, launch, check and report.

## Where things are

- The architecture docs are in `docs/architecture/` (relative to `starter-pack/`):
  `01-introduction-and-goals.md` ... `12-glossary.md`, plus `00-table-of-contents.md`.
- The **application code is not in `starter-pack/`**. It is at the git repo root, one
  level up (find it with `git rev-parse --show-toplevel`): `index.html`, `package.json`,
  `vite.config.*`, `src/`, `public/`. Do not document `starter-pack/` as if it were the app.
- Other inputs: `docs/product/story-map.md`, `docs/specs/*.md`, the repo-root `CLAUDE.md`,
  `.mcp.json`, and `git log` for recent history.

## Step 1 - Resolve scope

Read `$ARGUMENTS` (the text after `/update-arc42`):

| Input               | Meaning                                              |
| ------------------- | ---------------------------------------------------- |
| nothing             | All 12 sections                                      |
| `5`, `5,6,8`, `5-7` | Only those section numbers (a hyphen range is inclusive) |

If a number is not 1-12, tell the user and stop. Section 00 (table of contents) is never
a subagent target; you handle it in Step 5.

## Step 2 - Survey once (shared brief)

Subagents must not each re-discover the project differently. Build one shared brief first:

1. `git rev-parse --show-toplevel` for the repo root.
2. List the repo root and `src/` (use `Glob`), then read `package.json`, the Vite config,
   `index.html`, and **every file in `src/`** (skim large ones; note exports and imports).
3. Read `docs/product/story-map.md` and every file in `docs/specs/`.
4. Read the repo-root `CLAUDE.md` and `git log --oneline -20`.
5. Read the current content of every section file you will update.

Write the brief in your own words, in this shape (keep it to what you verified, ~60-100 lines):

```
REPO ROOT: <absolute path>
STACK: <language, bundler, framework or none, tests/lint or none>
MODULES: <one line per src file: responsibility; what it imports>
DATA & STORAGE: <what is persisted, where, under which keys>
EXTERNAL INTERFACES: <network calls, third-party services, or "none">
FEATURES / SPECS: <spec number, title, status, one line>
BUILD & RUN: <commands>
NOTABLE FACTS: <anything surprising: constraints, known gaps, doc/code mismatches>
```

If something is not in the code or docs, write "unknown". Never guess to fill the brief.

## Step 3 - Launch the subagents in parallel

Launch **one `Agent` call per section in a single message**, so they run concurrently.
Use `subagent_type: general-purpose` (they need Read, Write and Edit). Each prompt is
self-contained: the subagent has none of your context. Build each prompt from:

1. The **common rules** below, verbatim.
2. The **shared brief** from Step 2.
3. The **section assignment**: its file path and the focus line from the table below.

### Common rules (include in every prompt)

> You are updating exactly ONE file of an arc42 architecture document so that it reflects
> the current codebase. Edit ONLY your assigned file. Do not touch any other file, do not
> run git commands that change anything, and do not commit.
>
> 1. **Verify against the code.** Read the real source files named in the brief before
>    writing. Every concrete claim (a module name, a storage key, a command, a number)
>    must be something you saw. If you cannot verify it, leave it out or write
>    "Not yet decided" / "Unknown", never an invented answer.
> 2. **Keep the arc42 structure.** Keep the file's existing headings and order. Fill the
>    placeholders under them. You may add subheadings where useful. Delete a
>    placeholder comment or `[diagram placeholder]` only when you replaced it with
>    real content.
> 3. **Reconcile, don't wipe.** If the file already has content, keep what is still true,
>    correct what is outdated, add what is missing, and remove what no longer applies.
>    Preserve deliberate human wording where it is still accurate.
> 4. **Say what, not how-it-was-built.** Describe the architecture, not a line-by-line code
>    tour. Be concise: tables and short paragraphs over prose. Write in English.
> 5. **Diagrams** use fenced ```mermaid blocks (they render on GitHub). Keep them small
>    and correct: only show elements that exist.
> 6. **Link, don't duplicate.** Refer to other arc42 sections with relative links
>    (e.g. `[Building Block View](05-building-block-view.md)`), and to specs as
>    `../specs/001-player-roster.md`.
> 7. **No secrets or personal data.** Do not copy tokens, emails or credentials from any
>    file. Do not paste the user's real chat data.
> 8. When finished, reply with at most 8 lines: what you changed, what you could not
>    verify, and any contradiction you found between code and docs.

### Section assignments

| File | Focus for the subagent |
| ---- | ---------------------- |
| `01-introduction-and-goals.md` | Requirements overview from the story map and specs (what the app is for, key functions); top 3 quality goals taken from the specs' non-functional requirements; stakeholders and what each expects (who uses the app, who maintains it). |
| `02-architecture-constraints.md` | Technical constraints that are really in force (stack, no server, browser storage, no framework/TypeScript/tests/linter, language limits), organizational constraints (spec-driven workflow, GitHub issues and Pages wiki per CLAUDE.md), and conventions. Each constraint with a short reason if it is known. |
| `03-system-scope-and-context.md` | Business context (the actors and what they exchange with the system, e.g. pasted chat text) and technical context (browser, local storage, any network access or lack of it). One context diagram. State clearly which interfaces do NOT exist. |
| `04-solution-strategy.md` | The few decisions that shape the architecture (technology, decomposition, how the key quality goals are reached, how data is kept), each tied to the quality goal or constraint it serves. |
| `05-building-block-view.md` | Level 1: the modules/components of `src/` and how they depend on each other (verify from the imports). Level 2: only for blocks that are architecturally significant. Responsibility table for each block. Use the real file names. |
| `06-runtime-view.md` | 3-5 important runtime scenarios traced through the real modules, each with a short sequence diagram or numbered steps (e.g. start-up and loading, a main user action, an import or processing flow, a correction, a cascade between features). |
| `07-deployment-view.md` | How the app is built and run today (dev server, production build output, hosting if any, where data lives on the user's device, storage keys). Say plainly if no deployment or hosting is set up yet. |
| `08-cross-cutting-concepts.md` | Concepts that span modules and are really implemented: persistence and validation of saved data, error and warning handling, privacy, date/time and planning-window handling, language support, immutability/state handling, HTML escaping. One short subsection per concept that exists in the code. |
| `09-architecture-decisions.md` | An ADR list (title, status, context, decision, consequences) for decisions that are evidenced by the code, specs or CLAUDE.md. Do not invent decisions or rationales; if the reason is not documented, write "Rationale not recorded". |
| `10-quality-requirements.md` | A quality tree and a table of concrete quality scenarios built from the specs' non-functional requirements and success criteria. Mark for each whether it is currently verified (a test, a check) or only stated. |
| `11-risks-and-technical-debt.md` | Real risks and debt visible in the repo (missing tests, heuristic or fragile parts, storage limits, docs out of date, unverified quality targets, open questions in the specs). Each with impact and a suggested mitigation. Do not pad with generic risks. |
| `12-glossary.md` | Domain terms and technical terms used in the specs and code (player, roster, block, statement, ...), alphabetical, one clear sentence each, using the specs' wording. Include Dutch terms only if the app relies on them. |

## Step 4 - Collect and verify

When all subagents have reported:

1. For every section file, confirm it was actually changed (`git status` or re-reading).
   If a subagent failed or left the file untouched, rerun that one section once.
2. Search the updated files for leftovers: `[diagram placeholder`, `[Component Name]`,
   empty table rows (`|  |`), and unresolved `TODO`. Each must be either filled or
   deliberately marked "Not yet decided" / "Unknown".
3. Spot-check three concrete claims against the code (a module name, a storage key,
   a command). If any is wrong, fix it yourself or rerun that section with the correction.
4. Check that relative links between sections and to specs resolve to files that exist.
5. Look for contradictions **between** sections (e.g. different module lists in 05 and 06,
   a decision in 09 not reflected in 04). Fix small ones directly with `Edit`.

## Step 5 - Table of contents

`00-table-of-contents.md` only needs a change if section titles or files changed.
Otherwise leave it alone.

## Step 6 - Report to the user

Give a short report:

- A table: section, what changed (one line), confidence (verified in code / partly unknown).
- Contradictions found between the code and the docs or specs, and what you did about them.
- Things that need a human decision (anything marked "Not yet decided" or "Unknown").
- Remind the user nothing was committed.

## Rules

- Never edit application code, specs or the story map. Only `docs/architecture/`.
- Never commit, push or create issues.
- If `docs/architecture/` is missing, stop and tell the user; do not create the structure.
- Prefer leaving a gap marked "Unknown" over writing something plausible that you did
  not verify.
