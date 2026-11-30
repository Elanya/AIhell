// Parser for pasted WhatsApp chat text (spec 002, FR-001/FR-002).

export const MAX_MESSAGES = 2000

// Optional invisible direction marks, optional "[", date, time, optional am/pm, optional "]", optional dash.
const HEADER = /^[‎‏‪-‮]*\[?(\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}),?\s+(\d{1,2}[:.]\d{2}(?::\d{2})?)(?:[\s ]?([ap])\.?m\.?)?\]?\s*(?:[-–]\s*)?(.*)$/i

const SYSTEM_TEXT = /end-to-end encrypted|^<?(?:media|image|video|sticker|gif|audio|document) omitted>?$|^<attached: .*>$|^this message was deleted\.?$|^you deleted this message\.?$|beveiligingscode|afbeelding weggelaten|bericht verwijderd/i

function parseStamp(dateText, timeText, ampm) {
  const p = dateText.split(/[/.-]/).map(Number)
  let y, m, d
  if (dateText.split(/[/.-]/)[0].length === 4) [y, m, d] = p
  else {
    ;[d, m, y] = p
    if (m > 12 && d <= 12) [d, m] = [m, d] // mm/dd/yy
    if (y < 100) y += 2000
  }
  let [h, mi, s = 0] = timeText.split(/[:.]/).map(Number)
  if (ampm) {
    if (h < 1 || h > 12) return null
    h = (h % 12) + (ampm.toLowerCase() === 'p' ? 12 : 0)
  }
  const date = new Date(y, m - 1, d, h, mi, s)
  const ok =
    date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d &&
    h <= 23 && mi <= 59 && s <= 59
  return ok ? date.toISOString() : null
}

// Returns { messages } or { error }. Each message: { sender, sentAt (ISO or null), stamp, text }.
export function parseChat(text) {
  if (!text || text.trim() === '') return { error: 'Paste the WhatsApp chat text first.' }
  const messages = []
  let current = null
  let sawHeader = false

  for (const line of text.split(/\r?\n/)) {
    const h = HEADER.exec(line)
    if (h) {
      sawHeader = true
      current = null
      const rest = h[4].trim()
      const colon = rest.indexOf(': ')
      // Lines without "Sender: " are system lines such as "Mira joined" (EC-3).
      if (colon === -1 || SYSTEM_TEXT.test(rest)) continue
      const body = rest.slice(colon + 2).trim()
      if (SYSTEM_TEXT.test(body)) continue
      current = {
        sender: rest.slice(0, colon).trim(),
        sentAt: parseStamp(h[1], h[2], h[3]),
        stamp: `${h[1]} ${h[2]}${h[3] ? ' ' + h[3] : ''}`,
        text: body,
      }
      messages.push(current)
    } else if (current) {
      current.text += '\n' + line // multi-line message (EC-2)
    }
  }

  if (!sawHeader) return { error: "This doesn't look like WhatsApp chat text, so nothing was imported." }
  if (messages.length === 0) return { error: 'No messages were found in the pasted text.' }
  if (messages.length > MAX_MESSAGES) {
    return { error: `That paste has ${messages.length} messages. Paste at most ${MAX_MESSAGES}.` }
  }
  for (const m of messages) m.text = m.text.trim()
  return { messages }
}
