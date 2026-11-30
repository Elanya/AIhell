// Availability store for spec 002: imported chat messages, the statements read
// from them, and the DM's corrections. Pure functions; every mutator returns a
// new state and never changes its input.

import { parseChat } from './chat.js'
import { BLOCKS, expandCoverage, isISODate } from './dates.js'
import { readMessage } from './reader.js'

export const STORAGE_KEY = 'dnd-scheduler.availability'

export const emptyState = () => ({ messages: [], statements: [], notes: [], seq: 0 })

const clone = (s) => structuredClone(s)
const newId = () => crypto.randomUUID()

// ---- Sender matching (FR-003, EC-8) ---------------------------------------

const tokens = (s) =>
  s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean)

const isPrefix = (a, b) => a.length <= b.length && a.every((t, i) => t === b[i])

// Returns the matching player id, or null when there is no match or it is ambiguous.
export function matchSender(sender, roster) {
  const s = tokens(sender)
  if (s.length === 0) return null
  const exact = []
  const related = []
  for (const p of roster.players) {
    const n = tokens(p.name)
    if (n.join(' ') === s.join(' ')) exact.push(p)
    else if (isPrefix(n, s) || isPrefix(s, n)) related.push(p)
  }
  // "Mira" next to "Mira B" is ambiguous: the app never guesses (EC-8).
  if (exact.length === 1 && (related.length === 0 || s.length > 1)) return exact[0].id
  if (exact.length === 0 && related.length === 1) return related[0].id
  return null
}

// ---- Resolving which statement wins ---------------------------------------

const cellsOf = (st, today) =>
  expandCoverage(st.coverage, today).flatMap((d) => st.blocks.map((b) => `${d}|${b}`))

const newer = (a, b) => (a.effectiveAt === b.effectiveAt ? a.seq > b.seq : a.effectiveAt > b.effectiveAt)

// For one player: the winning statement per date+block (latest effectiveAt, then latest paste order).
export function winners(state, playerId, today) {
  const map = new Map()
  for (const st of state.statements) {
    if (st.player !== playerId) continue
    for (const cell of cellsOf(st, today)) {
      const cur = map.get(cell)
      if (!cur || newer(st, cur)) map.set(cell, st)
    }
  }
  return map
}

// Statements that every one of their dates has been overridden by a newer statement.
export function supersededIds(state, today) {
  const out = new Set()
  const byPlayer = new Map()
  for (const st of state.statements) {
    if (!byPlayer.has(st.player)) byPlayer.set(st.player, winners(state, st.player, today))
    const cells = cellsOf(st, today)
    const win = byPlayer.get(st.player)
    if (cells.length > 0 && cells.every((c) => win.get(c) !== st)) out.add(st.id)
  }
  return out
}

// ---- Reading a message into the state -------------------------------------

function readInto(state, message, playerId, now, notices) {
  const result = readMessage(message.text, now)
  const effectiveAt = message.sentAt ?? now.toISOString()
  let added = 0
  let replaced = 0
  for (const r of result.statements) {
    const st = {
      id: newId(), player: playerId, message: message.id, status: r.status, blocks: r.blocks,
      coverage: r.coverage, effectiveAt, origin: 'read', seq: ++state.seq,
    }
    // FR-020: a newer message replaces a correction only for the same player, date and block.
    const mine = new Set(cellsOf(st, now))
    for (const old of state.statements) {
      if (old.player !== playerId || old.origin === 'read' || !newer(st, old)) continue
      if (cellsOf(old, now).some((c) => mine.has(c))) replaced++
    }
    state.statements.push(st)
    added++
  }
  for (const reason of result.notes) {
    state.notes.push({ id: newId(), player: playerId, message: message.id, reason })
  }
  if (replaced > 0) {
    notices.push(`A newer message replaced ${replaced} of your corrections or hand-added dates for the same player, date and block.`)
  }
  return { statements: added, notes: result.notes.length }
}

const messageKey = (m) => `${m.sender}|${m.sentAt ?? m.stamp}|${m.text}`

// Imports pasted chat text. Messages that were already imported are skipped (FR-019).
export function importChat(state, text, roster, now = new Date()) {
  const parsed = parseChat(text)
  if (parsed.error) return { state, error: parsed.error }

  const next = clone(state)
  const known = new Set(next.messages.map(messageKey))
  const notices = []
  const summary = { added: 0, skipped: 0, statements: 0, notes: 0, flagged: 0, notices }

  for (const m of parsed.messages) {
    if (known.has(messageKey(m))) {
      summary.skipped++
      continue
    }
    known.add(messageKey(m))
    const msg = {
      id: newId(), sender: m.sender, sentAt: m.sentAt, stamp: m.stamp, text: m.text,
      player: null, state: 'unmatched', reason: null, seq: ++next.seq,
    }
    next.messages.push(msg)
    summary.added++

    const playerId = matchSender(m.sender, roster)
    if (m.sentAt === null) {
      msg.reason = 'The time of this message could not be read.'
      summary.flagged++
    } else if (playerId === null) {
      msg.reason = 'The sender does not match exactly one roster player.'
      summary.flagged++
    } else {
      msg.player = playerId
      msg.state = 'matched'
      const r = readInto(next, msg, playerId, now, notices)
      summary.statements += r.statements
      summary.notes += r.notes
    }
  }
  return { state: next, summary }
}

// ---- DM actions on flagged messages ---------------------------------------

export function assignMessage(state, messageId, playerId, now = new Date()) {
  const next = clone(state)
  const msg = next.messages.find((m) => m.id === messageId)
  if (!msg || msg.state !== 'unmatched') return { state }
  msg.player = playerId
  msg.state = 'matched'
  msg.reason = null
  const notices = []
  const r = readInto(next, msg, playerId, now, notices)
  return { state: next, notices, statements: r.statements, notes: r.notes }
}

export function dismissMessage(state, messageId) {
  const next = clone(state)
  const msg = next.messages.find((m) => m.id === messageId)
  if (msg) {
    msg.state = 'dismissed'
    msg.player = null
  }
  return { state: next }
}

// ---- DM corrections (FR-014 to FR-016) ------------------------------------

const STATUSES = ['available', 'unavailable', 'tentative']

// Checks status, blocks and coverage typed in by the DM. Returns an error string or null.
export function validateFields(fields, now = new Date()) {
  if (!STATUSES.includes(fields.status)) return 'Choose a status.'
  if (!Array.isArray(fields.blocks) || fields.blocks.length === 0 || !fields.blocks.every((b) => BLOCKS.includes(b))) {
    return 'Choose at least one block (day or night).'
  }
  const c = fields.coverage
  if (c.type === 'dates') {
    if (!Array.isArray(c.dates) || c.dates.length === 0 || !c.dates.every(isISODate)) {
      return 'Enter dates as dd-mm-yyyy, separated by commas.'
    }
  } else if (c.type === 'range') {
    if (!isISODate(c.from) || !isISODate(c.to) || c.to < c.from) return 'Enter a valid date range.'
  } else if (c.type === 'recurring') {
    if (!Array.isArray(c.weekdays) || c.weekdays.length === 0) return 'Choose at least one weekday.'
    if (!isISODate(c.from) || (c.to && (!isISODate(c.to) || c.to < c.from))) return 'Enter a valid start date.'
  } else return 'Choose which dates this covers.'
  if (expandCoverage(c, now).length === 0) {
    return 'None of those dates fall inside the planning window (today up to 6 months ahead).'
  }
  return null
}

export function updateStatement(state, id, fields, now = new Date()) {
  const error = validateFields(fields, now)
  if (error) return { state, error }
  const next = clone(state)
  const st = next.statements.find((s) => s.id === id)
  if (!st) return { state }
  st.status = fields.status
  st.blocks = fields.blocks
  st.coverage = fields.coverage
  if (st.origin === 'read') st.origin = 'corrected' // keeps the original message's time
  return { state: next }
}

export function deleteStatement(state, id) {
  const next = clone(state)
  next.statements = next.statements.filter((s) => s.id !== id)
  return { state: next }
}

export function addManualStatement(state, playerId, fields, now = new Date()) {
  const error = validateFields(fields, now)
  if (error) return { state, error }
  const next = clone(state)
  next.statements.push({
    id: newId(), player: playerId, message: null, status: fields.status, blocks: fields.blocks,
    coverage: fields.coverage, effectiveAt: now.toISOString(), origin: 'manual', seq: ++next.seq,
  })
  return { state: next }
}

// FR-023: the DM can remove an unresolved note once they have dealt with it.
export function deleteNote(state, id) {
  const next = clone(state)
  next.notes = next.notes.filter((n) => n.id !== id)
  return { state: next }
}

// EC-9: when a player leaves the roster, their statements and notes go and
// their messages return to unmatched and flagged. Returns the same object if nothing changed.
export function reconcile(state, roster) {
  const ids = new Set(roster.players.map((p) => p.id))
  const gone = (p) => p !== null && !ids.has(p)
  if (!state.statements.some((s) => gone(s.player)) && !state.notes.some((n) => gone(n.player)) &&
      !state.messages.some((m) => gone(m.player))) return state
  const next = clone(state)
  next.statements = next.statements.filter((s) => !gone(s.player))
  next.notes = next.notes.filter((n) => !gone(n.player))
  for (const m of next.messages) {
    if (gone(m.player)) {
      m.player = null
      m.state = 'unmatched'
      m.reason = 'The player this message was assigned to is no longer on the roster.'
    }
  }
  return next
}

// When a player is (re-)added, flagged messages whose sender now matches exactly one
// roster player are assigned and read. Messages with an unreadable time stay flagged.
// Returns the same object if nothing changed.
export function rematch(state, roster, now = new Date()) {
  const hits = state.messages.filter(
    (m) => m.state === 'unmatched' && m.sentAt !== null && matchSender(m.sender, roster) !== null,
  )
  if (hits.length === 0) return { state, notices: [] }
  const next = clone(state)
  const notices = []
  for (const h of hits) {
    const msg = next.messages.find((m) => m.id === h.id)
    msg.player = matchSender(msg.sender, roster)
    msg.state = 'matched'
    msg.reason = null
    readInto(next, msg, msg.player, now, notices)
  }
  return { state: next, notices }
}

// ---- Persistence (FR-017, NFR-003) ----------------------------------------

function isValid(d) {
  return (
    d && Array.isArray(d.messages) && Array.isArray(d.statements) && Array.isArray(d.notes) &&
    Number.isInteger(d.seq) &&
    d.messages.every((m) => m && typeof m.id === 'string' && typeof m.sender === 'string' &&
      typeof m.text === 'string' && ['matched', 'unmatched', 'dismissed'].includes(m.state)) &&
    d.statements.every((s) => s && typeof s.id === 'string' && typeof s.player === 'string' &&
      STATUSES.includes(s.status) && Array.isArray(s.blocks) && s.blocks.length > 0 &&
      s.coverage && ['dates', 'range', 'recurring'].includes(s.coverage.type) &&
      typeof s.effectiveAt === 'string' && Number.isInteger(s.seq)) &&
    d.notes.every((n) => n && typeof n.id === 'string' && typeof n.player === 'string')
  )
}

// Each party keeps its availability under its own key. STORAGE_KEY alone is the pre-parties key.
export const availabilityKey = (partyId) => `${STORAGE_KEY}.${partyId}`

export function loadAvailability(storage, key = STORAGE_KEY) {
  let raw
  try {
    raw = storage.getItem(key)
  } catch {
    return { state: emptyState(), error: 'Saved availability could not be read. Starting empty.' }
  }
  if (raw === null) return { state: emptyState() }
  try {
    const data = JSON.parse(raw)
    if (isValid(data)) return { state: data }
  } catch {
    // fall through
  }
  return { state: emptyState(), error: 'Saved availability was unreadable. Starting empty.' }
}

export function saveAvailability(storage, state, key = STORAGE_KEY) {
  try {
    storage.setItem(key, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

