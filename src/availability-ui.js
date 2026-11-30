// UI for spec 002: paste a chat, review what was understood, fix misreads.

import {
  addManualStatement, assignMessage, deleteNote, deleteStatement, dismissMessage, importChat,
  supersededIds, updateStatement,
} from './availability.js'
import { isEssential } from './roster.js'
import { BLOCK_TIMES, WEEKDAY_SHORT, describeCoverage, expandCoverage, parseDMY, toDMY, toISO } from './dates.js'

// Kept between re-renders (the whole page redraws after every change).
const ui = { feedback: [], pasteText: '', editingId: null, addingFor: null }

// Forget everything on screen that belongs to one party (used when switching parties).
export function resetUi() {
  ui.feedback = []
  ui.pasteText = ''
  ui.editingId = null
  ui.addingFor = null
}

export function pushFeedback(kind, text) {
  ui.feedback.push({ kind, text })
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const when = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : 'unknown time')
const blocksText = (blocks) => blocks.map((b) => `${b} (${BLOCK_TIMES[b]})`).join(' + ')
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

// ---- Statement editor form ------------------------------------------------

function editorHtml(st, today) {
  const c = st?.coverage ?? { type: 'dates', dates: [] }
  const status = st?.status ?? 'unavailable'
  const blocks = st?.blocks ?? ['day', 'night']
  const iso = toISO(today)
  return `
    <form class="editor" data-kind="${c.type}">
      <label>Status
        <select name="status">
          ${['available', 'unavailable', 'tentative'].map((s) => `<option ${s === status ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
      </label>
      <fieldset><legend>Blocks</legend>
        ${['day', 'night'].map((b) => `<label><input type="checkbox" name="block" value="${b}" ${blocks.includes(b) ? 'checked' : ''}/> ${b} (${BLOCK_TIMES[b]})</label>`).join('')}
      </fieldset>
      <label>Covers
        <select name="kind">
          <option value="dates" ${c.type === 'dates' ? 'selected' : ''}>Specific dates</option>
          <option value="range" ${c.type === 'range' ? 'selected' : ''}>Date range</option>
          <option value="recurring" ${c.type === 'recurring' ? 'selected' : ''}>Days of the week</option>
        </select>
      </label>
      <label class="k-dates">Dates (dd-mm-yyyy, comma separated)
        <input type="text" name="dates" placeholder="20-12-2026, 21-12-2026" value="${esc(c.type === 'dates' ? c.dates.map(toDMY).join(', ') : '')}" />
      </label>
      <label class="k-range k-recurring">From
        <input type="date" name="from" value="${c.type === 'dates' ? iso : c.from}" />
      </label>
      <label class="k-range k-recurring">To ${c.type === 'recurring' ? '(optional)' : ''}
        <input type="date" name="to" value="${c.type === 'dates' ? '' : (c.to ?? '')}" />
      </label>
      <fieldset class="k-recurring"><legend>Which days of the week (repeats every week)</legend>
        ${WEEK_ORDER.map((d) => `<label><input type="checkbox" name="weekday" value="${d}" ${c.type === 'recurring' && c.weekdays.includes(d) ? 'checked' : ''}/> ${WEEKDAY_SHORT[d]}</label>`).join('')}
      </fieldset>
      <div class="actions">
        <button type="submit">${st ? 'Save changes' : 'Add statement'}</button>
        ${st ? '<button type="button" data-action="cancel-edit">Cancel</button>' : ''}
      </div>
    </form>`
}

// Turns the form into { status, blocks, coverage }, as typed.
function readEditor(form) {
  const data = new FormData(form)
  const kind = data.get('kind')
  const coverage =
    kind === 'dates'
      ? {
          type: 'dates',
          // An entry that is not a valid dd-mm-yyyy date is kept as typed so validation rejects it.
          dates: String(data.get('dates')).split(/[,\s]+/).filter(Boolean).map((t) => parseDMY(t) ?? t),
        }
      : kind === 'range'
        ? { type: 'range', from: data.get('from'), to: data.get('to') }
        : {
            type: 'recurring',
            weekdays: data.getAll('weekday').map(Number),
            from: data.get('from'),
            ...(data.get('to') ? { to: data.get('to') } : {}),
          }
  if (coverage.type === 'dates') coverage.dates = [...new Set(coverage.dates)].sort()
  return { status: data.get('status'), blocks: data.getAll('block'), coverage }
}

// ---- Rendering ------------------------------------------------------------

function statementHtml(st, state, today, superseded) {
  const msg = st.message ? state.messages.find((m) => m.id === st.message) : null
  const count = expandCoverage(st.coverage, today).length
  const origin = st.origin === 'read' ? '' : `<span class="tag">${st.origin === 'corrected' ? 'corrected by you' : 'added by hand'}</span>`
  return `
    <li class="statement ${superseded ? 'superseded' : ''}" data-statement="${st.id}">
      <div>
        <span class="status ${st.status}">${st.status}</span>
        <span>${esc(blocksText(st.blocks))}</span>
        ${origin}
        ${superseded ? '<span class="tag">replaced by a newer statement</span>' : ''}
      </div>
      <div>${esc(describeCoverage(st.coverage))} <small>(${count} date${count === 1 ? '' : 's'} in the planning window)</small></div>
      <blockquote>${msg ? `${esc(msg.text)}<small> ${esc(msg.sender)}, ${when(msg.sentAt)}</small>` : '<small>Added by hand</small>'}</blockquote>
      <div class="actions">
        <button type="button" data-action="edit">Edit</button>
        <button type="button" data-action="delete">Delete</button>
      </div>
      ${ui.editingId === st.id ? editorHtml(st, today) : ''}
    </li>`
}

function playerHtml(player, state, today, superseded) {
  const statements = state.statements
    .filter((s) => s.player === player.id)
    .sort((a, b) => (a.effectiveAt === b.effectiveAt ? a.seq - b.seq : a.effectiveAt < b.effectiveAt ? -1 : 1))
  const notes = state.notes.filter((n) => n.player === player.id)
  const nothing = statements.length === 0 && notes.length === 0
  return `
    <section class="player" data-player="${player.id}">
      <h3>${esc(player.name)}${isEssential(player) ? ' <small>(essential)</small>' : ''}</h3>
      ${nothing ? '<p class="empty">Nothing found.</p>' : ''}
      ${statements.length ? `<ul class="statements">${statements.map((s) => statementHtml(s, state, today, superseded.has(s.id))).join('')}</ul>` : ''}
      ${notes.map((n) => {
        const msg = state.messages.find((m) => m.id === n.message)
        return `<div class="unresolved" data-note="${n.id}" data-note-player="${n.player}"><strong>Unresolved:</strong> ${esc(n.reason)}<blockquote>${esc(msg?.text ?? '')}<small> ${esc(msg?.sender ?? '')}, ${when(msg?.sentAt)}</small></blockquote>
          <div class="actions">
            <button type="button" data-action="note-to-statement">Add a statement</button>
            <button type="button" data-action="note-dismiss">Dismiss</button>
          </div></div>`
      }).join('')}
      <button type="button" data-action="toggle-add">${ui.addingFor === player.id ? 'Close' : 'Add a statement by hand'}</button>
      ${ui.addingFor === player.id ? editorHtml(null, today) : ''}
    </section>`
}

function flaggedHtml(state, roster) {
  const flagged = state.messages.filter((m) => m.state === 'unmatched')
  if (flagged.length === 0) return ''
  return `
    <h3>Needs your attention (${flagged.length})</h3>
    <ul class="flagged">
      ${flagged.map((m) => `
        <li data-message="${m.id}">
          <div><strong>${esc(m.sender)}</strong> <small>${when(m.sentAt)}</small></div>
          <blockquote>${esc(m.text)}</blockquote>
          <div><small>${esc(m.reason ?? '')}</small></div>
          <div class="actions">
            <select aria-label="Assign to player">
              ${roster.players.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}
            </select>
            <button type="button" data-action="assign" ${roster.players.length === 0 ? 'disabled' : ''}>Assign</button>
            <button type="button" data-action="dismiss">Dismiss</button>
          </div>
        </li>`).join('')}
    </ul>`
}

// ctx: { roster, state, apply(newState), rerender() }
export function renderAvailability(container, ctx) {
  const { roster, state } = ctx
  const today = new Date()
  const superseded = supersededIds(state, today)
  const feedback = ui.feedback
  ui.feedback = []

  container.innerHTML = `
    <h2>WhatsApp availability</h2>
    <div role="status">${feedback.map((f) => `<p class="${f.kind}">${esc(f.text)}</p>`).join('')}</div>
    <form id="import-form">
      <label for="chat">Paste the group chat text</label>
      <textarea id="chat" rows="6" placeholder="12/03/2026, 14:05 - Mira: I can't do the 20th">${esc(ui.pasteText)}</textarea>
      <div class="actions"><button type="submit">Import</button></div>
    </form>
    ${flaggedHtml(state, roster)}
    <h3>What the app understood</h3>
    ${roster.players.length === 0 ? '<p class="empty">Add players to the roster first.</p>' : ''}
    ${roster.players.map((p) => playerHtml(p, state, today, superseded)).join('')}
  `

  const finish = (result, okFeedback) => {
    if (result.error) {
      pushFeedback('error', result.error)
      ctx.rerender()
      return
    }
    for (const n of result.notices ?? []) pushFeedback('notice', n)
    if (okFeedback) pushFeedback('info', okFeedback)
    ctx.apply(result.state)
  }

  const textarea = container.querySelector('#chat')
  textarea.addEventListener('input', () => { ui.pasteText = textarea.value })

  container.querySelector('#import-form').addEventListener('submit', (e) => {
    e.preventDefault()
    const result = importChat(state, textarea.value, roster, new Date())
    if (result.error) return finish(result)
    const s = result.summary
    ui.pasteText = ''
    const parts = [`Imported ${s.added} message${s.added === 1 ? '' : 's'}`]
    if (s.skipped) parts.push(`${s.skipped} already imported`)
    parts.push(`${s.statements} statement${s.statements === 1 ? '' : 's'}`, `${s.notes} unresolved note${s.notes === 1 ? '' : 's'}`)
    if (s.flagged) parts.push(`${s.flagged} flagged for you`)
    finish(result, parts.join(', ') + '.')
  })

  container.querySelectorAll('[data-message]').forEach((li) => {
    const id = li.dataset.message
    li.querySelector('[data-action="assign"]').addEventListener('click', () => {
      const playerId = li.querySelector('select').value
      finish(assignMessage(state, id, playerId, new Date()))
    })
    li.querySelector('[data-action="dismiss"]').addEventListener('click', () => finish(dismissMessage(state, id)))
  })

  container.querySelectorAll('[data-note]').forEach((box) => {
    const id = box.dataset.note
    box.querySelector('[data-action="note-to-statement"]').addEventListener('click', () => {
      ui.addingFor = box.dataset.notePlayer // opens that player's add-by-hand form
      ctx.rerender()
    })
    box.querySelector('[data-action="note-dismiss"]').addEventListener('click', () => finish(deleteNote(state, id)))
  })

  container.querySelectorAll('[data-statement]').forEach((li) => {
    const id = li.dataset.statement
    li.querySelector('[data-action="edit"]').addEventListener('click', () => {
      ui.editingId = ui.editingId === id ? null : id
      ctx.rerender()
    })
    li.querySelector('[data-action="delete"]').addEventListener('click', () => {
      if (window.confirm('Delete this statement?')) finish(deleteStatement(state, id))
    })
    const form = li.querySelector('.editor')
    if (form) {
      form.querySelector('[name="kind"]').addEventListener('change', (e) => { form.dataset.kind = e.target.value })
      form.querySelector('[data-action="cancel-edit"]').addEventListener('click', () => {
        ui.editingId = null
        ctx.rerender()
      })
      form.addEventListener('submit', (e) => {
        e.preventDefault()
        const result = updateStatement(state, id, readEditor(form), new Date())
        if (!result.error) ui.editingId = null
        finish(result)
      })
    }
  })

  container.querySelectorAll('[data-player]').forEach((section) => {
    const playerId = section.dataset.player
    section.querySelector('[data-action="toggle-add"]').addEventListener('click', () => {
      ui.addingFor = ui.addingFor === playerId ? null : playerId
      ctx.rerender()
    })
    const form = section.querySelector(':scope > .editor')
    if (form) {
      form.querySelector('[name="kind"]').addEventListener('change', (e) => { form.dataset.kind = e.target.value })
      form.addEventListener('submit', (e) => {
        e.preventDefault()
        const result = addManualStatement(state, playerId, readEditor(form), new Date())
        if (!result.error) ui.addingFor = null
        finish(result, result.error ? null : 'Statement added.')
      })
    }
  })
}
