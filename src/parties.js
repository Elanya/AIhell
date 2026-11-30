// Parties: the DM can keep several groups apart, each with its own name, roster and
// availability. This module holds the list of parties and which one is open.
// Pure functions return { parties, error? }; they never change their input.

import { STORAGE_KEY as LEGACY_ROSTER_KEY, rosterKey } from './roster.js'
import { STORAGE_KEY as LEGACY_AVAILABILITY_KEY, availabilityKey } from './availability.js'
import { pollKey } from './poll.js'

export const STORAGE_KEY = 'dnd-scheduler.parties'
export const MAX_PARTIES = 10
export const MAX_NAME_LENGTH = 50
export const DEFAULT_PARTY_NAME = 'The party'

const norm = (s) => s.trim().toLowerCase()

export function activeParty(state) {
  return state.parties.find((p) => p.id === state.activeId)
}

function checkName(state, raw, exceptId = null) {
  const name = String(raw).trim()
  if (name === '') return { error: 'Enter a party name.' }
  if (name.length > MAX_NAME_LENGTH) return { error: `A party name can be at most ${MAX_NAME_LENGTH} characters.` }
  if (state.parties.some((p) => p.id !== exceptId && norm(p.name) === norm(name))) {
    return { error: `There is already a party called "${name}".` }
  }
  return { name }
}

// Adds a party and opens it.
export function createParty(state, raw) {
  const check = checkName(state, raw)
  if (check.error) return { parties: state, error: check.error }
  if (state.parties.length >= MAX_PARTIES) {
    return { parties: state, error: `You can keep at most ${MAX_PARTIES} parties.` }
  }
  const party = { id: crypto.randomUUID(), name: check.name }
  return { parties: { activeId: party.id, parties: [...state.parties, party] }, created: party }
}

export function renameParty(state, id, raw) {
  const check = checkName(state, raw, id)
  if (check.error) return { parties: state, error: check.error }
  return {
    parties: { ...state, parties: state.parties.map((p) => (p.id === id ? { ...p, name: check.name } : p)) },
  }
}

export function switchParty(state, id) {
  if (!state.parties.some((p) => p.id === id)) return { parties: state }
  return { parties: { ...state, activeId: id } }
}

// The last remaining party cannot be deleted. The caller removes the party's stored data.
export function deleteParty(state, id) {
  if (state.parties.length <= 1) return { parties: state, error: 'You cannot delete your only party.' }
  const parties = state.parties.filter((p) => p.id !== id)
  if (parties.length === state.parties.length) return { parties: state }
  const activeId = state.activeId === id ? parties[0].id : state.activeId
  return { parties: { activeId, parties }, removedId: id }
}

function isValid(d) {
  return (
    d && typeof d.activeId === 'string' && Array.isArray(d.parties) &&
    d.parties.length >= 1 && d.parties.length <= MAX_PARTIES &&
    d.parties.every((p) => p && typeof p.id === 'string' && typeof p.name === 'string' &&
      p.name.trim() !== '' && p.name.length <= MAX_NAME_LENGTH) &&
    d.parties.some((p) => p.id === d.activeId)
  )
}

const tryGet = (storage, key) => {
  try {
    return storage.getItem(key)
  } catch {
    return undefined // storage is blocked
  }
}

// Loads the party list. First run, or data saved before parties existed: the old single
// roster and availability become the first party, "The party", and the old keys are removed.
export function loadParties(storage) {
  const raw = tryGet(storage, STORAGE_KEY)
  const fresh = () => ({ activeId: null, parties: [] })
  if (raw === undefined) {
    const party = { id: crypto.randomUUID(), name: DEFAULT_PARTY_NAME }
    return { parties: { activeId: party.id, parties: [party] }, error: 'Saved data could not be read. Starting with an empty party.' }
  }
  if (raw !== null) {
    try {
      const data = JSON.parse(raw)
      if (isValid(data)) return { parties: data }
    } catch {
      // fall through
    }
  }
  // No usable party list: start with one party and adopt any pre-parties data.
  const party = { id: crypto.randomUUID(), name: DEFAULT_PARTY_NAME }
  const state = { ...fresh(), activeId: party.id, parties: [party] }
  let migrated = false
  try {
    for (const [oldKey, newKey] of [
      [LEGACY_ROSTER_KEY, rosterKey(party.id)],
      [LEGACY_AVAILABILITY_KEY, availabilityKey(party.id)],
    ]) {
      const old = storage.getItem(oldKey)
      if (old !== null) {
        storage.setItem(newKey, old)
        storage.removeItem(oldKey)
        migrated = true
      }
    }
  } catch {
    // blocked or full: the party simply starts empty
  }
  const result = { parties: state, migrated }
  if (raw !== null) result.error = 'The saved list of parties was unreadable. Starting with one party.'
  return result
}

export function saveParties(storage, state) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function deletePartyData(storage, id) {
  try {
    storage.removeItem(rosterKey(id))
    storage.removeItem(availabilityKey(id))
    storage.removeItem(pollKey(id))
  } catch {
    // nothing to clean up if storage is blocked
  }
}
