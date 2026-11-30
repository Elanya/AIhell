// Date poll (spec 004): the DM picks dates and blocks, the poll travels inside a link,
// players send back a short reply code, and the DM pastes the codes back in.
// Pure functions: every mutator returns a new state and never changes its input.
// Nothing here talks to a server.

import { BLOCKS, fromISO, inWindow, isISODate } from './dates.js'

export const STORAGE_KEY = 'dnd-scheduler.poll'
export const pollKey = (partyId) => `${STORAGE_KEY}.${partyId}`
export const MAX_OPTIONS = 30
export const MAX_NAME_LENGTH = 50

export const ANSWERS = ['yes', 'maybe', 'no']
const LETTER = { yes: 'y', maybe: 'm', no: 'n' }
const FROM_LETTER = { y: 'yes', m: 'maybe', n: 'no' }
const BLOCK_LETTER = { day: 'd', night: 'n' }
const FROM_BLOCK_LETTER = { d: 'day', n: 'night' }

export const emptyPoll = () => ({ options: [], replies: [], seq: 0 })

const clone = (s) => structuredClone(s)
const newId = () => crypto.randomUUID()

// ---- Small encoding helpers (UTF-8 safe base64url) ------------------------

function toB64(str) {
  let bin = ''
  for (const b of new TextEncoder().encode(str)) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromB64(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

// ---- Options ---------------------------------------------------------------

export const optionKey = (o) => `${o.date}${BLOCK_LETTER[o.block]}`
const sortOptions = (list) =>
  list.sort((a, b) => (a.date === b.date ? BLOCKS.indexOf(a.block) - BLOCKS.indexOf(b.block) : a.date < b.date ? -1 : 1))

// The poll id changes whenever the options change, so old reply codes stop matching (EC-7).
export function pollId(options) {
  let h = 0x811c9dc5
  for (const ch of options.map(optionKey).join(',')) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

const withOptions = (state, options) => {
  const next = clone(state)
  next.options = sortOptions(options)
  const id = pollId(next.options)
  next.replies = next.replies.filter((r) => r.pollId === id)
  return next
}

export function addOption(state, iso, block, today = new Date()) {
  if (!isISODate(iso)) return { state, error: 'Enter a valid date.' }
  if (!BLOCKS.includes(block)) return { state, error: 'Choose day or night.' }
  if (!inWindow(fromISO(iso), today)) return { state, error: 'Pick a date from today up to 6 months ahead.' }
  if (state.options.some((o) => o.date === iso && o.block === block)) return { state, error: 'That option is already in the poll.' }
  if (state.options.length >= MAX_OPTIONS) return { state, error: `A poll can have at most ${MAX_OPTIONS} options.` }
  return { state: withOptions(state, [...state.options, { date: iso, block }]) }
}

// Adds every date from `from` to `to` (both included) for the given blocks. `weekdays` (0 = Sunday)
// limits the range to those days; an empty list means every day. Dates outside the planning window are skipped.
export function addRange(state, from, to, blocks, weekdays = [], today = new Date()) {
  if (!isISODate(from) || !isISODate(to)) return { state, error: 'Enter a valid date.' }
  if (to < from) return { state, error: 'The end date must not be before the start date.' }
  if (blocks.length === 0 || !blocks.every((b) => BLOCKS.includes(b))) return { state, error: 'Choose day, night or both.' }
  const added = []
  const last = fromISO(to)
  for (let d = fromISO(from), n = 0; d <= last && n < 400; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), n++) {
    if (!inWindow(d, today) || (weekdays.length > 0 && !weekdays.includes(d.getDay()))) continue
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    for (const block of blocks) {
      if (!state.options.some((o) => o.date === iso && o.block === block)) added.push({ date: iso, block })
    }
  }
  if (added.length === 0) {
    return { state, error: 'No new options: the dates are outside the next 6 months, not on the chosen weekdays, or already in the poll.' }
  }
  if (state.options.length + added.length > MAX_OPTIONS) {
    return { state, error: `That would make ${state.options.length + added.length} options. A poll can have at most ${MAX_OPTIONS}.` }
  }
  return { state: withOptions(state, [...state.options, ...added]), added: added.length }
}

export function removeOption(state, key) {
  return { state: withOptions(state, state.options.filter((o) => optionKey(o) !== key)) }
}

// ---- The poll link and the voting page --------------------------------------

export function encodePoll(options) {
  return toB64(JSON.stringify({ v: 1, o: options.map(optionKey) }))
}

// Returns { options } or null when the link is damaged (EC-1).
export function decodePoll(text) {
  try {
    const data = JSON.parse(fromB64(text))
    if (data.v !== 1 || !Array.isArray(data.o) || data.o.length === 0 || data.o.length > MAX_OPTIONS) return null
    const options = data.o.map((k) => ({ date: String(k).slice(0, 10), block: FROM_BLOCK_LETTER[String(k).slice(10)] }))
    if (!options.every((o) => isISODate(o.date) && BLOCKS.includes(o.block))) return null
    return { options }
  } catch {
    return null
  }
}

export const pollLink = (base, options) => `${base}#${encodePoll(options)}`

// ---- Reply codes ------------------------------------------------------------

const CODE = /DND1\.[0-9a-f]{8}\.[A-Za-z0-9_-]+/g

export function encodeReply(id, name, answers, now = new Date()) {
  const payload = toB64(JSON.stringify({ n: name.trim(), a: answers.map((a) => LETTER[a]).join(''), t: now.toISOString() }))
  return `DND1.${id}.${payload}`
}

export function decodeReply(code) {
  try {
    const [, id, payload] = code.split('.')
    const d = JSON.parse(fromB64(payload))
    const answers = [...String(d.a)].map((l) => FROM_LETTER[l])
    if (typeof d.n !== 'string' || d.n.trim() === '' || answers.includes(undefined) || typeof d.t !== 'string') return null
    return { pollId: id, name: d.n.trim().slice(0, MAX_NAME_LENGTH), answers, sentAt: d.t }
  } catch {
    return null
  }
}

export const findCodes = (text) => text.match(CODE) ?? []

// ---- Matching names to the roster (exact full-name match only, FR-010) -------

export const normName = (s) => s.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()

// Returns the player id, or null when no player or more than one player has that exact name.
export function matchName(name, roster) {
  const hits = roster.players.filter((p) => normName(p.name) === normName(name))
  return hits.length === 1 ? hits[0].id : null
}

// ---- Importing replies --------------------------------------------------------

// Keeps one matched reply per player: the one with the latest sentAt.
function dedupe(next) {
  const best = new Map()
  for (const r of next.replies) {
    if (r.state !== 'matched') continue
    const cur = best.get(r.player)
    if (!cur || r.sentAt > cur.sentAt || (r.sentAt === cur.sentAt && r.seq > cur.seq)) best.set(r.player, r)
  }
  next.replies = next.replies.filter((r) => r.state !== 'matched' || best.get(r.player) === r)
}

export function importReplies(state, text, roster, now = new Date()) {
  if (state.options.length === 0) return { state, error: 'Add some dates to the poll first.' }
  const codes = findCodes(text)
  if (codes.length === 0) return { state, error: 'No reply codes found in the pasted text.' }

  const id = pollId(state.options)
  const next = clone(state)
  const sum = { added: 0, ignored: 0, invalid: 0, skipped: 0, flagged: 0, notices: [] }

  for (const code of codes) {
    const r = decodeReply(code)
    if (!r || (r.pollId === id && r.answers.length !== next.options.length)) {
      sum.invalid++
      continue
    }
    if (r.pollId !== id) {
      sum.ignored++
      continue
    }
    const who = normName(r.name)
    // Already imported (this includes codes the DM dismissed).
    if (next.replies.some((x) => normName(x.name) === who && x.sentAt === r.sentAt)) {
      sum.skipped++
      continue
    }
    const playerId = matchName(r.name, roster)
    const earlier = next.replies.find(
      (x) => x.state !== 'dismissed' && (playerId ? x.player === playerId : x.player === null && normName(x.name) === who),
    )
    if (earlier) {
      if (earlier.sentAt >= r.sentAt) {
        sum.skipped++ // an older code never replaces a newer reply or a DM change (FR-009, FR-014)
        continue
      }
      if (earlier.origin !== 'read') {
        sum.notices.push(`A newer code from ${r.name} replaced your ${earlier.origin === 'corrected' ? 'corrections' : 'hand-set votes'}.`)
      }
      next.replies = next.replies.filter((x) => x !== earlier)
    }
    next.replies.push({
      id: newId(), pollId: id, name: r.name, answers: r.answers, sentAt: r.sentAt,
      player: playerId, state: playerId ? 'matched' : 'flagged', origin: 'read', seq: ++next.seq,
    })
    sum.added++
    if (!playerId) sum.flagged++
  }
  return { state: next, summary: sum }
}

// ---- DM actions (FR-013, FR-014) ---------------------------------------------

export function assignReply(state, replyId, playerId) {
  const next = clone(state)
  const r = next.replies.find((x) => x.id === replyId)
  if (!r || r.state !== 'flagged') return { state }
  r.player = playerId
  r.state = 'matched'
  dedupe(next)
  return { state: next }
}

export function dismissReply(state, replyId) {
  const next = clone(state)
  const r = next.replies.find((x) => x.id === replyId)
  if (r) {
    r.state = 'dismissed'
    r.player = null
  }
  return { state: next }
}

// Sets one player's vote on one option ('' clears it). Creates a hand-made reply when the player has none.
export function setVote(state, playerId, index, answer, now = new Date()) {
  if (!Number.isInteger(index) || index < 0 || index >= state.options.length) return { state }
  if (answer !== '' && !ANSWERS.includes(answer)) return { state }
  const next = clone(state)
  let r = next.replies.find((x) => x.state === 'matched' && x.player === playerId)
  if (!r) {
    r = {
      id: newId(), pollId: pollId(next.options), name: '', answers: next.options.map(() => ''),
      sentAt: now.toISOString(), player: playerId, state: 'matched', origin: 'manual', seq: ++next.seq,
    }
    next.replies.push(r)
  } else if (r.origin === 'read') {
    r.origin = 'corrected'
  }
  r.answers[index] = answer
  return { state: next }
}

// A player has replied when they have at least one answer (FR-012).
export const hasReplied = (state, playerId) =>
  state.replies.some((r) => r.state === 'matched' && r.player === playerId && r.answers.some((a) => a))

export const replyOf = (state, playerId) => state.replies.find((r) => r.state === 'matched' && r.player === playerId)

// ---- Keeping replies in step with the roster (EC-4) ---------------------------

// A removed player's replies go back to flagged; a flagged reply whose name now matches
// exactly one player is assigned. Returns the same object when nothing changed.
export function syncPoll(state, roster) {
  const ids = new Set(roster.players.map((p) => p.id))
  let changed = false
  const next = clone(state)
  for (const r of next.replies) {
    if (r.state === 'matched' && !ids.has(r.player)) {
      r.player = null
      r.state = 'flagged'
      if (!r.name) r.name = '(removed player)'
      changed = true
    }
    if (r.state === 'flagged' && r.name !== '(removed player)') {
      const m = matchName(r.name, roster)
      if (m) {
        r.player = m
        r.state = 'matched'
        changed = true
      }
    }
  }
  if (!changed) return state
  dedupe(next)
  return next
}

// ---- Persistence (FR-015) -----------------------------------------------------

function isValid(d) {
  return (
    d && Array.isArray(d.options) && Array.isArray(d.replies) && Number.isInteger(d.seq) &&
    d.options.length <= MAX_OPTIONS &&
    d.options.every((o) => o && isISODate(o.date) && BLOCKS.includes(o.block)) &&
    d.replies.every((r) => r && typeof r.id === 'string' && typeof r.pollId === 'string' && typeof r.name === 'string' &&
      Array.isArray(r.answers) && r.answers.every((a) => a === '' || ANSWERS.includes(a)) &&
      typeof r.sentAt === 'string' && ['matched', 'flagged', 'dismissed'].includes(r.state) &&
      ['read', 'corrected', 'manual'].includes(r.origin))
  )
}

export function loadPoll(storage, key) {
  let raw
  try {
    raw = storage.getItem(key)
  } catch {
    return { state: emptyPoll(), error: 'The saved poll could not be read. Starting empty.' }
  }
  if (raw === null) return { state: emptyPoll() }
  try {
    const data = JSON.parse(raw)
    if (isValid(data)) return { state: data }
  } catch {
    // fall through
  }
  return { state: emptyPoll(), error: 'The saved poll was unreadable. Starting empty.' }
}

export function savePoll(storage, state, key) {
  try {
    storage.setItem(key, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
