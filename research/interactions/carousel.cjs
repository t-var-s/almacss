// Usage and pinning: research/interactions/carousel.md#repeat-the-study
const { execFileSync } = require('node:child_process')
const { mkdtempSync, realpathSync, writeFileSync, existsSync, mkdirSync } = require('node:fs')
const { join, dirname, basename, resolve, relative, isAbsolute, sep } = require('node:path')
const { tmpdir } = require('node:os')
const { chromium, firefox, webkit } = require('playwright')

const REV = '2b21f87'
const projectRoot = resolve(__dirname, '../..')
const showAtRevision = file => execFileSync('git', ['show', `${REV}:${file}`], { cwd: projectRoot, encoding: 'utf8' })
const pinnedGuide = showAtRevision('styleguide.html')
const pinnedStylesheet = showAtRevision('alma.css')
const onMac = process.platform === 'darwin'
const selectedEngines = (process.env.CAROUSEL_ENGINES || 'chromium,firefox,webkit').split(',')
const selectedParts = (process.env.CAROUSEL_PARTS || 'study,revision').split(',')

function newOutputDirectory(requested) {
  const refuse = reason => { console.error(`${reason} Pass a new directory outside the repository, for example "$run_tmp/carousel".`); process.exit(2) }
  if (!requested) refuse('No output directory.')
  const absolute = resolve(requested)
  let parent
  try { parent = realpathSync(dirname(absolute)) } catch { refuse('The parent directory does not exist.') }
  const candidate = join(parent, basename(absolute))
  const fromRoot = relative(realpathSync(projectRoot), candidate)
  const outside = fromRoot === '..' || fromRoot.startsWith('..' + sep) || isAbsolute(fromRoot)
  if (!outside) refuse('The directory is inside the repository.')
  if (existsSync(candidate)) refuse('The directory already exists.')
  return candidate
}
const outputDirectory = newOutputDirectory(process.argv[2])
mkdirSync(outputDirectory)

const TEXT = {
  en: { label: 'Day trips', index: 'Jump to', cards: [['Lisbon', 'Take the ferry across the Tagus.'], ['Porto', 'Follow the river to the sea.'],
    ['Funchal', 'Ride the cable car up to Monte and walk through the gardens.'], ['Évora', 'Explore the lanes around the Roman temple.'],
    ['Faro', 'Walk along the lagoon.'], ['Coimbra', 'Climb to the old university library.']] },
  pt: { lang: 'pt', label: 'Passeios de um dia', index: 'Ir para', cards: [['Lisboa', 'Atravesse o Tejo de barco até Cacilhas.'], ['Porto', 'Siga o rio até ao mar.'],
    ['Funchal', 'Suba de teleférico ao Monte e passeie pelos jardins.'], ['Évora', 'Explore as ruelas à volta do templo romano.'],
    ['Faro', 'Caminhe ao longo da ria.'], ['Coimbra', 'Suba à antiga biblioteca da universidade.']] },
  de: { lang: 'de', label: 'Tagesausflüge', index: 'Springe zu', cards: [['Lissabon', 'Mit der Fähre über den Tejo zum Fahrradabstellplatz.'],
    ['Porto', 'Dem Fluss bis zum Meer folgen.'], ['Funchal', 'Mit der Seilbahn hinauf nach Monte und durch die Gärten.'],
    ['Évora', 'Durch die Gassen um den römischen Tempel.'], ['Faro', 'Entlang der Lagune spazieren.'],
    ['Sehenswürdigkeitenbesichtigung', 'Zur Universitätsbibliothek hinaufsteigen.']] },
  ar: { lang: 'ar', dir: 'rtl', label: 'رحلات يومية', index: 'انتقل إلى', cards: [['لشبونة', 'اعبر نهر تاجه بالعبّارة.'], ['بورتو', 'اتبع النهر حتى البحر.'],
    ['فونشال', 'اركب التلفريك إلى مونتي وتجوّل في الحدائق.'], ['إيفورا', 'استكشف الأزقة حول المعبد الروماني.'],
    ['فارو', 'تمشَّ على طول البحيرة.'], ['كويمبرا', 'اصعد إلى مكتبة الجامعة القديمة.']] },
}
const HINTS = { en: n => `${n} day trips, one at a time. Scroll the list sideways, or focus it and use the arrow keys.`,
  de: n => `${n} Tagesausflüge, einer nach dem anderen. Die Liste seitwärts scrollen oder sie fokussieren und die Pfeiltasten verwenden.`,
  pt: n => `${n} passeios de um dia, um de cada vez. Deslize a lista para o lado, ou foque-a e use as setas.`,
  ar: n => `${n} رحلات يومية، واحدة في كل مرة. مرّر القائمة أفقيًا، أو انتقل إليها واستخدم مفاتيح الأسهم.` }
const COLOURS = ['#ffdbbd', '#dad3ff', '#c9efda', '#ffe6a3', '#c5e5ff', '#f6d0e4']
const TALL_TEXT = ['Boats leave every twenty minutes from the river station.', 'Bicycles travel on the lower deck.',
  'Buy a return ticket before boarding.', 'The crossing takes about ten minutes.', 'Cafés line the promenade on the far side.',
  'The last boat back leaves shortly after midnight.', 'Children under four travel free.', 'Tickets are valid for one hour after purchase.']
const SLUGS = ['lisbon', 'porto', 'funchal', 'evora', 'faro', 'coimbra']

// Markup variants: carousel.md#what-was-compared
function trips({ layout = 'scroll', links = true, index = false, tabindex = true, count = 6, lang = 'en', tall = false, prefix = 'a', idPrefix = prefix } = {}) {
  const text = TEXT[lang]
  const langAttributes = (text.lang ? ` lang="${text.lang}"` : '') + (text.dir ? ` dir="${text.dir}"` : '')
  const cards = text.cards.slice(0, count).map(([title, line], i) => {
    const heading = links ? `<h4><a id="${prefix}-link-${SLUGS[i]}" href="${SLUGS[i]}.html">${title}</a></h4>` : `<h4>${title}</h4>`
    const extra = tall && i === 0 ? TALL_TEXT.map(s => `<p>${s}</p>`).join('') : ''
    return `<article class="card card-content" id="${idPrefix}-${SLUGS[i]}" style="--alma-color: ${COLOURS[i]}">${heading}<p>${line}</p>${extra}</article>`
  }).join('\n    ')
  const indexLinks = index ? `<p data-copy="${prefix}"${langAttributes}>${text.index} ${text.cards.slice(0, count).map(([title], i) =>
    `<a id="${prefix}-to-${SLUGS[i]}" href="#${idPrefix}-${SLUGS[i]}">${title}</a>`).join(', ')}.</p>\n  ` : ''
  const hint = layout === 'single' ? `<p class="trip-hint"${langAttributes}>${HINTS[lang](count)}</p>\n  ` : ''
  const container = layout === 'grid'
    ? `<div class="grid" id="${prefix}-region" data-copy="${prefix}"${langAttributes}>`
    : `<div class="${layout === 'single' ? 'trip-carousel' : 'trips'}" id="${prefix}-region" data-copy="${prefix}" role="region" aria-label="${text.label}"${tabindex ? ' tabindex="0"' : ''}${langAttributes}>`
  return `${indexLinks}${hint}${container}\n    ${cards}\n  </div>`
}

// Author CSS: carousel.md#what-was-compared
const SCROLL_REGION = `
  .trips { display: grid; grid-auto-flow: column; grid-auto-columns: min(85%, 14rem); gap: var(--alma-space);
    overflow-x: auto; padding: 6px; scroll-padding-inline: 6px }
  .trips > * { margin: 0; scroll-snap-align: start }`
const SNAP = { none: '', proximity: '.trips { scroll-snap-type: x proximity }', mandatory: '.trips { scroll-snap-type: x mandatory }' }
const PEEK = '.trips { grid-auto-columns: min(14rem, 100% - 2 * var(--alma-space)) }'
const SINGLE = `
  .trip-carousel { display: grid; grid-auto-flow: column; grid-auto-columns: 100%; align-items: start; gap: var(--alma-space);
    overflow-x: auto; scroll-snap-type: x mandatory; padding: 6px 6px var(--alma-space); scroll-padding-inline: 6px;
    max-inline-size: 32em; margin-block-end: var(--alma-space) }
  .trip-carousel > * { margin: 0; scroll-snap-align: start }`
const UNCAPPED = '.trip-carousel { max-inline-size: none }'
const STOP = '.trip-carousel > * { scroll-snap-stop: always }'
const compactLength = rules => rules.replace(/\s+/g, ' ').replace(/ ?([{}:;,>()]) ?/g, '$1').trim().length
const authorCSS = snap => SCROLL_REGION + SINGLE + '\n  ' + snap.split('+').map(part => ({ peek: PEEK, uncapped: UNCAPPED, stop: STOP })[part] ?? SNAP[part]).join('\n  ')

const DOUBLED_ROOT = '<style>:root { font-size: 200% }</style>'
const FILLER = '<p>Boats run every day of the year.</p>'.repeat(30)
const FILLER_BEFORE = '<p>Boats run every day of the year.</p>'.repeat(5)
const surround = body => `<p>Plan a trip from <a id="before" href="plan.html">the river station</a>.</p>\n  ${body}\n  <p>See <a id="after" href="timetable.html">the timetable</a> before you travel.</p>`
function inGuide(body, snap, doubled) {
  const chapter = `<section class="chapter" id="study"><h2>Carousel study</h2>
        <div class="example wide"><div class="preview">${surround(body)}</div></div></section>\n      `
  return pinnedGuide.replace('<section class="chapter" id="properties">', chapter + '<section class="chapter" id="properties">')
    .replace('</head>', `<style>${authorCSS(snap)}</style>${doubled ? DOUBLED_ROOT : ''}</head>`)
}
const onCopiedPage = (body, snap, doubled) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Copy</title>
<link rel="stylesheet" href="alma.css"><style>${authorCSS(snap)}</style>${doubled ? DOUBLED_ROOT : ''}</head>
<body class="page"><h1>Day trips</h1>${FILLER_BEFORE}\n  ${surround(body)}${FILLER}</body></html>`
const PLACES = { guide: inGuide, copy: onCopiedPage }

const NARROW = { width: 320, height: 640, doubled: true }
const WIDE = { width: 1280, height: 800, doubled: false }
const SIZES = { '320': NARROW, '1280': WIDE, '540': { width: 540, height: 720, doubled: false }, '790': { width: 790, height: 720, doubled: false },
  '1040': { width: 1040, height: 800, doubled: false } }

async function openPage(browser, html, { width, height, touch = false, scheme = 'light', forced = false, motion = 'reduce' }) {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width, height }, hasTouch: touch })
  await context.route('http://alma.test/**', route => {
    const isStylesheet = route.request().url().endsWith('.css')
    route.fulfill({ contentType: isStylesheet ? 'text/css' : 'text/html', body: isStylesheet ? pinnedStylesheet : html })
  })
  const page = await context.newPage()
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: motion, forcedColors: forced ? 'active' : 'none' })
  await page.goto('http://alma.test/page.html')
  return page
}
const build = (place, variant, snap, size) => PLACES[place](trips(variant), snap, SIZES[size].doubled)
const open = (browser, place, variant, snap, size, media = {}) => openPage(browser, build(place, variant, snap, size), { ...SIZES[size], ...media })

// In-page probe: carousel.md#how-focus-and-position-were-measured
const PROBE = `(() => {
  const FOCUS_REACH = 6
  const label = e => !e || e === document.body ? 'body' : e.id || e.localName
  const round = n => Math.round(n * 10) / 10
  const obstructionBottom = element => {
    let bottom = 0
    for (const candidate of document.body.querySelectorAll('*')) {
      if (!['sticky', 'fixed'].includes(getComputedStyle(candidate).position) || candidate.contains(element)) continue
      const b = candidate.getBoundingClientRect()
      if (b.height > 0 && b.top < innerHeight / 3 && b.width > innerWidth / 2) bottom = Math.max(bottom, b.bottom)
    }
    return bottom
  }
  const clipFor = element => {
    const root = document.documentElement
    const clip = { left: 0, top: obstructionBottom(element), right: root.clientWidth, bottom: innerHeight }
    for (let a = element.parentElement; a && a !== document.body && a !== root; a = a.parentElement) {
      const s = getComputedStyle(a)
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue
      const b = a.getBoundingClientRect()
      clip.left = Math.max(clip.left, b.left + a.clientLeft); clip.right = Math.min(clip.right, b.left + a.clientLeft + a.clientWidth)
      clip.top = Math.max(clip.top, b.top + a.clientTop); clip.bottom = Math.min(clip.bottom, b.top + a.clientTop + a.clientHeight)
    }
    return clip
  }
  const ringCut = element => {
    if (!element || element === document.body) return null
    const b = element.getBoundingClientRect(), clip = clipFor(element)
    const cut = Math.max(0, clip.left - (b.left - FOCUS_REACH), (b.right + FOCUS_REACH) - clip.right, clip.top - (b.top - FOCUS_REACH), (b.bottom + FOCUS_REACH) - clip.bottom)
    const hidden = b.right <= clip.left || b.left >= clip.right || b.bottom <= clip.top || b.top >= clip.bottom
    return hidden ? 'hidden' : round(cut)
  }
  const cuts = (element, reach) => {
    const b = element.getBoundingClientRect(), clip = clipFor(element)
    const inline = Math.max(0, clip.left - (b.left - reach), (b.right + reach) - clip.right)
    const block = Math.max(0, clip.top - (b.top - reach), (b.bottom + reach) - clip.bottom)
    const shown = Math.max(0, Math.min(b.right, clip.right) - Math.max(b.left, clip.left)) * Math.max(0, Math.min(b.bottom, clip.bottom) - Math.max(b.top, clip.top))
    return { inline: round(inline), block: round(block), shown: Math.round(shown / (b.width * b.height) * 100) / 100,
      tallerThanRoom: b.height + 2 * reach > clip.bottom - clip.top + 0.5, widerThanRoom: b.width + 2 * reach > clip.right - clip.left + 0.5 }
  }
  const focusedCard = () => {
    const a = document.activeElement, card = a && a.closest && a.closest('article')
    if (!card) return null
    const content = [...card.querySelectorAll('*')].some(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible') || card.scrollWidth > card.clientWidth + 1
    return { card: cuts(card, 0), ownSidewaysOverflow: content }
  }
  const regionState = region => ({ scroll: Math.round(Math.abs(region.scrollLeft)), max: region.scrollWidth - region.clientWidth })
  const visibleCards = region => [...region.children].map(card => {
    const c = card.getBoundingClientRect(), b = region.getBoundingClientRect()
    const left = Math.max(c.left, b.left + region.clientLeft), right = Math.min(c.right, b.left + region.clientLeft + region.clientWidth)
    return Math.round(Math.max(0, right - left) / c.width * 100) / 100
  })
  return { label, round, ringCut, clipFor, obstructionBottom, regionState, visibleCards, cuts, focusedCard }
})()`
const probe = (page, body) => page.evaluate(`(() => { const P = ${PROBE}; ${body} })()`)

const step = page => probe(page, `const a = document.activeElement, region = document.getElementById('a-region')
  return [P.label(a), P.regionState(region).scroll, P.ringCut(a), Math.round(scrollY)]`)
const press = (page, key) => page.keyboard.press(key)
const tabKey = engineName => (engineName === 'webkit' && onMac ? 'Alt+Tab' : 'Tab')
async function focusAsKeyboard(page, selector) {
  await page.keyboard.press('Shift')
  await page.focus(selector)
}

// Cases: carousel.md#keyboard-order
async function keyboardWalk(engineName, page, key = tabKey(engineName)) {
  const forward = [], reverse = []
  await focusAsKeyboard(page, '#before')
  for (let i = 0; i < 12; i++) { await press(page, key); await page.waitForTimeout(150); const s = await step(page); forward.push(s); if (s[0] === 'after') break }
  for (let i = 0; i < 12; i++) { await press(page, 'Shift+' + key); await page.waitForTimeout(150); const s = await step(page); reverse.push(s); if (s[0] === 'before') break }
  return { forward, reverse }
}

// Cases: carousel.md#arrow-keys-and-snapping
async function arrows(page, { fromLink = false, rtl = false } = {}) {
  const read = () => probe(page, `return P.regionState(document.getElementById('a-region')).scroll`)
  const forwardKey = rtl ? 'ArrowLeft' : 'ArrowRight', backKey = rtl ? 'ArrowRight' : 'ArrowLeft'
  await focusAsKeyboard(page, fromLink ? '#a-link-lisbon' : '#a-region')
  const max = await probe(page, `return P.regionState(document.getElementById('a-region')).max`)
  const r = { max, forward: [], back: [], atOnce: [] }
  for (let i = 0; i < 4; i++) { await press(page, forwardKey); r.atOnce.push(await read()); await page.waitForTimeout(600); r.forward.push(await read()) }
  if (fromLink) r.focusRing = await probe(page, 'return P.ringCut(document.activeElement)')
  for (let i = 0; i < 4; i++) { await press(page, backKey); await page.waitForTimeout(600); r.back.push(await read()) }
  await press(page, 'End'); await page.waitForTimeout(600); r.end = await read()
  r.endScrollsPage = await page.evaluate('Math.round(scrollY)')
  await press(page, 'Home'); await page.waitForTimeout(600); r.home = await read()
  r.focus = await page.evaluate(`document.activeElement.id || document.activeElement.localName`)
  return r
}

// Cases: carousel.md#fragment-links-and-back
async function fragment(engineName, page, target = 'faro', copy = 'a') {
  const r = {}
  const state = () => probe(page, `const regions = [...document.querySelectorAll('[id$="-region"]')]
    const card = document.querySelectorAll('article[id$="-${target}"]'), b = [...card].map(c => c.getBoundingClientRect())
    return { hash: location.hash, scrollY: Math.round(scrollY), regions: regions.map(x => P.regionState(x).scroll), focus: P.label(document.activeElement),
      cards: [...card].map((c, i) => ({ copy: c.closest('[data-copy]').dataset.copy, top: Math.round(b[i].top), obstruction: Math.round(P.obstructionBottom(c)),
        cut: P.ringCut(c), inlineInRegion: (() => { const region = c.parentElement, rb = region.getBoundingClientRect(); return [Math.round(b[i].left - rb.left - region.clientLeft), Math.round(rb.left + region.clientLeft + region.clientWidth - b[i].right)] })() })) }`)
  r.before = await state()
  await focusAsKeyboard(page, `#${copy}-to-${target}`)
  await press(page, 'Enter'); await page.waitForTimeout(700)
  r.after = await state()
  await press(page, tabKey(engineName)); await page.waitForTimeout(400)
  r.nextTab = await step(page)
  await page.goBack(); await page.waitForTimeout(700)
  r.back = await state()
  return r
}

// Measures: carousel.md#layout-and-reading
const GEOMETRY = `const region = document.getElementById('a-region'), cards = [...region.children], root = document.documentElement
  const rb = region.getBoundingClientRect(), cb = cards.map(c => c.getBoundingClientRect())
  const textLeft = region.parentElement.getBoundingClientRect().left
  const gaps = cb.slice(1).map((c, i) => [cb[i], c]).filter(([p, c]) => Math.abs(p.top - c.top) < 1).map(([p, c]) => P.round(Math.max(c.left - p.right, p.left - c.right)))
  const contentHeights = cards.map(c => [...c.children].reduce((sum, child) => sum + child.getBoundingClientRect().height, 0))
  return { regionWidth: region.clientWidth, scrollRange: region.scrollWidth - region.clientWidth, regionHeight: Math.round(rb.height), viewportHeight: innerHeight,
    cardWidths: [...new Set(cb.map(c => P.round(c.width)))], gaps: [...new Set(gaps)], visible: P.visibleCards(region),
    firstCardInset: P.round(Math.abs((getComputedStyle(region).direction === 'rtl' ? rb.right - cb[0].right : cb[0].left - rb.left))),
    cardFitsWindow: cb.every(c => c.width <= root.clientWidth), roomBelow: P.round(region.nextElementSibling.getBoundingClientRect().top - rb.bottom), sideways: root.scrollWidth - root.clientWidth, documentHeight: root.scrollHeight,
    emptiestCard: P.round(Math.min(...contentHeights.map((h, i) => h / cb[i].height))) }`
const geometry = page => probe(page, GEOMETRY)

async function endOfRange(page) {
  return probe(page, `const region = document.getElementById('a-region'), last = region.lastElementChild
    region.scrollLeft = getComputedStyle(region).direction === 'rtl' ? -region.scrollWidth : region.scrollWidth
    const rb = region.getBoundingClientRect(), lb = last.getBoundingClientRect()
    return { scroll: P.regionState(region).scroll, lastCardEndRoom: P.round(getComputedStyle(region).direction === 'rtl' ? lb.left - rb.left - region.clientLeft : rb.left + region.clientLeft + region.clientWidth - lb.right) }`)
}

async function colours(page) {
  await focusAsKeyboard(page, '#a-region')
  return page.$eval('#a-region', region => {
    const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const rgba = colour => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = colour; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data] }
    const luminance = colour => rgba(colour).slice(0, 3).map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
    const ratio = (x, y) => { const [lighter, darker] = [luminance(x), luminance(y)].sort((m, n) => n - m); return Math.round((lighter + 0.05) / (darker + 0.05) * 100) / 100 }
    let behind = region.parentElement
    while (behind && rgba(getComputedStyle(behind).backgroundColor)[3] === 0) behind = behind.parentElement
    const s = getComputedStyle(region), background = getComputedStyle(behind || document.body).backgroundColor
    const card = getComputedStyle(region.firstElementChild)
    return { focusVisible: region.matches(':focus-visible'), outline: `${s.outlineStyle} ${s.outlineWidth}`, outlineAgainstBehind: ratio(s.outlineColor, background),
      cardOutline: card.outlineStyle === 'none' ? 'none' : `${card.outlineStyle} ${card.outlineWidth}` }
  })
}

async function screenshot(page, name, { scrollToExample = false } = {}) {
  if (scrollToExample) await page.$eval('#a-region', region => region.scrollIntoView({ block: 'center' }))
  await page.screenshot({ path: join(outputDirectory, name + '.png') })
}

const SCROLL_LINKS = { links: true }, SCROLL_TEXT = { links: false }
async function engineCases(engineName, browser) {
  const out = { geometry: {}, keyboard: {}, arrows: {}, fragment: {}, pointer: {}, media: {}, sweep: {} }
  const withPage = async (args, run) => { const page = await open(browser, ...args); try { return await run(page) } finally { await page.context().close() } }

  for (const place of ['guide', 'copy']) {
    for (const size of ['320', '1280']) {
      out.geometry[`${place}-${size}-grid`] = await withPage([place, { layout: 'grid' }, 'none', size], geometry)
      for (const lang of place === 'guide' ? ['en', 'pt', 'de', 'ar'] : ['en']) {
        out.geometry[`${place}-${size}-scroll-${lang}`] = await withPage([place, { lang }, 'proximity', size], async page => {
          const g = await geometry(page)
          if (size === '320' && (lang === 'en' || lang === 'ar')) await screenshot(page, `${engineName}-${place}-${size}-scroll-${lang}`, { scrollToExample: true })
          const name = lang === 'en' ? (await page.locator('#a-region').ariaSnapshot()).split('\n')[0] : undefined
          return { ...g, name, end: await endOfRange(page) }
        })
      }
      out.geometry[`${place}-${size}-scroll-peek`] = await withPage([place, {}, 'proximity+peek', size], async page => {
        const g = await geometry(page)
        if (size === '320' && place === 'guide') await screenshot(page, `${engineName}-guide-320-scroll-peek`, { scrollToExample: true })
        return g
      })
      out.geometry[`${place}-${size}-scroll-one`] = await withPage([place, { count: 1 }, 'proximity', size], geometry)
      out.geometry[`${place}-${size}-scroll-tall`] = await withPage([place, { tall: true }, 'proximity', size], geometry)
      out.geometry[`${place}-${size}-grid-tall`] = await withPage([place, { layout: 'grid', tall: true }, 'none', size], geometry)
    }
  }
  await withPage(['guide', { layout: 'grid' }, 'none', '320'], page => screenshot(page, `${engineName}-guide-320-grid`, { scrollToExample: true }))

  const KEYBOARD = { 'grid-links': [{ layout: 'grid' }, 'none'], 'proximity-links': [SCROLL_LINKS, 'proximity'], 'mandatory-links': [SCROLL_LINKS, 'mandatory'],
    'proximity-text': [SCROLL_TEXT, 'proximity'], 'proximity-links-notabindex': [{ tabindex: false }, 'proximity'], 'proximity-text-notabindex': [{ links: false, tabindex: false }, 'proximity'] }
  for (const place of ['guide', 'copy']) {
    for (const size of ['320', '1280']) {
      for (const [key, [variant, snap]] of Object.entries(KEYBOARD)) {
        if (place === 'copy' && !['grid-links', 'proximity-links', 'proximity-text'].includes(key)) continue
        out.keyboard[`${place}-${size}-${key}`] = await withPage([place, variant, snap, size], async page => {
          const walk = await keyboardWalk(engineName, page)
          if (engineName === 'webkit' && onMac && place === 'guide') walk.plainTab = (await keyboardWalk(engineName, page, 'Tab')).forward
          if (place === 'guide' && size === '320' && key === 'proximity-links') {
            await focusAsKeyboard(page, '#before'); for (let i = 0; i < 4; i++) await press(page, tabKey(engineName))
            await page.waitForTimeout(400); await screenshot(page, `${engineName}-guide-320-third-link`)
          }
          return walk
        })
      }
    }
  }

  for (const snap of ['none', 'proximity', 'mandatory']) {
    for (const [key, variant, options] of [['region', SCROLL_TEXT, {}], ['link', SCROLL_LINKS, { fromLink: true }], ['rtl', { links: false, lang: 'ar' }, { rtl: true }]]) {
      out.arrows[`${snap}-${key}`] = await withPage(['copy', variant, snap, '320'], page => arrows(page, options))
    }
  }
  out.arrows['proximity-region-motion'] = await withPage(['copy', SCROLL_TEXT, 'proximity', '320', { motion: 'no-preference' }], page => arrows(page))

  for (const place of ['guide', 'copy']) {
    for (const size of ['320', '1280']) {
      for (const [key, variant, snap] of [['grid', { layout: 'grid', index: true }, 'none'], ['proximity', { index: true }, 'proximity'],
        ['mandatory', { index: true }, 'mandatory'], ['none', { index: true }, 'none'], ['proximity-text', { index: true, links: false }, 'proximity']]) {
        out.fragment[`${place}-${size}-${key}`] = await withPage([place, variant, snap, size], page => fragment(engineName, page))
      }
    }
  }
  for (const [key, idPrefixB] of [['unique', 'b'], ['duplicate', 'a']]) {
    const body = trips({ index: true }) + '\n  <p>Another list of the same trips.</p>\n  ' + trips({ index: true, prefix: 'b', idPrefix: idPrefixB })
    const page = await openPage(browser, onCopiedPage(body, 'proximity', true), NARROW)
    out.fragment[`copies-${key}`] = await fragment(engineName, page, 'faro', 'b')
    await page.context().close()
  }

  for (const snap of ['none', 'proximity', 'mandatory']) {
    out.pointer[`wheel-${snap}`] = await withPage(['copy', SCROLL_TEXT, snap, '320'], async page => {
      const b = await page.$eval('#a-region', r => { r.scrollIntoView({ block: 'center' }); const x = r.getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2] })
      await page.mouse.move(...b); await page.mouse.wheel(100, 0); await page.waitForTimeout(900)
      return probe(page, `return P.regionState(document.getElementById('a-region')).scroll`)
    })
    if (engineName === 'chromium') {
      out.pointer[`swipe-${snap}`] = await withPage(['copy', SCROLL_TEXT, snap, '320', { touch: true }], async page => {
        const b = await page.$eval('#a-region', r => { r.scrollIntoView({ block: 'center' }); const x = r.getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2] })
        const session = await page.context().newCDPSession(page)
        await session.send('Input.synthesizeScrollGesture', { x: Math.round(b[0]), y: Math.round(b[1]), xDistance: -100, yDistance: 0, gestureSourceType: 'touch', speed: 800 })
        await page.waitForTimeout(900)
        return probe(page, `return { scroll: P.regionState(document.getElementById('a-region')).scroll, scrollY: Math.round(scrollY) }`)
      })
    }
  }
  out.pointer.tapFragment = await withPage(['copy', { index: true }, 'proximity', '320', { touch: true }], async page => {
    await page.tap('#a-to-faro'); await page.waitForTimeout(700)
    return probe(page, `const card = document.getElementById('a-faro'), region = card.parentElement, rb = region.getBoundingClientRect(), b = card.getBoundingClientRect()
      return { hash: location.hash, scroll: P.regionState(region).scroll, focus: P.label(document.activeElement), cardInView: b.left >= rb.left - 0.5 && b.right <= rb.right + 0.5 && b.top >= 0 }`)
  })

  for (const scheme of ['light', 'dark']) {
    out.media[`guide-320-${scheme}`] = await withPage(['guide', SCROLL_LINKS, 'proximity', '320', { scheme }], async page => {
      const c = await colours(page); if (scheme === 'dark') await screenshot(page, `${engineName}-guide-320-dark-focus`); return c
    })
  }
  if (engineName !== 'webkit') {
    out.media['guide-1280-forced'] = await withPage(['guide', SCROLL_LINKS, 'proximity', '1280', { forced: true }], async page => {
      const c = await colours(page); await screenshot(page, `${engineName}-guide-1280-forced`); return c
    })
  }

  for (const [key, sizing, doubled] of [['default', 'proximity', false], ['doubled', 'proximity', true], ['peek-default', 'proximity+peek', false], ['peek-doubled', 'proximity+peek', true]]) {
    const page = await openPage(browser, onCopiedPage(trips(SCROLL_TEXT), sizing, doubled), { width: 320, height: 640 })
    const rows = []
    for (let width = 320; width <= 1600; width += 20) {
      await page.setViewportSize({ width, height: 640 })
      rows.push([width, ...(await probe(page, `const region = document.getElementById('a-region'), v = P.visibleCards(region)
        const partial = v.find(x => x < 0.99), gap = parseFloat(getComputedStyle(region).columnGap), first = region.firstElementChild.getBoundingClientRect().width
        return [region.scrollWidth > region.clientWidth, partial === undefined ? 0 : Math.round(partial * first), v.filter(x => x >= 0.99).length]`))])
    }
    await page.context().close()
    out.sweep[key] = rows
  }
  return out
}

// Settling: carousel.md#a-single-card-per-view
async function settle(page) {
  const started = Date.now()
  let last = null, steady = 0
  for (let i = 0; i < 40 && steady < 2; i++) {
    const now = await page.evaluate(`[Math.round(scrollY), ...[...document.querySelectorAll('[data-copy]')].map(r => Math.round(r.scrollLeft))].join()`)
    steady = now === last ? steady + 1 : 0
    last = now
    await page.waitForTimeout(60)
  }
  return Date.now() - started
}
const REVISION_STEP = `const a = document.activeElement, region = document.getElementById('a-region')
  const ring = a && a !== document.body ? P.cuts(a, 6) : null, card = P.focusedCard()
  return [P.label(a), P.regionState(region).scroll, Math.round(scrollY), ring && ring.inline, ring && ring.block, ring && ring.shown,
    card && card.card.inline, card && card.card.shown, card ? [card.card.tallerThanRoom, card.card.widerThanRoom, card.ownSidewaysOverflow] : null, Math.round(P.obstructionBottom(a))]`
async function settledWalk(engineName, page) {
  const out = { forward: [], reverse: [] }, key = tabKey(engineName)
  await focusAsKeyboard(page, '#before')
  for (const [direction, combo, end] of [['forward', key, 'after'], ['reverse', 'Shift+' + key, 'before']]) {
    for (let i = 0; i < 10; i++) {
      await press(page, combo)
      const ms = await settle(page)
      const s = await probe(page, REVISION_STEP)
      out[direction].push([...s, ms])
      if (s[0] === end) break
    }
  }
  return out
}
const VISIBLE = `const region = document.getElementById('a-region'); return [P.regionState(region).scroll, P.visibleCards(region)]`
async function settledArrows(page, rtl) {
  const forwardKey = rtl ? 'ArrowLeft' : 'ArrowRight', backKey = rtl ? 'ArrowRight' : 'ArrowLeft', out = { forward: [], back: [] }
  await focusAsKeyboard(page, '#a-region')
  for (let i = 0; i < 6; i++) { await press(page, forwardKey); await settle(page); out.forward.push(await probe(page, VISIBLE)) }
  for (let i = 0; i < 6; i++) { await press(page, backKey); await settle(page); out.back.push(await probe(page, VISIBLE)) }
  return out
}
async function settledWheel(page, engineName, distance) {
  const centre = await page.$eval('#a-region', r => { r.scrollIntoView({ block: 'center' }); const x = r.getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2] })
  const out = {}
  await page.mouse.move(...centre); await page.mouse.wheel(distance, 0); await settle(page); await page.waitForTimeout(300); await settle(page)
  out.wheel = await probe(page, VISIBLE)
  if (engineName === 'chromium') {
    await page.$eval('#a-region', r => { r.scrollLeft = 0 }); await settle(page)
    const session = await page.context().newCDPSession(page)
    await session.send('Input.synthesizeScrollGesture', { x: Math.round(centre[0]), y: Math.round(centre[1]), xDistance: -distance, yDistance: 0, gestureSourceType: 'touch', speed: 800 })
    await settle(page); await page.waitForTimeout(300); await settle(page)
    out.swipe = await probe(page, VISIBLE)
  }
  return out
}
const SINGLE_GEOMETRY = `const region = document.getElementById('a-region'), cards = [...region.children], hint = region.previousElementSibling
  const rb = region.getBoundingClientRect(), text = cards[0].querySelector('p'), fontSize = parseFloat(getComputedStyle(text).fontSize)
  return { regionWidth: Math.round(rb.width), regionHeight: Math.round(rb.height), viewportHeight: innerHeight, cardWidth: P.round(cards[0].getBoundingClientRect().width),
    textWidthEm: P.round(text.getBoundingClientRect().width / fontSize), cardHeights: cards.map(c => Math.round(c.getBoundingClientRect().height)),
    visible: P.visibleCards(region), hintGap: hint ? P.round(rb.top - hint.getBoundingClientRect().bottom) : null,
    roomBelow: P.round(region.nextElementSibling.getBoundingClientRect().top - rb.bottom), paddingBelow: getComputedStyle(region).paddingBlockEnd,
    documentHeight: document.documentElement.scrollHeight, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth }`

async function revisionCases(engineName, browser) {
  const out = { walks: {}, arrows: {}, wheel: {}, geometry: {} }
  const withPage = async (args, run) => { const page = await open(browser, ...args); try { return await run(page) } finally { await page.context().close() } }
  const LAYOUTS = { mandatory: [{}, 'mandatory'], single: [{ layout: 'single' }, 'none'] }
  const walkCases = [['guide', '320', 'en'], ['guide', '790', 'en'], ['guide', '1280', 'en'], ['copy', '320', 'en'], ['copy', '540', 'en'], ['copy', '790', 'en'],
    ['copy', '1040', 'en'], ['copy', '1280', 'en'], ['guide', '320', 'de'], ['guide', '320', 'ar'], ['copy', '790', 'de'], ['copy', '790', 'ar']]
  for (const [layout, [variant, snap]] of Object.entries(LAYOUTS)) {
    for (const [place, size, lang] of walkCases) {
      out.walks[`${layout}-${place}-${size}-${lang}`] = await withPage([place, { ...variant, lang }, snap, size], async page => {
        const walk = await settledWalk(engineName, page)
        if (layout === 'single' && lang === 'en' && ['320', '1280'].includes(size)) {
          await focusAsKeyboard(page, '#before'); for (let i = 0; i < 3; i++) await press(page, tabKey(engineName))
          await settle(page); await screenshot(page, `${engineName}-revision-${layout}-${place}-${size}-second-link`)
        }
        return walk
      })
    }
    for (const [size, lang] of [['320', 'en'], ['790', 'en'], ['320', 'ar']]) {
      out.arrows[`${layout}-copy-${size}-${lang}`] = await withPage(['copy', { ...variant, links: false, lang }, snap, size], page => settledArrows(page, lang === 'ar'))
    }
    for (const [size, distance] of [['320', 100], ['320', 600], ['1280', 100], ['1280', 600]]) {
      out.wheel[`${layout}-copy-${size}-${distance}`] = await withPage(['copy', { ...variant, links: false }, snap, size], page => settledWheel(page, engineName, distance))
    }
  }
  for (const [size, distance] of [['320', 600], ['1280', 600], ['1280', 1500]]) {
    out.wheel[`single-stop-copy-${size}-${distance}`] = await withPage(['copy', { layout: 'single', links: false }, 'stop', size], page => settledWheel(page, engineName, distance))
  }
  out.arrows['single-stop-copy-320-en'] = await withPage(['copy', { layout: 'single', links: false }, 'stop', '320'], page => settledArrows(page, false))
  for (const size of ['320', '540', '790', '1040', '1280']) {
    for (const place of ['guide', 'copy']) {
      out.geometry[`single-${place}-${size}`] = await withPage([place, { layout: 'single' }, 'none', size], async page => {
        if (size === '320' && place === 'guide') await screenshot(page, `${engineName}-revision-single-guide-320`, { scrollToExample: true })
        return probe(page, SINGLE_GEOMETRY)
      })
    }
  }
  out.geometry['single-copy-1280-uncapped'] = await withPage(['copy', { layout: 'single' }, 'uncapped', '1280'], page => probe(page, SINGLE_GEOMETRY))
  for (const size of ['320', '1280']) {
    out.geometry[`single-copy-${size}-tall`] = await withPage(['copy', { layout: 'single', tall: true }, 'none', size], async page => {
      if (size === '320') await screenshot(page, `${engineName}-revision-single-copy-320-tall`, { scrollToExample: true })
      return probe(page, SINGLE_GEOMETRY)
    })
    out.geometry[`single-copy-${size}-de`] = await withPage(['copy', { layout: 'single', lang: 'de' }, 'none', size], page => probe(page, SINGLE_GEOMETRY))
  }
  return out
}

// Firefox profile workaround: tests/fixture.cjs
async function withFirefox(run) {
  if (!onMac) return run(await firefox.launch())
  const parent = realpathSync(tmpdir())
  const profile = mkdtempSync(join(parent, 'agent-alma-firefox.'))
  const marker = join(profile, '.agent-task-temp')
  writeFileSync(marker, '')
  try {
    return await run(await firefox.launch({ env: { ...process.env, CFFIXED_USER_HOME: profile } }))
  } finally {
    if (realpathSync(profile) !== profile || dirname(profile) !== parent ||
        !/^agent-alma-firefox\.[a-zA-Z0-9]{6}$/.test(basename(profile)) || !existsSync(marker)) {
      throw new Error('Unrecognised Firefox profile left at ' + profile)
    }
    execFileSync('/usr/bin/trash', ['--stopOnError', profile])
  }
}

;(async () => {
  const result = { rev: REV, parts: selectedParts, bytes: { region: compactLength(SCROLL_REGION), proximity: compactLength(SNAP.proximity), peek: compactLength(PEEK), single: compactLength(SINGLE), stop: compactLength(STOP) } }
  for (const [engineName, browserType] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]]) {
    if (!selectedEngines.includes(engineName)) continue
    const run = async browser => {
      try {
        result[engineName] = { version: browser.version(), ...(selectedParts.includes('study') ? await engineCases(engineName, browser) : {}),
          ...(selectedParts.includes('revision') ? { revision: await revisionCases(engineName, browser) } : {}) }
      } finally { await browser.close() }
    }
    if (engineName === 'firefox') await withFirefox(run)
    else await run(await browserType.launch())
  }
  writeFileSync(join(outputDirectory, 'measurements.json'), JSON.stringify(result, null, 1))
  console.log(join(outputDirectory, 'measurements.json'))
})().catch(e => { console.error(e); process.exit(1) })
