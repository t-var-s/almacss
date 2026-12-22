const { test, expect, guide } = require('./fixture.cjs')
const { readFileSync } = require('node:fs')
const { examples: comparisonExamples } = require('./comparison-setup.cjs')
const alma = readFileSync(require.resolve('../alma.css'), 'utf8')

const next = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
// In document order, each with its chapter and the heading that introduces it.
const recipes = ['dismiss', 'modal', 'pier-note', 'masthead', 'first-link', 'panorama', 'new-row', 'trip', 'results']
const chapters = { dismiss: 'buttons', modal: 'modals', 'pier-note': 'popovers', masthead: 'page', 'first-link': 'page', panorama: 'page', 'new-row': 'columns', trip: 'columns', results: 'grid' }
const headings = { buttons: ['button-delete'], modals: ['modal-command'], popovers: ['popover-card'], page: ['page-dark-band', 'page-first-link', 'page-panorama'], columns: ['columns-new-row', 'columns-shared-tracks'], grid: ['grid-filtered'] }

// Keep what each copy button writes instead of touching the system clipboard.
const recordCopies = page => page.evaluate(() => {
  window.copies = []
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { window.copies.push(text) } } })
})

// Every element of a recipe, placed relative to the recipe's outer element, with the styles that show it.
const shape = root => {
  const closedDialog = root.matches('dialog:not([open])')
  const closedPopover = root.matches('[popover]:not(:popover-open)')
  if (closedDialog) root.showModal()
  if (closedPopover) root.showPopover()
  const frame = root.getBoundingClientRect()
  const found = [root, ...root.querySelectorAll('*')].map(element => {
    const box = element.getBoundingClientRect()
    const style = getComputedStyle(element)
    return { tag: element.tagName, x: box.left - frame.left, y: box.top - frame.top, w: box.width, h: box.height,
      paint: [style.color, style.backgroundColor, style.display, style.overflowWrap].join(' '),
      tracks: style.gridTemplateColumns.split(' ').map(parseFloat).filter(Number.isFinite) }
  })
  if (closedPopover) root.hidePopover()
  if (closedDialog) root.close()
  return found
}

// The visits of the trip and the departures of the new row, read in document order.
const read = root => {
  const frame = root.getBoundingClientRect()
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const cards = [...root.querySelectorAll('.card')].filter(card => card.getClientRects().length).map(card => {
    const box = card.getBoundingClientRect()
    return { text: card.textContent.trim(), day: card.closest('.trip-day')?.querySelector(':is(h2, h3, h4, h5, h6)').textContent ?? card.textContent.trim().split(' ')[0],
      half: card.matches('.trip-half'), x: box.left - frame.left, y: box.top - frame.top, w: box.width, right: box.right - frame.left }
  })
  const headings = [...root.querySelectorAll(':is(h2, h3, h4, h5, h6)')].map(heading => heading.getBoundingClientRect().top - frame.top)
  // Inline boxes have no scrolling area of their own, so only their edges count.
  const overflow = [root, ...root.querySelectorAll('*')].some(element => (getComputedStyle(element).display !== 'inline' && element.scrollWidth > element.clientWidth + 1) ||
    element.getBoundingClientRect().right > frame.right + 0.5)
  return { width: frame.width, rem, cards, headings, overflow }
}

// What each recipe promises at the width it has.
function expectTrip(found, label) {
  const { width, rem, cards } = found
  const gap = 1.5 * rem
  const tracks = width >= 52.5 * rem ? 4 : width >= 25.5 * rem ? 2 : 1
  const near = (a, b) => Math.abs(a - b) <= 0.5
  expect(found.overflow, label).toBe(false)
  // Visual order is document order, row by row.
  const order = [...cards].sort((a, b) => a.y - b.y || a.x - b.x).map(card => card.text)
  expect(order, label).toEqual(cards.map(card => card.text))
  // Each day starts its own rows, below its heading, and no Sunday visit rises into Saturday.
  const saturday = cards.filter(card => card.day === 'Saturday')
  const sunday = cards.filter(card => card.day === 'Sunday')
  expect(found.headings[0], label).toBeLessThan(Math.min(...saturday.map(card => card.y)))
  expect(found.headings[1], label).toBeGreaterThan(Math.max(...saturday.map(card => card.y)))
  expect(Math.min(...sunday.map(card => card.y)), label).toBeGreaterThan(found.headings[1])
  const quarter = (width - (tracks - 1) * gap) / tracks
  const columns = new Set(cards.map(card => Math.round(card.x))).size
  expect(columns, label).toBe(tracks === 4 ? 3 : tracks)
  for (const card of cards) {
    const expected = tracks === 1 || (tracks === 2 && card.half) ? width : card.half ? 2 * quarter + gap : quarter
    expect(near(card.w, expected), label + ' ' + card.text + ' ' + card.w + ' ' + expected).toBe(true)
  }
  if (tracks === 1) return
  const [museum, lunch] = saturday
  const [market, tiles, cruise] = sunday
  // Saturday's afternoon visit is omitted. Its place stays empty, and no Sunday visit shares a row with Saturday.
  expect(sunday.filter(card => saturday.some(visit => near(visit.y, card.y))).map(card => card.text), label).toEqual([])
  expect(lunch.right, label).toBeLessThan(width - quarter)
  expect(near(market.y, tiles.y) && near(market.x, 0) && near(tiles.x, quarter + gap), label).toBe(true)
  if (tracks === 2) {
    expect(near(lunch.x, 0) && near(museum.x, 0) && near(cruise.x, 0), label).toBe(true)
    return
  }
  // Wide, the quarters line up across both days and each half takes two of them.
  expect(near(museum.x, 0) && near(lunch.x, 2 * (quarter + gap)) && near(cruise.x, lunch.x) && near(cruise.right, width), label).toBe(true)
  expect(near(museum.y, lunch.y) && near(tiles.y, cruise.y), label).toBe(true)
}

function expectNewRow(found, label) {
  const { cards } = found
  expect(found.overflow, label).toBe(false)
  const order = [...cards].sort((a, b) => a.y - b.y || a.x - b.x).map(card => card.text)
  expect(order, label).toEqual(cards.map(card => card.text))
  const friday = cards.filter(card => card.day === 'Fri')
  const saturday = cards.filter(card => card.day === 'Sat')
  expect(friday.length * saturday.length, label).toBeGreaterThan(0)
  // Saturday starts at the first column of a row of its own.
  expect(Math.abs(saturday[0].x), label).toBeLessThanOrEqual(0.5)
  expect(saturday[0].y, label).toBeGreaterThan(Math.max(...friday.map(card => card.y)))
}
// The filtered results: the tracks the grid keeps, what Grid fits at this width, and where each visible result starts and ends.
// The start is measured from the inline start, so right to left reads the same. A nested grid is read beside its first item.
const readResults = root => {
  const frame = root.getBoundingClientRect()
  const style = getComputedStyle(root)
  const rtl = style.direction === 'rtl'
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const gap = parseFloat(style.columnGap)
  // The minimum the grid reads, resolved where the grid resolves it.
  const probe = document.createElement('div')
  probe.style.cssText = 'position: absolute; inline-size: var(--alma-column-min, 14rem)'
  root.append(probe)
  const min = probe.getBoundingClientRect().width
  probe.remove()
  const fit = Math.max(1, Math.floor((frame.width + gap + 0.01) / (Math.min(frame.width, min) + gap)))
  const at = element => { const box = element.getBoundingClientRect(); return { start: rtl ? frame.right - box.right : box.left - frame.left, w: box.width, y: box.top - frame.top } }
  // A hidden result has no box to measure.
  const overflow = [root, ...root.querySelectorAll('*')].filter(element => element.getClientRects().length).some(element =>
    (getComputedStyle(element).display !== 'inline' && element.scrollWidth > element.clientWidth + 1) ||
    element.getBoundingClientRect().right > frame.right + 0.5 || element.getBoundingClientRect().left < frame.left - 0.5)
  return { width: frame.width, rem, gap, min, fit, overflow,
    tracks: style.gridTemplateColumns.split(' ').map(parseFloat),
    cards: [...root.children].filter(card => card.getClientRects().length).map(at),
    nested: [...root.querySelectorAll('.grid')].map(grid => [grid.getBoundingClientRect().width, grid.firstElementChild.getBoundingClientRect().width]) }
}

// Every track Grid fits stays, empty or not, and each result takes one of them from the first line.
// Below the minimum one track takes the whole width, so nothing is reserved that the results cannot use.
function expectResults(found, label) {
  const near = (a, b, tolerance = 0.5) => Math.abs(a - b) <= tolerance
  const track = (found.width - (found.fit - 1) * found.gap) / found.fit
  expect(found.overflow, label).toBe(false)
  expect(found.tracks.length, label + ' tracks ' + found.tracks).toBe(found.fit)
  for (const width of found.tracks) expect(near(width, track), label + ' track ' + width + ' ' + track).toBe(true)
  expect(near(found.cards[0].start, 0), label + ' start ' + found.cards[0].start).toBe(true)
  for (const card of found.cards) {
    expect(near(card.w, track), label + ' width ' + card.w + ' ' + track).toBe(true)
    const column = card.start / (track + found.gap)
    expect(near(column, Math.round(column), 0.01), label + ' column ' + column).toBe(true)
  }
  // A grid inside a result is an ordinary one, so its single item still takes its whole width.
  for (const [grid, item] of found.nested) expect(near(item, grid), label + ' nested ' + item + ' ' + grid).toBe(true)
}
// Relative luminance and contrast of opaque sRGB colours, resolved through a canvas so any CSS colour reads the same way.
const readMasthead = root => {
  const frame = root.getBoundingClientRect()
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const [band, section] = [root.querySelector('.masthead'), root.querySelector('.masthead ~ section')]
  const ink = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const rgba = colour => { ink.clearRect(0, 0, 1, 1); ink.fillStyle = '#0000'; ink.fillStyle = colour; ink.fillRect(0, 0, 1, 1); return [...ink.getImageData(0, 0, 1, 1).data] }
  const lum = c => { const [r, g, b] = c.slice(0, 3).map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
  const ratio = (a, b) => { const [x, y] = [lum(rgba(a)), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
  // The first opaque background behind an element, or white where nothing paints.
  const ground = element => {
    for (let e = element; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] === 255) return c }
    return [255, 255, 255, 255]
  }
  const surface = ground(band)
  const style = getComputedStyle(band)
  const link = band.querySelector('a')
  const ring = getComputedStyle(link)
  const reach = parseFloat(ring.outlineWidth) + Math.max(0, parseFloat(ring.outlineOffset))
  const box = element => { const b = element.getBoundingClientRect(); return { start: b.left - frame.left, end: frame.right - b.right, top: b.top, bottom: b.bottom, left: b.left, right: b.right } }
  const overflow = [root, ...root.querySelectorAll('*')].some(element => (getComputedStyle(element).display !== 'inline' && element.scrollWidth > element.clientWidth + 1) ||
    element.getBoundingClientRect().right > frame.right + 0.5)
  const [linkBox, bandBox] = [box(link), box(band)]
  return { width: frame.width, rem, overflow, band: bandBox,
    padding: { block: [style.paddingTop, style.paddingBottom].map(parseFloat), inline: [style.paddingLeft, style.paddingRight].map(parseFloat), em: parseFloat(style.fontSize) },
    scheme: style.colorScheme, background: style.backgroundColor,
    // Every line of text in the band and in the section after it.
    lines: [...band.children, ...section.children].map(box),
    text: Math.min(...[band, ...band.children].map(element => ratio(getComputedStyle(element).color, surface))),
    link: ratio(ring.color, surface), underline: ring.textDecorationLine,
    // Only a focused link draws its indicator, so only then is there a ring to measure.
    focused: link.matches(':focus-visible'), outline: ring.outlineStyle,
    ring: link.matches(':focus-visible') ? ratio(ring.outlineColor, surface) : null,
    inside: linkBox.top - reach >= bandBox.top - 0.5 && linkBox.bottom + reach <= bandBox.bottom + 0.5 && linkBox.left - reach >= bandBox.left - 0.5 && linkBox.right + reach <= bandBox.right + 0.5,
    // The section after the band keeps the page's colours.
    scope: getComputedStyle(section).color === getComputedStyle(root).color && rgba(getComputedStyle(section).backgroundColor)[3] === 0,
    target: !!link.hash && section.matches(link.hash) }
}

// A dark band at both edges of its region, its text on the region's content lines, an em of block padding and
// readable text and links on its own surface. The section after it stays on the page's colours.
function expectMasthead(found, label) {
  const near = (a, b) => Math.abs(a - b) <= 0.5
  expect(found.overflow, label).toBe(false)
  expect(near(found.band.start, 0) && near(found.band.end, 0), label + ' band ' + JSON.stringify(found.band)).toBe(true)
  const inset = Math.min(0.04 * found.width, 1.5 * found.rem)
  const line = Math.max(inset, (found.width - 72 * found.rem) / 2)
  for (const box of found.lines) expect(near(box.start, line) && near(box.end, line), label + ' line ' + JSON.stringify(box) + ' for ' + line).toBe(true)
  expect(found.padding.inline, label).toEqual([0, 0])
  for (const pad of found.padding.block) expect(near(pad, found.padding.em), label + ' padding ' + pad).toBe(true)
  expect(found.text, label + ' text').toBeGreaterThanOrEqual(4.5)
  expect(found.link, label + ' link').toBeGreaterThanOrEqual(4.5)
  expect(found.underline, label).toContain('underline')
  expect(found.scope, label + ' scope').toBe(true)
  expect(found.target, label + ' target').toBe(true)
}
// A region whose first line is a link: its padding above, its lines and where the indicator reaches.
// Rounded top corners of the frame given, the indicator must also stay inside their curve.
const readFirstLink = (root, frame = root) => {
  const outer = frame.getBoundingClientRect()
  const region = root.getBoundingClientRect()
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const style = getComputedStyle(root)
  const link = root.querySelector('a')
  const ring = getComputedStyle(link)
  const reach = parseFloat(ring.outlineWidth) + Math.max(0, parseFloat(ring.outlineOffset))
  const fragments = [...link.getClientRects()]
  const radius = parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0
  // Each corner of each fragment's indicator, relative to the frame. A point in a corner square must lie within its circle.
  const corners = fragments.flatMap(b => [[b.left - reach, b.top - reach], [b.right + reach, b.top - reach], [b.left - reach, b.bottom + reach], [b.right + reach, b.bottom + reach]])
    .map(([x, y]) => [x - outer.left, y - outer.top])
  const curve = ([x, y]) => {
    if (y >= radius) return true
    const dx = x < radius ? radius - x : x > outer.width - radius ? x - (outer.width - radius) : 0
    return dx === 0 || dx ** 2 + (radius - y) ** 2 <= radius ** 2 + 0.5
  }
  const first = root.firstElementChild.getBoundingClientRect()
  const line = root.querySelector('h4').getBoundingClientRect()
  const overflow = [root, ...root.querySelectorAll('*')].some(element => (getComputedStyle(element).display !== 'inline' && element.scrollWidth > element.clientWidth + 1) ||
    element.getBoundingClientRect().right > region.right + 0.5 || element.getBoundingClientRect().left < region.left - 0.5)
  return { width: region.width, rem, em: parseFloat(style.fontSize), overflow, dir: style.direction,
    padding: { block: [style.paddingTop, style.paddingBottom].map(parseFloat), inline: [style.paddingLeft, style.paddingRight].map(parseFloat) },
    top: region.top - outer.top, first: first.top - region.top, line: { start: line.left - region.left, end: region.right - line.right },
    focused: link.matches(':focus-visible'), outline: ring.outlineStyle, reach,
    room: { top: Math.min(...fragments.map(b => b.top - reach - outer.top)), bottom: Math.min(...fragments.map(b => outer.bottom - b.bottom - reach)),
      left: Math.min(...fragments.map(b => b.left - reach - outer.left)), right: Math.min(...fragments.map(b => outer.right - b.right - reach)) },
    corners: corners.every(curve),
    target: !!link.hash && root.contains(document.querySelector(link.hash)) && document.querySelectorAll(link.hash).length === 1 }
}

// One em above the first line, in the region's own text size, nothing below or beside it, and the text on the region's content lines.
function expectFirstLink(found, label) {
  const near = (a, b) => Math.abs(a - b) <= 0.5
  expect(found.overflow, label).toBe(false)
  expect(near(found.padding.block[0], found.em) && found.padding.block[1] === 0, label + ' padding ' + JSON.stringify(found.padding) + ' em ' + found.em).toBe(true)
  expect(found.padding.inline, label).toEqual([0, 0])
  expect(near(found.first, found.em), label + ' first ' + found.first).toBe(true)
  const inset = Math.min(0.04 * found.width, 1.5 * found.rem)
  const line = Math.max(inset, (found.width - 72 * found.rem) / 2)
  expect(near(found.line.start, line) && near(found.line.end, line), label + ' line ' + JSON.stringify(found.line) + ' for ' + line).toBe(true)
  expect(found.target, label + ' target').toBe(true)
}
// With the link focused, its whole indicator lies inside the frame, clear of the frame's rounded corners.
function expectWholeRing(found, label) {
  expect(found.focused && found.outline === 'solid', label + ' focused').toBe(true)
  expect(found.reach, label).toBe(6)
  for (const [side, room] of Object.entries(found.room)) expect(room, label + ' ' + side).toBeGreaterThanOrEqual(-0.01)
  expect(found.corners, label + ' corners').toBe(true)
}

// A figure at both edges of its region: the picture, its caption, the region's content lines and the picture's own proportions.
const readPanorama = root => {
  const region = root.getBoundingClientRect()
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  const [figure, img, caption] = ['figure', 'img', 'figcaption'].map(selector => root.querySelector(selector))
  const at = element => { const b = element.getBoundingClientRect(); return { start: b.left - region.left, end: region.right - b.right, top: b.top, bottom: b.bottom, w: b.width, h: b.height } }
  // The content lines from the region's own tracks: inset, flexible, content, flexible, inset.
  const tracks = getComputedStyle(root).gridTemplateColumns.split(' ').map(parseFloat).filter(Number.isFinite)
  // The caption's height laid out on its own at the same width.
  const probe = caption.cloneNode(true)
  probe.style.cssText = `position: absolute; inline-size: ${caption.getBoundingClientRect().width}px; visibility: hidden`
  root.append(probe)
  const natural = probe.getBoundingClientRect().height
  probe.remove()
  const overflow = [root, ...root.querySelectorAll('*')].some(element => (getComputedStyle(element).display !== 'inline' && element.scrollWidth > element.clientWidth + 1) ||
    element.getBoundingClientRect().right > region.right + 0.5 || element.getBoundingClientRect().left < region.left - 0.5)
  return { width: region.width, rem, overflow, figure: at(figure), img: at(img), caption: at(caption), natural,
    ratio: img.getAttribute('width') / img.getAttribute('height'), lines: [tracks[0] + tracks[1], tracks[3] + tracks[4]] }
}

// The picture fills the region's width at its own proportions until it is 12rem tall, and stops there.
// The figure reaches both edges and ends with the caption, which sits on the content lines at its natural height.
function expectPanorama(found, label) {
  const near = (a, b) => Math.abs(a - b) <= 0.5
  const { figure, img, caption } = found
  const cap = 12 * found.rem
  expect(found.overflow, label).toBe(false)
  for (const box of [figure, img]) expect(near(box.start, 0) && near(box.end, 0), label + ' full ' + JSON.stringify(box)).toBe(true)
  expect(near(img.h, Math.min(found.width / found.ratio, cap)), label + ' height ' + img.h + ' for ' + found.width + ' and ' + cap).toBe(true)
  expect(near(caption.start, found.lines[0]) && near(caption.end, found.lines[1]), label + ' caption ' + JSON.stringify(caption) + ' ' + found.lines).toBe(true)
  expect(near(caption.h, found.natural) && near(caption.top, img.bottom) && near(figure.bottom, caption.bottom), label + ' caption ' + caption.h + ' ' + found.natural).toBe(true)
}

// The dismissal: an open dialog in the flow of its preview or the author's frame. The close button shares the heading's row at its inline end,
// clear of the heading, and the message takes the whole line below them.
const readDismiss = root => {
  const box = element => element.getBoundingClientRect()
  const [frame, preview, heading, message, button] = [root, root.parentElement, root.querySelector('h4'), root.querySelector('p'), root.querySelector('.delete')].map(box)
  const style = getComputedStyle(root)
  const inner = root.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
  const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  return { position: style.position, inside: frame.top >= preview.top - 0.5 && frame.bottom <= preview.bottom + 0.5,
    overlap: meets(heading, button) || meets(message, button), end: button.left >= heading.right - 0.5,
    full: Math.abs(message.width - inner) <= 0.5, below: message.top >= Math.max(heading.bottom, button.bottom) - 0.5 }
}
function expectDismiss(found, label) {
  expect(found, label).toEqual({ position: 'static', inside: true, overlap: false, end: true, full: true, below: true })
}
// references/tests.yaml modal-recipe
const readModal = root => {
  const lock = () => getComputedStyle(document.documentElement).overflow
  const closed = { display: getComputedStyle(root).display, lock: lock() }
  root.showModal()
  const box = element => element.getBoundingClientRect()
  const [frame, heading, button, message] = [root, root.querySelector('h4'), root.querySelector('.delete'), root.querySelector('p')].map(box)
  const [width, height, rem] = [document.documentElement.clientWidth, innerHeight, parseFloat(getComputedStyle(document.documentElement).fontSize)]
  const style = getComputedStyle(root)
  const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  const open = { modal: root.matches(':modal'), display: style.display, lock: lock(),
    centred: Math.abs(frame.left - (width - frame.right)) <= 1 && Math.abs(frame.top - (height - frame.bottom)) <= 1,
    inset: frame.left >= 0.04 * width - 1 && frame.top >= 0.04 * height - 1, limit: frame.width <= Math.min(40 * rem, 0.92 * width) + 0.5,
    overlap: meets(heading, button) || meets(message, button), end: button.left >= heading.right - 0.5, below: message.top >= Math.max(heading.bottom, button.bottom) - 0.5,
    overflow: root.scrollWidth > root.clientWidth }
  root.close()
  return { closed, open, after: lock() }
}
function expectModal(found, label) {
  expect(found, label).toEqual({ closed: { display: 'none', lock: 'visible' },
    open: { modal: true, display: 'grid', lock: 'hidden', centred: true, inset: true, limit: true, overlap: false, end: true, below: true, overflow: false }, after: 'visible' })
}
// See popover-card in references/tests.yaml.
const readPierNote = root => {
  const trigger = document.querySelector(`[popovertarget="${root.id}"][popovertargetaction="show"]`).getBoundingClientRect()
  const closed = root.getClientRects().length
  root.showPopover()
  const [box, button] = [root.getBoundingClientRect(), root.querySelector('.delete').getBoundingClientRect()]
  const style = getComputedStyle(root)
  const [start, top] = [box.right - root.clientLeft - parseFloat(style.paddingRight), box.top + root.clientTop + parseFloat(style.paddingTop)]
  const found = { trigger: trigger.width > 0, closed, position: style.position,
    gutters: box.left >= 0.04 * innerWidth - 0.5 && box.right <= 0.96 * innerWidth + 0.5 && box.top >= 0.04 * innerHeight - 0.5 && box.bottom <= 0.96 * innerHeight + 0.5,
    centred: Math.abs(box.left - (innerWidth - box.right)) <= 1, end: Math.abs(button.right - start) <= 0.5, top: Math.abs(button.top - top) <= 0.5 }
  root.hidePopover()
  return found
}
function expectPierNote(found, label) {
  expect(found, label).toEqual({ trigger: true, closed: 0, position: 'fixed', gutters: true, centred: true, end: true, top: true })
}
const expectRecipe = { dismiss: expectDismiss, modal: expectModal, 'pier-note': expectPierNote, masthead: expectMasthead, 'first-link': expectFirstLink, panorama: expectPanorama, 'new-row': expectNewRow, trip: expectTrip, results: expectResults }
const readRecipe = { dismiss: readDismiss, modal: readModal, 'pier-note': readPierNote, masthead: readMasthead, 'first-link': readFirstLink, panorama: readPanorama, 'new-row': read, trip: read, results: readResults }
const roots = { dismiss: 'dialog', modal: 'dialog', 'pier-note': '[popover]', masthead: '.page', 'first-link': '.page', panorama: '.page', 'new-row': '.grid', trip: '.trip', results: '.results' }
// The gallery in Portuguese, with a link long enough to wrap at small widths.
const gallery = { link: 'Saltar diretamente para o horário de abertura da galeria junto ao rio', heading: 'Galeria Ribeirinha, gravuras e fotografias do rio que trabalha' }
// The original, mirrored, Portuguese and Arabic, each as language, direction and text.
const galleries = [['en', 'ltr', null], ['en', 'rtl', null], ['pt', 'ltr', gallery], ['ar', 'rtl', { link: 'انتقل إلى مواعيد الافتتاح', heading: 'معرض ضفة النهر' }]]

test('a recipe shows its HTML first and its author CSS separately, each copied from the keyboard', async ({ page, browserName }) => {
  await recordCopies(page)
  const found = await page.evaluate(() => {
    const chrome = document.querySelector('head > style:not([data-recipe])')
    return [...document.querySelectorAll('.example[data-recipe]')].map(example => {
      const name = example.dataset.recipe
      const style = document.querySelector(`style[data-recipe="${name}"]`)
      const sources = [...example.querySelectorAll(':scope > .source')]
      const parse = text => { const sheet = new CSSStyleSheet(); sheet.replaceSync(text); return [...sheet.cssRules].map(rule => rule.cssText) }
      const preview = example.querySelector(':scope > .preview')
      return { name, wide: example.matches('.wide'), chapter: example.closest('.chapter').id,
        // The live rules sit in the head after the guide's own, and what is displayed is exactly their text.
        head: style?.parentElement === document.head && !!(chrome.compareDocumentPosition(style) & Node.DOCUMENT_POSITION_FOLLOWING),
        kickers: sources.map(source => source.querySelector('.kicker').textContent),
        buttons: sources.map(source => source.querySelector('.copy').getAttribute('aria-label')),
        // One status per source, in its header and outside the button, so the button keeps its own name.
        statuses: sources.map(source => ['[role=status]', '.source-head > [role=status]', '.copy [role=status]'].map(selector => source.querySelectorAll(selector).length)),
        first: preview.nextElementSibling === sources[0],
        css: sources[1]?.querySelector('code').textContent,
        live: style && style.textContent.trim().split('\n').map(line => line.trim()).join('\n'),
        same: !!style && JSON.stringify(parse(sources[1].querySelector('code').textContent)) === JSON.stringify([...style.sheet.cssRules].map(rule => rule.cssText)),
        // The copied markup carries no guide machinery.
        helpers: [...preview.querySelectorAll('style, script, link, [data-recipe]')].map(element => element.outerHTML),
        // An id is the recipe's own and unique in the guide, and an in-page link leads inside the recipe.
        ids: [...preview.querySelectorAll('[id]')].map(element => [element.id, document.querySelectorAll('#' + CSS.escape(element.id)).length]),
        links: [...preview.querySelectorAll('a[href^="#"]')].map(link => [link.getAttribute('href'), preview.contains(document.querySelector(link.hash))]) }
    })
  })
  expect(found.map(recipe => recipe.name)).toEqual(recipes)
  // Each recipe has a heading of its own in its chapter, and the chapter's headings, the examples' included, never skip a level.
  for (const [chapter, ids] of Object.entries(headings)) {
    const outline = await page.locator('#' + chapter).evaluate(chapter => ({
      levels: [...chapter.querySelectorAll('h2, h3, h4, h5, h6')].map(heading => Number(heading.tagName[1])),
      headed: [...chapter.querySelectorAll('.example[data-recipe]')].map(example => {
        let node = example.previousElementSibling
        while (node && node.tagName !== 'H3') node = node.previousElementSibling
        return node?.id && document.querySelectorAll(`#${node.id}`).length === 1 && node.id
      }) }))
    expect(outline.levels[0], chapter).toBe(2)
    expect(outline.levels.every((level, i) => !i || level <= outline.levels[i - 1] + 1), chapter).toBe(true)
    expect(outline.headed, chapter).toEqual(ids)
  }
  for (const recipe of found) {
    expect(recipe, recipe.name).toMatchObject({ wide: true, chapter: chapters[recipe.name], head: true, first: true, same: true, helpers: [],
      kickers: ['HTML', 'Author CSS'], buttons: ['Copy HTML', 'Copy author CSS'], statuses: [[1, 1, 0], [1, 1, 0]] })
    expect(recipe.ids.every(([, count]) => count === 1), recipe.name).toBe(true)
    expect(recipe.links.every(([, inside]) => inside), recipe.name).toBe(true)
    // The Columns and Grid recipes need no id at all.
    if (['columns', 'grid'].includes(chapters[recipe.name])) expect(recipe.ids, recipe.name).toEqual([])
    expect(recipe.css.split('\n').map(line => line.trim()).join('\n'), recipe.name).toBe(recipe.live)
    // The listing keeps the author's indentation and drops the guide's.
    expect(recipe.css, recipe.name).toMatch(/^\S/)
  }

  // Each pane copies its own text and reports it in its own status.
  for (const name of recipes) {
    const example = page.locator(`.example[data-recipe="${name}"]`)
    const [html, css] = [example.locator('.source').first(), example.locator('.source').last()]
    await html.locator('.copy').focus()
    await page.keyboard.press('Enter')
    await expect(html.getByRole('status')).toHaveText('Copied')
    await expect(css.getByRole('status')).toHaveText('')
    await page.keyboard.press(next(browserName))
    await expect(css.getByRole('button', { name: 'Copy author CSS' })).toBeFocused()
    await page.keyboard.press('Space')
    await expect(css.getByRole('status')).toHaveText('Copied')
    const copies = await page.evaluate(() => window.copies.splice(0))
    expect(copies, name).toEqual([await html.locator('code').textContent(), await css.locator('code').textContent()])
  }
  // An ordinary example still has one source and copies its HTML.
  await expect(page.locator('#buttons .example').first().locator('.source')).toHaveCount(1)
})

test('recipe rules reach only their own example and work without the guide’s script', async ({ page, browser }) => {
  const reach = await page.evaluate(() => [...document.querySelectorAll('style[data-recipe]')].flatMap(style => {
    const own = document.querySelector(`.example[data-recipe="${style.dataset.recipe}"] > .preview`)
    const rules = parent => [...parent.cssRules].flatMap(rule => rule.selectorText ? [rule] : rules(rule))
    return rules(style.sheet).map(rule => {
      const authored = document.querySelectorAll(rule.selectorText).length
      const dialogs = [...own.querySelectorAll('dialog:not([open])')]
      for (const dialog of dialogs) dialog.showModal()
      const root = rule.selectorText.match(/^html:has\((.+)\)$/)?.[1]
      const matched = [...document.querySelectorAll(root ?? rule.selectorText)]
      const whole = [...document.querySelectorAll(rule.selectorText)]
      for (const dialog of dialogs) dialog.close()
      const found = { recipe: style.dataset.recipe, selector: rule.selectorText, count: matched.length, outside: matched.filter(element => !own.contains(element)).length }
      if (root) found.root = { closed: authored, open: whole.length === 1 && whole[0] === document.documentElement, after: document.querySelectorAll(rule.selectorText).length }
      return found
    })
  }))
  expect(reach.length).toBeGreaterThan(0)
  for (const rule of reach) {
    expect(rule.count, rule.recipe + ' ' + rule.selector).toBeGreaterThan(0)
    expect(rule.outside, rule.recipe + ' ' + rule.selector).toBe(0)
    if (rule.root) expect(rule.root, rule.recipe + ' ' + rule.selector).toEqual({ closed: 0, open: true, after: 0 })
  }
  expect(reach.filter(rule => rule.root).map(rule => rule.recipe)).toEqual(['modal'])

  // Without scripting there is no listing, and each recipe still lays out from its rules in the head.
  const bare = await browser.newPage({ javaScriptEnabled: false })
  await bare.goto(guide)
  for (const [width, root] of [[1280, ''], [600, ''], [320, '200%']]) {
    await bare.setViewportSize({ width, height: 900 })
    await bare.evaluate(root => document.documentElement.style.fontSize = root, root)
    for (const name of recipes) {
      const found = await bare.locator(`.example[data-recipe="${name}"] > .preview > ${roots[name]}`).evaluate(readRecipe[name])
      expectRecipe[name](found, name + ' ' + width + ' ' + (root || '100%'))
    }
  }
  await bare.close()
})

test('the dark masthead sets its own scheme, on screen only, and keeps its link and indicator readable', async ({ page, browserName }) => {
  test.setTimeout(120_000)
  const band = page.locator('.example[data-recipe="masthead"] > .preview > .page')
  const link = band.locator('.masthead a')
  // Reach the band's link with the keyboard, from the listing just before it.
  const focus = async () => {
    await page.locator('#page .example:not([data-recipe]) .copy').focus()
    await page.keyboard.press(next(browserName))
    await expect(link).toBeFocused()
  }
  // Remove one of the band's screen declarations from the live rules, or put it back.
  const declaration = (name, value) => page.evaluate(([name, value]) => {
    const media = [...document.querySelector('style[data-recipe="masthead"]').sheet.cssRules].find(rule => rule.media)
    const rule = media.cssRules[0].style
    if (value) rule.setProperty(name, value)
    else rule.removeProperty(name)
  }, [name, value])

  for (const [width, root] of [[1280, ''], [320, '200%']]) for (const scheme of ['light', 'dark']) {
    const label = scheme + ' ' + width + ' ' + (root || '100%')
    await page.emulateMedia({ colorScheme: scheme, media: 'screen' })
    await page.setViewportSize({ width, height: 800 })
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    await focus()
    const found = await band.evaluate(readMasthead)
    expectMasthead(found, label)
    expect(found.scheme, label).toBe('dark')
    expect(found.focused && found.outline === 'solid' && found.inside, label + ' indicator').toBe(true)
    expect(found.ring, label + ' ring').toBeGreaterThanOrEqual(3)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), label).toBe(0)
    const round = values => JSON.stringify(Object.fromEntries(Object.entries(values).map(([key, value]) => [key, Math.round(value * 100) / 100])))
    console.log(browserName, label, round({ text: found.text, link: found.link, ring: found.ring }))
    // Both declarations matter in the light scheme. Without the band's scheme the link and its indicator keep the page's
    // dark blue. Without its colour the text keeps the dark colour the page resolved for itself.
    if (scheme === 'light') {
      await declaration('color')
      const inherited = await band.evaluate(readMasthead)
      await declaration('color', 'var(--alma-text)')
      await declaration('color-scheme')
      await focus()
      const unscoped = await band.evaluate(readMasthead)
      await declaration('color-scheme', 'dark')
      console.log(browserName, label, 'without one declaration', round({ text: inherited.text, link: unscoped.link, ring: unscoped.ring }))
      expect(inherited.text, label + ' without color').toBeLessThan(4.5)
      expect(inherited.link, label + ' without color').toBeGreaterThanOrEqual(4.5)
      expect(unscoped.link, label + ' without color-scheme').toBeLessThan(4.5)
      expect(unscoped.ring, label + ' without color-scheme').toBeLessThan(3)
      expect(await band.evaluate(readMasthead), label + ' restored').toMatchObject({ text: found.text, link: found.link })
    }
    // Following the link brings the departures below the guide's sticky chrome.
    await focus()
    await page.keyboard.press('Enter')
    const hash = await link.evaluate(link => link.hash)
    await expect(page).toHaveURL(new RegExp(hash + '$'))
    const target = await page.evaluate(hash => {
      const heading = document.querySelector(hash + ' h4').getBoundingClientRect()
      const chrome = Math.max(...[...document.querySelectorAll('.bar, .nav')].map(part => part.getBoundingClientRect())
        .filter(part => part.left < heading.right && part.right > heading.left).map(part => part.bottom))
      return { top: heading.top, bottom: heading.bottom, chrome, height: innerHeight }
    }, hash)
    expect(target.top, label + ' target').toBeGreaterThanOrEqual(target.chrome)
    expect(target.bottom, label + ' target').toBeLessThanOrEqual(target.height)
    await page.evaluate(() => history.replaceState(null, '', location.pathname))
  }
  await page.evaluate(() => document.documentElement.style.fontSize = '')
  await page.setViewportSize({ width: 1280, height: 800 })

  // Under print emulation the band takes the page's scheme and colour, paints nothing and keeps its padding.
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme, media: 'print' })
    const printed = await band.evaluate(root => {
      const [style, section] = [getComputedStyle(root.querySelector('.masthead')), getComputedStyle(root.querySelector('section'))]
      return { scheme: style.colorScheme === getComputedStyle(root).colorScheme, background: style.backgroundColor, colour: style.color === section.color,
        padding: [style.paddingTop, style.paddingBottom], em: style.fontSize }
    })
    expect(printed, scheme).toEqual({ scheme: true, background: 'rgba(0, 0, 0, 0)', colour: true, padding: ['16px', '16px'], em: '16px' })
  }

  // Forced colours replace the band's colours with the system's, and the text, the link and the indicator stay readable.
  if (browserName !== 'webkit') for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme, media: 'screen', forcedColors: 'active' })
    await focus()
    const forced = await band.evaluate(readMasthead)
    console.log(browserName, 'forced', scheme, forced.background, JSON.stringify([forced.text, forced.link, forced.ring].map(value => Math.round(value * 100) / 100)))
    expect(forced.text, 'forced ' + scheme).toBeGreaterThanOrEqual(4.5)
    expect(forced.link, 'forced ' + scheme).toBeGreaterThanOrEqual(4.5)
    expect(forced.focused && forced.outline !== 'none' && forced.ring >= 3, 'forced ' + scheme + ' ring ' + forced.ring).toBe(true)
  }
})

test('a page that starts with a link keeps its whole focus indicator at the top, in the guide and on a page of its own', async ({ page, browser, browserName }) => {
  test.setTimeout(240_000)
  const near = (a, b) => Math.abs(a - b) <= 0.5
  // In the guide, reached with the keyboard from the masthead's last listing, inside the preview's clipped, rounded top.
  const example = page.locator('.example[data-recipe="first-link"]')
  const region = example.locator(':scope > .preview > .page')
  const preview = await example.locator(':scope > .preview').elementHandle()
  for (const scheme of ['light', 'dark']) for (const [width, root] of [[1280, ''], [320, ''], [320, '200%']]) for (const local of ['', '0.75em', '2em']) for (const dir of ['ltr', 'rtl']) {
    const label = ['guide', scheme, width, root || '100%', local || '1em', dir].join(' ')
    await page.emulateMedia({ colorScheme: scheme })
    await page.setViewportSize({ width, height: 800 })
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    await region.evaluate((element, [local, dir]) => { element.style.fontSize = local; element.dir = dir }, [local, dir])
    await page.locator('.example[data-recipe="masthead"] > .source').last().locator('.copy').focus()
    await page.keyboard.press(next(browserName))
    await expect(region.locator('a')).toBeFocused()
    const found = await region.evaluate(readFirstLink, preview)
    expect(Math.abs(found.top), label + ' top').toBeLessThanOrEqual(0.5)
    expectWholeRing(found, label)
    expectFirstLink(found, label)
    expect(found.dir, label).toBe(dir)
  }
  await region.evaluate(element => { element.removeAttribute('style'); element.removeAttribute('dir') })
  await page.evaluate(() => document.documentElement.style.fontSize = '')

  // On a page of its own with only Alma and the listed CSS, no script and the region at the very top of the window.
  // A default region follows it, and the masthead recipe starts a second page.
  const listing = name => page.locator(`.example[data-recipe="${name}"] > .source code`).allTextContents()
  const [[html, css], [band, bandCss]] = [await listing('first-link'), await listing('masthead')]
  const following = '<div class="page"><p>The next region starts where this one ends.</p></div>'
  const doc = body => '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>Gallery</title><link rel="stylesheet" href="alma.css"><link rel="stylesheet" href="site.css"></head><body>' + body + '</body></html>'
  const site = 'http://alma.test/'
  const files = { '/alma.css': alma, '/site.css': css + '\n' + bandCss, '/': doc(html + following), '/masthead': doc(band + following) }
  const context = await browser.newContext({ javaScriptEnabled: false })
  const standalone = await context.newPage()
  await standalone.route('**/*', route => {
    const body = files[new URL(route.request().url()).pathname]
    return body === undefined ? route.abort() : route.fulfill({ body, contentType: body.startsWith('<!doctype') ? 'text/html' : 'text/css' })
  })
  // Where two regions meet, and how far the second one's first line sits below its own top.
  const seam = () => {
    const [first, second] = document.querySelectorAll('body > .page')
    const style = getComputedStyle(second)
    return { gap: second.getBoundingClientRect().top - first.getBoundingClientRect().bottom, first: second.firstElementChild.getBoundingClientRect().top - second.getBoundingClientRect().top,
      padding: [style.paddingTop, style.paddingBottom], top: first.getBoundingClientRect().top, scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth }
  }
  const sizes = [['10px', ''], ['10px', '2em'], ['16px', '0.75em'], ['16px', ''], ['16px', '1.25em'], ['16px', '2em'], ['32px', '0.75em'], ['32px', ''], ['32px', '1.25em']]
  for (const scheme of ['light', 'dark']) for (const width of [320, 1280]) {
    await standalone.emulateMedia({ colorScheme: scheme })
    await standalone.setViewportSize({ width, height: 800 })
    // One load for each scheme and width. Shift+Tab takes focus back out of the page and Tab returns it to the link.
    await standalone.goto(site)
    for (const [root, local] of sizes) for (const [lang, dir, translation] of galleries) {
      const label = ['page', scheme, width, root, local || '1em', dir, lang].join(' ')
      await standalone.evaluate(([root, local, lang, dir, translation]) => {
        document.documentElement.style.fontSize = root
        const region = document.querySelector('.site-page')
        const [link, heading] = [region.querySelector('a'), region.querySelector('h4')]
        region.dataset.original ??= JSON.stringify({ link: link.textContent, heading: heading.textContent })
        const text = translation ?? JSON.parse(region.dataset.original)
        Object.assign(region, { lang, dir }).style.fontSize = local
        Object.assign(link, { textContent: text.link })
        Object.assign(heading, { textContent: text.heading })
      }, [root, local, lang, dir, translation])
      if (await standalone.evaluate(() => document.activeElement !== document.body)) await standalone.keyboard.press('Shift+' + next(browserName))
      await expect(standalone.locator('.site-page a')).not.toBeFocused()
      await standalone.keyboard.press(next(browserName))
      const link = standalone.locator('.site-page a')
      await expect(link).toBeFocused()
      const found = await standalone.locator('.site-page').evaluate(readFirstLink, await standalone.evaluateHandle(() => document.documentElement))
      expectWholeRing(found, label)
      expectFirstLink(found, label)
      expect(await standalone.evaluate(() => scrollY), label).toBe(0)
      // The default region after it adds nothing between them or above its own first line.
      const meeting = await standalone.evaluate(seam)
      expect(near(meeting.gap, 0) && near(meeting.first, 0) && meeting.top === 0 && meeting.scroll === 0, label + ' ' + JSON.stringify(meeting)).toBe(true)
      expect(meeting.padding, label).toEqual(['0px', '0px'])
    }
    // A masthead brings its own padding, so its region stays flush and the band meets the top of the window.
    await standalone.goto(site + 'masthead')
    for (const root of ['10px', '16px', '32px']) {
      await standalone.evaluate(root => document.documentElement.style.fontSize = root, root)
      const top = await standalone.evaluate(() => [document.querySelector('.page').getBoundingClientRect().top, document.querySelector('.masthead').getBoundingClientRect().top, getComputedStyle(document.querySelector('.page')).paddingTop])
      expect(top, scheme + ' ' + width + ' masthead ' + root).toEqual([0, 0, '0px'])
      const meeting = await standalone.evaluate(seam)
      expect(near(meeting.gap, 0) && near(meeting.first, 0), scheme + ' ' + width + ' masthead ' + root + ' ' + JSON.stringify(meeting)).toBe(true)
    }
  }
  await context.close()
})

test('a picture at both edges fills its region, stops growing taller and crops instead of squashing', async ({ page, browser }) => {
  test.setTimeout(120_000)
  // The copied recipe, then the Page chapter's first figure in a default region, on a page with only Alma, the listed CSS and no script.
  const [html, css] = await page.locator('.example[data-recipe="panorama"] > .source code').allTextContents()
  const plain = await page.locator('#page .example:not([data-recipe]) figure').evaluate(figure => figure.outerHTML)
  const site = 'http://alma.test/'
  const files = { '/alma.css': alma, '/site.css': css, '/': '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>River</title><link rel="stylesheet" href="alma.css"><link rel="stylesheet" href="site.css"></head><body>' + html + '<div class="page">' + plain + '</div></body></html>' }
  const context = await browser.newContext({ javaScriptEnabled: false })
  const standalone = await context.newPage()
  await standalone.route('**/*', route => {
    const body = files[new URL(route.request().url()).pathname]
    return body === undefined ? route.abort() : route.fulfill({ body, contentType: body.startsWith('<!doctype') ? 'text/html' : 'text/css' })
  })
  await standalone.goto(site)
  const [recipe, original] = [standalone.locator('.page').first(), standalone.locator('.page').last()]
  const attributes = region => region.locator('img').evaluate(img => ['alt', 'width', 'height'].map(name => img.getAttribute(name)))
  const river = await attributes(original)
  expect(river).toEqual([expect.stringMatching(/\S/), '1600', '400'])
  expect(await attributes(recipe)).toEqual(river)
  const near = (a, b) => Math.abs(a - b) <= 0.5
  const size = locator => locator.evaluate(img => { const b = img.getBoundingClientRect(); return { w: b.width, h: b.height } })

  // Below 768px the picture is shorter than 12rem and shows whole, as a default picture would. From there it stops at 12rem,
  // and past its own 1600px it still fills the width where the default stops. The cap follows the root's text.
  const heights = { '': { 320: 80, 768: 192, 960: 192, 3440: 192 }, '200%': { 320: 80, 768: 192, 960: 240, 3440: 384 } }
  for (const scheme of ['light', 'dark']) for (const [root, expected] of Object.entries(heights)) for (const [width, height] of Object.entries(expected)) {
    const label = [scheme, width, root || '100%'].join(' ')
    await standalone.emulateMedia({ colorScheme: scheme })
    await standalone.setViewportSize({ width: Number(width), height: 900 })
    await standalone.evaluate(root => document.documentElement.style.fontSize = root, root)
    expectPanorama(await recipe.evaluate(readPanorama), label)
    expect(await size(recipe.locator('img')), label).toEqual({ w: Number(width), h: height })
    // The default figure is unchanged: its picture stops at its own width and keeps its proportions.
    const picture = await size(original.locator('img'))
    expect(near(picture.w, Math.min(1600, width)) && near(picture.h, picture.w / 4), label + ' default ' + JSON.stringify(picture)).toBe(true)
    expect(await standalone.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), label).toBe(0)
  }
  await standalone.evaluate(() => document.documentElement.style.fontSize = '')

  // At 1440px the default 72rem limit masks changes to the inset. Use a narrower region for the inset checks.
  for (const [width, setting, edge] of [
    [960, '--alma-page-inset: 0px', 0], [960, '--alma-page-inset: 2rem', 32],
    [1440, '--alma-page-limit: 40rem', 400], [1440, '--alma-page-limit: 100%', 24]
  ]) {
    await standalone.setViewportSize({ width, height: 900 })
    await recipe.evaluate((region, setting) => region.style.cssText = setting, setting)
    const found = await recipe.evaluate(readPanorama)
    expectPanorama(found, setting)
    expect([found.caption.start, found.caption.end], setting).toEqual([edge, edge])
  }
  await recipe.evaluate(region => {
    region.removeAttribute('style')
    region.querySelector('figcaption').textContent = 'A fotografia chega às duas margens e deixa de crescer em altura, por isso as janelas mais largas cortam o céu e a água. Fotografiadorioaoamanhecerjuntoaocaisdosodré'
  })
  for (const [width, root] of [[320, '200%'], [3440, '']]) {
    await standalone.setViewportSize({ width, height: 900 })
    await standalone.evaluate(root => document.documentElement.style.fontSize = root, root)
    const found = await recipe.evaluate(readPanorama)
    expectPanorama(found, 'long ' + width)
    expect(found.caption.h, 'long ' + width).toBeGreaterThan(2 * found.rem)
  }
  await standalone.evaluate(() => document.documentElement.style.fontSize = '')

  // The river's line is 60% down at both edges and the middle, 47.5% and 72.5% down at the quarter marks.
  // Cover keeps the proportions and positions the 4:1 picture 60% of the way down
  // its overflow, so the line sits at f * W / 4 - 0.6 * (W / 4 - h), or nowhere in that column. Without cover, a photograph would be
  // squashed and this drawing would keep its proportions in the middle. Centred, the line would leave the crop at 5120px.
  for (const width of [3440, 5120]) {
    await standalone.setViewportSize({ width, height: 900 })
    const img = recipe.locator('img')
    const { w, h } = await size(img)
    const shot = (await img.screenshot()).toString('base64')
    const water = await page.evaluate(async shot => {
      const picture = new Image()
      picture.src = 'data:image/png;base64,' + shot
      await picture.decode()
      const ink = Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height }).getContext('2d', { willReadFrequently: true })
      ink.drawImage(picture, 0, 0)
      // The sky is light orange and the water dark teal, so the red channel tells them apart.
      return [0, picture.width / 4, picture.width / 2, 3 * picture.width / 4, picture.width - 1].map(x => {
        const column = ink.getImageData(x, 0, 1, picture.height).data
        let y = 0
        while (y < picture.height && column[y * 4] > 155) y++
        return y
      })
    }, shot)
    const full = w / 4
    const expected = [0.6, 0.475, 0.6, 0.725, 0.6].map(f => Math.min(h, Math.max(0, f * full - 0.6 * (full - h))))
    for (const [i, row] of water.entries()) expect(Math.abs(row - expected[i]), width + ' column ' + i + ' ' + JSON.stringify(water) + ' ' + JSON.stringify(expected)).toBeLessThanOrEqual(2)
    // At the edges and halfway across, the line is in view at 60% of the cropped height.
    for (const i of [0, 2, 4]) expect(Math.abs(water[i] - 0.6 * h), String(width)).toBeLessThanOrEqual(2)
  }
  await context.close()
})

test('copied HTML and author CSS work the same on a page that links only Alma', async ({ page, browser, browserName }) => {
  test.setTimeout(180_000)
  // Copy each recipe's two listings with the keyboard, as an author would.
  await recordCopies(page)
  const copied = {}
  for (const name of recipes) {
    for (const source of await page.locator(`.example[data-recipe="${name}"] > .source`).all()) {
      await source.locator('.copy').focus()
      await page.keyboard.press('Enter')
      await expect(source.getByRole('status')).toHaveText('Copied')
    }
    const [html, css] = await page.evaluate(() => window.copies.splice(0))
    copied[name] = { html, css }
  }
  // The author's own site: Alma's stylesheet, a stylesheet with the copied rules and a page with the copied markup.
  const site = 'http://alma.test/'
  const files = {
    '/alma.css': alma,
    '/site.css': recipes.map(name => copied[name].css).join('\n'),
    '/': '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>Weekend</title><link rel="stylesheet" href="alma.css"><link rel="stylesheet" href="site.css"></head><body class="page">' +
      recipes.map(name => '<div>' + copied[name].html + '</div>').join('\n') + '</body></html>',
  }
  const context = await browser.newContext({ javaScriptEnabled: false })
  const standalone = await context.newPage()
  const requests = []
  standalone.on('request', request => requests.push(request.url()))
  await standalone.route('**/*', route => {
    const body = files[new URL(route.request().url()).pathname]
    return body === undefined ? route.abort() : route.fulfill({ body, contentType: body.startsWith('<!doctype') ? 'text/html' : 'text/css' })
  })
  await standalone.goto(site)
  expect(requests.sort()).toEqual([site, site + 'alma.css', site + 'site.css'])
  expect(await standalone.evaluate(() => [...document.styleSheets].map(sheet => sheet.href.split('/').pop()))).toEqual(['alma.css', 'site.css'])
  const frames = standalone.locator('body > div')

  // The same widths as the guide's previews: one column enlarged, pairs and quarters, in both schemes.
  for (const scheme of ['light', 'dark']) for (const [width, root] of [[320, '200%'], [390, ''], [600, ''], [1024, ''], [1280, ''], [1700, '125%']]) {
    const label = scheme + ' ' + width + ' ' + (root || '100%')
    for (const view of [page, standalone]) {
      await view.emulateMedia({ colorScheme: scheme })
      await view.setViewportSize({ width, height: 900 })
      await view.evaluate(root => document.documentElement.style.fontSize = root, root)
    }
    for (const [i, name] of recipes.entries()) {
      const preview = page.locator(`.example[data-recipe="${name}"] > .preview`)
      const room = await preview.evaluate(preview => {
        const style = getComputedStyle(preview)
        return preview.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      })
      await frames.nth(i).evaluate((frame, room) => frame.style.width = room + 'px', room)
      const [live, copy] = [preview.locator(':scope > ' + roots[name]), frames.nth(i).locator(':scope > ' + roots[name])]
      const [before, after] = [await live.evaluate(shape), await copy.evaluate(shape)]
      expect(after.length, label + ' ' + name).toBe(before.length)
      const moved = after.filter((box, j) => box.tag !== before[j].tag || box.paint !== before[j].paint ||
        ['x', 'y', 'w', 'h'].some(key => Math.abs(box[key] - before[j][key]) > 0.5) ||
        box.tracks.length !== before[j].tracks.length || box.tracks.some((track, k) => Math.abs(track - before[j].tracks[k]) > 0.5))
      expect(moved.map(box => ({ after: box, before: before[after.indexOf(box)] })), label + ' ' + name).toEqual([])
      expectRecipe[name](await copy.evaluate(readRecipe[name]), label + ' ' + name)
    }
  }
  for (const view of [page, standalone]) await view.evaluate(() => document.documentElement.style.fontSize = '')

  // Each threshold is the room its tracks need: two 12rem visits and a gap, then four and three gaps.
  await standalone.setViewportSize({ width: 1800, height: 900 })
  const trip = frames.nth(recipes.indexOf('trip'))
  for (const root of ['', '200%']) for (const [width, columns] of [['calc(25.5rem - 1px)', 1], ['25.5rem', 2], ['calc(52.5rem - 1px)', 2], ['52.5rem', 3]]) {
    await standalone.evaluate(root => document.documentElement.style.fontSize = root, root)
    await trip.evaluate((frame, width) => frame.style.width = width, width)
    const found = await trip.locator('.trip').evaluate(read)
    const label = (root || '100%') + ' ' + width
    expect(new Set(found.cards.map(card => Math.round(card.x))).size, label).toBe(columns)
    expectTrip(found, label)
  }
  await standalone.evaluate(() => document.documentElement.style.fontSize = '')

  // Long and translated names wrap inside their visits, and every visit keeps its place.
  await standalone.evaluate(translations => {
    const names = ['Museu Nacional de Arte Antiga, com visita guiada às Janelas Verdes', 'Almoço junto à Basílica da Estrela',
      'Mercado da Ribeira e o seu mercado gastronómico', 'Oficina de azulejos tradicionais', 'Cruzeiro ao fim da tarde no Tejo',
      'Pastelariadebelémcomcafédamanhãedepoisamuralhadocastelo']
    document.querySelectorAll('.card').forEach((card, i) => card.lastChild.textContent = ' ' + names[i % names.length])
    // The masthead and its section in Portuguese: long plain text with an unbroken word, and a long link.
    const band = document.querySelector('.masthead')
    band.querySelector('h4').textContent = 'Transportes fluviais do Tejo, da Margem Sul e do estuário Bilhetesválidosemtodasascarreirasdoestuário'
    band.querySelector('a').textContent = 'Partidas ao fim da tarde e à noite entre o Cais do Sodré e Cacilhas'
    const section = band.nextElementSibling
    section.querySelector('h4').textContent = 'Do Cais do Sodré a Cacilhas, com ligação aos autocarros da Margem Sul'
    section.querySelector('p').textContent = 'Horário de exemplo, apenas para ilustrar a composição: 19:05, 19:25 e 19:45.'
    // The river's caption in Portuguese, with an unbroken word.
    document.querySelector('.panorama + figcaption').textContent = 'A fotografia chega às duas margens e deixa de crescer em altura Fotografiadorioaoamanhecerjuntoaocaisdosodré'
    // The gallery in Portuguese, with a link long enough to wrap.
    const gallery = document.querySelector('.site-page')
    gallery.querySelector('a').textContent = translations.link
    gallery.querySelector('h4').textContent = translations.heading
  }, gallery)
  for (const [width, frame, root] of [[320, '', '200%'], [1800, '30rem', ''], [1800, '840px', ''], [1800, '1100px', '']]) {
    await standalone.setViewportSize({ width, height: 900 })
    await standalone.evaluate(root => document.documentElement.style.fontSize = root, root)
    for (const [i, name] of recipes.entries()) {
      await frames.nth(i).evaluate((element, frame) => element.style.width = frame, frame)
      expectRecipe[name](await frames.nth(i).locator(':scope > ' + roots[name]).evaluate(readRecipe[name]), 'long ' + width + ' ' + frame + ' ' + name)
    }
  }

  // Filtering: the marker belongs on the first departure shown. Hidden, the break goes with it until the marker moves.
  await standalone.evaluate(() => document.documentElement.style.fontSize = '')
  const departures = frames.nth(recipes.indexOf('new-row'))
  await departures.evaluate(frame => frame.style.width = '844px')
  const marked = departures.locator('.starts-row')
  await marked.evaluate(card => card.hidden = true)
  const hidden = await departures.locator('.grid').evaluate(read)
  expect(hidden.cards.filter(card => card.day === 'Sat').some(card => Math.abs(card.y - hidden.cards[0].y) <= 0.5)).toBe(true)
  await marked.evaluate(card => { card.classList.remove('starts-row'); card.nextElementSibling.classList.add('starts-row') })
  expectNewRow(await departures.locator('.grid').evaluate(read), 'filtered')

  // Filtering the results. One result starts where the first of a full grid starts and is as wide, whether its
  // neighbours are shown, hidden or removed, in both directions, with the root's and the grid's own settings.
  const results = frames.nth(recipes.indexOf('results'))
  const list = results.locator('.results')
  // The card keeps its long Portuguese text from above. Two tag lists inside it are ordinary grids, one with the
  // default minimum and one with a minimum small enough that empty tracks would show if it took the recipe's tracks.
  const single = await list.evaluate(grid => {
    for (const min of ['', '4rem']) {
      const tags = document.createElement('div')
      tags.className = 'grid'
      tags.style.setProperty('--alma-column-min', min)
      tags.innerHTML = '<span>Ferry</span>'
      grid.firstElementChild.append(tags)
    }
    return grid.innerHTML
  })
  const states = {
    // Enough destinations to fill the first row at any width measured.
    full: grid => { const card = grid.firstElementChild; for (let i = 0; i < 31; i++) grid.append(card.cloneNode(true)) },
    // All hidden but one in the middle, so the first result shown is not the first child.
    hidden: grid => [...grid.children].forEach((card, i) => card.hidden = i !== 5),
    removed: grid => [...grid.children].forEach((card, i) => i !== 5 && card.remove()),
  }
  const settings = [
    // Settings on the root do not reach the grid. Only its text size does.
    ['default', '', '', 14, 1.5],
    ['root', 'font-size: 20px; --alma-column-min: 30rem; --alma-gap: 0', '', 14, 1.5],
    ['local', '', '--alma-column-min: 10rem; --alma-gap: 0.5rem', 10, 0.5],
    ['enlarged', 'font-size: 32px', '--alma-column-min: 10rem; --alma-gap: 0.5rem', 10, 0.5],
  ]
  // Grid fits one track up to 471px, two from 472px and three from 720px at the default settings.
  const tracks = { 160: 1, 320: 1, 471: 1, 472: 2, 719: 2, 720: 3, 1392: 5, 3392: 13 }
  for (const [width, count] of Object.entries(tracks)) {
    await standalone.setViewportSize({ width: Math.max(1440, Number(width) + 48), height: 900 })
    await results.evaluate((frame, width) => frame.style.width = width + 'px', width)
    for (const [name, root, local, min, gap] of settings) for (const dir of ['ltr', 'rtl']) {
      const label = 'results ' + width + ' ' + name + ' ' + dir
      await standalone.evaluate(root => document.documentElement.style.cssText = root, root)
      await results.evaluate((frame, dir) => frame.dir = dir, dir)
      await list.evaluate((grid, [html, local]) => { grid.innerHTML = html; grid.style.cssText = local }, [single, local])
      const found = { single: await list.evaluate(readResults) }
      for (const [state, change] of Object.entries(states)) {
        await list.evaluate(change)
        found[state] = await list.evaluate(readResults)
      }
      const { rem } = found.single
      expect([found.single.min, found.single.gap], label).toEqual([min * rem, gap * rem])
      if (name === 'default') expect(found.single.fit, label).toBe(count)
      // The first row of the full grid is occupied, so it is the reference.
      expect(found.full.cards.filter(card => Math.abs(card.y - found.full.cards[0].y) <= 0.5), label).toHaveLength(found.full.fit)
      for (const state of ['single', 'full', 'hidden', 'removed']) {
        expect(found[state].cards, label + ' ' + state).toHaveLength(state === 'full' ? 32 : 1)
        expectResults(found[state], label + ' ' + state)
        for (const key of ['start', 'w']) expect(Math.abs(found[state].cards[0][key] - found.full.cards[0][key]), label + ' ' + state + ' ' + key).toBeLessThanOrEqual(0.1)
      }
    }
  }
  await context.close()
})

// Where each part of every listing sits, relative to its source, and what of the status and the label shows.
const listings = () => [...document.querySelectorAll('.source')].map(source => {
  const frame = source.getBoundingClientRect()
  const at = element => { const box = element.getBoundingClientRect(); return { x: box.left - frame.left, y: box.top - frame.top, w: box.width, h: box.height } }
  const [head, label, button, status] = ['.source-head', '.kicker', '.copy', '[role=status]'].map(selector => source.querySelector(selector))
  return { name: source.closest('.chapter').id + ' ' + label.textContent, head: at(head), button: at(button), icon: at(button.querySelector('svg')), code: at(source.querySelector('pre')),
    label: { ...at(label), shown: getComputedStyle(label).opacity !== '0' && getComputedStyle(label).visibility !== 'hidden' },
    status: { ...at(status), text: status.textContent, clipped: status.scrollWidth > status.clientWidth, inButton: button.contains(status) } }
})

test('copy feedback leaves every listing’s button, icon, header and code where they were', async ({ page }) => {
  // Advance the two-second feedback timer without making every browser wait at every width.
  await page.clock.install()
  await recordCopies(page)
  await page.evaluate(() => { for (const details of document.querySelectorAll('.chapter details')) details.open = true })
  for (const [width, root] of [[320, '200%'], [320, ''], [375, '200%'], [1280, ''], [1280, '200%']]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    const label = width + ' ' + (root || '100%')
    const idle = await page.evaluate(listings)
    expect(idle.some(listing => listing.name.endsWith('Author CSS')), label).toBe(true)
    // Every message at once in every listing, then cleared.
    const states = await page.evaluate(`(() => { const listings = ${listings}; return ['Copied', 'Copy selection', ''].map(message => {
      for (const status of document.querySelectorAll('.source [role=status]')) status.textContent = message
      return listings()
    }) })()`)
    const hit = (a, b) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5
    const moved = (a, b) => ['x', 'y', 'w', 'h'].some(key => Math.abs(a[key] - b[key]) > 0.5)
    for (const [s, state] of states.entries()) for (const [i, listing] of state.entries()) {
      const name = label + ' ' + listing.name + ' ' + ['Copied', 'Copy selection', 'cleared'][s]
      for (const part of ['head', 'button', 'icon', 'code']) expect(moved(listing[part], idle[i][part]), name + ' ' + part).toBe(false)
      expect(listing.status.inButton, name).toBe(false)
      if (!listing.status.text) continue
      expect(listing.status.clipped, name).toBe(false)
      // The status stays inside the header, off the button, and replaces the label wherever they would meet.
      expect(hit(listing.status, listing.button), name).toBe(false)
      expect(listing.label.shown && hit(listing.status, listing.label), name).toBe(false)
      expect(listing.status.x >= -0.5 && listing.status.y >= listing.head.y - 0.5 && listing.status.y + listing.status.h <= listing.head.y + listing.head.h + 0.5, name).toBe(true)
    }
    // The label is back once the status clears.
    expect(states[2].every(listing => listing.label.shown), label).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), label).toBe(0)

    // A real activation of the author CSS button changes nothing either, while it reports and after it clears.
    const source = page.locator('.example[data-recipe="trip"] > .source').last()
    await source.locator('.copy').focus()
    await page.keyboard.press('Enter')
    await expect(source.getByRole('status')).toHaveText('Copied')
    const copied = await page.evaluate(listings)
    const index = await page.evaluate(() => [...document.querySelectorAll('.source')].indexOf(document.querySelector('[data-recipe="trip"] > .source:last-of-type')))
    for (const part of ['head', 'button', 'icon', 'code']) expect(moved(copied[index][part], idle[index][part]), label + ' activation ' + part).toBe(false)
    await page.clock.fastForward(2000)
    await expect(source.getByRole('status')).toHaveText('')
    await expect(source.locator('.copy')).toBeFocused()
  }
})

test('without clipboard access a listing selects its own code and says so', async ({ page }) => {
  for (const copies of [false, true]) {
    // The clipboard refuses, and the older command reports whether it copied. Neither touches the system clipboard.
    await page.evaluate(copies => {
      window.attempts = { clipboard: 0, command: 0 }
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { window.attempts.clipboard++; throw new DOMException('Denied', 'NotAllowedError') } } })
      document.execCommand = () => { window.attempts.command++; return copies }
    }, copies)
    for (const source of [page.locator('#buttons .source').first(), page.locator('.example[data-recipe="trip"] > .source').last()]) {
      await source.locator('.copy').focus()
      await page.keyboard.press(copies ? 'Space' : 'Enter')
      await expect(source.getByRole('status')).toHaveText(copies ? 'Copied' : 'Copy selection')
      const found = await source.evaluate(source => ({ selected: getSelection().toString(), code: source.querySelector('code').textContent, attempts: window.attempts }))
      await expect(source.locator('.copy')).toBeFocused()
      expect(found.selected).toBe(found.code)
      expect(found.selected.length).toBeGreaterThan(0)
      await page.evaluate(() => window.attempts = { clipboard: 0, command: 0 })
      expect(found.attempts).toEqual({ clipboard: 1, command: 1 })
    }
  }
})

test('the Bulma comparison keeps its original examples and leaves the recipes out', async ({ browser }) => {
  const bare = await browser.newPage({ javaScriptEnabled: false })
  await bare.goto(guide)
  const count = await bare.evaluate(() => ({ all: document.querySelectorAll('#columns .preview').length, recipes: document.querySelectorAll('#columns [data-recipe] > .preview').length }))
  const found = await bare.evaluate(comparisonExamples)
  expect(found.cards[0]).toContain('<h4>Lisbon</h4>')
  expect(found.cards[0]).toContain('<h4>Porto</h4>')
  expect(found.cards.join('')).not.toContain('<h3')
  expect(count.recipes).toBe(recipes.filter(name => chapters[name] === 'columns').length)
  // The four rows of the original chapter, starting with a quarter beside three quarters.
  expect(found.columns).toHaveLength(4)
  expect(count.all - count.recipes).toBe(4)
  expect(found.columns[0]).toContain('is-three-quarters')
  expect(found.columns.join('')).not.toMatch(/starts-row|trip/)
  await bare.close()
})
