// Controls and measurements for the dashboard study.
// Every layout decision is CSS in dashboard.html. This script switches attributes,
// moves the half panel in the source and hides or shows items.
const tools = document.querySelector('#tools')
const host = document.querySelector('#host')
const page = document.querySelector('#page')
const report = tools.querySelector('output')
const $ = selector => page.querySelector(selector)
const $$ = selector => [...page.querySelectorAll(selector)]
const rows = Object.fromEntries($$('.row').map(row => [row.dataset.row, row]))
const original = Object.fromEntries(Object.entries(rows).map(([key, row]) => [key, [...row.children]]))

function translate(lang) {
  page.lang = lang
  for (const el of $$('[data-pt]')) {
    el.dataset.en ??= el.textContent
    el.textContent = lang === 'pt' ? el.dataset.pt : el.dataset.en
  }
  $$('.stat strong')[1].textContent = lang === 'pt' ? '4270 €' : '€4,270'
  $$('.stat strong')[3].textContent = lang === 'pt' ? '1904' : '1,904'
}

// The half is one item in the source. Moving it changes document order for every build alike.
function place(row, items, lead) {
  const half = items.find(item => item.dataset.half) || items.find(item => item.matches('[data-panel="sales"], .fields > :nth-child(2)'))
  half.dataset.half = 'true'
  const others = items.filter(item => item !== half)
  const order = lead === 'first' ? [half, ...others] : lead === 'last' ? [...others, half] : [others[0], half, ...others.slice(1)]
  row.replaceChildren(...order)
  half.classList.toggle('lead', lead !== 'none')
}

// Today's framework classes exist only in the prototype build.
function dress(row, prototype) {
  row.classList.toggle('columns', prototype)
  for (const cell of row.children) {
    cell.classList.toggle('column', prototype)
    cell.classList.toggle('is-half', prototype && cell.classList.contains('lead') && !cell.style.getPropertyValue('--share'))
    cell.classList.toggle('is-share', prototype && cell.classList.contains('lead') && Boolean(cell.style.getPropertyValue('--share')))
  }
}

// How far Grid columns can follow their visible items. A container query cannot read a
// custom property, so each count needs its own literal width. This writes those rules for
// 14rem items and a 1.5rem gap: equal rows of two to eight, and a half beside one to four.
// A row with another minimum or gap would need a different set.
{
  const visible = n => `:has(> :nth-child(${n} of :not([hidden])))`
  const exactly = n => visible(n) + `:not(${visible(n + 1)})`
  const half = ':has(> .is-half:not([hidden]))'
  const scope = '[data-build="proto"][data-stack="items"] .columns'
  const rules = []
  const add = (selector, rem) => rules.push(`
    @container alma-columns (inline-size >= ${rem}rem) {
      ${selector} > .column { grid-column: auto }
      ${selector} > .column.is-half { min-inline-size: calc((100cqi - var(--_alma-column-gap)) / 2); inline-size: calc((100cqi - var(--_alma-column-gap)) / 2) }
    }
    @container alma-columns (inline-size < ${rem}rem) {
      ${selector} > .column { grid-column: 1 / -1; min-inline-size: 0; inline-size: auto }
    }`)
  for (let n = 2; n <= 8; n++) add(`${scope}${exactly(n)}:not(${half})`, n * 14 + (n - 1) * 1.5)
  for (let k = 1; k <= 4; k++) add(`${scope}${exactly(k + 1)}${half}`, 2 * (k * 14 + (k - 1) * 1.5) + 1.5)
  const style = document.createElement('style')
  style.dataset.study = 'count-aware grid columns'
  style.textContent = rules.join('\n')
  document.head.append(style)
}

const box = el => el.getBoundingClientRect()
const round = n => Math.round(n * 10) / 10
const shown = el => el && el.getClientRects().length > 0
const name = el => (el.tagName + ' ' + (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24)).trim()
const lineCount = rects => new Set([...rects].filter(r => r.width > 0).map(r => Math.round(r.top))).size

// Words split across lines, and the tallest button label, inside one row.
function strain(row) {
  const range = document.createRange()
  let broken = 0
  const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!shown(node.parentElement)) continue
    // A hyphen is a fair place to break, so each part of a hyphenated word counts on its own.
    for (const word of node.data.matchAll(/[^\s-]+-?/g)) {
      range.setStart(node, word.index)
      range.setEnd(node, word.index + word[0].length)
      if (lineCount(range.getClientRects()) > 1) broken++
    }
  }
  let labelLines = 0
  for (const button of row.querySelectorAll('.button')) {
    if (!shown(button)) continue
    range.selectNodeContents(button)
    labelLines = Math.max(labelLines, lineCount(range.getClientRects()))
  }
  return { broken, labelLines }
}

function reading(row) {
  const r = box(row)
  const cells = [...row.children].filter(shown)
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0
  const boxes = cells.map(box)
  const tops = boxes.map(b => Math.round(b.top))
  const lines = new Set(tops).size
  const state = cells.length < 2 ? 'one' : lines === 1 ? 'row' : lines === cells.length ? 'stack' : 'mixed'
  // How many items sit on each line, top to bottom, and the widest space a line leaves unused.
  const perLine = [...new Set(tops)].map(top => boxes.filter((b, i) => tops[i] === top))
  const shape = perLine.map(line => line.length).join('/')
  const lineHole = Math.max(...perLine.map(line => r.width - line.reduce((sum, b) => sum + b.width, 0) - gap * (line.length - 1)))
  const lead = cells.findIndex(cell => cell.classList.contains('lead'))
  const share = lead < 0 ? null : Function('return ' + (getComputedStyle(cells[lead]).getPropertyValue('--share') || '1/2'))()
  const used = boxes.reduce((sum, b) => sum + b.width, 0) + gap * (cells.length - 1)
  const over = Math.max(0, ...boxes.map(b => Math.max(b.right - r.right, r.left - b.left)), row.scrollWidth - row.clientWidth)
  let disorder = 0
  for (let i = 1; i < boxes.length; i++) {
    const [a, b] = [boxes[i - 1], boxes[i]]
    if (!(b.top >= a.bottom - 1 || b.left >= a.right - 1)) disorder++
  }
  return {
    width: round(r.width), height: round(r.height), gap: round(gap), state, count: cells.length,
    widths: boxes.map(b => round(b.width)), lefts: boxes.map(b => round(b.left - r.left)),
    lead: lead < 0 ? null : { index: lead, width: round(boxes[lead].width), left: round(boxes[lead].left - r.left),
      expected: round((r.width + gap) * share - gap), alone: tops.filter(top => top === tops[lead]).length === 1 },
    shape, lineHole: round(lineHole),
    // Space left unused on the line when the row is open.
    hole: state === 'row' || state === 'one' ? round(r.width - used) : null,
    over: round(over), disorder, ...strain(row),
  }
}

function measure() {
  const h = box(host)
  const result = { host: round(h.width), rows: {} }
  for (const [key, row] of Object.entries(rows)) result.rows[key] = reading(row)
  // Does the half start and end on boundaries the four totals also use?
  const { stats, panels } = result.rows
  if (stats.state === 'row' && ['row', 'one'].includes(panels.state) && panels.lead) {
    const starts = stats.lefts
    const ends = stats.lefts.map((left, i) => left + stats.widths[i])
    const near = (list, value) => list.some(edge => Math.abs(edge - value) <= 0.6)
    result.aligned = (panels.lead.left < 0.6 || near(starts, panels.lead.left)) &&
      (Math.abs(panels.lead.left + panels.lead.width - panels.width) < 0.6 || near(ends, panels.lead.left + panels.lead.width))
  }
  let worst = 0
  for (const el of $$('*')) {
    if (!shown(el)) continue
    const b = box(el)
    worst = Math.max(worst, b.right - h.right, h.left - b.left)
  }
  result.over = round(worst)
  result.scroll = document.documentElement.scrollWidth - document.documentElement.clientWidth
  result.height = round(box(page).height)
  return result
}

// A cheap reading for sweeping many widths.
function light() {
  const out = { host: round(box(host).width) }
  for (const [key, row] of Object.entries(rows)) {
    const cells = [...row.children].filter(shown)
    const tops = new Set(cells.map(cell => Math.round(box(cell).top))).size
    out[key] = { width: round(box(row).width), state: tops === 1 ? 'row' : tops === cells.length ? 'stack' : 'mixed',
      narrowest: round(Math.min(...cells.map(cell => box(cell).width))) }
  }
  return out
}

// A temporary row for testing shares other than a half. Entries are a share such as '1/3', or null for an unsized item.
function bench(shares, { gap = '1.5rem' } = {}) {
  $('.bench')?.parentElement.remove()
  if (!shares) return null
  $('main').insertAdjacentHTML('beforeend', '<div class="frame"><div class="row bench"></div></div>')
  const row = $('.bench')
  row.style.setProperty('--alma-gap', gap)
  for (const share of shares) {
    const cell = document.createElement('div')
    cell.className = 'cell stat'
    cell.textContent = share || 'auto'
    if (share) {
      cell.classList.add('lead')
      cell.style.setProperty('--share', share)
    }
    row.append(cell)
  }
  dress(row, page.dataset.build === 'proto')
  const r = box(row)
  const g = parseFloat(getComputedStyle(row).columnGap)
  const cells = [...row.children]
  return { width: round(r.width), gap: g, lines: new Set(cells.map(cell => Math.round(box(cell).top))).size,
    widths: cells.map(cell => round(box(cell).width)),
    expected: shares.map(share => share ? round((r.width + g) * Function('return ' + share)() - g) : null),
    over: round(Math.max(0, row.scrollWidth - row.clientWidth, ...cells.map(cell => box(cell).right - r.right))) }
}

// One row alone in a box that takes its width from its content, as a dialog or popover does.
function alone(key = 'fields') {
  $('.alone')?.remove()
  if (!key) return null
  $('main').insertAdjacentHTML('afterend', '<div class="alone" style="inline-size: fit-content; max-inline-size: 100%; padding: 1.5rem"><div class="frame"></div></div>')
  const copy = rows[key].cloneNode(true)
  for (const el of copy.querySelectorAll('[id]')) el.removeAttribute('id')
  $('.alone .frame').append(copy)
  const outer = box($('.alone'))
  return { box: round(outer.width), ...reading(copy), content: round(Math.max(...[...copy.querySelectorAll('*')].map(el => box(el).right)) - box(copy).left) }
}

// Where the focus indicator of the active element is drawn, and whether all of it shows.
function focusRing() {
  const el = document.activeElement
  if (!el || !page.contains(el)) return null
  const style = getComputedStyle(el)
  const reach = style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
  const [b, h] = [box(el), box(host)]
  return { name: name(el), index: $$('*').indexOf(el), reach, hidden: round(Math.max(0, h.left - (b.left - reach), b.right + reach - h.right)) }
}

function readings() {
  const m = measure()
  const parts = [m.host + 'px host']
  let warning = m.over > 0.5
  for (const [key, row] of Object.entries(m.rows)) {
    const text = [key, row.width + 'px', row.state === 'row' ? row.widths.join(' + ') : row.state]
    if (row.lead && row.state === 'row' && Math.abs(row.lead.width - row.lead.expected) > 0.6) text.push('half is ' + row.lead.width + ', not ' + row.lead.expected)
    if (row.hole > 0.6) text.push(row.hole + 'px unused')
    if (row.broken) text.push(row.broken + ' broken words')
    if (row.over > 0.5) text.push('overflows by ' + row.over)
    warning ||= row.broken > 0 || row.over > 0.5
    parts.push(text.join(' · '))
  }
  if (m.aligned === false) parts.push('The half no longer meets the edges of the totals')
  report.toggleAttribute('data-warning', warning)
  report.value = parts.join('\n')
  if (parent !== window) parent.postMessage({ study: 'dashboard', report: parts.join('  |  ') }, '*')
}

function render() {
  const values = Object.fromEntries(new FormData(tools))
  document.documentElement.style.fontSize = values.root
  host.style.maxInlineSize = values.width ? Math.max(240, Math.min(5120, Number(values.width))) + 'px' : ''
  document.querySelector('#rail').hidden = values.shell !== 'rail'
  document.querySelector('#stage').dataset.shell = values.shell
  for (const key of ['build', 'stack', 'gap', 'text']) page.dataset[key] = values[key]
  page.style.setProperty('--limit', values.limit)
  page.style.setProperty('--alma-font', values.font)
  page.style.fontFamily = values.font
  translate(values.lang)
  place(rows.panels, original.panels, values.lead)
  place(rows.fields, original.fields, values.lead)
  const visible = { all: ['dispatch', 'sales', 'stock'], nostock: ['dispatch', 'sales'], nodispatch: ['sales', 'stock'],
    alone: ['sales'], four: ['dispatch', 'sales', 'stock', 'visits'] }[values.panels]
  for (const panel of rows.panels.children) panel.hidden = !visible.includes(panel.dataset.panel)
  for (const [i, stat] of original.stats.entries()) stat.hidden = i >= Number(values.stats)
  for (const row of Object.values(rows)) dress(row, values.build === 'proto')
  readings()
}

const defaults = Object.fromEntries(new FormData(tools))
// For the checks. Start from the defaults so each sample states everything it changes.
function set(options) {
  for (const [key, value] of Object.entries({ ...defaults, ...options })) tools.elements.namedItem(key).value = value
  render()
}
// Change only the host width. Used to sweep for transitions.
function resize(width) {
  tools.elements.width.value = width
  host.style.maxInlineSize = width + 'px'
}
window.study = { set, resize, measure, light, bench, alone, focusRing, rows }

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
