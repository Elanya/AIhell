// UI for the resolution: the poll dates that meet the roster rules.

import { allowedMissing, isEssential } from './roster.js'
import { addOption, optionKey } from './poll.js'
import { canAddToPoll, resolve, suggest } from './resolution.js'
import { optionLabel } from './poll-ui.js'

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const LEVEL_TEXT = { playable: 'Playable', possible: 'Possible', blocked: 'Not workable' }
const STATUS_TEXT = { yes: 'Yes', maybe: 'Maybe', no: 'No', unknown: 'No answer' }
const SOURCE_TEXT = { poll: 'poll', whatsapp: 'WhatsApp' }

function rowHtml(r, suggestion = false, canAdd = true) {
  const quiet = r.yes === 0 && r.maybe === 0 && r.no === 0
  return `
    <li class="res res-${r.level}"${suggestion ? ` data-suggest="${esc(optionKey(r.option))}"` : ''}>
      <div class="res-head">
        <span class="badge badge-${r.level}">${LEVEL_TEXT[r.level]}</span>
        <strong>${esc(optionLabel(r.option))}</strong>
        <span class="res-counts">${
          suggestion && quiet
            ? 'nobody has said anything about it'
            : `${r.yes} yes${r.maybe ? ` · ${r.maybe} maybe` : ''}${r.no ? ` · ${r.no} no` : ''}${r.unknown ? ` · ${r.unknown} no answer` : ''} <small>(need ${r.needed})</small>`
        }</span>
      </div>
      ${suggestion ? `<div class="res-add"><button type="button" data-action="add-suggestion" ${canAdd ? '' : 'disabled'}>Add to poll</button>${canAdd ? '' : ' <small>The poll is full.</small>'}</div>` : ''}
      ${r.reasons.map((t) => `<p class="res-reason">${esc(t)}</p>`).join('')}
      ${r.conflicts.length > 0 ? `<p class="res-reason warning">The poll and the chat disagree for ${r.conflicts.map((c) => esc(c.player.name)).join(', ')}. The poll vote is used.</p>` : ''}
      <details class="res-detail">
        <summary>Who, and where the answer comes from</summary>
        <ul>
          ${r.players
            .map(
              (x) => `<li class="st-${x.status}"><span>${esc(x.player.name)}${x.essential ? ' <small>(essential)</small>' : ''}</span>
                <span>${STATUS_TEXT[x.status]}${x.source ? ` <small>from the ${SOURCE_TEXT[x.source]}</small>` : ''}</span></li>`,
            )
            .join('')}
        </ul>
      </details>
    </li>`
}

// ctx: { roster, avail, poll, apply(newPoll), rerender() }
export function renderResolution(container, ctx) {
  const { roster, avail, poll } = ctx
  if (roster.players.length === 0) {
    container.innerHTML = '<p class="empty">Add players to the roster first.</p>'
    return
  }
  const { needed, rows } = resolve(roster, avail, poll, new Date())
  const suggestions = suggest(roster, avail, poll, new Date(), 10)
  const essential = roster.players.filter(isEssential).map((p) => p.name)
  const by = (level) => rows.filter((r) => r.level === level)
  const good = rows.filter((r) => r.level !== 'blocked')
  const blocked = by('blocked')
  const canAdd = canAddToPoll(poll)

  container.innerHTML = `
    <p class="res-rules">
      A date works when <strong>${needed}</strong> of ${roster.players.length} players can come (${allowedMissing(roster)} may be missing)
      ${essential.length ? `and every essential player is there: <strong>${essential.map(esc).join(', ')}</strong>` : 'and no player is marked essential'}.
      A poll vote counts first, then the WhatsApp availability. Maybes and players with no answer only make a date <em>possible</em>.
    </p>
    <h3>The poll's dates</h3>
    ${
      poll.options.length === 0
        ? '<p class="empty">No dates in the poll yet. Add some below or in the Date poll section.</p>'
        : `<p class="res-summary"><strong>${by('playable').length}</strong> playable · <strong>${by('possible').length}</strong> possible · <strong>${blocked.length}</strong> not workable</p>
           ${good.length === 0 ? '<p class="warning">No poll date meets the requirements yet.</p>' : `<ul class="res-list">${good.map((r) => rowHtml(r)).join('')}</ul>`}
           ${
             blocked.length > 0
               ? `<details class="res-blocked"><summary>Not workable (${blocked.length})</summary><ul class="res-list">${blocked.map((r) => rowHtml(r)).join('')}</ul></details>`
               : ''
           }`
    }
    <h3>Suggested from the WhatsApp availability</h3>
    <p class="res-rules">Dates not in the poll where no essential player has said no and enough players have not said no, best first. Add one to put it to a vote.</p>
    ${
      suggestions.length === 0
        ? '<p class="warning">No other date in the next 6 months looks workable from the chat.</p>'
        : `<ul class="res-list">${suggestions.map((r) => rowHtml(r, true, canAdd)).join('')}</ul>`
    }`

  container.querySelectorAll('[data-suggest]').forEach((li) => {
    li.querySelector('[data-action="add-suggestion"]')?.addEventListener('click', () => {
      const [date, letter] = [li.dataset.suggest.slice(0, 10), li.dataset.suggest.slice(10)]
      const block = letter === 'd' ? 'day' : 'night'
      if (poll.replies.length > 0 && !window.confirm('Adding a date makes a new poll. The replies so far will be removed. Continue?')) return
      const result = addOption(poll, date, block, new Date())
      if (!result.error) ctx.apply(result.state)
    })
  })
}
