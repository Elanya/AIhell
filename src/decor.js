// Decorative fantasy art for the page margins. Original inline SVG, drawn for this app:
// nothing is downloaded, so the app still makes no network requests.
// Colours come from the --d-* variables in style.css, so the art follows the light and dark themes.
// The art is purely decorative: it is hidden from screen readers and never takes clicks.

const star = (x, y, s = 1) =>
  `<path class="f-gold thin" transform="translate(${x} ${y}) scale(${s})" d="M0 -9 L2.4 -2.4 L9 0 L2.4 2.4 L0 9 L-2.4 2.4 L-9 0 L-2.4 -2.4 Z"/>`

const WIZARD = `
<svg viewBox="0 0 160 300" focusable="false">
  ${star(24, 46, 1)}${star(142, 120, 0.7)}${star(18, 150, 0.6)}${star(146, 22, 0.8)}
  <!-- staff -->
  <path class="f-wood" d="M123 60 L131 292 L123 292 L119 60 Z"/>
  <path class="f-none" d="M112 56 C110 36 144 36 142 56"/>
  <circle class="f-glow orb" cx="127" cy="46" r="13"/>
  <circle class="f-white thin" cx="123" cy="42" r="3.5"/>
  <!-- robe -->
  <path class="f-blue" d="M53 134 C46 198 36 250 28 292 L122 292 C114 250 108 198 104 134 Z"/>
  <path class="f-none thin" d="M78 214 L72 290 M94 214 L100 290 M62 214 L52 288"/>
  <path class="f-gold" d="M46 198 L108 198 L107 209 L45 209 Z"/>
  <rect class="f-gold" x="70" y="196" width="14" height="15" rx="2"/>
  <!-- arm and hand holding the staff -->
  <path class="f-blue" d="M102 140 C116 148 124 160 126 178 L114 184 C110 170 104 162 96 156 Z"/>
  <circle class="f-skin" cx="123" cy="184" r="7"/>
  <!-- face and beard -->
  <ellipse class="f-skin" cx="80" cy="112" rx="17" ry="15"/>
  <path class="f-white" d="M60 118 C56 162 68 198 80 208 C92 198 104 162 100 118 C94 130 88 126 80 130 C72 126 66 130 60 118 Z"/>
  <path class="f-skin thin" d="M80 110 L86 121 L75 121 Z"/>
  <path class="f-none thin" d="M68 105 Q73 101 78 104 M82 104 Q87 101 92 105"/>
  <circle class="f-ink" cx="72" cy="109" r="1.6"/><circle class="f-ink" cx="88" cy="109" r="1.6"/>
  <!-- hat -->
  <path class="f-blue" d="M26 102 C54 96 62 72 70 44 C74 28 86 16 106 10 C97 22 98 34 100 46 C104 72 112 96 136 104 C102 116 56 116 26 102 Z"/>
  <path class="f-gold" d="M54 94 C74 101 98 101 112 94 L114 103 C96 110 68 110 52 103 Z"/>
  ${star(84, 66, 0.9)}
</svg>`

const WING = `
    <path class="f-wing" d="M72 84 C58 40 24 22 4 38 C16 42 20 54 18 64 C28 58 38 62 40 76 C50 68 60 74 62 92 Z"/>
    <path class="f-none thin" d="M72 84 L18 64 M72 84 L40 76 M72 84 L62 92 M72 84 L10 42"/>`

const DRAGON = `
<svg viewBox="0 0 160 190" focusable="false">
  <!-- wings -->
  <g>${WING}</g>
  <g transform="translate(160 0) scale(-1 1)">${WING}</g>
  <!-- tail -->
  <path class="f-green" d="M72 112 C60 140 96 150 84 172 L80 186 L92 176 L104 178 L98 166 C112 142 86 134 88 112 Z"/>
  <!-- body -->
  <path class="f-green" d="M66 76 C62 100 66 124 80 132 C94 124 98 100 94 76 Z"/>
  <path class="f-gold thin" d="M74 90 L86 90 L84 98 L76 98 Z M75 104 L85 104 L83 111 L77 111 Z M76 117 L84 117 L82 123 L78 123 Z"/>
  <!-- head -->
  <path class="f-green" d="M60 44 L54 18 L68 34 L72 8 L80 30 L88 8 L92 34 L106 18 L100 44 C104 62 94 78 80 80 C66 78 56 62 60 44 Z"/>
  <path class="f-skin thin" d="M72 62 C76 68 84 68 88 62 C86 74 74 74 72 62 Z"/>
  <circle class="f-glow" cx="70" cy="50" r="4"/><circle class="f-glow" cx="90" cy="50" r="4"/>
  <circle class="f-ink" cx="70" cy="50" r="1.6"/><circle class="f-ink" cx="90" cy="50" r="1.6"/>
  <circle class="f-ink" cx="77" cy="64" r="1"/><circle class="f-ink" cx="83" cy="64" r="1"/>
</svg>`

const KNIGHT = `
<svg viewBox="0 0 160 300" focusable="false">
  <!-- sword -->
  <path class="f-steel" d="M122 36 L127 14 L132 36 L132 196 L122 196 Z"/>
  <path class="f-none thin" d="M127 22 L127 192"/>
  <rect class="f-gold" x="108" y="194" width="38" height="9" rx="3"/>
  <rect class="f-wood" x="123" y="203" width="8" height="26" rx="2"/>
  <circle class="f-gold" cx="127" cy="234" r="7"/>
  <!-- legs and boots -->
  <path class="f-steel" d="M52 198 L78 198 L76 270 L48 270 Z"/>
  <path class="f-steel" d="M82 198 L108 198 L112 270 L84 270 Z"/>
  <path class="f-wood" d="M44 270 L77 270 L80 292 L36 292 Z M83 270 L115 270 L124 292 L80 292 Z"/>
  <!-- tabard and torso -->
  <path class="f-steel" d="M42 100 L118 100 L124 200 L36 200 Z"/>
  <path class="f-cloth" d="M60 104 L100 104 L104 196 L56 196 Z"/>
  <path class="f-gold" d="M78 112 L82 112 L82 190 L78 190 Z M66 134 L94 134 L94 139 L66 139 Z"/>
  <!-- right arm and gauntlet on the sword -->
  <path class="f-steel" d="M112 104 C128 114 130 150 126 176 L114 176 C116 154 114 130 104 118 Z"/>
  <circle class="f-steel" cx="120" cy="108" r="15"/>
  <rect class="f-steel" x="115" y="176" width="22" height="22" rx="6"/>
  <!-- shield -->
  <path class="f-cloth" d="M6 118 L62 118 L62 182 C62 216 40 236 34 244 C28 236 6 216 6 182 Z"/>
  <path class="f-none gold-line" d="M13 124 L55 124 L55 182 C55 210 38 228 34 234 C30 228 13 210 13 182 Z"/>
  <path class="f-gold" d="M30 130 L38 130 L38 154 L52 154 L52 162 L38 162 L38 214 L30 214 L30 162 L16 162 L16 154 L30 154 Z"/>
  <circle class="f-steel" cx="38" cy="108" r="15"/>
  <!-- helm -->
  <path class="f-steel" d="M50 44 C50 12 110 12 110 44 L110 90 C98 98 62 98 50 90 Z"/>
  <rect class="f-ink" x="56" y="50" width="48" height="8" rx="3"/>
  <path class="f-none thin" d="M80 58 L80 94 M62 76 L98 76"/>
  <path class="f-cloth" d="M74 16 C56 -4 100 -8 128 10 C116 12 104 20 92 26 C90 16 82 14 74 16 Z"/>
</svg>`

const DICE = `
<svg viewBox="0 0 160 210" focusable="false">
  <!-- d20 -->
  <path class="f-cloth" d="M70 6 L124 36 L124 98 L70 128 L16 98 L16 36 Z"/>
  <path class="f-glow2" d="M70 28 L104 88 L36 88 Z"/>
  <path class="f-none thin" d="M70 6 L70 28 M124 36 L104 88 M124 98 L104 88 M70 128 L36 88 M16 98 L36 88 M16 36 L70 28 M124 36 L70 28 M104 88 L70 128 M36 88 L70 128 M16 98 L36 88 M70 28 L36 88"/>
  <text x="70" y="76" text-anchor="middle" class="num">20</text>
  <!-- d6 -->
  <path class="f-gold" d="M112 140 L146 152 L112 166 L78 152 Z"/>
  <path class="f-white" d="M78 152 L112 166 L112 204 L78 190 Z"/>
  <path class="f-skin" d="M112 166 L146 152 L146 190 L112 204 Z"/>
  <circle class="f-ink" cx="112" cy="152" r="2.4"/>
  <circle class="f-ink" cx="88" cy="176" r="2.4"/><circle class="f-ink" cx="102" cy="186" r="2.4"/><circle class="f-ink" cx="95" cy="181" r="2.4"/>
  <circle class="f-ink" cx="122" cy="176" r="2.4"/><circle class="f-ink" cx="136" cy="168" r="2.4"/><circle class="f-ink" cx="129" cy="172" r="2.4"/>
  <circle class="f-ink" cx="122" cy="192" r="2.4"/><circle class="f-ink" cx="136" cy="184" r="2.4"/>
</svg>`

// Builds the two side columns once and puts them behind the page.
export function mountDecor(doc = document) {
  if (doc.querySelector('.decor')) return
  const wrap = doc.createElement('div')
  wrap.className = 'decor'
  wrap.setAttribute('aria-hidden', 'true')
  wrap.innerHTML = `
    <div class="decor-side decor-left">${WIZARD}${DICE}</div>
    <div class="decor-gap"></div>
    <div class="decor-side decor-right">${DRAGON}${KNIGHT}</div>`
  doc.body.prepend(wrap)
}
