// Usage and pinning: research/interactions/modal.md#repeat-the-study
const { execFileSync } = require('node:child_process')
const { mkdtempSync, realpathSync, writeFileSync, existsSync, mkdirSync } = require('node:fs')
const { join, dirname, basename } = require('node:path')
const { tmpdir } = require('node:os')
const { chromium, firefox, webkit } = require('playwright')

const REV = 'be03672'
const projectRoot = join(__dirname, '../..')
const showAtRevision = file => execFileSync('git', ['show', `${REV}:${file}`], { cwd: projectRoot, encoding: 'utf8' })
const pinnedGuide = showAtRevision('styleguide.html')
const pinnedStylesheet = showAtRevision('alma.css')
const screenshotDirectory = process.argv[2]
if (screenshotDirectory) mkdirSync(screenshotDirectory)
const onMac = process.platform === 'darwin'
const selectedEngines = (process.env.MODAL_ENGINES || 'chromium,firefox,webkit').split(',')
const selectedParts = (process.env.MODAL_PARTS || 'study,revision').split(',')

const TRANSLATIONS = {
  en: { title: 'Bicycles on board', closeLabel: 'Close', paragraphs: ['Folding bicycles travel at any time.',
    'Other bicycles travel outside 7:00 to 9:30 and 17:00 to 19:30, on the lower deck beside the entrance. See the <a id="$-link1" href="#$-after">timetable</a>.'] },
  pt: { lang: 'pt', title: 'Bicicletas a bordo do barco para Cacilhas', closeLabel: 'Fechar', paragraphs: ['As bicicletas dobráveis viajam a qualquer hora.',
    'As restantes viajam fora da hora de ponta, no convés inferior, junto à entrada. Veja o <a id="$-link1" href="#$-after">horário</a>.'] },
  de: { lang: 'de', title: 'Fahrradmitnahmebestimmungen', closeLabel: 'Schließen', paragraphs: ['Faltfahrräder fahren jederzeit mit.',
    'Die Fahrradabstellplätze befinden sich auf dem Unterdeck neben dem Eingang. Siehe <a id="$-link1" href="#$-after">Fahrplan</a>.'] },
  ar: { lang: 'ar', dir: 'rtl', title: 'الدراجات على متن العبّارة', closeLabel: 'إغلاق', paragraphs: ['يمكن اصطحاب الدراجات القابلة للطي في أي وقت.',
    'تُحمل الدراجات الأخرى خارج ساعات الذروة على السطح السفلي بجوار المدخل. راجع <a id="$-link1" href="#$-after">الجدول</a>.'] },
}
const EXTRA_RULES_FOR_TALL_DIALOG = ['Tandems and cargo bicycles need a reservation.', 'Electric bicycles travel with their battery fitted.',
  'Wheel the bicycle on board after foot passengers.', 'Stay with your bicycle until the ferry has moored.',
  'Crew may refuse a bicycle when the deck is full.', 'Helmets may stay on during the crossing.',
  'Lost property is kept at the pier office for a week.', 'Read the <a id="$-link2" href="#$-after">full conditions</a> before travelling.']

const CARD_STYLES = new Set(['card', 'cardAuthor', 'cardFloat', 'cardLock', 'cardLockGutter', 'compact', 'compactLock'])

// Markup variants: modal.md#how-it-was-compared and modal.md#without-invoker-commands
function dialogExample({ language = 'en', tall = false, style = 'ua', closeOrder = 'first', trigger = 'commands', closeControl = 'form', idPrefix = 'bike', autofocus = false } = {}) {
  const text = TRANSLATIONS[language]
  const langAttribute = text.lang ? ` lang="${text.lang}"` : '', dirAttribute = text.dir ? ` dir="${text.dir}"` : ''
  const dialogClass = CARD_STYLES.has(style) ? 'bike-rules card card-content' : 'bike-rules'
  const autofocusAttribute = autofocus ? ' autofocus' : ''
  const triggerAttributes = {
    commands: `type="button" command="show-modal" commandfor="${idPrefix}"`,
    commandsWithoutType: `command="show-modal" commandfor="${idPrefix}"`,
    commandsAndPopover: `type="button" popovertarget="${idPrefix}" command="show-modal" commandfor="${idPrefix}"`,
  }[trigger]
  const popoverAttribute = trigger === 'commandsAndPopover' ? ' popover' : ''
  const glyph = '<span aria-hidden="true">×</span>'
  const closeMarkup = {
    form: `<form method="dialog"><button id="${idPrefix}-close" class="delete" aria-label="${text.closeLabel}" value="close"${autofocusAttribute}>${glyph}</button></form>`,
    dual: `<button id="${idPrefix}-close" class="delete" type="button" aria-label="${text.closeLabel}" command="close" commandfor="${idPrefix}" popovertarget="${idPrefix}" popovertargetaction="hide"${autofocusAttribute}>${glyph}</button>`,
    formpop: `<form method="dialog"><button id="${idPrefix}-close" class="delete" aria-label="${text.closeLabel}" value="close" popovertarget="${idPrefix}" popovertargetaction="hide"${autofocusAttribute}>${glyph}</button></form>`,
  }[closeControl]
  const paragraphs = [...text.paragraphs, ...(tall ? EXTRA_RULES_FOR_TALL_DIALOG : [])].map(s => `<p>${s}</p>`).join('\n    ')
  const heading = `<h4 id="${idPrefix}-title">${text.title}</h4>`
  const contents = { before: [closeMarkup, heading, paragraphs], first: [heading, closeMarkup, paragraphs], last: [heading, paragraphs, closeMarkup] }[closeOrder].join('\n    ')
  return (`<p>Bicycles are welcome on most crossings. <button id="${idPrefix}-open" class="button" ${triggerAttributes}>Bicycle rules</button></p>
  <dialog id="${idPrefix}" class="${dialogClass}"${popoverAttribute} aria-labelledby="${idPrefix}-title"${langAttribute}${dirAttribute}>
    ${contents}
  </dialog>
  <p id="${idPrefix}-after">Check the <a id="${idPrefix}-bg" href="#${idPrefix}-after">timetable</a> before you travel.</p>`).replaceAll('$-', `${idPrefix}-`)
}
const withoutInvokerCommands = html => html.replace(/\s(command|commandfor)="[^"]*"/g, '')

const disclosureExample = (idPrefix = 'bike') => `<details id="${idPrefix}-details"><summary id="${idPrefix}-open">Bicycle rules</summary>
  <p>Folding bicycles travel at any time.</p>
  <p>Other bicycles travel outside 7:00 to 9:30 and 17:00 to 19:30, on the lower deck beside the entrance. See the <a id="${idPrefix}-link1" href="#${idPrefix}-after">timetable</a>.</p></details>
  <p id="${idPrefix}-after">Check the <a id="${idPrefix}-bg" href="#${idPrefix}-after">timetable</a> before you travel.</p>`
const linkedSectionExample = (idPrefix = 'bike') => `<p>Bicycles are welcome on most crossings. Read the <a id="${idPrefix}-open" href="#${idPrefix}-section">bicycle rules</a>.</p>
  <p id="${idPrefix}-after">Check the <a id="${idPrefix}-bg" href="#${idPrefix}-after">timetable</a> before you travel.</p>
  ${'<p>Timetable notes for each pier.</p>'.repeat(12)}
  <section id="${idPrefix}-section" aria-labelledby="${idPrefix}-section-title"><h4 id="${idPrefix}-section-title">Bicycles on board</h4>
  <p>Folding bicycles travel at any time.</p></section>`
const triggerInBookingForm = (trigger, idPrefix = 'bike') => {
  const html = dialogExample({ trigger, idPrefix })
  const triggerParagraphEnd = html.indexOf('</p>') + 4
  return `<form action="book.html"><label>Date <input class="input" name="date" value="2026-12-24"></label>
  ${html.slice(0, triggerParagraphEnd)}</form>${html.slice(triggerParagraphEnd)}`
}

// Author CSS: modal.md#how-it-was-compared, modal.md#locking-the-page-while-the-modal-is-open and modal.md#a-compact-size
const GRID_LAYOUT = `
  .bike-rules:is([open], :popover-open) { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.5rem; align-items: start }
  .bike-rules > h4 { margin: 0; font-size: 1.125rem }
  .bike-rules > p { grid-column: 1 / -1 }
  .bike-rules > :is(form, .delete) { grid-area: 1 / 2 }`
const FLOAT_LAYOUT = `
  .bike-rules > :is(form, .delete) { float: inline-end; margin-inline-start: 0.5rem; margin-block-end: 0.5rem }
  .bike-rules > h4 { margin-block: 0 0.5rem; font-size: 1.125rem }`
const CARD_ON_MODAL = `
  .bike-rules { margin: auto; max-inline-size: min(40rem, 100% - 2rem); max-block-size: calc(100% - 2rem); border: 0; overscroll-behavior: contain }
  .bike-rules::backdrop { overflow: hidden; overscroll-behavior: contain }`
const COMPACT_SIZE = `
  .bike-rules { margin: auto; max-inline-size: min(40rem, 92%); max-block-size: 92%; padding: 1em; border: 1px solid currentColor }`
const PAGE_LOCK = `
  html:has(dialog.bike-rules:modal) { overflow: hidden }`
const STABLE_GUTTER = `
  html { scrollbar-gutter: stable }`
const STYLES = {
  ua: GRID_LAYOUT, card: GRID_LAYOUT, cardAuthor: GRID_LAYOUT + CARD_ON_MODAL, cardFloat: FLOAT_LAYOUT + CARD_ON_MODAL,
  cardLock: GRID_LAYOUT + CARD_ON_MODAL + PAGE_LOCK, cardLockGutter: GRID_LAYOUT + CARD_ON_MODAL + PAGE_LOCK + STABLE_GUTTER,
  compact: GRID_LAYOUT + COMPACT_SIZE, compactLock: GRID_LAYOUT + COMPACT_SIZE + PAGE_LOCK,
}
const STUDY_STYLES = ['ua', 'card', 'cardAuthor', 'cardFloat']
const CLOSE_ORDER = { cardFloat: 'before' }
const compactLength = rules => rules.replace(/\s+/g, ' ').replace(/ ?([{}:;,>()]) ?/g, '$1').trim().length

const DOUBLED_ROOT = '<style>:root { font-size: 200% }</style>'
const FILLER = '<p>Timetables change on public holidays.</p>'.repeat(30)
function inGuide(body, style, doubled) {
  const chapter = `<section class="chapter" id="study"><h2>Modal study</h2>
  <div class="example"><div class="preview">${body}</div></div></section>\n      `
  return pinnedGuide.replace('<section class="chapter" id="tags">', chapter + '<section class="chapter" id="tags">')
    .replace('</head>', `<style>${STYLES[style]}</style>${doubled ? DOUBLED_ROOT : ''}</head>`)
}
const onCopiedPage = (body, style, doubled) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Copy</title>
<link rel="stylesheet" href="alma.css"><style>${STYLES[style]}</style>${doubled ? DOUBLED_ROOT : ''}</head><body class="page">${body}${FILLER}</body></html>`

const NARROW = { width: 320, doubled: true }
const WIDE = { width: 1280, doubled: false, height: 800 }

async function openPage(browser, html, { width = 320, doubled = true, touch = false, scheme = 'light', forced = false, height = 640 } = {}) {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width, height }, hasTouch: touch })
  await context.route('http://alma.test/**', route => {
    const isStylesheet = route.request().url().endsWith('.css')
    route.fulfill({ contentType: isStylesheet ? 'text/css' : 'text/html', body: isStylesheet ? pinnedStylesheet : html })
  })
  const page = await context.newPage()
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce', forcedColors: forced ? 'active' : 'none' })
  await page.goto('http://alma.test/page.html')
  return page
}

const ELEMENT_LABEL = `e => !e || e === document.body ? 'body' : e.id || e.localName`
const activeLabel = page => page.evaluate(`(${ELEMENT_LABEL})(document.activeElement)`)
const dialogState = (page, idPrefix = 'bike') => page.evaluate(`(() => { const d = document.getElementById('${idPrefix}')
  return { open: !!d && d.open, modal: !!d && d.matches(':modal'), popover: !!d && (() => { try { return d.matches(':popover-open') } catch { return false } })(),
    visible: !!d && d.getClientRects().length > 0, focus: (${ELEMENT_LABEL})(document.activeElement),
    url: location.pathname + location.search + location.hash, scrollY: Math.round(scrollY), value: d ? d.returnValue : null } })()`)
const press = (page, key) => page.keyboard.press(key)
const tabKey = engineName => (engineName === 'webkit' && onMac ? 'Alt+Tab' : 'Tab')

async function focusAsKeyboard(page, selector) {
  await page.keyboard.press('Shift')
  await page.focus(selector)
}
async function openWithKeyboard(page) {
  await focusAsKeyboard(page, '#bike-open')
  await press(page, 'Enter')
}

// Measures: modal.md#where-the-styles-differ
async function dialogGeometry(page, idPrefix = 'bike') {
  return page.$eval('#' + idPrefix, dialog => {
    const px = n => Math.round(n * 10) / 10
    const box = dialog.getBoundingClientRect(), style = getComputedStyle(dialog)
    const closeBox = dialog.querySelector('.delete').getBoundingClientRect(), heading = dialog.querySelector('h4')
    const rtl = getComputedStyle(heading).direction === 'rtl'
    const FOCUS_REACH = 6
    const clipLeft = box.left + parseFloat(style.borderLeftWidth), clipRight = box.right - parseFloat(style.borderRightWidth), clipTop = box.top + parseFloat(style.borderTopWidth)
    const ringRoom = Math.min(closeBox.left - FOCUS_REACH - Math.max(clipLeft, 0), Math.min(clipRight, innerWidth) - closeBox.right - FOCUS_REACH, closeBox.top - FOCUS_REACH - Math.max(clipTop, 0))
    const headingRange = document.createRange(); headingRange.selectNodeContents(heading)
    const headingRects = [...headingRange.getClientRects()]
    const wordsBrokenAcrossLines = element => {
      const broken = [], walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const word of node.data.matchAll(/\S+/g)) {
          const range = document.createRange(); range.setStart(node, word.index); range.setEnd(node, word.index + word[0].length)
          if (new Set([...range.getClientRects()].map(r => Math.round(r.top))).size > 1) broken.push(word[0])
        }
      }
      return broken
    }
    const paragraph = dialog.querySelector('p'), paragraphStyle = getComputedStyle(paragraph)
    const root = document.documentElement
    return { left: px(box.left), right: px(innerWidth - box.right), top: px(box.top), bottom: px(innerHeight - box.bottom), width: px(box.width), height: px(box.height),
      textWidth: px(paragraph.clientWidth - parseFloat(paragraphStyle.paddingLeft) - parseFloat(paragraphStyle.paddingRight)),
      brokenWords: wordsBrokenAcrossLines(dialog), margin: [style.marginTop, style.marginBottom].map(parseFloat).map(px), maxWidth: style.maxWidth, overflow: style.overflowY,
      scrolls: dialog.scrollHeight - dialog.clientHeight, ringRoom: px(ringRoom),
      headingClear: !headingRects.some(r => r.right > closeBox.left + 0.5 && r.left < closeBox.right - 0.5 && r.bottom > closeBox.top + 0.5 && r.top < closeBox.bottom - 0.5),
      closeAtEnd: rtl ? closeBox.left - box.left < box.right - closeBox.right : box.right - closeBox.right < closeBox.left - box.left,
      headingLines: new Set(headingRects.map(r => Math.round(r.top))).size,
      sideways: root.scrollWidth - root.clientWidth, border: style.borderTopWidth + ' ' + style.borderTopStyle,
      outline: style.outlineStyle === 'none' ? 'none' : style.outlineWidth + ' ' + style.outlineStyle, shadow: style.boxShadow !== 'none' }
  })
}

async function dialogContrast(page, idPrefix = 'bike') {
  return page.$eval('#' + idPrefix, dialog => {
    const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const rgba = colour => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = colour; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data] }
    const luminance = colour => rgba(colour).slice(0, 3).map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
    const ratio = (x, y) => { const [lighter, darker] = [luminance(x), luminance(y)].sort((m, n) => n - m); return Math.round((lighter + 0.05) / (darker + 0.05) * 100) / 100 }
    const background = getComputedStyle(dialog).backgroundColor, link = dialog.querySelector('a'), focused = document.activeElement
    const pageBackground = getComputedStyle(document.body).backgroundColor
    return { background, page: pageBackground, color: getComputedStyle(dialog).color, text: ratio(getComputedStyle(dialog.querySelector('p')).color, background),
      link: link ? ratio(getComputedStyle(link).color, background) : null,
      focus: dialog.contains(focused) ? { visible: focused.matches(':focus-visible'), style: getComputedStyle(focused).outlineStyle, ratio: ratio(getComputedStyle(focused).outlineColor, background) } : null,
      edgeAgainstPage: ratio(background, pageBackground) }
  })
}

async function screenshot(page, file) {
  if (screenshotDirectory) await page.screenshot({ path: join(screenshotDirectory, file + '.png') })
}

// Cases: modal.md#what-held-in-every-engine
async function keyboardPointerAndInertness(engineName, page) {
  const r = {}, tab = tabKey(engineName)
  await focusAsKeyboard(page, '#bike-open')
  const scrollBeforeOpening = await page.evaluate('scrollY')
  await press(page, 'Enter')
  r.enter = await dialogState(page)
  r.enterScroll = Math.round((await page.evaluate('scrollY')) - scrollBeforeOpening)
  r.name = (await page.locator('#bike').ariaSnapshot()).split('\n')[0]
  r.focusVisible = await page.evaluate('document.activeElement.matches(":focus-visible")')
  r.tab = []
  for (let i = 0; i < 5; i++) { await press(page, tab); r.tab.push(await activeLabel(page)) }
  r.shiftTab = []
  for (let i = 0; i < 5; i++) { await press(page, 'Shift+' + tab); r.shiftTab.push(await activeLabel(page)) }
  if (engineName === 'webkit' && onMac) {
    r.plainTab = []
    for (let i = 0; i < 4; i++) { await press(page, 'Tab'); r.plainTab.push(await activeLabel(page)) }
  }
  r.inert = await page.evaluate(`(() => { const backgroundLink = document.getElementById('bike-bg'), previous = document.activeElement
    backgroundLink.scrollIntoView({ block: 'start' })
    backgroundLink.focus(); const focusTaken = document.activeElement === backgroundLink; if (focusTaken) previous.focus()
    const b = backgroundLink.getBoundingClientRect(), x = b.left + Math.min(b.width / 2, 20), y = b.top + b.height / 2
    const d = document.getElementById('bike').getBoundingClientRect()
    const covered = x >= d.left && x <= d.right && y >= d.top && y <= d.bottom
    const hit = document.elementFromPoint(x, y)
    return { focusTaken, covered, x, y, hit: hit ? hit.id || hit.localName : null } })()`)
  if (!r.inert.covered) {
    await page.mouse.click(r.inert.x, r.inert.y)
    r.backgroundClick = await dialogState(page)
  }
  await press(page, 'Escape')
  r.escape = await dialogState(page)
  await openWithKeyboard(page)
  await focusAsKeyboard(page, '#bike-close'); await press(page, 'Enter')
  r.closeEnter = await dialogState(page)
  await openWithKeyboard(page)
  await focusAsKeyboard(page, '#bike-close'); await press(page, ' ')
  r.closeSpace = await dialogState(page)
  await page.evaluate('document.activeElement && document.activeElement.blur()')
  const stateAtOnceAndSettled = async () => { const atOnce = await activeLabel(page); await page.waitForTimeout(100); return { ...(await dialogState(page)), atOnce } }
  await page.click('#bike-open'); r.click = await stateAtOnceAndSettled()
  await page.click('#bike-close'); r.clickClose = await stateAtOnceAndSettled()
  await page.click('#bike-open'); await press(page, 'Escape'); r.clickEscape = await stateAtOnceAndSettled()
  return r
}

// Cases: modal.md#scrolling-behind-the-modal
async function scrollChaining(engineName, freshPage, tall) {
  const read = page => page.evaluate(`[Math.round(scrollY), Math.round(document.getElementById('bike').scrollTop)]`)
  let page = await freshPage()
  await openWithKeyboard(page)
  const r = { focus: await activeLabel(page), max: await page.$eval('#bike', d => d.scrollHeight - d.clientHeight) }
  const [startPage] = await read(page)
  const pressAndRead = async key => { await press(page, key); await page.waitForTimeout(700); const [pageY, dialogTop] = await read(page); return [pageY - startPage, dialogTop] }
  r.arrows = (await pressAndRead('ArrowDown'), await pressAndRead('ArrowDown'), await pressAndRead('ArrowDown'))
  r.pageDown = await pressAndRead('PageDown')
  r.end = await pressAndRead('End')
  r.endAgain = await pressAndRead('End')
  if (tall) {
    for (let i = 0; i < 6 && (await activeLabel(page)) !== 'bike-link2'; i++) await press(page, tabKey(engineName))
    r.lastLink = await page.$eval('#bike', d => {
      const link = document.activeElement, b = link.getBoundingClientRect(), box = d.getBoundingClientRect()
      return { at: link.id, clearBelow: Math.round(box.bottom - b.bottom - 6), clearAbove: Math.round(b.top - 6 - box.top) }
    })
  }
  await page.context().close()
  page = await freshPage()
  await openWithKeyboard(page)
  const beforeWheel = await read(page)
  await page.mouse.move(4, 4); await page.mouse.wheel(0, 400); await page.waitForTimeout(700)
  const afterBackdropWheel = await read(page)
  const centre = await page.$eval('#bike', d => { const b = d.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] })
  await page.mouse.move(...centre)
  for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 2000); await page.waitForTimeout(700) }
  const afterDialogWheel = await read(page)
  r.wheel = { backdropPage: afterBackdropWheel[0] - beforeWheel[0], overDialogPage: afterDialogWheel[0] - afterBackdropWheel[0], overDialogOwn: afterDialogWheel[1] - afterBackdropWheel[1] }
  await page.context().close()
  return r
}

// Cases: modal.md#focus-after-escape-once-the-page-has-moved
const TRIGGER_AND_PAGE = `(() => {
  const trigger = document.getElementById('bike-open'), active = document.activeElement, root = document.documentElement
  const inViewport = e => { const b = e.getBoundingClientRect(); return b.height > 0 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth }
  const b = trigger.getBoundingClientRect(), centreHit = inViewport(trigger) ? document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) : null
  return { focus: (${ELEMENT_LABEL})(active), focusInViewport: active !== document.body && inViewport(active),
    triggerFocusVisible: trigger.matches(':focus-visible'), triggerTop: Math.round(b.top), triggerInViewport: inViewport(trigger), hitTestReachesTrigger: centreHit === trigger,
    scrollY: Math.round(scrollY), rootOverflow: getComputedStyle(root).overflowY, clientWidth: root.clientWidth,
    chapterLeft: Math.round(document.getElementById('study').getBoundingClientRect().left * 10) / 10 } })()`
async function focusAfterEscape(engineName, browser, style, viewport) {
  const page = await openPage(browser, inGuide(dialogExample({ style, tall: true }), style, viewport.doubled), viewport)
  const measure = () => page.evaluate(TRIGGER_AND_PAGE)
  await focusAsKeyboard(page, '#bike-open')
  const beforeOpening = await measure()
  await press(page, 'Enter'); await page.waitForTimeout(100)
  const whileOpen = await measure()
  for (let i = 0; i < 2; i++) { await press(page, 'End'); await page.waitForTimeout(600) }
  const afterEnd = await measure()
  await press(page, 'Escape')
  const atOnce = await measure()
  await page.waitForTimeout(600)
  const afterEscape = await measure()
  await press(page, tabKey(engineName)); await page.waitForTimeout(600)
  const afterNextTab = await measure()
  await page.context().close()
  return { beforeOpening, whileOpen, afterEnd, atOnce, afterEscape, afterNextTab }
}

// Cases: modal.md#what-chromiums-accessibility-tree-reports
async function chromiumAccessibility(page) {
  const session = await page.context().newCDPSession(page)
  await session.send('Accessibility.enable')
  const { root } = await session.send('DOM.getDocument', { depth: 0 })
  const backendIdOf = async selector => {
    const { nodeId } = await session.send('DOM.querySelector', { nodeId: root.nodeId, selector })
    return (await session.send('DOM.describeNode', { nodeId })).node.backendNodeId
  }
  const { nodes } = await session.send('Accessibility.getFullAXTree')
  const nodeFor = backendId => nodes.find(n => n.backendDOMNodeId === backendId)
  const dialogNode = nodeFor(await backendIdOf('#bike')), backgroundLinkNode = nodeFor(await backendIdOf('#bike-bg'))
  const property = (node, name) => node?.properties?.find(p => p.name === name)?.value?.value
  return { role: dialogNode?.role?.value, name: dialogNode?.name?.value, modal: property(dialogNode, 'modal') ?? false,
    backgroundLinkInTree: !!backgroundLinkNode && !backgroundLinkNode.ignored }
}

async function revisionCases(engineName, browser) {
  const out = { focusAfterEscape: {}, scrollWithLock: {}, compactLayout: {}, accessibility: {} }
  const REPEATS = 3
  for (const style of ['cardAuthor', 'cardLock', 'cardLockGutter', 'compact', 'compactLock']) {
    for (const [size, viewport] of [['320', NARROW], ['1280', WIDE]]) {
      const runs = []
      for (let i = 0; i < REPEATS; i++) runs.push(await focusAfterEscape(engineName, browser, style, viewport))
      out.focusAfterEscape[`${style}-${size}`] = runs
    }
  }
  for (const style of ['cardLock', 'compact', 'compactLock']) {
    for (const tall of [false, true]) {
      out.scrollWithLock[`${style}-${tall ? 'tall' : 'short'}`] = await scrollChaining(engineName, () => openPage(browser, inGuide(dialogExample({ style, tall }), style, true)), tall)
    }
  }
  for (const style of ['cardAuthor', 'compact']) {
    for (const content of ['short', 'tall', 'pt', 'de', 'ar']) {
      for (const [size, viewport] of [['320', NARROW], ['1280', WIDE]]) {
        const language = content === 'short' || content === 'tall' ? 'en' : content
        const page = await openPage(browser, inGuide(dialogExample({ language, tall: content === 'tall', style }), style, viewport.doubled), viewport)
        await openWithKeyboard(page)
        out.compactLayout[`${style}-${content}-${size}`] = { ...(await dialogGeometry(page)), focus: await activeLabel(page) }
        if (content === 'short' && size === '320') await screenshot(page, `${engineName}-revision-${style}-short-320`)
        await page.context().close()
      }
    }
  }
  const fallbackCases = [['commands', 'commands', 'form', false], ['commandsAndPopover', 'commandsAndPopover', 'form', false]]
  for (const closeControl of ['form', 'dual', 'formpop']) fallbackCases.push([`popoverOnly-${closeControl}`, 'commandsAndPopover', closeControl, true])
  for (const style of ['ua', 'cardAuthor']) {
    for (const [key, trigger, closeControl, removeCommands] of fallbackCases) {
      const markup = dialogExample({ style, trigger, closeControl })
      const page = await openPage(browser, onCopiedPage(removeCommands ? withoutInvokerCommands(markup) : markup, style, true))
      await openWithKeyboard(page); await page.waitForTimeout(200)
      const state = await dialogState(page)
      const backgroundLinkFocusable = await page.evaluate(`(() => { const link = document.getElementById('bike-bg'), previous = document.activeElement
        link.focus(); const taken = document.activeElement === link; previous.focus(); return taken })()`)
      out.accessibility[`${key}-${style}`] = { open: state.open, cssModal: state.modal, popoverOpen: state.popover, backgroundLinkFocusable,
        tree: engineName === 'chromium' ? await chromiumAccessibility(page) : null }
      await page.context().close()
    }
  }
  return out
}

async function studyCases(engineName, browser) {
  const out = { behaviour: {}, layout: {}, focusOrder: {}, scroll: {}, fallback: {}, forced: {}, touch: {} }

  for (const [where, build] of [['guide', inGuide], ['copy', onCopiedPage]]) {
    for (const [size, viewport] of [['320', NARROW], ['1280', WIDE]]) {
      const page = await openPage(browser, build(dialogExample({ style: 'cardAuthor' }), 'cardAuthor', viewport.doubled), viewport)
      out.behaviour[`${where}-${size}`] = await keyboardPointerAndInertness(engineName, page)
      await page.context().close()
    }
  }

  for (const style of STUDY_STYLES) {
    for (const content of ['short', 'tall', 'pt', 'de', 'ar']) {
      for (const [size, viewport] of [['320', NARROW], ['1280', WIDE]]) {
        for (const scheme of ['light', 'dark']) {
          if (scheme === 'dark' && !['short', 'tall'].includes(content)) continue
          const language = content === 'short' || content === 'tall' ? 'en' : content
          const markup = dialogExample({ language, tall: content === 'tall', style, closeOrder: CLOSE_ORDER[style] })
          const page = await openPage(browser, inGuide(markup, style, viewport.doubled), { ...viewport, scheme })
          await openWithKeyboard(page)
          const key = `${style}-${content}-${size}-${scheme}`
          out.layout[key] = { ...(await dialogGeometry(page)), colours: await dialogContrast(page), focus: await activeLabel(page) }
          if (size === '320' && scheme === 'light' && ['short', 'tall', 'ar'].includes(content)) await screenshot(page, `${engineName}-${key}`)
          await page.context().close()
        }
      }
    }
  }
  for (const [size, viewport] of [['320', NARROW], ['1280', WIDE]]) {
    const page = await openPage(browser, onCopiedPage(dialogExample({ style: 'cardAuthor' }), 'cardAuthor', viewport.doubled), viewport)
    await openWithKeyboard(page)
    out.layout[`copy-cardAuthor-short-${size}-light`] = await dialogGeometry(page)
    await page.context().close()
  }

  for (const closeOrder of ['first', 'last']) {
    for (const autofocus of [false, true]) {
      const page = await openPage(browser, inGuide(dialogExample({ style: 'cardAuthor', tall: true, closeOrder, autofocus }), 'cardAuthor', true))
      await openWithKeyboard(page)
      out.focusOrder[`${closeOrder}${autofocus ? '-autofocus' : ''}`] = await page.$eval('#bike', d => ({
        focus: document.activeElement.id, scrollTop: Math.round(d.scrollTop),
        headingVisible: d.querySelector('h4').getBoundingClientRect().top >= d.getBoundingClientRect().top - 0.5 }))
      await page.context().close()
    }
  }

  for (const style of ['card', 'cardAuthor']) {
    for (const tall of [false, true]) {
      out.scroll[`${style}-${tall ? 'tall' : 'short'}`] = await scrollChaining(engineName, () => openPage(browser, inGuide(dialogExample({ style, tall }), style, true)), tall)
    }
  }

  const runOnCopiedPage = async (key, html, style, run) => {
    const page = await openPage(browser, onCopiedPage(html, style, true))
    try { out.fallback[key] = await run(page) } finally { await page.context().close() }
  }
  const openAndDismiss = async page => {
    const r = {}
    await openWithKeyboard(page); await page.waitForTimeout(200)
    r.opened = await dialogState(page)
    r.renderedText = await page.$eval('#bike', d => d.getClientRects().length ? d.innerText.replace(/\s+/g, ' ').trim().length : 0)
    r.box = r.opened.visible ? await page.$eval('#bike', d => { const b = d.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(innerHeight - b.bottom), scrolls: d.scrollHeight - d.clientHeight, overflow: getComputedStyle(d).overflowY } }) : null
    r.backgroundFocusable = await page.evaluate(`(() => { const link = document.getElementById('bike-bg'), previous = document.activeElement
      link.focus(); const taken = document.activeElement === link; if (previous && previous !== document.body) previous.focus(); return taken })()`)
    if (r.opened.open || r.opened.popover) {
      r.tab = []
      for (let i = 0; i < 4; i++) { await press(page, tabKey(engineName)); r.tab.push(await activeLabel(page)) }
      await focusAsKeyboard(page, '#bike-close'); await press(page, 'Enter'); await page.waitForTimeout(100)
      r.closeButton = await dialogState(page)
      if (!(r.closeButton.open || r.closeButton.popover)) await openWithKeyboard(page)
      await press(page, 'Escape'); r.escape = await dialogState(page)
      await openWithKeyboard(page)
      await page.mouse.click(4, 4); r.outside = await dialogState(page)
    }
    return r
  }
  for (const style of ['ua', 'cardAuthor']) {
    for (const tall of [false, true]) {
      const suffix = `${style}-${tall ? 'tall' : 'short'}`
      await runOnCopiedPage(`commands-${suffix}`, dialogExample({ style, tall }), style, openAndDismiss)
      await runOnCopiedPage(`removed-${suffix}`, withoutInvokerCommands(dialogExample({ style, tall })), style, openAndDismiss)
      for (const closeControl of ['form', 'dual', 'formpop']) {
        const markup = dialogExample({ style, tall, trigger: 'commandsAndPopover', closeControl })
        await runOnCopiedPage(`hybrid-${closeControl}-${suffix}`, markup, style, openAndDismiss)
        await runOnCopiedPage(`hybridRemoved-${closeControl}-${suffix}`, withoutInvokerCommands(markup), style, openAndDismiss)
      }
    }
  }
  for (const [key, html] of [['form-type', triggerInBookingForm('commands')], ['form-type-removed', withoutInvokerCommands(triggerInBookingForm('commands'))],
    ['form-notype', triggerInBookingForm('commandsWithoutType')], ['form-notype-removed', withoutInvokerCommands(triggerInBookingForm('commandsWithoutType'))],
    ['form-hybrid-removed', withoutInvokerCommands(triggerInBookingForm('commandsAndPopover'))]]) {
    await runOnCopiedPage(key, html, 'cardAuthor', async page => {
      await openWithKeyboard(page); await page.waitForTimeout(300)
      return dialogState(page)
    })
  }
  await runOnCopiedPage('details', disclosureExample(), 'cardAuthor', async page => {
    const r = {}
    await openWithKeyboard(page)
    r.open = await page.$eval('#bike-details', d => d.open)
    await press(page, tabKey(engineName)); r.next = await activeLabel(page)
    await press(page, 'Shift+' + tabKey(engineName)); await press(page, ' ')
    r.spaceClosed = !(await page.$eval('#bike-details', d => d.open))
    r.url = (await dialogState(page)).url
    return r
  })
  await runOnCopiedPage('link', linkedSectionExample(), 'cardAuthor', async page => {
    await openWithKeyboard(page); await page.waitForTimeout(200)
    return page.evaluate(`(() => { const s = document.getElementById('bike-section').getBoundingClientRect()
      return { url: location.hash, targetTop: Math.round(s.top), inView: s.top >= 0 && s.top < innerHeight, focus: (${ELEMENT_LABEL})(document.activeElement) } })()`)
  })

  if (engineName !== 'webkit') {
    for (const style of STUDY_STYLES) {
      const page = await openPage(browser, inGuide(dialogExample({ style, closeOrder: CLOSE_ORDER[style] }), style, false), { ...WIDE, forced: true })
      await openWithKeyboard(page)
      const geometry = await dialogGeometry(page)
      out.forced[style] = { border: geometry.border, outline: geometry.outline, focus: await activeLabel(page),
        ring: await page.evaluate('(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle + " " + s.outlineWidth })()') }
      await screenshot(page, `${engineName}-${style}-forced`)
      await page.context().close()
    }
  }

  for (const style of ['ua', 'cardAuthor']) {
    const page = await openPage(browser, onCopiedPage(dialogExample({ style }), style, true), { touch: true })
    const r = out.touch[style] = {}
    await page.tap('#bike-open'); r.tap = await dialogState(page)
    await page.touchscreen.tap(4, 4); r.outside = await dialogState(page)
    await page.tap('#bike-close'); r.closeAtOnce = await activeLabel(page); await page.waitForTimeout(100); r.close = await dialogState(page)
    await page.context().close()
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
  const result = { rev: REV, parts: selectedParts, bytes: { grid: compactLength(GRID_LAYOUT), float: compactLength(FLOAT_LAYOUT),
    cardOnModal: compactLength(CARD_ON_MODAL), compactSize: compactLength(COMPACT_SIZE), pageLock: compactLength(PAGE_LOCK) } }
  for (const [engineName, browserType] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]]) {
    if (!selectedEngines.includes(engineName)) continue
    const run = async browser => {
      try {
        result[engineName] = { version: browser.version(),
          ...(selectedParts.includes('study') ? await studyCases(engineName, browser) : {}),
          ...(selectedParts.includes('revision') ? { revision: await revisionCases(engineName, browser) } : {}) }
      } finally { await browser.close() }
    }
    if (engineName === 'firefox') await withFirefox(run)
    else await run(await browserType.launch())
  }
  console.log(JSON.stringify(result, null, 1))
})().catch(e => { console.error(e); process.exit(1) })
