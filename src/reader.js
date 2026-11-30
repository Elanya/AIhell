// Rule-based reader for availability statements in English and Dutch (spec 002).
// Runs entirely on the device. It proposes; the DM is the final check.

import { expandCoverage, nextOccurrence, startOfDay, toISO, validDate, windowEnd } from './dates.js'

const MONTHS = {
  january: 1, jan: 1, januari: 1, february: 2, feb: 2, februari: 2, march: 3, mar: 3, maart: 3, mrt: 3,
  april: 4, apr: 4, may: 5, mei: 5, june: 6, jun: 6, juni: 6, july: 7, jul: 7, juli: 7,
  august: 8, aug: 8, augustus: 8, september: 9, sep: 9, sept: 9, october: 10, oct: 10, okt: 10,
  oktober: 10, november: 11, nov: 11, december: 12, dec: 12,
}
const MONTH = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|')
const SUFFIX = '(?:st|nd|rd|th|ste|de|e)?'
const CONNECTOR = '(?:-|–|—|to|until|till|through|thru|t/m|tot en met|tot)'

const RANGE_RE = new RegExp(`\\b(\\d{1,2})${SUFFIX}\\s*${CONNECTOR}\\s*(\\d{1,2})${SUFFIX}\\s+(?:of\\s+)?(${MONTH})\\b(?:\\s+(\\d{4}))?`, 'g')
const DAY_MONTH_RE = new RegExp(`\\b(\\d{1,2})${SUFFIX}\\s+(?:of\\s+)?(${MONTH})\\b(?:\\s+(\\d{4}))?`, 'g')
const MONTH_DAY_RE = new RegExp(`\\b(${MONTH})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\s*[:/])`, 'g')
const NUMERIC_RE = /\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/g
const ARTICLE_DAY_RE = /\b(?:the|de)\s+(\d{1,2})(?:st|nd|rd|th|ste|de|e)?\b/g
const ORDINAL_RE = /\b(\d{1,2})(?:st|nd|rd|th|ste|e)\b/g
const MONTH_REF_RE = new RegExp(`\\b(from|vanaf|starting|since|in|during|tijdens)\\s+(${MONTH})\\b`)
const LINK_RE = new RegExp(`^\\s*${CONNECTOR}\\s*$`)

const WEEKDAYS = [
  [/\b(sunday)s?\b|(zondag)(?:en)?/g, 0], [/\b(monday)s?\b|(maandag)(?:en)?/g, 1],
  [/\b(tuesday)s?\b|(dinsdag)(?:en)?/g, 2], [/\b(wednesday)s?\b|(woensdag)(?:en)?/g, 3],
  [/\b(thursday)s?\b|(donderdag)(?:en)?/g, 4], [/\b(friday)s?\b|(vrijdag)(?:en)?/g, 5],
  [/\b(saturday)s?\b|(zaterdag)(?:en)?/g, 6], [/\bweekends?\b|\bweekenden\b/g, [6, 0]],
]

const SPLIT = /[.!?]+(?=\s|$)|[;\n]+|\s+(?:but|maar|however|although)\s+|,\s+(?=(?:and\s+|en\s+)?(?:not|no|niet|geen|but|maar|i|ik)\b)/

const NEG = /\b(can'?t|cannot|can not|won'?t|unable|not|no|never|isn'?t|aren'?t|niet|geen|nooit)\b/
const NOT_BUSY = /\b(not|niet|geen|no)\s+(busy|away|working|druk|bezet|booked)\b/
const BUSY = /\b(unavailable|busy|away|office|work|working|holiday|vacation|trip|travelling|traveling|appointment|occupied|booked|elsewhere)\b|\b(weg|druk|vakantie|werk|werken|kantoor|afspraak|bezet|verhinderd)\b/
const AVAIL = /\b(can|could|free|available|works|fine|good|ok|okay|possible|kan|kunnen|lukt|schikt|beschikbaar|vrij|prima)\b/
const HEDGE = /\b(may|might|maybe|possibly|perhaps|probably|potentially|not sure|unsure)\b|misschien|mogelijk|wellicht|waarschijnlijk|twijfel/
// Words that make a date-less clause look like it is about availability.
const ABOUT_AVAILABILITY = /\b(office|available|availability|unavailable|free|busy|away|holiday|work|working|can'?t|cannot|can make|can do)\b|beschikbaar|\bvrij\b|\bdruk\b|vakantie|werk|kantoor|kan niet|kunnen/

const blank = (m) => ' '.repeat(m.length)

// Pull dates out of a clause. Matched text is blanked (same length) so
// positions stay aligned and later patterns do not match it again.
function extractDates(clause, today) {
  let str = clause
  const singles = []
  const ranges = []

  const resolve = (day, month, year) => (year ? validDate(year, month, day) : nextOccurrence(day, month, today))
  const consume = (re, fn) => {
    str = str.replace(re, (...args) => (fn(args, args[args.length - 2]) ? blank(args[0]) : args[0]))
  }
  const addSingle = (date, index, length) => {
    if (!date) return false
    singles.push({ date, index, end: index + length })
    return true
  }

  consume(RANGE_RE, (a) => {
    const month = MONTHS[a[3]]
    const from = resolve(+a[1], month, a[4] ? +a[4] : null)
    const to = from && validDate(from.getFullYear(), month, +a[2])
    if (!from || !to || to < from) return false
    ranges.push({ from, to })
    return true
  })
  consume(DAY_MONTH_RE, (a, i) => addSingle(resolve(+a[1], MONTHS[a[2]], a[3] ? +a[3] : null), i, a[0].length))
  consume(MONTH_DAY_RE, (a, i) => addSingle(resolve(+a[2], MONTHS[a[1]], null), i, a[0].length))
  consume(NUMERIC_RE, (a, i) => {
    let day = +a[1]
    let month = +a[2]
    if (month > 12 && day <= 12) [day, month] = [month, day] // mm/dd
    if (month > 12) return false
    const year = a[3] ? (a[3].length === 2 ? 2000 + +a[3] : +a[3]) : null
    return addSingle(resolve(day, month, year), i, a[0].length)
  })
  consume(ARTICLE_DAY_RE, (a, i) => addSingle(nextOccurrence(+a[1], null, today), i, a[0].length))
  consume(ORDINAL_RE, (a, i) => addSingle(nextOccurrence(+a[1], null, today), i, a[0].length))

  // "12 march to 15 march": two single dates joined by a range connector.
  singles.sort((x, y) => x.index - y.index)
  const loose = []
  for (let i = 0; i < singles.length; i++) {
    const a = singles[i]
    const b = singles[i + 1]
    if (b && b.date >= a.date && LINK_RE.test(clause.slice(a.end, b.index))) {
      ranges.push({ from: a.date, to: b.date })
      i++
    } else {
      loose.push(a.date)
    }
  }

  let monthRef = null
  const m = MONTH_REF_RE.exec(str)
  if (m) {
    const kind = ['from', 'vanaf', 'starting', 'since'].includes(m[1]) ? 'from' : 'in'
    monthRef = { kind, month: MONTHS[m[2]] }
    str = str.slice(0, m.index) + blank(m[0]) + str.slice(m.index + m[0].length)
  }
  return { rest: str, singles: loose, ranges, monthRef }
}

function extractWeekdays(str) {
  const days = new Set()
  let rest = str
  for (const [re, value] of WEEKDAYS) {
    rest = rest.replace(re, (m) => {
      for (const d of [].concat(value)) days.add(d)
      return blank(m)
    })
  }
  return { days: [...days], rest }
}

function detectBlocks(s) {
  if (/\ball day\b|\bhele dag\b/.test(s)) return ['day', 'night']
  const day = /\b(days?|daytime|afternoons?|noon|lunchtime)\b|middag|overdag|dagen?\b/.test(s)
  const night = /\b(nights?|evenings?|tonight)\b|avond|nacht/.test(s)
  if (day && !night) return ['day']
  if (night && !day) return ['night']
  return ['day', 'night'] // no time of day means both blocks (FR-018)
}

function detectStatus(s) {
  let status = null
  if (NOT_BUSY.test(s)) status = 'available'
  else if (NEG.test(s) || BUSY.test(s)) status = 'unavailable'
  else if (AVAIL.test(s)) status = 'available'
  if (status && HEDGE.test(s)) return 'tentative'
  return status
}

// Start of a month reference, relative to today, plus the month's last day.
function monthSpan(month, today) {
  const t = startOfDay(today)
  if (month === t.getMonth() + 1) return { start: t, end: new Date(t.getFullYear(), month, 0) }
  const year = month < t.getMonth() + 1 ? t.getFullYear() + 1 : t.getFullYear()
  return { start: new Date(year, month - 1, 1), end: new Date(year, month, 0) }
}

function readClause(clause, today) {
  const ex = extractDates(clause, today)
  const wd = extractWeekdays(ex.rest)
  const rest = wd.rest
  const hasTarget = ex.singles.length || ex.ranges.length || wd.days.length || ex.monthRef

  if (!hasTarget) {
    return ABOUT_AVAILABILITY.test(rest)
      ? { note: 'It seems to be about availability but names no specific day or rule.' }
      : { ignored: true }
  }
  const status = detectStatus(rest)
  if (!status) return { note: 'It names a date but its meaning could not be read confidently.' }

  const covs = []
  if (ex.singles.length || ex.ranges.length) {
    if (ex.singles.length) covs.push({ type: 'dates', dates: ex.singles.map(toISO).sort() })
    for (const r of ex.ranges) covs.push({ type: 'range', from: toISO(r.from), to: toISO(r.to) })
  } else if (wd.days.length) {
    const cov = { type: 'recurring', weekdays: wd.days.sort(), from: toISO(startOfDay(today)) }
    if (ex.monthRef) {
      const span = monthSpan(ex.monthRef.month, today)
      cov.from = toISO(span.start)
      if (ex.monthRef.kind === 'in') cov.to = toISO(span.end)
    }
    covs.push(cov)
  } else {
    const span = monthSpan(ex.monthRef.month, today)
    covs.push({ type: 'range', from: toISO(span.start), to: toISO(ex.monthRef.kind === 'in' ? span.end : windowEnd(today)) })
  }

  // Keep only what falls inside the planning window (FR-006).
  const statements = []
  for (const cov of covs) {
    const inside = expandCoverage(cov, today)
    if (inside.length === 0) continue
    if (cov.type === 'dates') cov.dates = inside
    if (cov.type === 'range') {
      cov.from = inside[0]
      cov.to = inside[inside.length - 1]
    }
    statements.push({ status, blocks: detectBlocks(rest), coverage: cov })
  }
  return statements.length ? { statements } : { ignored: true }
}

const cellsOf = (st, today) =>
  expandCoverage(st.coverage, today).flatMap((d) => st.blocks.map((b) => `${d}|${b}`))

// Reads one message. Returns { statements, notes } where an empty result means
// ignored chatter. A self-contradicting message yields a note and no statements (EC-5).
export function readMessage(rawText, today) {
  const text = rawText.toLowerCase().replace(/[’‘`]/g, "'")
  const statements = []
  const notes = []
  for (const clause of text.split(SPLIT).map((c) => c.trim()).filter(Boolean)) {
    const r = readClause(clause, today)
    if (r.statements) statements.push(...r.statements)
    if (r.note) notes.push(r.note)
  }

  const seen = new Map()
  for (const st of statements) {
    if (st.status === 'tentative') continue
    for (const cell of cellsOf(st, today)) {
      if (seen.has(cell) && seen.get(cell) !== st.status) {
        return { statements: [], notes: ['The message contradicts itself, so no dates were recorded.'] }
      }
      seen.set(cell, st.status)
    }
  }
  return { statements, notes }
}

