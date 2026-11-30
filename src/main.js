import './style.css'
import {
  MAX_NAME_LENGTH,
  addPlayer,
  allowedMissing,
  hasToleranceWarning,
  loadRoster,
  maxAllowedMissing,
  minimumRequired,
  removePlayer,
  saveRoster,
  setAllowedMissing,
  setRole,
} from './roster.js'
import { loadAvailability, reconcile, rematch, saveAvailability } from './availability.js'
import { pushFeedback, renderAvailability } from './availability-ui.js'

// localStorage access itself can throw when the browser blocks storage.
function getStorage() {
  try {
    return window.localStorage
  } catch {
    return { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
  }
}

const storage = getStorage()
const loaded = loadRoster(storage)
let roster = loaded.roster
let message = loaded.error ? { kind: 'error', text: loaded.error } : null

const loadedAvail = loadAvailability(storage)
let avail = syncAvailability(loadedAvail.state)
if (loadedAvail.error) pushFeedback('error', loadedAvail.error)
if (avail !== loadedAvail.state) saveAvailability(storage, avail)

// Keeps availability in step with the roster: drops removed players' data (spec 002, EC-9)
// and re-matches flagged messages when a matching player is on the roster again.
function syncAvailability(state) {
  const reconciled = reconcile(state, roster)
  const { state: matched, notices } = rematch(reconciled, roster)
  for (const n of notices) pushFeedback('notice', n)
  return matched
}

function applyAvailability(next) {
  avail = next
  if (!saveAvailability(storage, avail)) {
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
    if (!saveRoster(storage, roster)) {
      message = { kind: 'error', text: "Changes can't be saved in this browser. They will be lost when you close the app." }
    }
    const synced = syncAvailability(avail)
    if (synced !== avail) {
      avail = synced
      saveAvailability(storage, avail)
    }
  }
  render()
}

function render() {
  const app = document.querySelector('#app')
  const count = roster.players.length
  const missing = allowedMissing(roster)

  app.innerHTML = `
    <main>
      <h1>Party roster</h1>
      <div id="message" role="status">${
        message ? `<p class="${message.kind}">${escapeHtml(message.text)}</p>` : ''
      }</div>

      <form id="add-form">
        <label for="name">Player name</label>
        <input id="name" name="name" type="text" autocomplete="off" maxlength="${MAX_NAME_LENGTH + 20}" />
        <button type="submit">Add player</button>
      </form>

      <h2>Players (${count})</h2>
      ${
        count === 0
          ? '<p class="empty">No players yet.</p>'
          : `<ul id="players">${roster.players
              .map(
                (p) => `
          <li data-id="${p.id}">
            <span class="name">${escapeHtml(p.name)}</span>
            <label class="role">
              <input type="checkbox" data-action="role" ${p.role === 'essential' ? 'checked' : ''} />
              Essential
            </label>
            <button type="button" data-action="remove" aria-label="Remove ${escapeHtml(p.name)}">Remove</button>
          </li>`,
              )
              .join('')}</ul>`
      }

      <h2>Session size</h2>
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
      <section id="availability"></section>
    </main>
  `

  renderAvailability(app.querySelector('#availability'), {
    roster,
    state: avail,
    apply: applyAvailability,
    rerender: render,
  })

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

render()
