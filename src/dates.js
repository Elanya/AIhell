// Date helpers for availability (spec 002). Dates are local-time days,
// passed around as 'YYYY-MM-DD' strings.

export const BLOCKS = ['day', 'night']
export const BLOCK_TIMES = { day: '13:00-17:00', night: '19:00-23:00' }
export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const pad = (n) => String(n).padStart(2, '0')

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function fromISO(s) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const isISODate = (s) =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toISO(fromISO(s)) === s

// 'YYYY-MM-DD' -> 'DD-MM-YYYY' for display and typing.
export function toDMY(iso) {
  const [y, m, d] = iso.split('-')
  return `${d}-${m}-${y}`
}

// Parses 'DD-MM-YYYY' (also with / or . as separator) to 'YYYY-MM-DD'. Returns null if invalid.
export function parseDMY(text) {
  const m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(text.trim())
  if (!m) return null
  const d = validDate(+m[3], +m[2], +m[1])
  return d ? toISO(d) : null
}

export const startOfDay =(d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

// Last day of the planning window: 6 months ahead of today (FR-006).
export function windowEnd(today) {
  const t = startOfDay(today)
  const e = new Date(t.getFullYear(), t.getMonth() + 6, t.getDate())
  // 31 Aug + 6 months overflows into March: clamp to the end of February.
  if (e.getDate() !== t.getDate()) return new Date(t.getFullYear(), t.getMonth() + 7, 0)
  return e
}

export function inWindow(d, today) {
  return d >= startOfDay(today) && d <= windowEnd(today)
}

// Returns the Date for y/m/d, or null if it does not exist (e.g. 31 February).
export function validDate(y, m, d) {
  const x = new Date(y, m - 1, d)
  return x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d ? x : null
}

// Next occurrence on or after today of a day-of-month, optionally in a given month.
// Dates without a year mean the next occurrence (spec 002, 5.4).
export function nextOccurrence(day, month, today) {
  const t = startOfDay(today)
  if (month) {
    for (let y = t.getFullYear(); y <= t.getFullYear() + 1; y++) {
      const x = validDate(y, month, day)
      if (x && x >= t) return x
    }
    return null
  }
  for (let i = 0; i < 14; i++) {
    const y = t.getFullYear() + Math.floor((t.getMonth() + i) / 12)
    const m = ((t.getMonth() + i) % 12) + 1
    const x = validDate(y, m, day)
    if (x && x >= t) return x
  }
  return null
}

// All dates (ISO strings) a coverage includes inside the planning window.
export function expandCoverage(coverage, today) {
  const t = startOfDay(today)
  const end = windowEnd(today)
  const out = []
  if (coverage.type === 'dates') {
    for (const iso of coverage.dates) {
      const d = fromISO(iso)
      if (d >= t && d <= end) out.push(iso)
    }
    return out
  }
  let from = fromISO(coverage.from)
  let to = coverage.to ? fromISO(coverage.to) : end
  if (from < t) from = t
  if (to > end) to = end
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (coverage.type === 'recurring' && !coverage.weekdays.includes(d.getDay())) continue
    out.push(toISO(d))
  }
  return out
}

const fmt = (iso) =>
  fromISO(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function describeCoverage(c) {
  if (c.type === 'dates') {
    const shown = c.dates.slice(0, 6).map(fmt).join(', ')
    return c.dates.length > 6 ? `${shown} (+${c.dates.length - 6} more)` : shown
  }
  if (c.type === 'range') return `${fmt(c.from)} to ${fmt(c.to)}`
  const days = [...c.weekdays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => WEEKDAY_SHORT[d])
  return `every ${days.join(', ')} from ${fmt(c.from)}${c.to ? ` to ${fmt(c.to)}` : ' to the end of the planning window'}`
}
