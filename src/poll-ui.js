// UI for spec 004: the DM builds the poll, copies the link, pastes the reply codes and reads the votes.

import { BLOCK_TIMES, BLOCKS, WEEKDAY_SHORT, fromISO, toISO } from './dates.js'
import {
  addRange, assignReply, dismissReply, hasReplied, importReplies, optionKey, pollLink, removeOption, replyOf, setVote,
} from './poll.js'

// Kept between re-renders (the whole page redraws after every change).
const ui = { feedback: [], pasteText: '' }

export function resetPollUi() {
  ui.feedback = []
  ui.pasteText = ''
}

export function pushPollFeedback(kind, text) {
  ui.feedback.push({ kind, text })
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

export const optionLabel = (o) =>
  `${fromISO(o.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${o.block}`

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]
const ANSWER_TEXT = { '': '–', yes: 'Yes', maybe: 'Maybe', no: 'No' }

function resultsHtml(state, roster) {
  if (state.options.length === 0) return ''
  const rows = roster.players
    .map((p) => {
      const r = replyOf(state, p.id)
      const cells = state.options
        .map((_, i) => {
          const a = r?.answers[i] ?? ''
          return `<td class="vote v-${a || 'none'}">
            <select data-player="${p.id}" data-index="${i}" aria-label="${esc(p.name)}, ${esc(optionLabel(state.options[i]))}">
              ${['', 'yes', 'maybe', 'no'].map((v) => `<option value="${v}" ${v === a ? 'selected' : ''}>${ANSWER_TEXT[v]}</option>`).join('')}
            </select></td>`
        })
        .join('')
      return `<tr><th scope="row">${esc(p.name)}${r && r.origin !== 'read' ? ` <small>(${r.origin === 'manual' ? 'set by hand' : 'corrected'})</small>` : ''}</th>${cells}</tr>`
    })
    .join('')
  const totals = state.options
    .map((_, i) => {
      const yes = roster.players.filter((p) => replyOf(state, p.id)?.answers[i] === 'yes').length
      const maybe = roster.players.filter((p) => replyOf(state, p.id)?.answers[i] === 'maybe').length
      return `<td><strong>${yes}</strong>${maybe ? ` <small>+${maybe} maybe</small>` : ''}</td>`
    })
    .join('')
  const pending = roster.players.filter((p) => !hasReplied(state, p.id))
  return `
    <h3>Votes</h3>
    <div class="table-scroll">
      <table class="votes">
        <thead><tr><th></th>${state.options.map((o) => `<th scope="col">${esc(optionLabel(o))}</th>`).join('')}</tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr><th scope="row">Can come</th>${totals}</tr></tfoot>
      </table>
    </div>
    ${
      roster.players.length === 0
        ? '<p class="empty">Add players to the roster to see their votes.</p>'
        : pending.length === 0
          ? '<p class="info">Everyone has replied.</p>'
          : `<p class="notice">Not replied yet: <strong>${pending.map((p) => esc(p.name)).join(', ')}</strong></p>`
    }`
}

function flaggedHtml(state, roster) {
  const flagged = state.replies.filter((r) => r.state === 'flagged')
  if (flagged.length === 0) return ''
  return `
    <h3>Names I could not match</h3>
    <ul class="flagged">
      ${flagged
        .map(
          (r) => `<li data-reply="${r.id}">
            <span><strong>${esc(r.name)}</strong> does not match exactly one roster player.</span>
            <select aria-label="Assign ${esc(r.name)} to">
              ${roster.players.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}
            </select>
            <button type="button" data-action="assign" ${roster.players.length === 0 ? 'disabled' : ''}>Assign</button>
            <button type="button" data-action="dismiss">Dismiss</button>
          </li>`,
        )
        .join('')}
    </ul>`
}

// ctx: { roster, state, apply(newState), rerender() }
export function renderPoll(container, ctx) {
  const { roster, state } = ctx
  const today = new Date()
  const feedback = ui.feedback
  ui.feedback = []
  const base = new URL(`${import.meta.env.BASE_URL}poll.html`, window.location.href).href
  const link = state.options.length > 0 ? pollLink(base, state.options) : ''

  container.innerHTML = `
    <h2>Date poll</h2>
    <div role="status">${feedback.map((f) => `<p class="${f.kind}">${esc(f.text)}</p>`).join('')}</div>
    <form id="option-form" class="option-form">
      <label>Date <input type="date" name="date" value="${toISO(today)}" min="${toISO(today)}" /></label>
      <label>To (optional, for a range) <input type="date" name="to" min="${toISO(today)}" /></label>
      <fieldset><legend>Blocks</legend>
        ${BLOCKS.map((b) => `<label><input type="checkbox" name="block" value="${b}" checked /> ${b} (${BLOCK_TIMES[b]})</label>`).join('')}
      </fieldset>
      <fieldset><legend>Only on (for a range; none ticked means every day)</legend>
        ${WEEK_ORDER.map((d) => `<label><input type="checkbox" name="weekday" value="${d}" /> ${WEEKDAY_SHORT[d]}</label>`).join('')}
      </fieldset>
      <button type="submit">Add to poll</button>
    </form>
    ${
      state.options.length === 0
        ? '<p class="empty">No dates in the poll yet.</p>'
        : `<ul id="options">${state.options
            .map(
              (o) => `<li data-option="${optionKey(o)}"><span>${esc(optionLabel(o))} <small>(${BLOCK_TIMES[o.block]})</small></span>
                <button type="button" data-action="remove-option" aria-label="Remove ${esc(optionLabel(o))}">Remove</button></li>`,
            )
            .join('')}</ul>
          <div class="link-box">
            <label for="poll-link">Poll link: paste it into WhatsApp</label>
            <input id="poll-link" type="text" readonly value="${esc(link)}" />
            <button type="button" data-action="copy-link">Copy link</button>
          </div>`
    }
    <form id="reply-form">
      <label for="replies">Paste the reply codes (or the whole chat)</label>
      <textarea id="replies" rows="4" placeholder="DND1.1a2b3c4d.eyJuIjoi…">${esc(ui.pasteText)}</textarea>
      <div class="actions"><button type="submit">Read replies</button></div>
    </form>
    ${flaggedHtml(state, roster)}
    ${resultsHtml(state, roster)}
  `

  const finish = (result, okFeedback) => {
    if (result.error) {
      pushPollFeedback('error', result.error)
      ctx.rerender()
      return
    }
    for (const n of result.notices ?? []) pushPollFeedback('notice', n)
    if (okFeedback) pushPollFeedback('info', okFeedback)
    ctx.apply(result.state)
  }

  container.querySelector('#option-form').addEventListener('submit', (e) => {
    e.preventDefault()
    const form = e.target
    const blocks = [...form.querySelectorAll('[name="block"]:checked')].map((c) => c.value)
    const from = form.elements.date.value
    const to = form.elements.to.value || from // no end date means one specific date
    const weekdays = to === from ? [] : [...form.querySelectorAll('[name="weekday"]:checked')].map((c) => Number(c.value))
    const result = addRange(state, from, to, blocks, weekdays, new Date())
    finish(result, result.error ? null : `Added ${result.added} option${result.added === 1 ? '' : 's'}.`)
  })

  container.querySelectorAll('[data-option]').forEach((li) => {
    li.querySelector('[data-action="remove-option"]').addEventListener('click', () => {
      if (state.replies.length > 0 && !window.confirm('Changing the dates makes a new poll. The replies so far will be removed. Continue?')) return
      finish(removeOption(state, li.dataset.option))
    })
  })

  container.querySelector('[data-action="copy-link"]')?.addEventListener('click', async () => {
    const input = container.querySelector('#poll-link')
    try {
      await navigator.clipboard.writeText(input.value)
      pushPollFeedback('info', 'Link copied. Paste it into WhatsApp.')
    } catch {
      input.select()
      pushPollFeedback('notice', 'Select the link and copy it by hand.')
    }
    ctx.rerender()
  })
  container.querySelector('#poll-link')?.addEventListener('focus', (e) => e.target.select())

  const textarea = container.querySelector('#replies')
  textarea.addEventListener('input', () => { ui.pasteText = textarea.value })
  container.querySelector('#reply-form').addEventListener('submit', (e) => {
    e.preventDefault()
    const result = importReplies(state, textarea.value, roster, new Date())
    if (result.error) return finish(result)
    const s = result.summary
    ui.pasteText = ''
    const parts = [`Read ${s.added} repl${s.added === 1 ? 'y' : 'ies'}`]
    if (s.skipped) parts.push(`${s.skipped} already read or older`)
    if (s.ignored) parts.push(`${s.ignored} for a different poll (ignored)`)
    if (s.invalid) parts.push(`${s.invalid} damaged (ignored)`)
    if (s.flagged) parts.push(`${s.flagged} flagged for you`)
    finish({ state: result.state, notices: s.notices }, parts.join(', ') + '.')
  })

  container.querySelectorAll('[data-reply]').forEach((li) => {
    const id = li.dataset.reply
    li.querySelector('[data-action="assign"]').addEventListener('click', () => {
      finish(assignReply(state, id, li.querySelector('select').value))
    })
    li.querySelector('[data-action="dismiss"]').addEventListener('click', () => finish(dismissReply(state, id)))
  })

  container.querySelectorAll('.votes select').forEach((sel) => {
    sel.addEventListener('change', () => {
      finish(setVote(state, sel.dataset.player, Number(sel.dataset.index), sel.value, new Date()))
    })
  })
}
