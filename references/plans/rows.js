// Controls and measurements for the everyday rows study.
// Every layout decision is CSS in rows.html. This script switches attributes and classes.
const tools = document.querySelector('#tools')
const host = document.querySelector('#host')
const page = document.querySelector('#page')
const report = tools.querySelector('output')
const $ = selector => page.querySelector(selector)
const $$ = selector => [...page.querySelectorAll(selector)]
const rows = Object.fromEntries($$('.row').map(row => [row.dataset.row, row]))

function translate(lang) {
  page.lang = lang
  for (const el of $$('[data-pt]')) {
    el.dataset.en ??= el.textContent
    el.textContent = lang === 'pt' ? el.dataset.pt : el.dataset.en
  }
}

// Framework classes exist only in the builds that use them.
function dress(build) {
  for (const row of Object.values(rows)) {
    row.classList.toggle('split', build === 'split')
    row.classList.toggle('grid', build === 'grid')
  }
  // Size the part that should not grow. The main area takes whatever is left, including all of it.
  $('.side').classList.toggle('is-one-third', build === 'split')
  $('.wide').classList.toggle('is-half', build === 'split')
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
  // Items in source order, with a slash wherever the next one starts a new line.
  const arrangement = boxes.map((b, i) => (i && tops[i] !== tops[i - 1] ? '/ ' : '') + round(b.width)).join(' ')
  // Space a line leaves unused: the widest gap between the last item on any line and the row's edge.
  let hole = 0
  for (const top of new Set(tops)) {
    const line = boxes.filter((b, i) => tops[i] === top)
    hole = Math.max(hole, r.width - line.reduce((sum, b) => sum + b.width, 0) - gap * (line.length - 1))
  }
  let disorder = 0
  for (let i = 1; i < boxes.length; i++) {
    const [a, b] = [boxes[i - 1], boxes[i]]
    if (!(b.top >= a.bottom - 1 || b.left >= a.right - 1)) disorder++
  }
  return {
    width: round(r.width), height: round(r.height), gap: round(gap), count: cells.length, lines,
    state: cells.length < 2 ? 'one' : lines === 1 ? 'row' : lines === cells.length ? 'stack' : 'mixed',
    widths: boxes.map(b => round(b.width)), arrangement, hole: round(hole),
    narrowest: round(Math.min(...boxes.map(b => b.width))),
    over: round(Math.max(0, ...boxes.map(b => Math.max(b.right - r.right, r.left - b.left)), row.scrollWidth - row.clientWidth)),
    disorder, ...strain(row),
  }
}

function measure() {
  const h = box(host)
  const result = { host: round(h.width), rows: {} }
  for (const [key, row] of Object.entries(rows)) result.rows[key] = reading(row)
  let worst = 0
  for (const el of $$('*')) {
    if (!shown(el)) continue
    const b = box(el)
    worst = Math.max(worst, b.right - h.right, h.left - b.left)
  }
  result.over = round(worst)
  result.scroll = document.documentElement.scrollWidth - document.documentElement.clientWidth
  return result
}

// What the author had to write, read back from the stylesheets themselves.
function effort() {
  const out = {}
  for (const sheet of document.querySelectorAll('style[data-author]')) {
    let rules = 0
    let declarations = 0
    let queries = 0
    const walk = list => {
      for (const rule of list) {
        if (rule.cssRules?.length && !rule.style) { queries++; walk(rule.cssRules); continue }
        rules++
        declarations += rule.style.cssText.split(';').filter(part => part.trim()).length
      }
    }
    walk(sheet.sheet.cssRules)
    // Lengths and proportions the author had to decide, as written.
    const numbers = (sheet.textContent.match(/\b\d+(\.\d+)?(rem|em|px|%|fr)(?![\w-])/g) || []).length
    out[sheet.dataset.author] = { rules, declarations, queries, numbers }
  }
  const framework = document.querySelector('style[data-framework]')
  out.framework = { bytes: framework.textContent.replace(/\s+/g, ' ').trim().length, rules: framework.sheet.cssRules.length }
  return out
}

// One row alone in a box that takes its width from its content, as a dialog or popover does.
function alone(key) {
  $('.alone')?.remove()
  if (!key) return null
  $('main').insertAdjacentHTML('afterend', '<div class="alone" style="inline-size: fit-content; max-inline-size: 100%; padding: 1.5rem"><div class="frame"></div></div>')
  const copy = rows[key].cloneNode(true)
  for (const el of copy.querySelectorAll('[id]')) el.removeAttribute('id')
  $('.alone .frame').append(copy)
  return { box: round(box($('.alone')).width), ...reading(copy) }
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
    const text = [key, row.width + 'px', row.arrangement]
    if (row.hole > 0.6 && row.state !== 'one') text.push(row.hole + 'px unused')
    if (row.broken) text.push(row.broken + ' broken words')
    if (row.over > 0.5) text.push('overflows by ' + row.over)
    warning ||= row.broken > 0 || row.over > 0.5
    parts.push(text.join(' · '))
  }
  report.toggleAttribute('data-warning', warning)
  report.value = parts.join('\n')
}

function render() {
  const values = Object.fromEntries(new FormData(tools))
  document.documentElement.style.fontSize = values.root
  host.style.maxInlineSize = values.width ? Math.max(240, Math.min(5120, Number(values.width))) + 'px' : ''
  document.querySelector('#rail').hidden = values.shell !== 'rail'
  page.dataset.build = values.build
  page.dataset.care = values.care
  translate(values.lang)
  $('.side').hidden = values.side === 'hidden'
  const fields = [...rows.delivery.children]
  fields[2].hidden = values.fields === 'two'
  fields[3].hidden = values.fields !== 'four'
  dress(values.build)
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
window.study = { set, resize, measure, effort, alone, focusRing, rows }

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
