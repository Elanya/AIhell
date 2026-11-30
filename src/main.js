import './style.css'
import { mountDecor } from './decor.js'
import {
  MAX_NAME_LENGTH,
  addPlayer,
  allowedMissing,
  hasToleranceWarning,
  isEssential,
  loadRoster,
  maxAllowedMissing,
  minimumRequired,
  removePlayer,
  rosterKey,
  saveRoster,
  setAllowedMissing,
  setBribed,
  setRole,
} from './roster.js'
import { availabilityKey, loadAvailability, reconcile, rematch, saveAvailability } from './availability.js'
import { pushFeedback, renderAvailability, resetUi } from './availability-ui.js'
import { loadPoll, pollKey, savePoll, syncPoll } from './poll.js'
import { pushPollFeedback, renderPoll, resetPollUi } from './poll-ui.js'
import { renderResolution } from './resolution-ui.js'
import {
  MAX_NAME_LENGTH as MAX_PARTY_NAME_LENGTH,
  activeParty,
  createParty,
  deleteParty,
  deletePartyData,
  loadParties,
  renameParty,
  saveParties,
  switchParty,
} from './parties.js'

// localStorage access itself can throw when the browser blocks storage.
function getStorage() {
  try {
    return window.localStorage
  } catch {
    const blocked = () => { throw new Error('blocked') }
    return { getItem: blocked, setItem: blocked, removeItem: blocked }
  }
}

const storage = getStorage()

// Which sections are folded away. Remembered on this device so the choice survives the
// full page redraw after every change and a reload. A missing entry means open.
const FOLD_KEY = 'dnd-scheduler.folds'
const FOLDS = ['players', 'session', 'availability', 'poll', 'resolution']
let folds = (() => {
  try {
    const v = JSON.parse(storage.getItem(FOLD_KEY))
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
})()
const isOpen = (key) => (folds[key] === false ? '' : 'open')

function setFolds(next) {
  folds = next
  try {
    storage.setItem(FOLD_KEY, JSON.stringify(folds))
  } catch {
    // the choice is only lost on reload when storage is blocked
  }
}

const loadedParties = loadParties(storage)
let parties = loadedParties.parties
let message = loadedParties.error ? { kind: 'error', text: loadedParties.error } : null
if (!saveParties(storage, parties) && !message) {
  message = { kind: 'error', text: "Changes can't be saved in this browser. They will be lost when you close the app." }
}

let roster // the open party's roster
let avail // the open party's availability
let poll // the open party's date poll
let partyMode = null // null | 'new' | 'rename': which party form is open

// Keeps availability in step with the roster: drops removed players' data (spec 002, EC-9)
// and re-matches flagged messages when a matching player is on the roster again.
function syncAvailability(state) {
  const reconciled = reconcile(state, roster)
  const { state: matched, notices } = rematch(reconciled, roster)
  for (const n of notices) pushFeedback('notice', n)
  return matched
}

// Loads the open party's roster and availability from storage.
function loadActive() {
  const id = parties.activeId
  const r = loadRoster(storage, rosterKey(id))
  roster = r.roster
  if (r.error) message = { kind: 'error', text: r.error }
  const a = loadAvailability(storage, availabilityKey(id))
  if (a.error) pushFeedback('error', a.error)
  avail = syncAvailability(a.state)
  if (avail !== a.state) saveAvailability(storage, avail, availabilityKey(id))
  const p = loadPoll(storage, pollKey(id))
  if (p.error) pushPollFeedback('error', p.error)
  poll = syncPoll(p.state, roster)
  if (poll !== p.state) savePoll(storage, poll, pollKey(id))
}

function applyPoll(next) {
  poll = next
  if (!savePoll(storage, poll, pollKey(parties.activeId))) {
    pushPollFeedback('error', "Poll changes can't be saved in this browser. They will be lost when you close the app.")
  }
  render()
}

function applyAvailability(next) {
  avail = next
  if (!saveAvailability(storage, avail, availabilityKey(parties.activeId))) {
    pushFeedback('error', "Availability changes can't be saved in this browser. They will be lost when you close the app.")
  }
  render()
}

const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

function commit(result) {
  if (result.error) {
    message = { kind: 'error', text: result.error }
  } else {
    roster = result.roster
    message = result.notice ? { kind: 'notice', text: result.notice } : null
    if (!saveRoster(storage, roster, rosterKey(parties.activeId))) {
      message = { kind: 'error', text: "Changes can't be saved in this browser. They will be lost when you close the app." }
    }
    const synced = syncAvailability(avail)
    if (synced !== avail) {
      avail = synced
      saveAvailability(storage, avail, availabilityKey(parties.activeId))
    }
    const syncedPoll = syncPoll(poll, roster)
    if (syncedPoll !== poll) {
      poll = syncedPoll
      savePoll(storage, poll, pollKey(parties.activeId))
    }
  }
  render()
}

// Applies a result from parties.js: create, rename, switch or delete a party.
function commitParties(result) {
  if (result.error) {
    message = { kind: 'error', text: result.error }
    render()
    return
  }
  const switched = result.parties.activeId !== parties.activeId
  parties = result.parties
  partyMode = null
  message = null
  if (result.removedId) deletePartyData(storage, result.removedId)
  if (!saveParties(storage, parties)) {
    message = { kind: 'error', text: "Changes can't be saved in this browser. They will be lost when you close the app." }
  }
  if (switched) {
    resetUi() // nothing typed or open for the old party carries over
    resetPollUi()
    loadActive()
  }
  render()
}

function render() {
  const app = document.querySelector('#app')
  const count = roster.players.length
  const missing = allowedMissing(roster)
  const party = activeParty(parties)

  app.innerHTML = `
    <main>
      <header class="banner">
        <h1>D&amp;D Session Scheduler</h1>
        <p>Gather the party. Find the date.</p>
      </header>

      <section class="party-bar">
        <label for="party-select">Party</label>
        <select id="party-select">
          ${parties.parties
            .map((p) => `<option value="${p.id}" ${p.id === party.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`)
            .join('')}
        </select>
        <button type="button" data-action="party-new">New party</button>
        <button type="button" data-action="party-delete" ${parties.parties.length <= 1 ? 'disabled' : ''}>Delete party</button>
      </section>
      ${
        partyMode === 'new'
          ? `<form id="party-form" class="party-form">
               <label for="party-name">Name of the new party</label>
               <input id="party-name" type="text" autocomplete="off" maxlength="${MAX_PARTY_NAME_LENGTH + 20}" />
               <button type="submit">Create</button>
               <button type="button" data-action="party-cancel">Cancel</button>
             </form>`
          : ''
      }

      ${
        partyMode === 'rename'
          ? `<form id="party-form" class="party-form party-title">
               <label for="party-name" class="visually-hidden">Party name</label>
               <input id="party-name" type="text" autocomplete="off" value="${escapeHtml(party.name)}" maxlength="${MAX_PARTY_NAME_LENGTH + 20}" />
               <button type="submit">Save</button>
               <button type="button" data-action="party-cancel">Cancel</button>
             </form>`
          : `<h2 class="party-title">${escapeHtml(party.name)}
               <button type="button" data-action="party-rename" aria-label="Rename party ${escapeHtml(party.name)}">Rename</button>
             </h2>`
      }
      <div class="fold-controls">
        <button type="button" data-action="folds-collapse">Collapse all</button>
        <button type="button" data-action="folds-expand">Expand all</button>
      </div>
      <div id="message" role="status">${
        message ? `<p class="${message.kind}">${escapeHtml(message.text)}</p>` : ''
      }</div>

      <form id="add-form">
        <label for="name">Player name</label>
        <input id="name" name="name" type="text" autocomplete="off" maxlength="${MAX_NAME_LENGTH + 20}" />
        <button type="submit">Add player</button>
      </form>

      <details class="fold" data-fold="players" ${isOpen('players')}><summary><h2>Players (${count})</h2></summary><div class="fold-body">
      ${
        count === 0
          ? '<p class="empty">No players yet.</p>'
          : `<ul id="players">${roster.players
              .map(
                (p) => `
          <li data-id="${p.id}">
            <span class="name">${escapeHtml(p.name)}</span>
            <label class="role bribe">
              <input type="checkbox" data-action="bribe" ${p.bribed ? 'checked' : ''} />
              Has bribed the DM with beer
            </label>
            <label class="role" ${p.bribed ? 'title="Essential because of the beer"' : ''}>
              <input type="checkbox" data-action="role" ${isEssential(p) ? 'checked' : ''} ${p.bribed ? 'disabled' : ''} />
              Essential
            </label>
            <button type="button" data-action="remove" aria-label="Remove ${escapeHtml(p.name)}">Remove</button>
          </li>`,
              )
              .join('')}</ul>`
      }

      </div></details>

      <details class="fold" data-fold="session" ${isOpen('session')}><summary><h2>Session size</h2></summary><div class="fold-body">
      <form id="missing-form">
        <label for="missing">Players allowed to be missing</label>
        <input id="missing" type="text" inputmode="numeric" value="${missing}" size="3" />
        <button type="submit">Set</button>
        <small>0 to ${maxAllowedMissing(roster)}</small>
      </form>
      <p id="minimum">Minimum players required: <strong>${minimumRequired(roster)}</strong></p>
      ${
        hasToleranceWarning(roster)
          ? '<p class="warning">Warning: allowed missing is higher than the number of optional players.</p>'
          : ''
      }
      </div></details>

      <details class="fold" data-fold="availability" ${isOpen('availability')}><summary><h2>WhatsApp availability</h2></summary><div class="fold-body" id="availability"></div></details>

      <details class="fold" data-fold="poll" ${isOpen('poll')}><summary><h2>Date poll</h2></summary><div class="fold-body" id="poll"></div></details>

      <details class="fold" data-fold="resolution" ${isOpen('resolution')}><summary><h2>Resolution</h2></summary><div class="fold-body" id="resolution"></div></details>
    </main>
  `

  renderAvailability(app.querySelector('#availability'), {
    roster,
    state: avail,
    apply: applyAvailability,
    rerender: render,
  })

  renderPoll(app.querySelector('#poll'), {
    roster,
    state: poll,
    apply: applyPoll,
    rerender: render,
  })

  renderResolution(app.querySelector('#resolution'), { roster, avail, poll, apply: applyPoll, rerender: render })

  // ---- Folding sections ----
  app.querySelectorAll('details.fold').forEach((d) => {
    d.addEventListener('toggle', () => {
      const key = d.dataset.fold
      if ((folds[key] !== false) !== d.open) setFolds({ ...folds, [key]: d.open })
    })
  })
  app.querySelector('[data-action="folds-collapse"]').addEventListener('click', () => {
    setFolds(Object.fromEntries(FOLDS.map((k) => [k, false])))
    render()
  })
  app.querySelector('[data-action="folds-expand"]').addEventListener('click', () => {
    setFolds(Object.fromEntries(FOLDS.map((k) => [k, true])))
    render()
  })

  // ---- Parties ----
  app.querySelector('#party-select').addEventListener('change', (e) => {
    commitParties(switchParty(parties, e.target.value))
  })
  app.querySelector('[data-action="party-new"]').addEventListener('click', () => {
    partyMode = 'new'
    render()
  })
  app.querySelector('[data-action="party-rename"]')?.addEventListener('click', () => {
    partyMode = 'rename'
    render()
  })
  app.querySelector('[data-action="party-cancel"]')?.addEventListener('click', () => {
    partyMode = null
    render()
  })
  app.querySelector('[data-action="party-delete"]').addEventListener('click', () => {
    if (window.confirm(`Delete the party "${party.name}" with all its players and availability? This cannot be undone.`)) {
      commitParties(deleteParty(parties, party.id))
    }
  })
  app.querySelector('#party-form')?.addEventListener('submit', (e) => {
    e.preventDefault()
    const name = app.querySelector('#party-name').value
    commitParties(partyMode === 'new' ? createParty(parties, name) : renameParty(parties, party.id, name))
  })
  const partyName = app.querySelector('#party-name')
  if (partyName) {
    partyName.focus()
    partyName.select()
  }

  // ---- Roster ----
  app.querySelector('#add-form').addEventListener('submit', (e) => {
    e.preventDefault()
    const result = addPlayer(roster, app.querySelector('#name').value)
    commit(result)
    app.querySelector('#name').focus()
  })

  app.querySelector('#missing-form').addEventListener('submit', (e) => {
    e.preventDefault()
    commit(setAllowedMissing(roster, app.querySelector('#missing').value))
  })

  app.querySelectorAll('#players li').forEach((li) => {
    const id = li.dataset.id
    const player = roster.players.find((p) => p.id === id)
    li.querySelector('[data-action="bribe"]').addEventListener('change', (e) => {
      commit(setBribed(roster, id, e.target.checked))
    })
    li.querySelector('[data-action="role"]').addEventListener('change', (e) => {
      commit(setRole(roster, id, e.target.checked ? 'essential' : 'optional'))
    })
    li.querySelector('[data-action="remove"]').addEventListener('click', () => {
      if (window.confirm(`Remove ${player.name} from the roster?`)) {
        commit(removePlayer(roster, id))
      }
    })
  })
}

mountDecor()
loadActive()
render()
