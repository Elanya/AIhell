// Resolution (spec 004): which poll dates meet the roster rules, using the poll votes and the
// imported WhatsApp availability together. Pure functions, no DOM.
//
// For each player and poll option the answer comes from:
//   1. the poll vote, when the player voted (an explicit answer to this very option);
//   2. otherwise the WhatsApp availability for that date and block;
//   3. otherwise "unknown".
// An option is
//   - playable: every essential player is a yes and at least the minimum number of players are yes;
//   - possible: not playable yet, but no essential player said no, and it would be playable if the
//     maybes and the unknowns all said yes;
//   - blocked: otherwise.

import { winners } from './availability.js'
import { isEssential, minimumRequired } from './roster.js'
import { MAX_OPTIONS, optionKey, replyOf } from './poll.js'
import { BLOCKS, addDays, startOfDay, toISO, windowEnd } from './dates.js'

const FROM_WHATSAPP = { available: 'yes', tentative: 'maybe', unavailable: 'no' }
const ORDER = { playable: 0, possible: 1, blocked: 2 }

// Returns { status: 'yes'|'maybe'|'no'|'unknown', source: 'poll'|'whatsapp'|null, conflict }.
export function answerFor(poll, wins, player, index, option) {
  const vote = replyOf(poll, player.id)?.answers[index] || ''
  const st = wins.get(`${option.date}|${option.block}`)
  const chat = st ? FROM_WHATSAPP[st.status] : null
  if (vote) {
    // The poll vote wins, but a yes against a chat "no" (or the reverse) is worth showing.
    const conflict = (vote === 'yes' && chat === 'no') || (vote === 'no' && chat === 'yes')
    return { status: vote, source: 'poll', conflict, chat }
  }
  if (chat) return { status: chat, source: 'whatsapp', conflict: false, chat }
  return { status: 'unknown', source: null, conflict: false, chat: null }
}

// The one rule set: playable, possible or blocked, from every player's answer for one date and block.
function classify(roster, needed, players) {
  const count = (...s) => players.filter((x) => s.includes(x.status)).length
  const yes = count('yes')
  const maybe = count('maybe')
  const no = count('no')
  const unknown = count('unknown')
  const essentialNo = players.filter((x) => x.essential && x.status === 'no')
  const essentialNotYes = players.filter((x) => x.essential && x.status !== 'yes')

  const playable = roster.players.length > 0 && essentialNotYes.length === 0 && yes >= needed
  const possible = !playable && roster.players.length > 0 && essentialNo.length === 0 && yes + maybe + unknown >= needed
  const level = playable ? 'playable' : possible ? 'possible' : 'blocked'

  const reasons = []
  if (level === 'blocked') {
    if (essentialNo.length > 0) reasons.push(`Essential: ${essentialNo.map((x) => x.player.name).join(', ')} cannot make it.`)
    if (yes + maybe + unknown < needed) reasons.push(`At most ${yes + maybe + unknown} can come, ${needed} needed.`)
  } else if (level === 'possible') {
    const waiting = essentialNotYes.map((x) => x.player.name)
    if (waiting.length > 0) reasons.push(`Waiting for an essential player: ${waiting.join(', ')}.`)
    if (yes < needed) reasons.push(`${needed - yes} more ${needed - yes === 1 ? 'yes is' : 'yeses are'} needed (${yes} of ${needed}).`)
  }
  return { level, yes, maybe, no, unknown, needed, reasons, players, conflicts: players.filter((x) => x.conflict) }
}

const playersFor = (roster, poll, wins, index, option) =>
  roster.players.map((p) => ({ player: p, essential: isEssential(p), ...answerFor(poll, wins.get(p.id), p, index, option) }))

const winsOf = (roster, avail, today) => new Map(roster.players.map((p) => [p.id, winners(avail, p.id, today)]))

// The poll's own dates, checked against the roster rules.
export function resolve(roster, avail, poll, today = new Date()) {
  const needed = minimumRequired(roster)
  const wins = winsOf(roster, avail, today)
  const rows = poll.options.map((option, index) => ({
    option, index, ...classify(roster, needed, playersFor(roster, poll, wins, index, option)),
  }))
  rows.sort((a, b) => ORDER[a.level] - ORDER[b.level] || a.index - b.index)
  return { needed, rows }
}

// Dates that are not in the poll but look workable from the WhatsApp availability alone: no essential
// player has said no and enough players have not said no. Most chat messages are "can't do" messages,
// so a date nobody has ruled out counts. Best first: playable, then fewest no, most yes, earliest.
export function suggest(roster, avail, poll, today = new Date(), limit = 10) {
  if (roster.players.length === 0) return []
  const needed = minimumRequired(roster)
  const wins = winsOf(roster, avail, today)
  const inPoll = new Set(poll.options.map(optionKey))
  const noVotes = { replies: [] }
  const out = []
  const end = windowEnd(today)
  for (let d = addDays(startOfDay(today), 1); d <= end; d = addDays(d, 1)) {
    for (const block of BLOCKS) {
      const option = { date: toISO(d), block }
      if (inPoll.has(optionKey(option))) continue
      const row = { option, ...classify(roster, needed, playersFor(roster, noVotes, wins, 0, option)) }
      if (row.level !== 'blocked') out.push(row)
    }
  }
  out.sort(
    (a, b) =>
      ORDER[a.level] - ORDER[b.level] || a.no - b.no || b.yes - a.yes || a.unknown - b.unknown ||
      (a.option.date < b.option.date ? -1 : a.option.date > b.option.date ? 1 : BLOCKS.indexOf(a.option.block) - BLOCKS.indexOf(b.option.block)),
  )
  return out.slice(0, limit)
}

export const canAddToPoll = (poll) => poll.options.length < MAX_OPTIONS
