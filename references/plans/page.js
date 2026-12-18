// Controls, sample data and measurements for the page study.
// Every layout decision is CSS in page.html. This script only switches attributes.
const tools = document.querySelector('#tools')
const host = document.querySelector('#host')
const page = document.querySelector('#page')
const results = page.querySelector('.results')
const report = tools.querySelector('output')
const $ = selector => page.querySelector(selector)
const $$ = selector => [...page.querySelectorAll(selector)]

const editions = [
  ['First light', 'Primeira luz', 'ffd3a4 f6a276 c35a47 fff7d9 2c3849 448486', 226],
  ['Crossing', 'Travessia', 'c1e3df 76b6b0 447885 fff5d0 183d57 418aa8', 86],
  ['Low tide', 'Maré baixa', 'fad6cc e8958b b45751 fff2dc 533346 966277', 140],
  ['Sea breeze', 'Brisa do mar', 'dae3ac a4ba83 487962 fff8d8 193f44 478e84', 65],
  ['West bank', 'Margem sul', 'f7be78 e68557 b64f3e fff2be 582f3a a65542', 203],
  ['Blue hour', 'Hora azul', 'b9c9ee 838ec1 555f95 ffe0b0 282b53 555989', 244],
  ['Moonrise', 'Nascer da lua', '73829c 566581 35496a fbeed7 1c2938 35536b', 120],
]
const words = {
  en: {
    add: 'Add to my collection',
    count: n => n === 1 ? '1 print' : n + ' prints',
    showing: (n, all) => all > n ? `Showing 1–${n} of ${all}` : `Showing ${n} of ${n}`,
    remove: 'Remove filter: ',
    clear: 'Clear filters',
  },
  pt: {
    add: 'Adicionar à minha coleção',
    count: n => n === 1 ? '1 serigrafia' : n + ' serigrafias',
    showing: (n, all) => all > n ? `A mostrar 1–${n} de ${all}` : `A mostrar ${n} de ${n}`,
    remove: 'Remover filtro: ',
    clear: 'Limpar filtros',
  },
}
// Three filters narrow 24 prints to 7, 3 and 1.
const matches = { dawn: [0, 3, 6, 9, 12, 15, 18], signed: [0, 1, 6, 7, 12, 13, 20], framed: [2, 6, 10, 14, 22] }
const presets = { 24: [], 7: ['dawn'], 3: ['dawn', 'signed'], 1: ['dawn', 'signed', 'framed'] }
const active = new Set()
let preset = null

for (let i = 0; i < 24; i++) {
  const [, , colours, sun] = editions[i % editions.length]
  const [sky, hill, town, paper, ink, water] = colours.split(' ')
  results.insertAdjacentHTML('beforeend', `<article class="card">
    <svg viewBox="0 0 320 200" aria-hidden="true"
         style="background:#${sky};--hill:#${hill};--town:#${town};--paper:#${paper};--ink2:#${ink};--water:#${water}">
      <circle cx="${sun}" cy="${35 + (i % editions.length) * 6}" r="32" fill="#${paper}"/>
      <use href="#river" transform="${i % 2 ? 'translate(320 0) scale(-1 1)' : ''}"/>
    </svg>
    <div class="card-content"><h3></h3><p>No. ${String(i + 1).padStart(2, '0')} · 50 × 70 cm · €${85 + (i % 4) * 15}</p><button class="button" type="button"></button></div>
  </article>`)
}

function translate(lang) {
  page.lang = lang
  for (const el of $$('[data-pt]')) {
    el.dataset.en ??= el.textContent
    el.textContent = lang === 'pt' ? el.dataset.pt : el.dataset.en
  }
  for (const [attribute, name] of [['ptLabel', 'aria-label'], ['ptPlaceholder', 'placeholder']]) {
    for (const el of $$('*')) {
      if (!(attribute in el.dataset)) continue
      el.dataset[attribute + 'En'] ??= el.getAttribute(name)
      el.setAttribute(name, lang === 'pt' ? el.dataset[attribute] : el.dataset[attribute + 'En'])
    }
  }
  for (const [i, card] of [...results.children].entries()) {
    const [en, pt] = editions[i % editions.length]
    card.querySelector('h3').textContent = lang === 'pt' ? pt : en
    card.querySelector('button').textContent = words[lang].add
  }
}

// Filtering changes how many cards the grid receives. Nothing here sizes or places them.
function filter() {
  const t = words[page.lang]
  const cards = [...results.children]
  for (const [i, card] of cards.entries()) card.hidden = [...active].some(key => !matches[key].includes(i))
  const count = cards.filter(card => !card.hidden).length
  for (const toggle of $$('[data-filter]')) toggle.setAttribute('aria-pressed', active.has(toggle.dataset.filter))
  $('.applied p').textContent = t.count(count)
  const list = $('.applied ul')
  list.replaceChildren()
  for (const key of active) {
    const label = $(`[data-filter="${key}"]`).textContent
    list.insertAdjacentHTML('beforeend', `<li><button class="button is-small" type="button" data-remove="${key}"
      aria-label="${t.remove}${label}">${label} <span aria-hidden="true">×</span></button></li>`)
  }
  if (active.size > 1) list.insertAdjacentHTML('beforeend', `<li><button class="button is-small" type="button" data-remove="all">${t.clear}</button></li>`)
  const all = active.size ? count : 60
  $('.pagination p').textContent = t.showing(count, all)
  const [, , two, three, next] = $$('.pagination button')
  two.parentElement.hidden = three.parentElement.hidden = all <= count
  next.disabled = all <= count
  const state = Object.keys(presets).find(n => presets[n].length === active.size && presets[n].every(key => active.has(key)))
  if (state) preset = tools.elements.results.value = state
}

page.addEventListener('click', event => {
  const toggle = event.target.closest('[data-filter]')
  const remove = event.target.closest('[data-remove]')
  if (!toggle && !remove) return
  if (toggle) active.has(toggle.dataset.filter) ? active.delete(toggle.dataset.filter) : active.add(toggle.dataset.filter)
  else if (remove.dataset.remove === 'all') active.clear()
  else active.delete(remove.dataset.remove)
  filter()
  // The removed button is gone. Keep the keyboard user beside the remaining filters.
  if (remove) ($('[data-remove]') || $('.applied p')).focus()
  readings()
})
page.addEventListener('submit', event => event.preventDefault())

const box = el => el.getBoundingClientRect()
const round = n => Math.round(n * 10) / 10
const sameLine = (a, b) => box(a).top < box(b).bottom - 1 && box(b).top < box(a).bottom - 1
const shown = el => el && el.getClientRects().length > 0
const name = el => (el.tagName + (el.id ? '#' + el.id : '') + ' ' + (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24)).trim()

// Characters on each rendered line of a plain paragraph, trimmed.
function lineLengths(el) {
  const text = el.firstChild
  if (!text || text.nodeType !== 3) return []
  const range = document.createRange()
  const rows = new Map()
  for (let i = 0; i < text.length; i++) {
    range.setStart(text, i)
    range.setEnd(text, i + 1)
    const y = Math.round(range.getBoundingClientRect().top)
    rows.set(y, (rows.get(y) || '') + text.data[i])
  }
  return [...rows.values()].map(row => row.trim().length).filter(Boolean)
}

// Items in source order, with a slash wherever the next one starts a new line.
function arrangement(items) {
  const visible = items.filter(([, el]) => shown(el))
  return visible.map(([label, el], i) => (i && !sameLine(visible[i - 1][1], el) ? '/ ' : '') + label).join(' ')
}

function cardsNow() {
  const cards = $$('.results > :not([hidden])')
  return { cards, row: cards.filter(card => sameLine(cards[0], card)) }
}
const groups = () => ({
  filters: arrangement([['field', $('#query')], ['search', $('.search .button')], ['filters', $('.toggles')], ['sort', $('.sort')], ['count', $('.applied')]]),
  masthead: arrangement([['brand', $('.brand')], ['nav', $('.masthead nav')], ['action', $('.masthead .button')]]),
  pages: arrangement([['status', $('.pagination p')], ['pages', $('.pagination ul')]]),
})

// Anything in the page that ends outside the host, in CSS pixels.
function beyond() {
  const h = box(host)
  let worst = 0
  let culprit = ''
  for (const el of $$('*')) {
    if (!shown(el) || el.closest('.visually-hidden') || (el.closest('svg') && el.tagName !== 'svg')) continue
    const b = box(el)
    const over = Math.max(b.right - h.right, h.left - b.left)
    if (over > worst + 0.5) [worst, culprit] = [over, name(el)]
  }
  return { over: round(worst), culprit }
}

// A cheap reading for sweeping many widths.
function light() {
  const { cards, row } = cardsNow()
  return { host: round(box(host).width), grid: round(box(results).width), tracks: row.length, card: round(box(cards[0]).width),
    ...groups(), ...beyond(), scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth }
}

function measure() {
  const h = box(host)
  const x = el => round(box(el).left - h.left)
  const fromEnd = el => round(h.right - box(el).right)
  const { cards, row } = cardsNow()
  const first = cards[0]
  const pagesList = $$('.pagination li:not([hidden]) button')
  const marks = { brand: $('.brand'), title: $('.intro h1'), text: $('.intro p'), figure: $('.media svg'), caption: $('.caption'),
    task: $('.task-title'), filters: $('.filters'), results: first, pages: $('.pagination') }
  const left = Object.fromEntries(Object.entries(marks).map(([key, el]) => [key, x(el)]))
  const right = { action: fromEnd($('.masthead .button')), figure: fromEnd(marks.figure), filters: fromEnd(marks.filters),
    results: fromEnd(row.at(-1)), pages: fromEnd(pagesList.at(-1)) }
  const starts = Object.entries(left).filter(([key]) => key !== 'figure').map(([, value]) => Math.round(value))

  const paragraph = lineLengths(marks.text)
  const full = paragraph.slice(0, -1)
  const item = lineLengths($('.intro li')).slice(0, -1)
  const average = list => list.length ? round(list.reduce((a, b) => a + b, 0) / list.length) : null

  // Source order against position. Each item should start below or after the one before it.
  const sequence = [marks.brand, $('.masthead nav'), $('.masthead .button'), marks.title, marks.text, marks.figure, marks.caption,
    marks.task, $('#query'), $('.search .button'), $('.toggles'), $('.sort'), $('.applied'), ...cards, $('.pagination p'), $('.pagination ul'), $('.colophon p')].filter(shown)
  const disorder = []
  for (let i = 1; i < sequence.length; i++) {
    const [a, b] = [box(sequence[i - 1]), box(sequence[i])]
    if (!(b.top >= a.bottom - 1 || (b.left >= a.left - 1 && b.top >= a.top - a.height))) disorder.push(name(sequence[i]))
  }

  // Labels drawn outside their own control, and boxes that scroll sideways.
  const clipped = []
  const range = document.createRange()
  for (const button of $$('.button').filter(shown)) {
    range.selectNodeContents(button)
    const [t, b] = [range.getBoundingClientRect(), box(button)]
    if (t.right > b.right + 0.5 || t.left < b.left - 0.5 || t.bottom > b.bottom + 0.5 || t.top < b.top - 0.5) clipped.push(name(button))
  }
  const scrollers = $$('*').filter(el => shown(el) && el.clientWidth > 0 && !el.matches('input, select, .visually-hidden') &&
    !el.closest('svg') && el.scrollWidth > el.clientWidth + 1).map(name)

  const search = $('#query')
  const sort = $('.sort')
  return {
    host: round(h.width), left, right, edges: new Set(starts).size,
    tracks: row.length, rows: Math.ceil(cards.length / row.length), card: round(box(first).width), cardHeight: round(box(first).height),
    prose: round(box($('.prose')).width), paragraph: round(box(marks.text).width), lines: { count: paragraph.length, average: average(full), longest: Math.max(0, ...full) },
    listItem: { width: round(box($('.intro li')).width), average: average(item), longest: Math.max(0, ...item) },
    figure: { width: round(box(marks.figure).width), height: round(box(marks.figure).height) },
    ...groups(),
    field: round(box(search).width),
    fieldToSort: shown(sort) && sameLine(search, sort) ? round(box(sort).left - box(search).left) : null,
    brandToAction: round(box($('.masthead .button')).left - box(marks.brand).right),
    statusToPages: round(box(pagesList[0]).left - box($('.pagination p')).right),
    filtersToPages: round(box(marks.pages).top - box(marks.filters).top),
    resultsHeight: round(box(results).height), height: round(box(page).height),
    ...beyond(), scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    disorder, clipped, scrollers,
  }
}

// Where the focus indicator of the active element is drawn, and whether all of it shows.
function focusRing() {
  const el = document.activeElement
  if (!el || !page.contains(el)) return null
  const style = getComputedStyle(el)
  const reach = style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
  const b = box(el)
  const h = box(host)
  const ring = { left: b.left - reach, right: b.right + reach, top: b.top - reach, bottom: b.bottom + reach }
  let hidden = Math.max(h.left - ring.left, ring.right - h.right, 0 - ring.left, ring.right - document.documentElement.clientWidth, 0)
  for (let parent = el.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (getComputedStyle(parent).overflowX === 'visible') continue
    const p = box(parent)
    hidden = Math.max(hidden, p.left - ring.left, ring.right - p.right)
  }
  return { name: name(el), index: $$('*').indexOf(el), reach, hidden: round(hidden), visible: b.width > 0 && b.height > 0 }
}

function readings() {
  const m = measure()
  const parts = [m.host + 'px host', m.edges + (m.edges === 1 ? ' shared start' : ' different starts'),
    m.lines.average + ' characters a line', m.tracks + ' × ' + m.card + 'px', 'pages ' + m.filtersToPages + 'px below filters']
  if (tools.elements.font.selectedIndex === 0 && ![...document.fonts].some(f => f.family === 'Allo' && f.status === 'loaded')) parts.push('Fallback font')
  const warning = m.over > 0.5 || m.clipped.length || m.disorder.length
  if (m.over > 0.5) parts.push(m.over + 'px outside the host · ' + m.culprit)
  if (m.clipped.length) parts.push('Label outside its button')
  if (m.disorder.length) parts.push('Out of reading order')
  report.toggleAttribute('data-warning', Boolean(warning))
  report.value = parts.join('  ·  ')
  if (parent !== window) parent.postMessage({ study: 'page', report: report.value }, '*')
}

function render() {
  const values = Object.fromEntries(new FormData(tools))
  document.documentElement.style.fontSize = values.root
  host.style.maxInlineSize = values.width ? Math.max(240, Math.min(5120, Number(values.width))) + 'px' : 'none'
  document.querySelector('#rail').hidden = values.shell !== 'rail'
  for (const key of ['policy', 'build', 'align', 'wrap', 'gutter', 'nest', 'figure', 'escape', 'tracks', 'controls']) page.dataset[key] = values[key]
  page.dataset.measure = ['none', 'global'].includes(values.measure) ? values.measure : 'group'
  page.style.setProperty('--measure', values.measure)
  page.style.setProperty('--limit', values.limit)
  page.style.setProperty('--alma-font', values.font)
  page.style.fontFamily = values.font
  $('.toggles').hidden = values.bar === 'search'
  $('.sort').hidden = values.bar !== 'all'
  translate(values.lang)
  if (values.results !== preset) {
    preset = values.results
    active.clear()
    for (const key of presets[preset]) active.add(key)
  }
  filter()
  readings()
}

const defaults = Object.fromEntries(new FormData(tools))
// For the checks. Start from the defaults so each sample states everything it changes.
function set(options) {
  for (const [key, value] of Object.entries({ ...defaults, ...options })) tools.elements.namedItem(key).value = value
  render()
}
// Change only the host width, without the full reading. Used to sweep for transitions.
function resize(width) {
  tools.elements.width.value = width
  host.style.maxInlineSize = width + 'px'
}
window.study = { set, resize, measure, light, focusRing }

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
new ResizeObserver(readings).observe(host)
render()
document.fonts.ready.then(readings)
