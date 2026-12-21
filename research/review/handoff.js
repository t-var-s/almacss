// Controls and measurements for the handoff page.
// Every layout on the page comes from handoff.css. The controls write the values under
// discussion into one style element, as an author's own unlayered rules would.
const tools = document.querySelector('#tools')
const host = document.querySelector('#host')
const page = document.querySelector('#page')
const trial = document.querySelector('#trial')
const report = tools.querySelector('output')
const root = document.documentElement
const $ = selector => page.querySelector(selector)
const $$ = selector => [...page.querySelectorAll(selector)]
const rows = Object.fromEntries($$('[data-row]').map(row => [row.dataset.row, row]))
const shares = { 'is-one-quarter': 1 / 4, 'is-one-third': 1 / 3, 'is-half': 1 / 2, 'is-two-thirds': 2 / 3, 'is-three-quarters': 3 / 4 }

function translate(lang) {
  page.lang = lang
  for (const el of $$('[data-pt]')) {
    el.dataset.en ??= el.textContent
    el.textContent = lang === 'pt' ? el.dataset.pt : el.dataset.en
  }
}

const box = el => el.getBoundingClientRect()
const round = n => Math.round(n * 10) / 10
const shown = el => el && el.getClientRects().length > 0
const name = el => (el.tagName + ' ' + (el.getAttribute('aria-label') || el.value || el.textContent || '').trim().slice(0, 24)).trim()
const lineCount = rects => new Set([...rects].filter(r => r.width > 0).map(r => Math.round(r.top))).size
const rtl = () => getComputedStyle(page).direction === 'rtl'
// Distances from the host's inline start and inline end, so both directions read alike.
const start = el => round(rtl() ? box(host).right - box(el).right : box(el).left - box(host).left)
const end = el => round(rtl() ? box(el).left - box(host).left : box(host).right - box(el).right)

// Characters on each rendered line of a plain paragraph, trimmed.
function lineLengths(el) {
  const text = el.firstChild
  if (!text || text.nodeType !== 3) return []
  const range = document.createRange()
  const lines = new Map()
  for (let i = 0; i < text.length; i++) {
    range.setStart(text, i)
    range.setEnd(text, i + 1)
    const y = Math.round(range.getBoundingClientRect().top)
    lines.set(y, (lines.get(y) || '') + text.data[i])
  }
  return [...lines.values()].map(line => line.trim().length).filter(Boolean)
}

// Words split across lines inside one element. A hyphen is a fair place to break.
function brokenWords(scope) {
  const range = document.createRange()
  let broken = 0
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!shown(node.parentElement)) continue
    for (const word of node.data.matchAll(/[^\s-]+-?/g)) {
      range.setStart(node, word.index)
      range.setEnd(node, word.index + word[0].length)
      if (lineCount(range.getClientRects()) > 1) broken++
    }
  }
  return broken
}

// One row of columns: how its items sit on their lines and whether a sized item has its share.
function reading(row) {
  const r = box(row)
  const cells = [...row.children].filter(shown)
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0
  const boxes = cells.map(box)
  const tops = boxes.map(b => Math.round(b.top))
  const lines = [...new Set(tops)].map(top => cells.filter((cell, i) => tops[i] === top))
  const state = cells.length < 2 ? 'one' : lines.length === 1 ? 'row' : lines.length === cells.length ? 'stack' : 'mixed'
  const hole = Math.max(...lines.map(line => r.width - line.reduce((sum, cell) => sum + box(cell).width, 0) - gap * (line.length - 1)))
  // A sized item keeps its share when an unsized item shares its line. Otherwise it fills what is left.
  const sized = []
  for (const line of lines) for (const cell of line) {
    const share = Object.entries(shares).find(([key]) => cell.classList.contains(key))?.[1]
    if (!share) continue
    const beside = line.some(other => other !== cell && !Object.keys(shares).some(key => other.classList.contains(key)))
    sized.push({ share: round(share), width: round(box(cell).width), expected: round((r.width + gap) * share - gap), beside, alone: line.length === 1 })
  }
  let disorder = 0
  for (let i = 1; i < boxes.length; i++) {
    const [a, b] = [boxes[i - 1], boxes[i]]
    const after = rtl() ? b.right <= a.left + 1 : b.left >= a.right - 1
    if (!(b.top >= a.bottom - 1 || after)) disorder++
  }
  return {
    width: round(r.width), gap: round(gap), state, shape: lines.map(line => line.length).join('/'),
    widths: boxes.map(b => round(b.width)), narrowest: round(Math.min(...boxes.map(b => b.width))), hole: round(hole), sized,
    over: round(Math.max(0, ...boxes.map(b => Math.max(b.right - r.right, r.left - b.left)), row.scrollWidth - row.clientWidth)),
    disorder, broken: brokenWords(row),
  }
}

function measure() {
  const h = box(host)
  // Everything that should sit between the content lines, and everything that should reach the edge.
  const content = [$('.masthead .cluster'), $('.intro'), $('.panorama figcaption'), ...$$('#page > h2'), ...Object.values(rows),
    $('#page > .buttons'), ...$$('#page > .grid'), $('.colophon p')]
  const full = [$('.masthead'), $('.panorama'), $('.panorama svg'), $('.colophon')]
  // Blocks that fill the content lines. The prose and its caption stop at the measure instead.
  const filling = content.filter(el => !el.matches('.prose'))
  const text = $('[data-mark="text"]')
  const lines = lineLengths(text)
  const fullLines = lines.slice(0, -1)
  const cards = $$('[data-grid] > *')
  const firstRow = cards.filter(card => Math.abs(box(card).top - box(cards[0]).top) < 1)
  const range = document.createRange()
  const clipped = []
  for (const button of $$('.button').filter(shown)) {
    range.selectNodeContents(button)
    const [t, b] = [range.getBoundingClientRect(), box(button)]
    if (t.right > b.right + 0.5 || t.left < b.left - 0.5 || t.bottom > b.bottom + 0.5 || t.top < b.top - 0.5) clipped.push(name(button))
  }
  range.selectNodeContents(cards[0].querySelector('.button'))
  let worst = 0
  let culprit = ''
  for (const el of $$('*')) {
    if (!shown(el) || (el.closest('svg') && el.tagName !== 'svg')) continue
    const b = box(el)
    const over = Math.max(b.right - h.right, h.left - b.left)
    if (over > worst + 0.5) [worst, culprit] = [over, name(el)]
  }
  // Source order against position. Each block starts below the one before it.
  const sequence = [...page.children].filter(shown)
  let disorder = 0
  for (let i = 1; i < sequence.length; i++) if (box(sequence[i]).top < box(sequence[i - 1]).bottom - 1) disorder++
  return {
    host: round(h.width),
    starts: [...new Set(content.map(start))], ends: [...new Set(filling.map(end))],
    fullStarts: [...new Set(full.map(start))], fullEnds: [...new Set(full.map(end))],
    inset: start($('.intro')), content: round(box(rows.stats).width),
    prose: round(box($('.intro')).width), caption: round(box($('.panorama figcaption')).width),
    characters: fullLines.length ? round(fullLines.reduce((a, b) => a + b, 0) / fullLines.length) : null, longest: Math.max(0, ...fullLines),
    rows: Object.fromEntries(Object.entries(rows).map(([key, row]) => [key, reading(row)])),
    tracks: firstRow.length, card: round(box(cards[0]).width), label: lineCount(range.getClientRects()),
    clipped, over: round(worst), culprit, scroll: root.scrollWidth - root.clientWidth, disorder,
  }
}

// Colours as the browser paints them, through a canvas, so oklch(), color-mix() and contrast-color() all resolve.
const ink = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
function rgba(colour) {
  ink.clearRect(0, 0, 1, 1)
  // A canvas keeps its last colour when it cannot read the new one. Refuse instead of measuring the wrong thing.
  ink.fillStyle = '#010203'
  ink.fillStyle = colour
  if (ink.fillStyle === '#010203' && !/^#010203$|^rgb\(1, 2, 3\)$/.test(colour)) throw new Error('Unreadable colour: ' + colour)
  ink.fillRect(0, 0, 1, 1)
  return [...ink.getImageData(0, 0, 1, 1).data]
}
function luminance([r, g, b]) {
  const [x, y, z] = [r, g, b].map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * x + 0.7152 * y + 0.0722 * z
}
// One colour painted over another, for a translucent border.
const over = (top, under) => { const a = top[3] / 255; return [0, 1, 2].map(i => Math.round(top[i] * a + under[i] * (1 - a))) }
function ratio(a, b) {
  const [x, y] = [luminance(a), luminance(b)]
  return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100
}
// The first opaque background behind an element.
function surface(el) {
  for (let e = el; e; e = e.parentElement) {
    const c = rgba(getComputedStyle(e).backgroundColor)
    if (c[3] > 250) return c
  }
  return rgba('white')
}

// Contrast of everything a reader has to find on one surface: its text, a link, the indicator and each boundary.
function contrast(region) {
  const style = getComputedStyle
  const [p, a, plain, primary, input] = [region.querySelector('p'), region.querySelector('a'), ...region.querySelectorAll('.button'), region.querySelector('.input')]
  const ground = surface(p)
  const fill = el => rgba(style(el).backgroundColor)
  const edge = el => over(rgba(style(el).borderTopColor), fill(el))
  return {
    text: ratio(rgba(style(p).color), ground),
    link: ratio(rgba(style(a).color), ground), linkColour: style(a).color,
    ring: ratio(rgba(style(a).outlineColor === 'currentcolor' ? style(a).color : style(a).outlineColor), ground),
    primaryFill: ratio(fill(primary), ground), primaryText: ratio(rgba(style(primary).color), fill(primary)),
    plainFill: ratio(fill(plain), ground), plainText: ratio(rgba(style(plain).color), fill(plain)),
    fieldInside: ratio(edge(input), fill(input)), fieldOutside: ratio(edge(input), ground), fieldFill: ratio(fill(input), ground),
    fieldText: ratio(rgba(style(input).color), fill(input)),
  }
}

// Where the focus indicator of the active element is drawn, and whether all of it shows.
function focusRing() {
  const el = document.activeElement
  if (!el || !page.contains(el)) return null
  const style = getComputedStyle(el)
  const reach = style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
  const [b, h] = [box(el), box(host)]
  return { name: name(el), index: $$('*').indexOf(el), reach, colour: style.outlineColor,
    hidden: round(Math.max(0, h.left - (b.left - reach), b.right + reach - h.right, -(b.left - reach), b.right + reach - root.clientWidth)) }
}

function readings() {
  const m = measure()
  const parts = [m.host + 'px host', m.inset + 'px inset', m.content + 'px between the content lines', m.characters + ' characters a line',
    m.tracks + ' × ' + m.card + 'px cards']
  for (const [key, row] of Object.entries(m.rows)) parts.push(key + ' ' + row.shape)
  const warning = m.over > 0.5 || m.clipped.length || m.disorder
  if (m.over > 0.5) parts.push(m.over + 'px outside the host · ' + m.culprit)
  if (m.clipped.length) parts.push('Label outside its button')
  report.toggleAttribute('data-warning', Boolean(warning))
  report.value = parts.join('  ·  ')
  if (parent !== window) parent.postMessage({ study: 'handoff', report: report.value }, '*')
}

function render() {
  const values = Object.fromEntries(new FormData(tools))
  root.style.fontSize = values.root
  root.style.colorScheme = values.scheme
  host.style.maxInlineSize = values.width ? Math.max(240, Math.min(5120, Number(values.width))) + 'px' : 'none'
  page.dir = values.dir
  // What an author would write to change each default. A layout's own settings go on the layout.
  const border = values.border === 'token' ? 'var(--alma-border)' : `color-mix(in srgb, currentColor ${values.border}, transparent)`
  trial.textContent = `
    .page { --alma-page-limit: ${values.limit === 'none' ? '100%' : values.limit}; --alma-page-inset: ${values.inset}; --alma-measure: ${values.measure} }
    .columns { --alma-column-min: ${values.min} }
    ${values.border === '58%' ? '' : `.input:not(:hover, :focus) { border-color: ${border} }`}`
  translate(values.lang)
  readings()
}

const defaults = Object.fromEntries(new FormData(tools))
// For the checks. Start from the defaults so each sample states everything it changes.
function set(options = {}) {
  for (const [key, value] of Object.entries({ ...defaults, ...options })) tools.elements.namedItem(key).value = value
  render()
}
// Change only the host width. Used to sweep for transitions.
function resize(width) {
  tools.elements.width.value = width
  host.style.maxInlineSize = width + 'px'
}
window.study = { set, resize, measure, reading, contrast, focusRing, rows, ratio, rgba }

const query = new URLSearchParams(location.search)
for (const [key, value] of query) {
  const input = tools.elements.namedItem(key)
  if (input instanceof HTMLInputElement || input instanceof HTMLSelectElement &&
      [...input.options].some(option => option.value === value)) input.value = value
}
// Show only the page, at the browser's actual width.
tools.hidden = query.has('bare')
tools.addEventListener('input', render)
tools.addEventListener('reset', () => requestAnimationFrame(render))
tools.addEventListener('submit', event => event.preventDefault())
page.addEventListener('submit', event => event.preventDefault())
new ResizeObserver(readings).observe(host)
render()
document.fonts.ready.then(readings)
// For the side-by-side view. Start a frame at the part of the page under comparison.
// scrollIntoView would also scroll the page that holds the frame.
if (query.get('show')) document.fonts.ready.then(() => {
  const target = page.querySelector(`[data-row="${query.get('show')}"]`)
  if (target) scrollTo(0, box(target).top + scrollY - 96)
})
