// See popover-card in references/tests.yaml.
const { test, expect, guide } = require('./fixture.cjs')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const alma = readFileSync(join(__dirname, '../alma.css'), 'utf8')
const styleguide = readFileSync(join(__dirname, '../styleguide.html'), 'utf8')

const next = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
const example = '.example[data-recipe="pier-note"]'
const origin = 'http://alma.test/'
const settle = page => page.waitForTimeout(150)

const listings = async page => page.locator(example + ' > .source code').allTextContents()

const german = {
  lang: 'de', dir: 'ltr', show: 'Wo ist Anleger 2?', close: 'Schließen',
  text: Array(6).fill('Anleger 2 liegt hinter der Fahrkartenhalle auf der linken Seite. Der stufenlose Zugang führt durch Tor B, und Fahrräder werden außerhalb der Hauptverkehrszeiten über die Rampe neben dem Wartebereich mitgenommen.').join(' '),
}
const arabic = { lang: 'ar', dir: 'rtl', show: 'أين الرصيف 2؟', close: 'إغلاق', text: 'الرصيف 2 بعد قاعة التذاكر على اليسار. الدخول بدون درج من البوابة ب.' }
const translate = (html, { show, close, text }) => html
  .replace('Where is pier 2?', show).replace('aria-label="Close"', `aria-label="${close}"`)
  .replace(/<p>Pier 2[^<]*<\/p>/, `<p>${text}</p>`)

const documentFor = (html, { lang = 'en', dir = 'ltr', root = '' } = {}) => `<!doctype html>
<html lang="${lang}" dir="${dir}"${root ? ` style="font-size: ${root}"` : ''}>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Pier</title>
<link rel="stylesheet" href="alma.css"><link rel="stylesheet" href="site.css"></head>
<body class="page">${html}</body>
</html>`
async function site(browser, files, { viewport = { width: 1280, height: 800 }, hasTouch = false, colorScheme = 'light', javaScriptEnabled = false } = {}) {
  const context = await browser.newContext({ viewport, hasTouch, colorScheme, javaScriptEnabled })
  await context.route(origin + '**', route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/alma.css') return route.fulfill({ body: files.alma ?? alma, contentType: 'text/css' })
    if (path === '/site.css') return route.fulfill({ body: files.css ?? '', contentType: 'text/css' })
    if (files[path] !== undefined) return route.fulfill({ body: files[path], contentType: 'text/html' })
    return route.abort()
  })
  const page = await context.newPage()
  return { page, context }
}

const placement = card => {
  const box = card.getBoundingClientRect()
  const button = card.querySelector('.delete')
  const style = getComputedStyle(button)
  const reach = 6
  const close = button.getBoundingClientRect()
  const inner = { left: box.left + card.clientLeft, top: box.top + card.clientTop }
  inner.right = inner.left + card.clientWidth
  inner.bottom = inner.top + card.clientHeight
  const centre = document.elementFromPoint(close.left + close.width / 2, close.top + close.height / 2)
  const cardStyle = getComputedStyle(card)
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  return {
    open: card.matches(':popover-open'), vw: innerWidth, vh: innerHeight, rem,
    left: box.left, right: innerWidth - box.right, top: box.top, bottom: innerHeight - box.bottom, width: box.width, height: box.height,
    border: [cardStyle.borderTopWidth, cardStyle.borderTopStyle, cardStyle.borderTopColor === cardStyle.color],
    padding: parseFloat(cardStyle.paddingTop) / parseFloat(cardStyle.fontSize),
    indicator: close.left - reach >= Math.max(0, inner.left) - 0.5 && close.right + reach <= Math.min(innerWidth, inner.right) + 0.5 &&
      close.top - reach >= Math.max(0, inner.top) - 0.5 && close.bottom + reach <= Math.min(innerHeight, inner.bottom) + 0.5,
    topmost: !!centre && button.contains(centre), ringOutline: style.outlineStyle,
    scrolls: card.scrollHeight > card.clientHeight + 1, overflow: cardStyle.overflowY,
    sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    cardSideways: card.scrollWidth - card.clientWidth,
  }
}
function expectPlaced(found, label) {
  expect(found.open, label).toBe(true)
  for (const [side, room] of [['left', found.vw], ['right', found.vw], ['top', found.vh], ['bottom', found.vh]]) {
    expect(found[side], label + ' ' + side).toBeGreaterThanOrEqual(0.04 * room - 0.5)
  }
  expect(Math.abs(found.left - found.right), label + ' centred across').toBeLessThanOrEqual(1)
  expect(Math.abs(found.top - found.bottom), label + ' centred down').toBeLessThanOrEqual(1)
  expect(found.width, label).toBeLessThanOrEqual(28 * found.rem + 0.5)
  expect(found.border, label).toEqual(['1px', 'solid', true])
  expect(found.padding, label).toBeCloseTo(1, 2)
  expect(found.indicator, label).toBe(true)
  expect(found.topmost, label).toBe(true)
  expect(found.sideways, label).toBe(0)
  expect(found.cardSideways, label).toBeLessThanOrEqual(0)
}

test('the guide shows a closed card, explicit show and hide buttons and nothing the script adds', async ({ browser }) => {
  for (const javaScriptEnabled of [false, true]) {
    const context = await browser.newContext({ javaScriptEnabled })
    const page = await context.newPage()
    await page.goto(guide)
    const found = await page.evaluate(example => {
      const preview = document.querySelector(example + ' > .preview')
      const card = preview.querySelector('[popover]')
      const buttons = [...preview.querySelectorAll('[popovertarget]')]
      return {
        nav: [...document.querySelectorAll('.nav a')].map(link => link.hash).join(' '),
        chapter: preview.closest('.chapter').id,
        card: { classes: card.className, popover: card.getAttribute('popover'), unique: document.querySelectorAll('#' + CSS.escape(card.id)).length,
          open: card.matches(':popover-open'), shown: card.getClientRects().length },
        buttons: buttons.map(button => ({ type: button.getAttribute('type'), target: button.getAttribute('popovertarget') === card.id,
          action: button.getAttribute('popovertargetaction'), inside: card.contains(button), autofocus: button.autofocus,
          shown: button.getClientRects().length > 0 })),
        helpers: preview.querySelectorAll('script, style, [onclick], [data-recipe]').length,
        focus: document.activeElement === document.body,
      }
    }, example)
    const label = 'script ' + javaScriptEnabled
    expect(found.nav, label).toContain('#cards #popovers #page')
    expect(found.chapter, label).toBe('popovers')
    expect(found.card, label).toEqual({ classes: 'card card-content pier-note', popover: '', unique: 1, open: false, shown: 0 })
    expect(found.buttons, label).toEqual([
      { type: 'button', target: true, action: 'show', inside: false, autofocus: false, shown: true },
      { type: 'button', target: true, action: 'hide', inside: true, autofocus: true, shown: false },
    ])
    expect(found.helpers, label).toBe(0)
    expect(found.focus, label).toBe(true)
    expect(await page.locator(example + ' .delete').getAttribute('aria-label'), label).toBe('Close')
    await expect(page.locator(example + ' .delete > span[aria-hidden="true"]')).toHaveText('×')
    await context.close()
  }
})

test('opening by keyboard focuses the named close button, and Space or Escape returns focus to the trigger', async ({ browser, browserName }) => {
  for (const javaScriptEnabled of [false, true]) for (const [width, root] of [[1280, ''], [320, '200%']]) {
    const context = await browser.newContext({ javaScriptEnabled, viewport: { width, height: width > 400 ? 800 : 640 } })
    const page = await context.newPage()
    await page.goto(guide)
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    const label = `script ${javaScriptEnabled} ${width} ${root || '100%'}`
    const trigger = page.locator(example + ' [popovertargetaction="show"]')
    const card = page.locator(example + ' [popover]')
    const close = card.locator('.delete')
    for (const key of ['Space', 'Escape']) {
      await trigger.focus()
      const y = await page.evaluate(() => scrollY)
      await page.keyboard.press('Enter')
      await expect(card, label).toBeVisible()
      await expect(close, label).toBeFocused()
      await expect(close, label).toHaveAccessibleName('Close')
      expect(await close.evaluate(el => el.matches(':focus-visible')), label).toBe(true)
      expectPlaced(await card.evaluate(placement), label + ' ' + key)
      await settle(page)
      expect(await page.evaluate(() => scrollY), label).toBe(y)
      await page.keyboard.press(key)
      await expect(card, label + ' ' + key).toBeHidden()
      await expect(trigger, label + ' ' + key).toBeFocused()
      expect(page.url(), label).toBe(guide)
    }
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(close, label).toBeFocused()
    await page.keyboard.press(next(browserName))
    if (await page.evaluate(() => document.activeElement.matches('[popover]'))) await page.keyboard.press(next(browserName))
    const outside = await page.evaluate(() => {
      const card = document.querySelector('.pier-note')
      return { inside: card.contains(document.activeElement), body: document.activeElement === document.body }
    })
    expect(outside, label).toEqual({ inside: false, body: false })
    await expect(card, label).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(card, label).toBeHidden()
    await context.close()
  }
})

test('a click or an emulated tap opens the card and its close button closes it, with scripting off', async ({ browser }) => {
  for (const way of ['click', 'tap']) {
    const context = await browser.newContext({ javaScriptEnabled: false, hasTouch: way === 'tap', viewport: { width: 390, height: 700 } })
    const page = await context.newPage()
    await page.goto(guide)
    const trigger = page.locator(example + ' [popovertargetaction="show"]')
    const card = page.locator(example + ' [popover]')
    const press = locator => way === 'tap' ? locator.tap() : locator.click()
    await trigger.scrollIntoViewIfNeeded()
    const y = await page.evaluate(() => scrollY)
    await press(trigger)
    await expect(card, way).toBeVisible()
    expectPlaced(await card.evaluate(placement), way)
    await press(card.locator('.delete'))
    await expect(card, way).toBeHidden()
    expect([page.url(), await page.evaluate(() => scrollY)], way).toEqual([guide, y])
    await context.close()
  }
})

test('copied into any layout that resets its children’s margins, the open card keeps its gutter and the layout keeps its spacing', async ({ page, browser }) => {
  test.setTimeout(120_000)
  const [html, css] = await listings(page)
  const sibling = '<p class="sibling">Ferries leave every twenty minutes.</p><p>Bikes ride free.</p>'
  const hosts = ['stack', 'cluster', 'columns', 'grid', 'buttons', 'tags'].map(layout => [layout, 'page', `<div class="${layout}">${html}${sibling}</div>`])
  hosts.push(['page stack', 'page stack', html + sibling])
  const sizes = [[1280, 800, '', null], [320, 640, '200%', arabic]]
  const files = { css }
  for (const [width, , root, text] of sizes) for (const [name, body, markup] of hosts) {
    files[`/${name.replace(' ', '-')}-${width}`] = documentFor(text ? translate(markup, text) : markup, { lang: text?.lang, dir: text?.dir, root }).replace('<body class="page">', `<body class="${body}">`)
  }
  for (const [width, height] of sizes) {
    const { page: copy, context } = await site(browser, files, { viewport: { width, height } })
    for (const [name] of hosts) {
      const label = `${name} ${width}`
      await copy.goto(`${origin}${name.replace(' ', '-')}-${width}`)
      const trigger = copy.locator('[popovertargetaction="show"]')
      const card = copy.locator('[popover]')
      const margins = () => copy.locator('.sibling').evaluate(el => [getComputedStyle(el).marginBlockStart, getComputedStyle(el).marginBlockEnd])
      expect(await margins(), label).toEqual(['0px', '0px'])
      await trigger.focus()
      await copy.keyboard.press('Enter')
      await expect(card.locator('.delete'), label).toBeFocused()
      expect(await card.locator('.delete').evaluate(el => el.matches(':focus-visible')), label).toBe(true)
      expectPlaced(await card.evaluate(placement), label)
      expect(await margins(), label).toEqual(['0px', '0px'])
      await copy.keyboard.press('Escape')
      await expect(card, label).toBeHidden()
      await expect(trigger, label).toBeFocused()
    }
    await context.close()
  }
})

test('copied, a long translated note scrolls inside the window, with or without a sibling, in both directions and schemes', async ({ page, browser, browserName }) => {
  test.setTimeout(180_000)
  const [html, css] = await listings(page)
  expect(html).toContain('popovertargetaction="show"')
  expect(css).toContain('@supports not selector(:popover-open)')
  const sibling = '<p>Ferries leave every twenty minutes.</p><p><label><input type="checkbox"> Remind me</label></p>'
  const forced = browserName === 'webkit' ? ['none'] : ['none', 'active']
  for (const forcedColors of forced) for (const colorScheme of ['light', 'dark']) for (const [width, height, root] of [[320, 640, '200%'], [1280, 800, '']]) {
    for (const text of [null, german, arabic]) for (const after of ['', sibling]) {
      const markup = text ? translate(html, text) : html
      const doc = documentFor(markup + after, { lang: text?.lang, dir: text?.dir, root })
      const { page: copy, context } = await site(browser, { '/': doc, css }, { viewport: { width, height }, colorScheme })
      await copy.emulateMedia({ forcedColors })
      await copy.goto(origin)
      const label = [forcedColors, colorScheme, width, root || '100%', text?.lang ?? 'en', after ? 'sibling' : 'last'].join(' ')
      const trigger = copy.locator('[popovertargetaction="show"]')
      const card = copy.locator('[popover]')
      await trigger.focus()
      await copy.keyboard.press('Enter')
      await expect(card.locator('.delete'), label).toBeFocused()
      const found = await card.evaluate(placement)
      expectPlaced(found, label)
      if (text === german && width === 320) {
        expect(found.scrolls && found.overflow, label).toBe('auto')
        expect(found.height, label).toBeGreaterThan(0.92 * height - 1)
        for (let press = 0; press < 12 && await card.evaluate(el => el.scrollTop + el.clientHeight < el.scrollHeight - 1); press++) {
          await copy.keyboard.press('PageDown')
          await copy.waitForTimeout(400)
        }
        expect(await card.evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop), label).toBeLessThanOrEqual(1)
        await card.evaluate(el => { el.scrollTop = 0 })
      } else if (!text && width === 1280) {
        expect(found.scrolls, label).toBe(false)
      }
      if (text === arabic) {
        const sides = await card.evaluate(el => [el.querySelector('.delete').getBoundingClientRect().left - el.getBoundingClientRect().left, el.getBoundingClientRect().right - el.querySelector('.delete').getBoundingClientRect().right])
        expect(sides[0], label).toBeLessThan(sides[1])
      }
      await copy.keyboard.press('Space')
      await expect(card, label).toBeHidden()
      await expect(trigger, label).toBeFocused()
      await context.close()
    }
  }
  if (browserName === 'webkit') test.info().annotations.push({ type: 'not covered', description: 'WebKit does not paint forced colours under emulation' })
})

test('the note’s text stays clear of the close button’s focus indicator, in both directions and at small roots', async ({ page, browser }) => {
  test.setTimeout(120_000)
  const [html, css] = await listings(page)
  const collisions = card => {
    const button = card.querySelector('.delete')
    const style = getComputedStyle(button)
    const reach = parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
    const box = button.getBoundingClientRect()
    const ring = { left: box.left - reach, right: box.right + reach, top: box.top - reach, bottom: box.bottom + reach }
    const range = document.createRange()
    range.selectNodeContents(card.querySelector('p'))
    const lines = [...range.getClientRects()].filter(rect => rect.width && rect.height)
    return { style: style.outlineStyle, reach, lines: lines.length, hits: lines.filter(rect => Math.min(rect.right, ring.right) - Math.max(rect.left, ring.left) > 0.01 &&
      Math.min(rect.bottom, ring.bottom) - Math.max(rect.top, ring.top) > 0.01).map(rect => [rect.left, rect.top, rect.width, rect.height].map(Math.round)) }
  }
  for (const dir of ['ltr', 'rtl']) {
    const { page: copy, context } = await site(browser, { '/': documentFor(html, { dir }), css }, { viewport: { width: 360, height: 700 } })
    await copy.goto(origin)
    const card = copy.locator('[popover]')
    const sizes = [[360, '16px'], [360, '10px'], ...[200, 232, 264, 296, 331].flatMap(width => ['10px', '12px', '16px', '20px', '24px', '32px'].map(root => [width, root]))]
    const counts = new Set()
    for (const [width, root] of sizes) {
      const label = `${dir} ${width} ${root}`
      await copy.setViewportSize({ width, height: 700 })
      await copy.evaluate(root => document.documentElement.style.fontSize = root, root)
      await copy.locator('[popovertargetaction="show"]').focus()
      await copy.keyboard.press('Enter')
      await expect(card.locator('.delete'), label).toBeFocused()
      const found = await card.evaluate(collisions)
      expect(found.style, label).toBe('solid')
      expect(found.reach, label).toBeGreaterThan(0)
      expect(found.hits, label).toEqual([])
      counts.add(found.lines)
      await copy.keyboard.press('Escape')
      await expect(card, label).toBeHidden()
    }
    expect(Math.max(...counts), dir).toBeGreaterThan(Math.min(...counts))
    await context.close()
  }
})

test('Tab can reach a control the open card covers, and Escape reveals it without moving focus', async ({ page, browser, browserName }) => {
  const [html, css] = await listings(page)
  const after = '<p><label><input type="checkbox"> Remind me</label></p>'
  const doc = documentFor(translate(html, german) + after, { lang: 'de', root: '200%' })
  const { page: copy, context } = await site(browser, { '/': doc, css }, { viewport: { width: 320, height: 640 } })
  await copy.goto(origin)
  await copy.locator('[popovertargetaction="show"]').focus()
  await copy.keyboard.press('Enter')
  await expect(copy.locator('.delete')).toBeFocused()
  await copy.keyboard.press(next(browserName))
  if (await copy.evaluate(() => document.activeElement.matches('[popover]'))) await copy.keyboard.press(next(browserName))
  const checkbox = copy.locator('input[type="checkbox"]')
  await expect(checkbox).toBeFocused()
  const covered = () => checkbox.evaluate(el => {
    const box = el.getBoundingClientRect()
    return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) !== el
  })
  expect(await covered()).toBe(true)
  await copy.keyboard.press('Escape')
  await expect(copy.locator('[popover]')).toBeHidden()
  await expect(checkbox).toBeFocused()
  expect(await covered()).toBe(false)
  await context.close()
})

test('without popover support the note stays in the page, both buttons hide and nothing takes focus on load', async ({ page, browser }) => {
  const [html, css] = await listings(page)
  const changed = (text, replace) => {
    const result = replace(text)
    expect(result).not.toBe(text)
    return result
  }
  const unsupported = text => changed(text, text => text.replace(/(id="pier-note") popover(="")?(?=[\s>])/, '$1'))
  const unsupportedCss = text => changed(text, text => text.replace('not selector(:popover-open)', 'not selector(:alma-unknown)'))
  expect(unsupported(html)).toMatch(/id="pier-note">/)
  const filler = '<div style="block-size: 150vh"></div>'
  for (const [width, height, root] of [[1280, 800, ''], [320, 640, '200%']]) {
    const label = width + ' ' + (root || '100%')
    const copied = documentFor(filler + unsupported(html) + '<p>After the note.</p>', { root })
    const guideHtml = unsupported(unsupportedCss(styleguide)).replace('<html lang="en">', `<html lang="en"${root ? ` style="font-size: ${root}"` : ''}>`)
    for (const [name, files, path] of [['copy', { '/': copied, css: unsupportedCss(css) }, ''], ['guide', { '/styleguide.html': guideHtml }, 'styleguide.html'],
      ['control', { '/': copied, css: '' }, '']]) {
      const { page: view, context } = await site(browser, files, { viewport: { width, height } })
      await view.goto(origin + path)
      await view.waitForLoadState('load')
      await settle(view)
      const found = await view.evaluate(() => {
        const card = document.querySelector('.pier-note')
        const box = card.getBoundingClientRect()
        const probe = card.after(document.createElement('div')) ?? card.nextElementSibling
        const flow = probe.getBoundingClientRect().width
        probe.remove()
        return { simulated: !card.hasAttribute('popover') && !document.querySelector('[popover]') && !document.documentElement.outerHTML.includes('popover=""'),
          y: scrollY, focus: document.activeElement.tagName, shown: card.getClientRects().length > 0, text: card.textContent.includes('Pier 2'),
          position: getComputedStyle(card).position, width: box.width, parent: flow,
          buttons: [...document.querySelectorAll('[popovertarget="pier-note"]')].map(button => getComputedStyle(button).display),
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth }
      })
      if (name === 'control') {
        expect(found.simulated, label).toBe(true)
        expect(found.focus, label).toBe('BUTTON')
        expect(found.y, label).toBeGreaterThan(0)
        await context.close()
        continue
      }
      expect(found, label + ' ' + name).toMatchObject({ simulated: true, y: 0, focus: 'BODY', shown: true, text: true, position: 'static', buttons: ['none', 'none'], sideways: 0 })
      expect(Math.abs(found.width - found.parent), label + ' ' + name).toBeLessThanOrEqual(0.5)
      await context.close()
    }
  }
})

test('a local override changes one card, and other cards, popovers and dialogs keep their own styles', async ({ browser }) => {
  const others = `<div class="card card-content">A plain card.</div>
    <div id="plain" popover>A plain popover.</div>
    <div class="card card-content" id="other" popover><p>Another card.</p></div>
    <dialog id="dialog"><p>A dialog.</p></dialog>`
  const read = () => {
    const keys = ['margin', 'maxWidth', 'maxHeight', 'padding', 'border', 'width', 'height', 'top', 'left', 'position', 'display', 'overflow']
    const style = element => keys.map(key => getComputedStyle(element)[key]).join(' | ')
    document.querySelector('#plain').showPopover()
    const plain = style(document.querySelector('#plain'))
    document.querySelector('#plain').hidePopover()
    document.querySelector('#dialog').showModal()
    const dialog = style(document.querySelector('#dialog'))
    document.querySelector('#dialog').close()
    return { card: style(document.querySelector('.card:not([popover])')), plain, dialog }
  }
  const views = {}
  {
    const { page, context } = await site(browser, { '/': documentFor(others) })
    await page.goto(origin)
    views.with = await page.evaluate(read)
    const removed = await page.evaluate(() => {
      const sheet = [...document.styleSheets].find(sheet => sheet.href?.endsWith('/alma.css'))
      const found = []
      const visit = parent => [...parent.cssRules].forEach((rule, index) => {
        if (rule.selectorText === ':where(.card:popover-open)') found.push([parent, index])
        else if (rule.cssRules) visit(rule)
      })
      visit(sheet)
      for (const [parent, index] of found.reverse()) parent.deleteRule(index)
      return found.length
    })
    expect(removed).toBe(1)
    views.without = await page.evaluate(read)
    await context.close()
  }
  expect(views.with).toEqual(views.without)

  const css = '.wide-note { max-inline-size: 40rem; --alma-color: #ffe6a3 }'
  const long = 'A longer note that would fill more than twenty-eight rems of width if it were allowed to.'.repeat(3)
  const { page, context } = await site(browser, { '/': documentFor(`<div class="card card-content wide-note" id="wide" popover><p>${long}</p></div>` + others), css })
  await page.goto(origin)
  const found = await page.evaluate(() => {
    const [wide, other] = [document.querySelector('#wide'), document.querySelector('#other')]
    wide.showPopover()
    const box = wide.getBoundingClientRect()
    const result = { width: box.width, rem: parseFloat(getComputedStyle(document.documentElement).fontSize), background: getComputedStyle(wide).backgroundColor,
      centred: Math.abs(box.left - (innerWidth - box.right)) <= 1 }
    wide.hidePopover()
    other.showPopover()
    result.other = [other.getBoundingClientRect().width, getComputedStyle(other).backgroundColor]
    return result
  })
  expect(found.width).toBeGreaterThan(28 * found.rem + 1)
  expect(found.width).toBeLessThanOrEqual(40 * found.rem + 0.5)
  expect(found.centred).toBe(true)
  expect(found.other[0]).toBeLessThanOrEqual(28 * found.rem + 0.5)
  expect(found.other[1]).not.toBe(found.background)
  await context.close()
})
