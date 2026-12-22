// Usage, pinning and measures: research/layout/masonry.md#repeat-the-study
const { execFileSync } = require('node:child_process')
const { mkdtempSync, realpathSync, writeFileSync, existsSync, mkdirSync } = require('node:fs')
const { join, dirname, basename, resolve, relative, isAbsolute, sep } = require('node:path')
const { tmpdir } = require('node:os')
const { chromium, firefox, webkit } = require('playwright')

const REV = '2b21f87'
const projectRoot = realpathSync(join(__dirname, '../..'))
const showAtRevision = file => execFileSync('git', ['show', `${REV}:${file}`], { cwd: projectRoot, encoding: 'utf8' })
const pinnedGuide = showAtRevision('styleguide.html')
const pinnedStylesheet = showAtRevision('alma.css')
const onMac = process.platform === 'darwin'
const selectedEngines = (process.env.MASONRY_ENGINES || 'chromium,firefox,webkit').split(',')

function prepareOutputDirectory(requested) {
  if (!requested) throw new Error('Pass a new directory outside the repository: node research/layout/masonry.cjs "$run_tmp/out"')
  const target = resolve(requested)
  if (existsSync(target)) throw new Error('Output directory already exists: ' + target)
  const parent = realpathSync(dirname(target))
  const fromRoot = relative(projectRoot, join(parent, basename(target)))
  const outsideRoot = isAbsolute(fromRoot) || fromRoot === '..' || fromRoot.startsWith('..' + sep)
  if (!outsideRoot) throw new Error('Output directory must be outside the repository')
  mkdirSync(join(target, 'screens'), { recursive: true })
  return target
}
const outputDirectory = prepareOutputDirectory(process.argv[2])

const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
}
const formatDate = (language, iso) => {
  const [year, month, day] = iso.split('-').map(Number)
  return language === 'de' ? `${day}. ${MONTHS.de[month - 1]} ${year}` : `${day} ${MONTHS[language][month - 1]} ${year}`
}
const LONG_URL = 'https://example.org/timetables/route-403/winter-and-summer-2026-lighthouse-and-village-stops'
const NOTE_ILLUSTRATIONS = [[4, 3, '#ffdbbd'], null, [3, 4, '#c9efda'], [16, 9, '#c5e5ff'], null, [1, 1, '#dad3ff'], [3, 5, '#ffe6a3'], null, [4, 3, '#ffdbbd']]
const NOTES = {
  en: { title: 'Notes from the coast path', before: 'Previous section', after: 'Next section', items: [
    ['Tide pools', 'Anemones close when the water leaves. Look, but leave the stones where you found them.'],
    ['Fog at Cabo da Roca', 'The foghorn sounded every 20 seconds until noon.'],
    ['Cork oaks', 'A white number on the trunk gives the year the bark was last stripped. Harvests come every nine years.', 'Harvest calendar'],
    ['Fishing huts', 'Blue doors and nets drying on the rails.'],
    ['Bus to the lighthouse', 'Route 403 stops by the gate. Winter and summer times differ:', LONG_URL],
    ['Storm petrels', 'Seen at dusk from the cliff path, low over the swell. Bring binoculars; they rarely come close.'],
    ['Dune boardwalk', 'Keep to the boards while the dunes are replanted.'],
    ['Picnic spot', 'Pine shade and a fountain.'],
    ['Sunset at Guincho', 'Wind drops after seven. The last bus leaves at 21:10.']] },
  de: { lang: 'de', title: 'Notizen vom Küstenweg', before: 'Vorheriger Abschnitt', after: 'Nächster Abschnitt', items: [
    ['Gezeitentümpel', 'Seeanemonen schließen sich, wenn das Wasser abläuft. Schauen Sie, aber lassen Sie die Steine liegen.'],
    ['Nebel am Cabo da Roca', 'Das Nebelhorn ertönte bis Mittag alle 20 Sekunden.'],
    ['Korkeichen', 'Eine weiße Zahl am Stamm nennt das Jahr der letzten Schälung. Geerntet wird alle neun Jahre.', 'Erntekalender'],
    ['Fischerhütten', 'Blaue Türen und Netze, die auf dem Geländer trocknen.'],
    ['Bus zum Leuchtturm', 'Die Linie 403 hält am Tor. Winter- und Sommerfahrpläne unterscheiden sich:', LONG_URL],
    ['Sturmschwalben', 'In der Abenddämmerung vom Klippenweg aus gesehen, dicht über der Dünung. Nehmen Sie ein Fernglas mit; sie kommen selten nahe.'],
    ['Dünenbohlenweg', 'Bleiben Sie auf den Bohlen, solange die Dünenbepflanzungsarbeiten andauern.'],
    ['Picknickplatz', 'Kiefernschatten und ein Trinkwasserbrunnen.'],
    ['Sonnenuntergang in Guincho', 'Nach sieben lässt der Wind nach. Der letzte Bus fährt um 21:10.']] },
  ar: { lang: 'ar', dir: 'rtl', title: 'ملاحظات من ممر الساحل', before: 'القسم السابق', after: 'القسم التالي', items: [
    ['برك المد', 'تنغلق شقائق النعمان حين ينحسر الماء. انظر، لكن اترك الحجارة في مكانها.'],
    ['ضباب في كابو دا روكا', 'دوّى بوق الضباب كل 20 ثانية حتى الظهر.'],
    ['أشجار الفلين', 'رقم أبيض على الجذع يذكر سنة آخر تقشير. يُحصد اللحاء كل تسع سنوات.', 'تقويم الحصاد'],
    ['أكواخ الصيادين', 'أبواب زرقاء وشباك تجف على الحاجز.'],
    ['الحافلة إلى المنارة', 'يتوقف الخط 403 عند البوابة. تختلف مواعيد الشتاء عن الصيف:', LONG_URL],
    ['طيور النوء', 'شوهدت عند الغسق من ممر الجرف، منخفضة فوق الموج. أحضر منظارًا؛ نادرًا ما تقترب.'],
    ['ممشى الكثبان', 'التزم بالألواح أثناء إعادة زراعة الكثبان.'],
    ['مكان النزهة', 'ظل الصنوبر ونافورة ماء.'],
    ['الغروب في غينشو', 'تهدأ الريح بعد السابعة. تغادر آخر حافلة في 21:10.']] },
}
const TIMELINE_DATES = ['2026-01-12', '2026-02-03', '2026-03-28', '2026-04-15', '2026-06-01', '2026-07-20', '2026-09-09', '2026-10-25', '2026-12-14']
const TIMELINE = {
  en: { title: 'Ferry service changes in 2026', before: 'Previous section', after: 'Next section', items: [
    ['Winter timetable', 'The last crossing moves to 23:40.'],
    ['Pier 2 closes for repairs', 'Boats to Seixal leave from pier 4 until the end of March. Allow five more minutes to reach it from the main hall.', 'Map of pier 4'],
    ['Summer timetable', 'Crossings every 15 minutes at peak times.'],
    ['Contactless payment at every gate', 'Tap a bank card or phone at the gate. Paper tickets remain on sale at the counter.'],
    ['Night service at weekends', 'On Fridays and Saturdays, boats run hourly from 00:30 to 04:30. The night boat stops at Cacilhas only. Buses meet the 01:30 and 03:30 arrivals.'],
    ['More bicycle spaces', 'Each boat now carries 24 bicycles.'],
    ['Step-free boarding at Cacilhas', 'A new ramp follows the tide, so boarding stays level at low water.'],
    ['Winter timetable returns', 'Same times as January.'],
    ['Holiday service', 'Sunday times on 25 December and 1 January. The last boat on 31 December leaves at 02:00.']] },
  de: { lang: 'de', title: 'Änderungen im Fährverkehr 2026', before: 'Vorheriger Abschnitt', after: 'Nächster Abschnitt', items: [
    ['Winterfahrplan', 'Die letzte Überfahrt verschiebt sich auf 23:40.'],
    ['Anleger 2 wegen Reparatur geschlossen', 'Schiffe nach Seixal fahren bis Ende März von Anleger 4 ab. Planen Sie vom Hauptsaal fünf Minuten mehr ein.', 'Lageplan Anleger 4'],
    ['Sommerfahrplan', 'Zur Hauptverkehrszeit alle 15 Minuten.'],
    ['Kontaktloses Bezahlen an allen Sperren', 'Halten Sie Bankkarte oder Telefon an die Sperre. Papierfahrkarten gibt es weiterhin am Schalter.'],
    ['Nachtverkehr am Wochenende', 'Freitags und samstags fahren die Schiffe stündlich von 00:30 bis 04:30. Das Nachtschiff hält nur in Cacilhas. Busse warten auf die Ankünfte um 01:30 und 03:30.'],
    ['Mehr Fahrradstellplätze', 'Jedes Schiff nimmt jetzt 24 Fahrräder mit.'],
    ['Stufenloser Zustieg in Cacilhas', 'Eine neue Rampe folgt den Gezeiten, so bleibt der Einstieg auch bei Niedrigwasser ebenerdig.'],
    ['Rückkehr zum Winterfahrplan', 'Dieselben Zeiten wie im Januar.'],
    ['Feiertagsverkehr', 'Am 25. Dezember und 1. Januar gilt der Sonntagsfahrplan. Das letzte Schiff am 31. Dezember fährt um 02:00.']] },
  ar: { lang: 'ar', dir: 'rtl', title: 'تغييرات خدمة العبّارات في 2026', before: 'القسم السابق', after: 'القسم التالي', items: [
    ['جدول الشتاء', 'تنتقل آخر رحلة إلى 23:40.'],
    ['إغلاق الرصيف 2 للإصلاح', 'تغادر القوارب إلى سيشال من الرصيف 4 حتى نهاية مارس. خصص خمس دقائق إضافية للوصول إليه من القاعة الرئيسية.', 'خريطة الرصيف 4'],
    ['جدول الصيف', 'رحلات كل 15 دقيقة في أوقات الذروة.'],
    ['الدفع اللاتلامسي عند كل البوابات', 'المس البوابة ببطاقة مصرفية أو بالهاتف. تبقى التذاكر الورقية متاحة عند الشباك.'],
    ['خدمة ليلية في عطلة نهاية الأسبوع', 'يومي الجمعة والسبت تبحر القوارب كل ساعة من 00:30 حتى 04:30. يتوقف القارب الليلي في كاسيلياش فقط. تنتظر الحافلات وصول رحلتي 01:30 و03:30.'],
    ['أماكن أكثر للدراجات', 'يحمل كل قارب الآن 24 دراجة.'],
    ['صعود دون درج في كاسيلياش', 'منحدر جديد يتبع المد، فيبقى الصعود مستويًا عند انخفاض الماء.'],
    ['عودة جدول الشتاء', 'المواعيد نفسها كما في يناير.'],
    ['خدمة العطلات', 'مواعيد يوم الأحد في 25 ديسمبر و1 يناير. يغادر آخر قارب في 31 ديسمبر عند 02:00.']] },
}

const illustration = ([w, h, fill]) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w * 10} ${h * 10}'><rect width='100%' height='100%' fill='${fill}'/><circle cx='${w * 5}' cy='${h * 5}' r='${Math.min(w, h) * 3}' fill='#0002'/></svg>`
  return `<img src="data:image/svg+xml,${encodeURIComponent(svg)}" width="640" height="${Math.round(640 * h / w)}" alt="">`
}
const secondLink = (i, label) => ` <a id="ms-${i}-b" href="#ms-${i}">${label}</a>`
// Markup of both use cases: masonry.md#two-collections
function collectionMarkup({ useCase, language, treatment, featured = false }) {
  const text = (useCase === 'notes' ? NOTES : TIMELINE)[language]
  const cards = text.items.map(([heading, body, extra], i) => {
    const media = useCase === 'notes' && NOTE_ILLUSTRATIONS[i] ? illustration(NOTE_ILLUSTRATIONS[i]) : ''
    const date = useCase === 'timeline' ? `<p><time datetime="${TIMELINE_DATES[i]}">${formatDate(language, TIMELINE_DATES[i])}</time></p>` : ''
    const featuredClass = featured && i === 0 ? ' is-featured' : ''
    return `<article id="ms-${i}" class="card card-content${featuredClass}">${media}${date}<h4><a id="ms-${i}-a" href="#ms-${i}">${heading}</a></h4><p>${body}${extra ? secondLink(i, extra) : ''}</p></article>`
  }).join('\n    ')
  const langAttribute = text.lang ? ` lang="${text.lang}"` : '', dirAttribute = text.dir ? ` dir="${text.dir}"` : ''
  return `<div${langAttribute}${dirAttribute}><h3 id="ms-heading">${text.title}</h3>
  <p><a id="ms-before" href="#ms-heading">${text.before}</a></p>
  <div id="ms-collection" class="grid study is-${treatment}">
    ${cards}
  </div>
  <p><a id="ms-after" href="#ms-heading">${text.after}</a></p></div>`
}

// Author CSS for each treatment: masonry.md#treatments
const TREATMENT_CSS = {
  grid: '',
  columns: `
  .study.is-columns { display: block; columns: var(--alma-column-min, 14rem); column-gap: var(--alma-gap, var(--alma-space)) }
  .study.is-columns > * { break-inside: avoid }
  .study.is-columns > :not(:last-child) { margin-block-end: var(--alma-gap, var(--alma-space)) }`,
  columnsSplit: `
  .study.is-columnsSplit { display: block; columns: var(--alma-column-min, 14rem); column-gap: var(--alma-gap, var(--alma-space)) }
  .study.is-columnsSplit > :not(:last-child) { margin-block-end: var(--alma-gap, var(--alma-space)) }`,
  lanes: `
  @supports (display: grid-lanes) { .study.is-lanes { display: grid-lanes } }`,
  lanesTight: `
  @supports (display: grid-lanes) and (fit-tolerance: 0px) { .study.is-lanesTight { display: grid-lanes; fit-tolerance: 0px } }`,
  lanesInOrder: `
  @supports (display: grid-lanes) and (fit-tolerance: infinite) { .study.is-lanesInOrder { display: grid-lanes; fit-tolerance: infinite } }`,
}
const ONE_EM_TOLERANCE_CSS = `
  @supports (display: grid-lanes) and (fit-tolerance: 1em) { .study.is-lanesOneEm { display: grid-lanes; fit-tolerance: 1em } }`
const SPAN_TWO = '.study > .is-featured { grid-column: span 2 }'
const FULL_ROW = '.study > .is-featured { grid-column: 1 / -1 }'
const FEATURED_CASES = [['grid', SPAN_TWO], ['lanes', SPAN_TWO], ['grid', FULL_ROW], ['lanes', FULL_ROW], ['columns', '.study > .is-featured { column-span: all }']]
const ORDER_BADGES = `#ms-collection { counter-reset: ms } #ms-collection > * { position: relative; counter-increment: ms }
  #ms-collection > *::after { content: counter(ms); position: absolute; inset-block-start: 4px; inset-inline-end: 4px; font: 700 14px/1 system-ui, sans-serif; background: #000; color: #fff; padding: 3px 6px; border-radius: 9px }`
const TREATMENTS = Object.keys(TREATMENT_CSS)
const STYLES = { ...TREATMENT_CSS, lanesOneEm: ONE_EM_TOLERANCE_CSS }
const DOUBLED_ROOT = ':root { font-size: 200% }'
const compactLength = rules => rules.replace(/\s+/g, ' ').replace(/ ?([{}:;,>()]) ?/g, '$1').trim().length

const inGuide = (body, css) => pinnedGuide
  .replace('<section class="chapter" id="properties">', `<section class="chapter" id="masonry-study"><h2>Masonry study</h2>
      <div class="example wide"><div class="preview">${body}</div></div></section>
      <section class="chapter" id="properties">`)
  .replace('</head>', `<style>${css}</style></head>`)
const onCopiedPage = (body, css) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Copy</title>
<link rel="stylesheet" href="alma.css"><style>${css}</style></head><body class="page">${body}</body></html>`

const SETTINGS = {
  narrow: { width: 320, height: 640, doubled: true },
  medium: { width: 720, height: 800, doubled: false },
  wide: { width: 1280, height: 800, doubled: false },
}
const MATRIX = [['en', 'narrow'], ['en', 'medium'], ['en', 'wide'], ['de', 'narrow'], ['de', 'wide'], ['ar', 'narrow'], ['ar', 'wide']]

function buildPage({ where, useCase, language, treatment, setting, featured, badges }) {
  const css = STYLES[treatment] + (featured || '') +
    (SETTINGS[setting].doubled ? DOUBLED_ROOT : '') + (badges ? ORDER_BADGES : '')
  const body = collectionMarkup({ useCase, language, treatment, featured })
  return where === 'guide' ? inGuide(body, css) : onCopiedPage(body, css)
}

async function openContext(browser, { script = false, forced = false } = {}) {
  const context = await browser.newContext({ javaScriptEnabled: script, viewport: SETTINGS.wide })
  let html = ''
  await context.route('http://alma.test/**', route => {
    const isStylesheet = route.request().url().endsWith('.css')
    route.fulfill({ contentType: isStylesheet ? 'text/css' : 'text/html', body: isStylesheet ? pinnedStylesheet : html })
  })
  const page = await context.newPage()
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: forced ? 'active' : 'none' })
  let visit = 0
  return { context, page, async load(options) {
    html = buildPage(options)
    const { width, height } = SETTINGS[options.setting]
    await page.setViewportSize({ width, height })
    await page.goto(`http://alma.test/${++visit}.html`)
    if (!await page.evaluate(() => [...document.images].every(image => image.complete && image.naturalWidth > 0))) throw new Error('An illustration did not load')
  } }
}

const LAYOUT = `(() => {
  const round = v => Math.round(v * 10) / 10
  const collection = document.getElementById('ms-collection'), box = collection.getBoundingClientRect()
  const rtl = getComputedStyle(collection).direction === 'rtl'
  const fold = innerHeight - box.top - scrollY
  return { display: getComputedStyle(collection).display, width: round(box.width), height: round(box.height), fold: round(fold),
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    items: [...collection.children].map((card, index) => {
      if (card.hidden) return null
      const r = card.getBoundingClientRect()
      return { index, start: round(rtl ? box.right - r.right : r.left - box.left), top: round(r.top - box.top), width: round(r.width), height: round(r.height),
        fragments: card.getClientRects().length, splitLinks: [...card.querySelectorAll('a')].filter(a => [...a.getClientRects()].some((q, k, all) => k > 0 && q.top < all[k - 1].top - 1)).length, overflow: card.scrollWidth - card.clientWidth, outline: getComputedStyle(card).outlineStyle }
    }).filter(Boolean) }
})()`

// Inversions and backward steps: masonry.md#what-was-measured
const inversions = sequence => sequence.reduce((sum, a, i) => sum + sequence.slice(i + 1).filter(b => b < a).length, 0)
const backSteps = sequence => sequence.slice(1).filter((b, i) => b < sequence[i]).length
function analyse(layout, treatment) {
  const items = layout.items, n = items.length, whole = Math.round
  const widths = items.map(i => i.width).sort((a, b) => a - b), laneWidth = widths[Math.floor(n / 2)]
  const rowScan = [...items].sort((a, b) => whole(a.top) - whole(b.top) || a.start - b.start).map(i => i.index)
  const columnScan = [...items].sort((a, b) => whole(a.start) - whole(b.start) || a.top - b.top).map(i => i.index)
  const upSteps = items.slice(1).map((next, k) => items[k].top - next.top).filter(up => up > 1)
  const sidewaysBack = items.slice(1).filter((next, k) => next.start < items[k].start - 1).length
  const sidewaysSkips = items.slice(1).filter((next, k) => Math.abs(next.start - items[k].start) > laneWidth * 1.5 && next.start > items[k].start).length
  const sideBySide = items.flatMap((a, i) => items.slice(i + 1).filter(b => Math.abs(a.start - b.start) > 1 &&
    Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top) > 1).map(b => b.start < a.start))
  const cardArea = items.reduce((sum, i) => sum + i.width * i.height, 0)
  const columnLayout = treatment.startsWith('columns')
  return { display: layout.display, lanes: new Set(items.map(i => whole(i.start))).size, laneWidth, height: layout.height,
    filled: Math.round(cardArea / (layout.width * layout.height) * 1000) / 1000, pairs: n * (n - 1) / 2,
    rowScan, rowInversions: inversions(rowScan), rowBackSteps: backSteps(rowScan),
    columnScan, columnInversions: inversions(columnScan), columnBackSteps: backSteps(columnScan),
    sideBySidePairs: sideBySide.length, sideBySideInversions: sideBySide.filter(Boolean).length,
    domUpSteps: upSteps.length, domLargestUp: Math.round(Math.max(0, ...upSteps) * 10) / 10, sidewaysBack, sidewaysSkips,
    wholeOnFirstScreen: items.filter(i => i.top + i.height <= layout.fold).length,
    splitLinks: items.reduce((sum, i) => sum + i.splitLinks, 0),
    fragmented: columnLayout ? items.filter(i => i.fragments > 1 || i.width > laneWidth * 1.5).map(i => i.index) : [],
    pageOverflow: layout.pageOverflow, cardOverflow: items.filter(i => i.overflow > 1).map(i => i.index) }
}

const ACTIVE = `(() => { const a = document.activeElement, r = a.getBoundingClientRect()
  return { id: a.id || a.localName, scrollY: Math.round(scrollY), inView: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth } })()`
// Option+Tab on macOS WebKit: research/interactions/modal.md#how-it-was-compared
async function keyboardWalk(page, engine, reverse, settleMs = 0) {
  const key = (onMac && engine === 'webkit' ? 'Alt+' : '') + (reverse ? 'Shift+' : '') + 'Tab'
  await page.focus(reverse ? '#ms-after' : '#ms-before')
  let previous = await page.evaluate(ACTIVE)
  const stops = [], end = reverse ? 'ms-before' : 'ms-after'
  let scrollReversals = 0, largestReversal = 0
  const hidden = [], steps = []
  for (let step = 0; step < 30; step++) {
    await page.keyboard.press(key)
    if (settleMs) await page.waitForTimeout(settleMs)
    const now = await page.evaluate(ACTIVE)
    if (now.id === end) break
    const against = reverse ? now.scrollY - previous.scrollY : previous.scrollY - now.scrollY
    if (against > 1) { scrollReversals++; largestReversal = Math.max(largestReversal, against); steps.push(`${previous.id} > ${now.id} ${against}px`) }
    if (!now.inView) hidden.push(now.id)
    stops.push(now.id); previous = now
  }
  return { stops, scrollReversals, largestReversal, hidden, steps }
}
// Settled forward walks: masonry.md#tab-and-the-page
const SETTLE_MS = 100
async function settledWalks(session, engine, places = ['copy', 'guide']) {
  const walks = []
  for (const where of places) for (const useCase of ['notes', 'timeline']) for (const setting of ['medium', 'wide'])
    for (const treatment of ['grid', 'columns', 'lanes']) {
      await session.load({ where, useCase, language: 'en', treatment, setting })
      const walk = await keyboardWalk(session.page, engine, false, SETTLE_MS)
      walks.push({ where, useCase, setting, treatment, scrollReversals: walk.scrollReversals, largestReversal: walk.largestReversal, reversalSteps: walk.steps,
        linkBoxOutsideViewportSettled: walk.hidden })
    }
  return walks
}
const linkOrder = page => page.evaluate(() => [...document.querySelectorAll('#ms-collection a')].map(a => a.id))

async function measureCase(session, engine, options) {
  await session.load(options)
  const layout = await session.page.evaluate(LAYOUT)
  const result = { ...options, ...analyse(layout, options.treatment) }
  const domLinks = await linkOrder(session.page)
  const forward = await keyboardWalk(session.page, engine, false)
  const backward = await keyboardWalk(session.page, engine, true)
  result.keyboard = { links: domLinks.length, forwardFollowsDom: forward.stops.join() === domLinks.join(),
    backwardFollowsDom: backward.stops.join() === [...domLinks].reverse().join(),
    forwardScrollReversals: forward.scrollReversals, forwardLargestReversal: forward.largestReversal,
    backwardScrollReversals: backward.scrollReversals, linkBoxOutsideViewportAfterKey: [...forward.hidden, ...backward.hidden] }
  // Filtering one card: masonry.md#filtering-and-overrides
  await session.page.evaluate(() => { document.getElementById('ms-1').hidden = true })
  const filtered = await session.page.evaluate(LAYOUT)
  const before = new Map(layout.items.map(i => [i.index, i]))
  const moves = filtered.items.map(i => Math.hypot(i.start - before.get(i.index).start, i.top - before.get(i.index).top))
  const changedLane = filtered.items.filter(i => Math.abs(i.start - before.get(i.index).start) > 0.5).length
  result.hideSecond = { moved: moves.filter(m => m > 0.5).length, changedLane, of: moves.length, largestMove: Math.round(Math.max(...moves)),
    height: filtered.height, rowInversions: inversions(analyse(filtered, options.treatment).rowScan) }
  await session.page.evaluate(() => { document.getElementById('ms-1').hidden = false })
  const restored = await session.page.evaluate(LAYOUT)
  result.hideSecond.restoredDrift = Math.max(...restored.items.map((i, k) => Math.max(...['start', 'top', 'width', 'height'].map(side => Math.abs(i[side] - layout.items[k][side])))))
  result.items = layout.items.map(({ index, start, top, width, height }) => ({ index, start, top, width, height }))
  return result
}

async function engineRun(engine, browser) {
  const cases = [], extras = { featured: [], forcedColours: [], guideWithScript: [] }
  const plain = await openContext(browser)
  for (const where of ['guide', 'copy']) for (const useCase of ['notes', 'timeline'])
    for (const [language, setting] of MATRIX) for (const treatment of TREATMENTS)
      cases.push({ engine, ...await measureCase(plain, engine, { where, useCase, language, treatment, setting }) })
  for (const setting of ['narrow', 'wide']) for (const [treatment, featured] of FEATURED_CASES) {
    await plain.load({ where: 'copy', useCase: 'notes', language: 'en', treatment, setting, featured })
    const layout = await plain.page.evaluate(LAYOUT)
    extras.featured.push({ setting, treatment, rule: featured, ...analyse(layout, treatment), featuredCard: layout.items[0] })
  }
  if (engine === 'webkit') {
    extras.oneEmTolerance = []
    for (const lanes of cases.filter(c => c.treatment === 'lanes' && c.lanes > 1)) {
      const { where, useCase, language, setting } = lanes
      await plain.load({ where, useCase, language, setting, treatment: 'lanesOneEm' })
      const layout = await plain.page.evaluate(LAYOUT)
      extras.oneEmTolerance.push({ where, useCase, language, setting,
        sameAsDefault: JSON.stringify(layout.items.map(({ index, start, top, width, height }) => ({ index, start, top, width, height }))) === JSON.stringify(lanes.items) })
    }
  }
  extras.settledWalks = await settledWalks(plain, engine)
  for (const useCase of ['notes', 'timeline']) for (const setting of ['narrow', 'wide']) for (const treatment of TREATMENTS) {
    await plain.load({ where: 'copy', useCase, language: 'en', treatment, setting, badges: true })
    await plain.page.locator('#ms-collection').screenshot({ path: join(outputDirectory, 'screens', `${engine}-${useCase}-${treatment}-${setting}.png`) })
  }
  await plain.load({ where: 'guide', useCase: 'notes', language: 'en', treatment: 'lanes', setting: 'wide', badges: true })
  await plain.page.locator('#masonry-study').screenshot({ path: join(outputDirectory, 'screens', `${engine}-guide-notes-lanes-wide.png`) })
  await plain.context.close()
  const sameSetting = (a, b) => ['where', 'useCase', 'language', 'setting'].every(key => a[key] === b[key])
  for (const c of cases) c.sameAsGrid = JSON.stringify(c.items) === JSON.stringify(cases.find(g => sameSetting(g, c) && g.treatment === 'grid').items)
  if (engine !== 'webkit') {
    const forced = await openContext(browser, { forced: true })
    for (const treatment of ['grid', 'columns', 'lanes']) {
      await forced.load({ where: 'copy', useCase: 'notes', language: 'en', treatment, setting: 'wide' })
      const layout = await forced.page.evaluate(LAYOUT)
      const normal = cases.find(c => c.where === 'copy' && c.useCase === 'notes' && c.language === 'en' && c.setting === 'wide' && c.treatment === treatment)
      extras.forcedColours.push({ treatment, outlines: [...new Set(layout.items.map(i => i.outline))],
        samePositions: JSON.stringify(layout.items.map(({ index, start, top, width, height }) => ({ index, start, top, width, height }))) === JSON.stringify(normal.items) })
    }
    await forced.context.close()
  }
  const scripted = await openContext(browser, { script: true })
  for (const setting of ['narrow', 'wide']) for (const treatment of ['grid', 'columns', 'lanes']) {
    const options = { where: 'guide', useCase: 'notes', language: 'en', treatment, setting }
    const result = await measureCase(scripted, engine, options)
    const withoutScript = cases.find(c => c.where === 'guide' && c.useCase === 'notes' && c.language === 'en' && c.setting === setting && c.treatment === treatment)
    extras.guideWithScript.push({ setting, treatment, keyboard: result.keyboard, sameLayout: JSON.stringify(result.items) === JSON.stringify(withoutScript.items) })
  }
  extras.settledWalksWithGuideScript = await settledWalks(scripted, engine, ['guide'])
  await scripted.context.close()
  return { cases, extras }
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

const SUPPORT_PROBES = ['display: grid-lanes', 'fit-tolerance: infinite', 'flow-tolerance: infinite', 'grid-template-rows: masonry', 'columns: 14rem', 'break-inside: avoid', 'column-span: all', 'reading-flow: grid-rows']
function summarise(result) {
  const lines = []
  for (const engine of Object.keys(result.engines)) {
    const { cases } = result.engines[engine]
    for (const c of cases.filter(c => c.where === 'copy' && c.language === 'en')) {
      const grid = cases.find(g => g.where === c.where && g.useCase === c.useCase && g.language === c.language && g.setting === c.setting && g.treatment === 'grid')
      const saved = Math.round((1 - c.height / grid.height) * 1000) / 10
      lines.push([engine, c.useCase, c.setting, c.treatment, `lanes ${c.lanes}`, `height ${c.height} (${saved}% saved)`, `first screen ${c.wholeOnFirstScreen}`,
        `row inv ${c.rowInversions}/${c.pairs}`, `side inv ${c.sideBySideInversions}/${c.sideBySidePairs}`, `column inv ${c.columnInversions}/${c.pairs}`, `up ${c.domUpSteps} (${c.domLargestUp}px) back ${c.sidewaysBack} skip ${c.sidewaysSkips}`,
        `tab ${c.keyboard.forwardFollowsDom && c.keyboard.backwardFollowsDom ? 'dom' : 'differs'}`, `reversals ${c.keyboard.forwardScrollReversals} max ${c.keyboard.forwardLargestReversal}px`,
        `hide moved ${c.hideSecond.moved} lane ${c.hideSecond.changedLane}/${c.hideSecond.of}`, c.sameAsGrid ? 'same as grid' : '', c.fragmented.length ? `fragmented ${c.fragmented}` : ''].filter(Boolean).join(' · '))
    }
  }
  return lines.join('\n')
}

;(async () => {
  const started = Date.now()
  const result = { rev: REV, bytes: Object.fromEntries(Object.entries(TREATMENT_CSS).map(([k, v]) => [k, compactLength(v)])), engines: {} }
  for (const [engine, browserType] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]]) {
    if (!selectedEngines.includes(engine)) continue
    const run = async browser => {
      try {
        const probePage = await browser.newPage()
        const support = await probePage.evaluate(probes => Object.fromEntries(probes.map(p => [p, CSS.supports(p)])), SUPPORT_PROBES)
        await probePage.close()
        result.engines[engine] = { version: browser.version(), support, ...await engineRun(engine, browser) }
      } finally { await browser.close() }
    }
    if (engine === 'firefox') await withFirefox(run)
    else await run(await browserType.launch())
  }
  result.seconds = Math.round((Date.now() - started) / 1000)
  writeFileSync(join(outputDirectory, 'results.json'), JSON.stringify(result, null, 1))
  console.log(summarise(result))
  console.log(`${result.seconds}s · ${join(outputDirectory, 'results.json')}`)
})().catch(e => { console.error(e); process.exit(1) })
