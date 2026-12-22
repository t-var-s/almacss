// references/tests.yaml modal-recipe
const { test, expect, guide } = require('./fixture.cjs')
const { readFileSync } = require('node:fs')
const alma = readFileSync(require.resolve('../alma.css'), 'utf8')
const styleguide = readFileSync(require.resolve('../styleguide.html'), 'utf8')

const next = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
const example = '#modals .example[data-recipe="modal"]'
const opener = '[command="show-modal"]'
const site = 'http://alma.test/'

async function listings(browser) {
  const page = await browser.newPage()
  await page.goto(guide)
  const sources = await page.locator(example + ' > .source code').allTextContents()
  await page.close()
  return sources
}

const filler = Array.from({ length: 10 }, (_, i) => `<p>Departure board ${i + 1}. Ferries leave every twenty minutes through the day and every hour after midnight.</p>`).join('')

function copyPage(html, css, { following = true, lang = 'en', dir = 'ltr' } = {}) {
  const after = '<p data-after>Read the <a href="#fares">fares</a> before you travel.</p>'
  const body = filler + '<main data-copy>' + html + (following ? after : '') + '</main>' + (following ? '' : after) + filler + '<p id="fares">Single tickets cost 1.40.</p>'
  return '<!doctype html><html lang="' + lang + '" dir="' + dir + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>Ferry</title><link rel="stylesheet" href="alma.css"><link rel="stylesheet" href="site.css"></head><body class="page">' + body + '</body></html>'
}

async function standalone(browser, files, options = {}) {
  const context = await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce', ...options })
  const page = await context.newPage()
  await page.route('**/*', route => {
    const body = files[new URL(route.request().url()).pathname]
    return body === undefined ? route.abort() : route.fulfill({ body, contentType: body.startsWith('<!doctype') ? 'text/html' : 'text/css' })
  })
  return { context, page }
}

const versions = {
  de: { lang: 'de', dir: 'ltr', heading: 'Fahrradmitnahmebestimmungen', paragraph: 'Fahrradabstellplätze befinden sich auf dem Unterdeck. Schieben Sie Ihr Fahrrad nach den Fußgängern an Bord und bleiben Sie während der Überfahrt in seiner Nähe.' },
  ar: { lang: 'ar', dir: 'rtl', heading: 'الدراجات على متن العبارة', paragraph: 'تسافر الدراجات القابلة للطي في أي وقت. ادفع دراجتك إلى العبارة بعد الركاب المشاة وابق بجانبها طوال الرحلة.' },
}
function lengthen(page, version) {
  return page.evaluate(({ heading, paragraph }) => {
    const dialog = document.querySelector('#bike-rules')
    document.getElementById(dialog.getAttribute('aria-labelledby')).textContent = heading
    for (let i = 0; i < 12; i++) dialog.append(Object.assign(document.createElement('p'), { textContent: paragraph }))
    const last = dialog.appendChild(document.createElement('p'))
    last.append('See the ', Object.assign(document.createElement('a'), { href: '#fares', textContent: 'fares' }), '.')
  }, version)
}

const readOpen = () => {
  const dialog = document.querySelector('#bike-rules')
  const button = dialog.querySelector('.delete')
  const heading = document.getElementById(dialog.getAttribute('aria-labelledby'))
  const box = element => element.getBoundingClientRect()
  const [frame, close, title] = [box(dialog), box(button), box(heading)]
  const style = getComputedStyle(button)
  const reach = parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
  const dialogStyle = getComputedStyle(dialog)
  const [left, top] = [frame.left + parseFloat(dialogStyle.borderLeftWidth), frame.top + parseFloat(dialogStyle.borderTopWidth)]
  const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  const rtl = getComputedStyle(dialog).direction === 'rtl'
  const rowGap = parseFloat(dialogStyle.rowGap)
  const headingRowBottom = Math.max(title.bottom, box(button.closest('form')).bottom)
  const paragraphs = [...dialog.querySelectorAll(':scope > p')].map(box)
  const paragraphGaps = paragraphs.map((paragraph, i) => paragraph.top - (i ? paragraphs[i - 1].bottom : headingRowBottom))
  return { modal: dialog.matches(':modal'), focus: document.activeElement === button, visible: button.matches(':focus-visible'), outline: style.outlineStyle,
    rhythm: Math.abs(rowGap - parseFloat(dialogStyle.fontSize)) <= 0.5 && paragraphGaps.length > 1 && paragraphGaps.every(gap => Math.abs(gap - rowGap) <= 0.5),
    ring: close.left - reach >= left - 0.5 && close.right + reach <= left + dialog.clientWidth + 0.5 && close.top - reach >= top - 0.5 && close.bottom + reach <= top + dialog.clientHeight + 0.5 &&
      close.top - reach >= 0 && close.bottom + reach <= innerHeight,
    window: frame.left >= 0 && frame.top >= 0 && frame.right <= document.documentElement.clientWidth + 0.5 && frame.bottom <= innerHeight + 0.5,
    top: dialog.scrollTop, sideways: dialog.scrollWidth > dialog.clientWidth || document.documentElement.scrollWidth > document.documentElement.clientWidth,
    overlap: meets(title, close), end: rtl ? close.right <= title.left + 0.5 : close.left >= title.right - 0.5, size: Math.min(close.width, close.height),
    lock: getComputedStyle(document.documentElement).overflow, tall: dialog.scrollHeight > dialog.clientHeight, y: scrollY }
}

const readBehind = selector => {
  const behind = document.querySelector(selector)
  const trigger = document.querySelector('[command="show-modal"]')
  behind.focus()
  const box = trigger.getBoundingClientRect()
  const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
  return { refused: document.activeElement !== behind, hidden: hit !== trigger && !trigger.contains(hit) }
}

const readReturn = () => {
  const trigger = document.querySelector('[command="show-modal"]')
  const box = trigger.getBoundingClientRect()
  const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
  const outline = getComputedStyle(trigger)
  const outlineReach = parseFloat(outline.outlineWidth) + Math.max(0, parseFloat(outline.outlineOffset))
  return { open: document.querySelector('#bike-rules').open, focus: document.activeElement === trigger, visible: trigger.matches(':focus-visible'),
    shown: box.top >= 0 && box.bottom <= innerHeight && (hit === trigger || trigger.contains(hit)),
    indicator: outline.outlineStyle !== 'none' && parseFloat(outline.outlineWidth) > 0 && box.top - outlineReach >= 0 && box.bottom + outlineReach <= innerHeight &&
      box.left - outlineReach >= 0 && box.right + outlineReach <= document.documentElement.clientWidth,
    lock: getComputedStyle(document.documentElement).overflow, y: scrollY }
}

async function walk(page, browserName, label, { behind, tall, rtl }) {
  const trigger = page.locator(opener)
  const dialog = page.locator('#bike-rules')
  await trigger.scrollIntoViewIfNeeded()
  await trigger.focus()
  const [url, y] = [page.url(), await page.evaluate(() => scrollY)]
  await page.keyboard.press('Enter')
  await expect(dialog, label).toBeVisible()
  const open = await page.evaluate(readOpen)
  expect(open, label + ' ' + JSON.stringify(open)).toMatchObject({ modal: true, focus: true, visible: true, rhythm: true, ring: true, window: true, top: 0, sideways: false, overlap: false, end: true, lock: 'hidden', y })
  expect(open.outline, label).not.toBe('none')
  expect(open.size, label).toBeGreaterThanOrEqual(24)
  if (tall) expect(open.tall, label + ' scrolls inside').toBe(true)
  expect(page.url(), label).toBe(url)
  expect(await page.evaluate(readBehind, behind), label).toEqual({ refused: true, hidden: true })
  const viewport = page.viewportSize()
  await page.mouse.click(rtl ? viewport.width - 3 : 3, viewport.height / 2)
  expect(await dialog.evaluate(el => el.open), label + ' backdrop').toBe(true)
  await page.locator('#bike-rules .delete').focus()

  for (const key of [next(browserName), 'Shift+' + next(browserName)]) {
    const stops = []
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press(key)
      stops.push(await page.evaluate(() => {
        const active = document.activeElement
        const dialog = document.querySelector('#bike-rules')
        return !active || active === document.body ? 'browser' : active === dialog ? 'dialog' : dialog.contains(active) ? (active.matches('.delete') ? 'close' : 'inside') : 'page'
      }))
    }
    expect(stops, label + ' ' + key).not.toContain('page')
    expect(stops, label + ' ' + key).toContain('close')
    if (tall) expect(stops, label + ' ' + key).toContain('inside')
  }
  await page.locator('#bike-rules .delete').focus()
  await page.evaluate(() => { document.querySelector('#bike-rules').scrollTop = 0 })

  for (let i = 0; i < 2; i++) {
    await page.keyboard.press('End')
    await page.waitForTimeout(600)
  }
  expect(await page.evaluate(() => scrollY), label + ' End').toBe(y)
  if (tall) {
    const dialogEnd = await dialog.evaluate(el => ({ reached: el.scrollTop + el.clientHeight, end: el.scrollHeight }))
    expect(dialogEnd.reached, label + ' End reaches the dialog end').toBeGreaterThanOrEqual(dialogEnd.end - 1)
  }
  await page.keyboard.press('Escape')
  await expect(dialog, label).toBeHidden()
  expect(await page.evaluate(readReturn), label + ' Escape').toEqual({ open: false, focus: true, visible: true, shown: true, indicator: true, lock: 'visible', y })

  for (const key of ['Enter', 'Space']) {
    await page.keyboard.press('Enter')
    await expect(page.locator('#bike-rules .delete'), label + ' ' + key).toBeFocused()
    await page.keyboard.press(key)
    await expect(dialog, label + ' ' + key).toBeHidden()
    expect(await page.evaluate(readReturn), label + ' ' + key).toEqual({ open: false, focus: true, visible: true, shown: true, indicator: true, lock: 'visible', y })
    expect(page.url(), label + ' ' + key).toBe(url)
  }
  await page.mouse.move(viewport.width / 2, viewport.height / 2)
  await page.mouse.wheel(0, 300)
  await expect.poll(() => page.evaluate(() => scrollY), label + ' scrolls after closing').toBeGreaterThan(y)
}

const sizes = [[320, '200%'], [1280, '']]

test('the guide marks the recipe beside its example and lists HTML that keeps what readers must know outside the dialog', async ({ browser }) => {
  for (const javaScriptEnabled of [false, true]) {
    const context = await browser.newContext({ javaScriptEnabled })
    const page = await context.newPage()
    await page.goto(guide)
    const found = await page.evaluate(example => {
      const frame = document.querySelector(example)
      const preview = frame.querySelector(':scope > .preview')
      const chapter = frame.closest('.chapter')
      const dialog = preview.querySelector('dialog')
      const trigger = preview.querySelector('[command]')
      let note = frame.previousElementSibling
      while (note && !note.matches('.note')) note = note.previousElementSibling
      const outside = [...preview.children].filter(child => child !== dialog).map(child => child.textContent).join(' ')
      return {
        chapters: [...document.querySelectorAll('main > .chapter')].map(chapter => chapter.id).slice(2, 5),
        nav: [...document.querySelectorAll('.nav a')].map(link => link.hash).slice(2, 5),
        title: chapter.querySelector('h2').textContent,
        mark: note?.nextElementSibling === frame && /Outside the core/.test(note.querySelector('.tag')?.textContent) && /invoker commands/.test(note.textContent),
        unmarked: !/Outside the core|invoker commands/i.test(preview.textContent),
        trigger: [trigger.type, trigger.getAttribute('command'), trigger.getAttribute('commandfor') === dialog.id, trigger.className],
        dialog: [dialog.className, dialog.open, !dialog.closest('form'), dialog.querySelectorAll('form').length],
        order: [...dialog.children].slice(0, 2).map(child => child.tagName + (child.matches('form[method="dialog"]') ? ' dialog' : '')),
        first: dialog.querySelector('a[href], button, input, select, textarea, [tabindex]')?.matches('form[method="dialog"] > .delete'),
        named: document.getElementById(dialog.getAttribute('aria-labelledby')) === dialog.querySelector('h4'),
        essential: outside.includes(dialog.querySelector('p').textContent.trim()),
        helpers: preview.querySelectorAll('script, style, [popover], [popovertarget], [onclick]').length,
        classes: [...new Set([...preview.querySelectorAll('[class]')].flatMap(element => [...element.classList]))],
        css: document.querySelector('style[data-recipe="modal"]').textContent,
        own: [...document.querySelector('style[data-recipe="modal"]').sheet.cssRules].map(rule => rule.selectorText),
        sources: [...frame.querySelectorAll(':scope > .source')].map(source => source.querySelector('.kicker').textContent),
      }
    }, example)
    const label = javaScriptEnabled ? 'script' : 'no script'
    expect(found, label).toMatchObject({ chapters: ['buttons', 'modals', 'tags'], nav: ['#buttons', '#modals', '#tags'], title: 'Modals', mark: true, unmarked: true,
      trigger: ['button', 'show-modal', true, 'button'], dialog: ['bike-rules card card-content', false, true, 1], order: ['H4', 'FORM dialog'], first: true, named: true,
      essential: true, helpers: 0, sources: javaScriptEnabled ? ['HTML', 'Author CSS'] : [] })
    expect(found.classes.filter(name => !new RegExp('\\.' + name + '(?![\\w-])').test(alma + found.css)), label).toEqual([])
    expect(found.classes.filter(name => !new RegExp('\\.' + name + '(?![\\w-])').test(alma)), label).toEqual(['bike-rules'])
    expect(found.own).toContain('html:has(dialog.bike-rules:modal)')
    expect(found.own.filter(selector => selector.startsWith('html')), label).toEqual(['html:has(dialog.bike-rules:modal)'])
    expect(found.own.join(' '), label).not.toMatch(/popover/)
    expect(alma).not.toMatch(/bike-rules|:modal/)
    await expect(page.locator(example + ' > .preview > p').first(), label).toContainText('Folding bicycles travel at any time')
    await expect(page.locator(example + ' > .preview > p').first(), label).toBeVisible()
    if (javaScriptEnabled) {
      const [html, css] = await page.locator(example + ' > .source code').allTextContents()
      expect(html, label).not.toMatch(/Outside the core|invoker/i)
      expect(html.split('<dialog')[0], label).toContain('Other bicycles travel outside 7:00 to 9:30 and 17:00 to 19:30.')
      expect(html, label).toMatch(/<button class="button" type="button" command="show-modal" commandfor="bike-rules">/)
      expect(css, label).toMatch(/^\.bike-rules \{/)
    }
    await context.close()
  }
})

test('in the guide without a script, the keyboard opens and closes the modal and returns to a trigger in view', async ({ browser, browserName }) => {
  test.setTimeout(180_000)
  for (const [width, root] of sizes) for (const scheme of ['light', 'dark']) {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width, height: 800 }, colorScheme: scheme, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto(guide)
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    await walk(page, browserName, ['guide', width, root || '100%', scheme].join(' '), { behind: '.nav a[href="#tags"]' })
    await context.close()
  }
})

test('with the guide’s script, a tall modal still leaves the page where it was', async ({ browser, browserName }) => {
  test.setTimeout(120_000)
  for (const [width, root] of sizes) {
    const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto(guide)
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    const listing = await page.locator(example + ' > .source code').first().textContent()
    await lengthen(page, versions.de)
    await walk(page, browserName, ['script', width, root || '100%'].join(' '), { behind: example + ' .copy', tall: true })
    expect(await page.locator(example + ' > .source code').first().textContent()).toBe(listing)
    await context.close()
  }
})

test('a copy on its own page works the same, short or tall, translated, in both schemes and with or without a following sibling', async ({ browser, browserName }) => {
  test.setTimeout(300_000)
  const [html, css] = await listings(browser)
  const cases = [['short', null, true], ['short', null, false], ['tall', versions.de, true], ['tall', versions.ar, false]]
  for (const [width, root] of sizes) for (const scheme of ['light', 'dark']) for (const [length, version, following] of cases) {
    if (scheme === 'dark' && !following) continue
    const files = { '/alma.css': alma, '/site.css': css, '/': copyPage(html, css, { following, lang: version?.lang, dir: version?.dir }) }
    const { context, page } = await standalone(browser, files, { viewport: { width, height: 800 }, colorScheme: scheme })
    await page.goto(site)
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    if (version) await lengthen(page, version)
    const label = ['copy', width, root || '100%', scheme, length, version?.lang ?? 'en', following ? 'followed' : 'last'].join(' ')
    expect(await page.evaluate(() => !document.querySelector('#bike-rules').closest('form')), label).toBe(true)
    await walk(page, browserName, label, { behind: '[data-after] a', tall: length === 'tall', rtl: version?.dir === 'rtl' })
    await context.close()
  }
})

test('a click or a tap opens the modal with the close button focused, the backdrop keeps it open and the close button dismisses it', async ({ browser, browserName }) => {
  const [html, css] = await listings(browser)
  const files = { '/alma.css': alma, '/styleguide.html': styleguide, '/site.css': css, '/': copyPage(html, css) }
  for (const way of ['click', 'tap']) for (const view of ['guide', 'copy']) {
    const { context, page } = await standalone(browser, files, { hasTouch: way === 'tap', viewport: { width: 390, height: 800 } })
    await page.goto(site + (view === 'guide' ? 'styleguide.html' : ''))
    const label = way + ' ' + view
    const [trigger, dialog, close] = [page.locator(opener), page.locator('#bike-rules'), page.locator('#bike-rules .delete')]
    await trigger.scrollIntoViewIfNeeded()
    const [url, y] = [page.url(), await page.evaluate(() => scrollY)]
    await trigger[way]()
    await expect(close, label).toBeFocused()
    expect(await dialog.evaluate(el => el.matches(':modal')), label).toBe(true)
    if (way === 'tap') await page.touchscreen.tap(3, 400)
    else await page.mouse.click(3, 400)
    expect(await dialog.evaluate(el => el.open), label + ' backdrop').toBe(true)
    await close[way]()
    await expect(dialog, label).toBeHidden()
    expect([page.url(), await page.evaluate(() => scrollY), await page.evaluate(() => getComputedStyle(document.documentElement).overflow)], label).toEqual([url, y, 'visible'])
    if (browserName === 'webkit') await expect.poll(() => page.evaluate(() => [document.body, document.querySelector('[command="show-modal"]')].includes(document.activeElement)), label).toBe(true)
    else await expect(trigger, label).toBeFocused()
    await context.close()
  }
})

test('where commands are missing the trigger does nothing, submits nothing and leaves the essentials on screen', async ({ browser }) => {
  const [html, css] = await listings(browser)
  const inForm = copyPage('<form action="booked.html">' + html.replace(/<dialog[\s\S]*<\/dialog>/, '') + '</form>' + html.match(/<dialog[\s\S]*<\/dialog>/)[0], css)
  const files = { '/alma.css': alma, '/site.css': css, '/': copyPage(html, css), '/form': inForm }
  for (const path of ['', 'form']) for (const commands of [true, false]) {
    const { context, page } = await standalone(browser, files, { viewport: { width: 320, height: 800 } })
    await page.goto(site + path)
    await page.evaluate(() => document.documentElement.style.fontSize = '200%')
    const label = (path || 'page') + (commands ? ' with commands' : ' without commands')
    if (!commands) await page.evaluate(() => { for (const element of document.querySelectorAll('[command], [commandfor]')) { element.removeAttribute('command'); element.removeAttribute('commandfor') } })
    const trigger = page.locator('button.button')
    await trigger.scrollIntoViewIfNeeded()
    const url = page.url()
    await trigger.focus()
    await page.keyboard.press('Enter')
    if (commands) {
      await expect(page.locator('#bike-rules .delete'), label).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(trigger, label).toBeFocused()
    } else {
      expect(await page.locator('#bike-rules').evaluate(el => el.open), label).toBe(false)
      await expect(trigger, label).toBeFocused()
      await trigger.click()
      expect(await page.locator('#bike-rules').evaluate(el => el.open), label + ' click').toBe(false)
    }
    expect(page.url(), label).toBe(url)
    const essentials = page.locator('[data-copy] p').filter({ hasText: 'Other bicycles travel outside 7:00 to 9:30 and 17:00 to 19:30.' }).first()
    await expect(essentials, label).toBeInViewport()
    await context.close()
  }
})

test('forced colours keep the dialog’s edge and the close button’s indicator', async ({ browser, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit does not paint forced colours under emulation.')
  const [html, css] = await listings(browser)
  const files = { '/alma.css': alma, '/styleguide.html': styleguide, '/site.css': css, '/': copyPage(html, css) }
  for (const view of ['guide', 'copy']) for (const scheme of ['light', 'dark']) {
    const { context, page } = await standalone(browser, files, { forcedColors: 'active', colorScheme: scheme })
    await page.goto(site + (view === 'guide' ? 'styleguide.html' : ''))
    await page.locator(opener).focus()
    await page.keyboard.press('Enter')
    const found = await page.evaluate(() => {
      const dialog = document.querySelector('#bike-rules')
      const [edge, ring] = [getComputedStyle(dialog), getComputedStyle(dialog.querySelector('.delete'))]
      return { edge: [edge.borderTopStyle, parseFloat(edge.borderTopWidth) >= 1, edge.borderTopColor !== edge.backgroundColor], ring: [ring.outlineStyle, parseFloat(ring.outlineWidth) >= 2] }
    })
    expect(found, view + ' ' + scheme).toEqual({ edge: ['solid', true, true], ring: ['solid', true] })
    await context.close()
  }
})

test('the dialog’s text keeps its contrast in both schemes', async ({ browser }) => {
  for (const scheme of ['light', 'dark']) {
    const context = await browser.newContext({ javaScriptEnabled: false, colorScheme: scheme })
    const page = await context.newPage()
    await page.goto(guide)
    await page.locator(opener).focus()
    await page.keyboard.press('Enter')
    const ratio = await page.locator('#bike-rules').evaluate(dialog => {
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      const rgb = color => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3) }
      const luminance = c => c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
      const style = getComputedStyle(dialog.querySelector('p'))
      const [a, b] = [luminance(rgb(style.color)), luminance(rgb(getComputedStyle(dialog).backgroundColor))].sort((x, y) => y - x)
      return (a + 0.05) / (b + 0.05)
    })
    expect(ratio, scheme).toBeGreaterThanOrEqual(7)
    await context.close()
  }
})

test('other dialogs keep their own styles and leave the page free to scroll', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  const plain = '<dialog id="plain"><p>Plain dialog</p><form method="dialog"><button>OK</button></form></dialog>'
  const read = () => {
    const dialog = document.querySelector('#plain')
    dialog.showModal()
    const style = getComputedStyle(dialog)
    const found = { lock: getComputedStyle(document.documentElement).overflow, styles: ['display', 'margin', 'padding', 'border', 'maxWidth', 'maxHeight', 'position'].map(key => style[key]) }
    dialog.close()
    return found
  }
  await page.goto(guide)
  await page.evaluate(plain => document.body.insertAdjacentHTML('beforeend', plain), plain)
  const inGuide = await page.evaluate(read)
  const notice = () => { const style = getComputedStyle(document.querySelector('.ferry-notice')); return [style.position, style.display, style.margin, style.padding] }
  const before = await page.evaluate(notice)
  await page.locator(opener).focus()
  await page.keyboard.press('Enter')
  expect(await page.evaluate(notice)).toEqual(before)
  await page.keyboard.press('Escape')
  await page.evaluate(plain => {
    for (const style of document.querySelectorAll('style')) style.remove()
    document.body.innerHTML = plain
  }, plain)
  expect(inGuide).toEqual({ lock: 'visible', styles: (await page.evaluate(read)).styles })
  expect((await page.evaluate(read)).lock).toBe('visible')
  await context.close()
})
