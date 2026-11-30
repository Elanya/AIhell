// The voting page players open from the poll link. It stands alone: no roster, no sign-in,
// no storage and no network. The poll is read from the link, and the answer is a reply code.

import './style.css'
import { BLOCK_TIMES, fromISO } from './dates.js'
import { MAX_NAME_LENGTH, decodePoll, encodeReply, pollId } from './poll.js'

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const label = (o) =>
  fromISO(o.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

const app = document.querySelector('#app')
const poll = decodePoll(window.location.hash.slice(1))

if (!poll) {
  app.innerHTML = `
    <main>
      <header class="banner"><h1>Pick your dates</h1></header>
      <p class="error">This link is not valid. Ask the DM to send it again.</p>
    </main>`
} else {
  const id = pollId(poll.options)
  const answers = poll.options.map(() => '')
  let name = ''
  let code = ''

  const render = () => {
    const ready = name.trim() !== '' && answers.every(Boolean)
    app.innerHTML = `
      <main class="poll-page">
        <header class="banner">
          <h1>Pick your dates</h1>
          <p>Can you make it? Answer for every date.</p>
        </header>
        <form id="vote-form">
          <label for="name">Your name</label>
          <input id="name" type="text" autocomplete="off" maxlength="${MAX_NAME_LENGTH}" value="${esc(name)}" placeholder="The name the DM knows you by" />
          <ul class="vote-list">
            ${poll.options
              .map(
                (o, i) => `<li>
                  <span class="vote-date">${esc(label(o))}<small>${o.block} (${BLOCK_TIMES[o.block]})</small></span>
                  <span class="vote-choices" role="radiogroup" aria-label="${esc(label(o))}, ${o.block}">
                    ${['yes', 'maybe', 'no']
                      .map(
                        (a) => `<label class="choice c-${a}"><input type="radio" name="o${i}" value="${a}" ${answers[i] === a ? 'checked' : ''} /><span>${a}</span></label>`,
                      )
                      .join('')}
                  </span>
                </li>`,
              )
              .join('')}
          </ul>
          <div class="actions"><button type="submit" ${ready ? '' : 'disabled'}>Get my reply code</button></div>
        </form>
        ${
          code
            ? `<section class="reply-box">
                <p>Copy this code and send it to the group chat on WhatsApp:</p>
                <textarea id="code" rows="3" readonly>${esc(code)}</textarea>
                <div class="actions"><button type="button" id="copy">Copy code</button><span id="copied" role="status"></span></div>
              </section>`
            : ''
        }
      </main>`

    app.querySelector('#name').addEventListener('input', (e) => {
      name = e.target.value
      code = ''
      app.querySelector('button[type="submit"]').disabled = !(name.trim() !== '' && answers.every(Boolean))
    })
    app.querySelectorAll('input[type="radio"]').forEach((r) => {
      r.addEventListener('change', () => {
        answers[Number(r.name.slice(1))] = r.value
        code = ''
        app.querySelector('button[type="submit"]').disabled = !(name.trim() !== '' && answers.every(Boolean))
        app.querySelector('.reply-box')?.remove()
      })
    })
    app.querySelector('#vote-form').addEventListener('submit', (e) => {
      e.preventDefault()
      if (name.trim() === '' || !answers.every(Boolean)) return
      code = encodeReply(id, name.slice(0, MAX_NAME_LENGTH), answers, new Date())
      render()
      app.querySelector('#code').select()
    })
    app.querySelector('#copy')?.addEventListener('click', async () => {
      const box = app.querySelector('#code')
      try {
        await navigator.clipboard.writeText(box.value)
        app.querySelector('#copied').textContent = 'Copied.'
      } catch {
        box.select()
        app.querySelector('#copied').textContent = 'Select the code and copy it.'
      }
    })
  }
  render()
}
