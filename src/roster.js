// Player roster logic (spec 001). Pure functions plus load/save helpers.
// No DOM access here so the rules can be tested on their own.

export const MAX_PLAYERS = 10
export const MAX_NAME_LENGTH = 50
export const DEFAULT_ALLOWED_MISSING = 1
export const STORAGE_KEY = 'dnd-scheduler.roster'

export function emptyRoster() {
  return { players: [], allowedMissing: DEFAULT_ALLOWED_MISSING }
}

// Highest allowed-missing value for the current roster size (0 when < 2 players).
export function maxAllowedMissing(roster) {
  return Math.max(0, roster.players.length - 1)
}

// The stored value never exceeds the maximum for the current roster size.
export function allowedMissing(roster) {
  return Math.min(roster.allowedMissing, maxAllowedMissing(roster))
}

export function minimumRequired(roster) {
  return roster.players.length - allowedMissing(roster)
}

// A player is essential when marked so, or when they have bribed the DM with beer.
export const isEssential = (player) => player.role === 'essential' || player.bribed === true

export function optionalCount(roster) {
  return roster.players.filter((p) => !isEssential(p)).length
}

// FR-011: tolerance higher than the number of optional players.
export function hasToleranceWarning(roster) {
  return allowedMissing(roster) > optionalCount(roster)
}

const normalize = (name) => name.trim().toLowerCase()

// Each mutator returns { roster, error?, notice? } and never mutates its input.

export function addPlayer(roster, rawName, now = new Date()) {
  const name = String(rawName).trim()
  if (name === '') return { roster, error: 'Enter a player name.' }
  if (name.length > MAX_NAME_LENGTH) {
    return { roster, error: `A name can be at most ${MAX_NAME_LENGTH} characters.` }
  }
  if (roster.players.length >= MAX_PLAYERS) {
    return { roster, error: `The roster is limited to ${MAX_PLAYERS} players.` }
  }
  if (roster.players.some((p) => normalize(p.name) === normalize(name))) {
    return { roster, error: `"${name}" is already on the roster.` }
  }
  const player = {
    id: crypto.randomUUID(),
    name,
    role: 'optional',
    bribed: false,
    addedAt: now.toISOString(),
  }
  return { roster: { ...roster, players: [...roster.players, player] } }
}

export function removePlayer(roster, id) {
  const players = roster.players.filter((p) => p.id !== id)
  if (players.length === roster.players.length) return { roster }
  const next = { ...roster, players }
  const before = allowedMissing(roster)
  const after = Math.min(before, maxAllowedMissing(next))
  // FR-012: lower the stored value permanently; it does not climb back later.
  next.allowedMissing = after
  const result = { roster: next }
  if (after < before) {
    result.notice = `Allowed missing was lowered to ${after} because the roster is smaller.`
  }
  return result
}

export function setRole(roster, id, role) {
  if (role !== 'essential' && role !== 'optional') return { roster }
  return {
    roster: {
      ...roster,
      players: roster.players.map((p) => (p.id === id ? { ...p, role } : p)),
    },
  }
}

// Marks whether a player has bribed the DM with beer. While set, the player counts as
// essential; the stored role is kept and applies again when the mark is removed.
export function setBribed(roster, id, bribed) {
  return {
    roster: {
      ...roster,
      players: roster.players.map((p) => (p.id === id ? { ...p, bribed: bribed === true } : p)),
    },
  }
}

export function setAllowedMissing(roster, raw) {
  const text = String(raw).trim()
  const max = maxAllowedMissing(roster)
  if (!/^\d+$/.test(text)) {
    return { roster, error: 'Allowed missing must be a whole number, 0 or higher.' }
  }
  const value = Number(text)
  if (value > max) {
    return { roster, error: `Allowed missing can be at most ${max}.` }
  }
  return { roster: { ...roster, allowedMissing: value } }
}

// NFR-003: anything missing or malformed gives an empty roster, never corrupt data.
function isValid(data) {
  return (
    data &&
    Array.isArray(data.players) &&
    data.players.length <= MAX_PLAYERS &&
    Number.isInteger(data.allowedMissing) &&
    data.allowedMissing >= 0 &&
    data.players.every(
      (p) =>
        p &&
        typeof p.id === 'string' &&
        typeof p.name === 'string' &&
        p.name.trim() !== '' &&
        p.name.length <= MAX_NAME_LENGTH &&
        (p.role === 'essential' || p.role === 'optional') &&
        (p.bribed === undefined || typeof p.bribed === 'boolean') && // absent in data saved before this existed
        typeof p.addedAt === 'string',
    )
  )
}

// Each party keeps its roster under its own key. STORAGE_KEY alone is the pre-parties key.
export const rosterKey = (partyId) => `${STORAGE_KEY}.${partyId}`

export function loadRoster(storage, key = STORAGE_KEY) {
  let raw
  try {
    raw = storage.getItem(key)
  } catch {
    return { roster: emptyRoster(), error: 'Saved data could not be read. Starting with an empty roster.' }
  }
  if (raw === null) return { roster: emptyRoster() }
  try {
    const data = JSON.parse(raw)
    if (isValid(data)) {
      return { roster: { ...data, players: data.players.map((p) => ({ ...p, bribed: p.bribed === true })) } }
    }
  } catch {
    // fall through to the error below
  }
  return { roster: emptyRoster(), error: 'Saved data was unreadable. Starting with an empty roster.' }
}

// Returns true when saved, false when storage is full or blocked (EC-4).
export function saveRoster(storage, roster, key = STORAGE_KEY) {
  try {
    storage.setItem(key, JSON.stringify(roster))
    return true
  } catch {
    return false
  }
}
