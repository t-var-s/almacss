// See accordion in references/tests.yaml.
const { test, expect, guide } = require('./fixture.cjs')
const { readFileSync } = require('node:fs')
const css = readFileSync(require.resolve('../alma.css'), 'utf8')

const mac = browserName => browserName === 'webkit' && process.platform === 'darwin'

const next = browserName => mac(browserName) ? 'Alt+Tab' : 'Tab'
const back = browserName => mac(browserName) ? 'Alt+Shift+Tab' : 'Shift+Tab'
const example = '#accordion .example'

async function listing(page) {
  await expect(page.locator(example + ' .source')).toHaveCount(1)
  return page.locator(example + ' .source code').textContent()
}

async function bare(browser, html, { hasTouch = false, viewport = { width: 1280, height: 800 }, root = '', dir = 'ltr', author = '' } = {}) {
  const context = await browser.newContext({ javaScriptEnabled: false, hasTouch, viewport })
  const page = await context.newPage()
  await page.goto(guide)
  await page.evaluate(({ html, root, dir, author }) => {
    for (const element of document.querySelectorAll('style, script')) element.remove()
    document.body.removeAttribute('id')
    document.body.className = 'page'
    document.body.innerHTML = html
    document.documentElement.dir = dir
    document.documentElement.style.fontSize = root
    if (author) document.head.append(Object.assign(document.createElement('style'), { textContent: author }))
  }, { html, root, dir, author })
  return { page, context }
}

const clearances = scope => {
  const shown = node => {
    for (let element = node.parentElement; element; element = element.parentElement) {
      const details = element.parentElement
      if (details?.localName === 'details' && !details.open && element !== details.querySelector(':scope > summary')) return false
    }
    return true
  }
  const content = element => {
    const box = element.getBoundingClientRect()
    const style = getComputedStyle(element)
    const px = key => parseFloat(style[key])
    return { top: box.top + px('borderTopWidth') + px('paddingTop'), bottom: box.bottom - px('borderBottomWidth') - px('paddingBottom'),
      left: box.left + px('borderLeftWidth') + px('paddingLeft'), right: box.right - px('borderRightWidth') - px('paddingRight') }
  }
  const blocks = new Set()
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let node; (node = walker.nextNode());) {
    if (!node.textContent.trim() || !shown(node)) continue
    let element = node.parentElement
    while (getComputedStyle(element).display.startsWith('inline')) element = element.parentElement
    if (element.getClientRects().length) blocks.add(element)
  }
  return [...document.querySelectorAll(scope)].map(summary => {
    summary.focus()
    const style = getComputedStyle(summary)
    const reach = parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
    const box = summary.getBoundingClientRect()
    const ring = { top: box.top - reach, bottom: box.bottom + reach, left: box.left - reach, right: box.right + reach }
    let gap = Infinity
    for (const block of blocks) {
      if (summary.contains(block)) continue
      const text = content(block)
      if (text.right <= ring.left || text.left >= ring.right || text.bottom <= text.top) continue
      gap = Math.min(gap, Math.max(text.top - ring.bottom, ring.top - text.bottom))
    }
    return { text: summary.textContent.trim().slice(0, 24), visible: summary.matches(':focus-visible'), style: style.outlineStyle,
      width: parseFloat(style.outlineWidth), reach, gap }
  })
}

const sideways = () => document.documentElement.scrollWidth - document.documentElement.clientWidth

test('the guide shows native questions in an accordion group, with a working link and only HTML to copy', async ({ page, browser }) => {
  const html = await listing(page)
  await expect(page.locator(example + ' .source .kicker')).toHaveText('HTML')

  expect(html).not.toMatch(/\sid=|\sname=|<script|<style|style=|\saria-|\srole=|\son\w+=/)
  for (const javaScriptEnabled of [false, true]) {
    const context = await browser.newContext({ javaScriptEnabled })
    const view = await context.newPage()
    await view.goto(guide)
    const found = await view.locator(example + ' .preview').evaluate(preview => {
      const group = preview.querySelector('.accordion')
      const items = [...group.children]
      return { only: preview.children.length === 1 && preview.firstElementChild === group,
        items: items.map(item => item.localName), summaries: items.map(item => item.firstElementChild.localName),
        open: items.filter(item => item.open).length, named: items.filter(item => item.hasAttribute('name')).length,
        link: items.some(item => item.querySelector(':scope > :not(summary) a[href]')) }
    })
    expect(found.only, String(javaScriptEnabled)).toBe(true)
    expect(found.items.length).toBeGreaterThanOrEqual(2)
    expect(found.items.every(name => name === 'details')).toBe(true)
    expect(found.summaries.every(name => name === 'summary')).toBe(true)
    expect([found.open, found.named, found.link]).toEqual([0, 0, true])
    await context.close()
  }

  await page.locator('.nav a[href="#accordion"]').click()
  await expect(page.locator('#accordion > h2')).toBeInViewport()
})

test('rows are 40px at the default size, the marker stays native and an open answer ends with one gap', async ({ page, browser }) => {
  const html = await listing(page)
  const { page: copy, context } = await bare(browser, html)
  for (const view of [page, copy]) {
    const group = view.locator('.accordion').first()
    await group.locator('details').first().locator('summary').click()
    const found = await group.evaluate(group => {
      const items = [...group.children]
      const summary = items[0].querySelector('summary')
      const style = getComputedStyle(summary)
      const open = items[0], last = open.lastElementChild
      return { heights: items.map(item => item.querySelector('summary').getBoundingClientRect().height),
        display: style.display, marker: getComputedStyle(items[1].querySelector('summary')).listStyleType, openMarker: style.listStyleType,
        rules: items.map(item => getComputedStyle(item).borderTopStyle + ' ' + getComputedStyle(item).borderTopWidth),
        end: getComputedStyle(items.at(-1)).borderBottomWidth, middle: getComputedStyle(items[0]).borderBottomWidth,
        lastMargin: getComputedStyle(last).marginBottom,
        below: open.getBoundingClientRect().bottom - parseFloat(getComputedStyle(open).borderBottomWidth) - last.getBoundingClientRect().bottom,
        content: style.content, transition: style.transitionDuration }
    })
    expect(found.heights.every(height => Math.abs(height - 40) < 0.05), found.heights.join()).toBe(true)
    expect([found.display, found.marker, found.openMarker]).toEqual(['list-item', 'disclosure-closed', 'disclosure-open'])
    expect(found.rules.every(rule => rule === 'solid 1px')).toBe(true)
    expect([found.middle, found.end]).toEqual(['0px', '1px'])

    expect(found.lastMargin).toBe('0px')
    expect(found.below).toBeCloseTo(16, 1)
    expect(found.transition).toBe('0s')
    expect(await view.evaluate(() => document.getAnimations().length)).toBe(0)
  }
  await context.close()
})

test('the keyboard toggles questions and reaches links only in open answers, in the guide and on a copy without script', async ({ page, browser, browserName }) => {
  const html = await listing(page)
  const { page: copy, context } = await bare(browser, '<p>Before the questions.</p>' + html + '<p>After the questions.</p>')
  for (const [label, view] of [['guide', page], ['copy', copy]]) {
    const items = view.locator('.accordion').first().locator(':scope > details')
    const summary = i => items.nth(i).locator(':scope > summary')
    const link = items.first().locator('a[href]').first()
    await summary(0).focus()
    await expect(summary(0), label).toHaveCSS('outline-style', 'solid')

    await view.keyboard.press(next(browserName))
    await expect(summary(1), label).toBeFocused()
    await view.keyboard.press(back(browserName))
    await expect(summary(0), label).toBeFocused()
    await view.keyboard.press('Enter')
    await expect(items.first(), label).toHaveAttribute('open', '')
    await view.keyboard.press(next(browserName))
    await expect(link, label).toBeFocused()
    await view.keyboard.press(next(browserName))
    await expect(summary(1), label).toBeFocused()
    const y = await view.evaluate(() => scrollY)
    await view.keyboard.press('Space')
    await expect(items.nth(1), label).toHaveAttribute('open', '')

    await expect(items.first(), label).toHaveAttribute('open', '')
    expect(await view.evaluate(() => scrollY), label).toBe(y)
    await view.keyboard.press(back(browserName))
    await expect(link, label).toBeFocused()
    await view.keyboard.press(back(browserName))
    await expect(summary(0), label).toBeFocused()
    await view.keyboard.press('Space')
    await expect(items.first(), label).not.toHaveAttribute('open', '')
    await view.keyboard.press('Enter')
    await expect(items.first(), label).toHaveAttribute('open', '')
    await view.keyboard.press('Enter')
    await expect(items.first(), label).not.toHaveAttribute('open', '')
    await expect(items.nth(1), label).toHaveAttribute('open', '')
  }
  await context.close()
})

test('a click and an emulated tap toggle each question on its own, and the answer’s link works', async ({ page, browser }) => {
  const html = await listing(page)
  for (const way of ['click', 'tap']) {

    const room = '<div style="block-size: 150vh"></div>'
    const { page: copy, context } = await bare(browser, room + html + room, { hasTouch: way === 'tap', viewport: { width: 390, height: 700 } })
    const items = copy.locator('.accordion > details')
    const press = locator => way === 'tap' ? locator.tap() : locator.click()
    await press(items.nth(0).locator('summary'))
    await expect(items.nth(0), way).toHaveAttribute('open', '')
    await press(items.nth(1).locator('summary'))
    await expect(items.nth(1), way).toHaveAttribute('open', '')
    await expect(items.nth(0), way).toHaveAttribute('open', '')
    await press(items.nth(1).locator('summary'))
    await expect(items.nth(1), way).not.toHaveAttribute('open', '')
    await expect(items.nth(0), way).toHaveAttribute('open', '')

    await items.nth(0).locator('a[href]').first().scrollIntoViewIfNeeded()
    expect(await copy.evaluate(() => scrollY), way).toBeGreaterThan(0)
    await press(items.nth(0).locator('a[href]').first())
    await expect(copy, way).toHaveURL(/#top$/)
    await expect.poll(() => copy.evaluate(() => scrollY), way).toBe(0)
    await expect(items.nth(0), way).toHaveAttribute('open', '')
    await context.close()
  }
})

test('two copies of the group on one page stay independent', async ({ page, browser, browserName }) => {
  const html = await listing(page)
  const { page: copy, context } = await bare(browser, html + html, { viewport: { width: 320, height: 700 }, root: '200%' })
  const groups = copy.locator('.accordion')
  await expect(groups).toHaveCount(2)
  const item = (g, i) => groups.nth(g).locator(':scope > details').nth(i)
  await item(0, 0).locator('summary').click()
  await item(1, 1).locator('summary').click()
  await item(1, 0).locator('summary').focus()
  await copy.keyboard.press('Enter')
  for (const [g, i] of [[0, 0], [1, 1], [1, 0]]) await expect(item(g, i)).toHaveAttribute('open', '')
  await expect(item(0, 1)).not.toHaveAttribute('open', '')

  await item(0, 0).locator('summary').focus()
  await copy.keyboard.press(next(browserName))
  await expect(item(0, 0).locator('a[href]')).toBeFocused()
  expect(await copy.evaluate(sideways)).toBe(0)
  await context.close()
})

test('focus stays clear of the answer and neighbouring text at 10, 16 and 32px roots and in forced colours', async ({ page, browser, browserName }) => {
  const html = await listing(page)
  const pages = {
    guide: page,
    copy: (await bare(browser, '<p>Before the questions.</p>' + html + '<p>After the questions.</p>')).page,
    stack: (await bare(browser, '<div class="stack"><p>Before the questions.</p>' + html + '<p>After the questions.</p></div>')).page,
  }
  const modes = browserName === 'webkit' ? ['none'] : ['none', 'active']
  for (const forcedColors of modes) for (const [label, view] of Object.entries(pages)) {
    await view.emulateMedia({ forcedColors })
    for (const root of ['10px', '16px', '32px']) for (const open of [false, true]) {
      await view.evaluate(({ root, open }) => {
        document.documentElement.style.fontSize = root
        for (const item of document.querySelectorAll('.accordion > details')) item.open = open
      }, { root, open })

      await view.locator('.accordion > details > summary').first().focus()
      await view.keyboard.press(next(browserName))
      await view.keyboard.press(back(browserName))
      const found = await view.evaluate(clearances, '.accordion > details > summary')
      const at = `${label} ${forcedColors} ${root} ${open ? 'open' : 'closed'}`
      for (const summary of found) {
        expect(summary.visible, at).toBe(true)
        expect(summary.style, at).toBe('solid')
        expect(summary.width, at).toBeGreaterThanOrEqual(2)
        expect(summary.gap, at + ' ' + summary.text).toBeGreaterThanOrEqual(-0.02)
      }
    }
  }
  if (browserName === 'webkit') test.info().annotations.push({ type: 'not covered', description: 'WebKit does not paint forced colours under emulation' })
  for (const view of [pages.copy, pages.stack]) await view.context().close()
})

test('in a stack the group is one item, and the stack keeps its gap', async ({ page, browser }) => {
  const html = await listing(page)
  const { page: copy, context } = await bare(browser, '<div class="stack"><p>Before.</p>' + html + '<p>After.</p></div><div class="lone">' + html + '<p>After.</p></div>')
  const found = await copy.evaluate(() => {
    const [inStack, alone] = document.querySelectorAll('.accordion')
    const gap = group => [group.getBoundingClientRect().top - group.previousElementSibling?.getBoundingClientRect().bottom,
      group.nextElementSibling.getBoundingClientRect().top - group.getBoundingClientRect().bottom]
    return { stack: gap(inStack), alone: gap(alone)[1], margin: getComputedStyle(inStack).marginBottom,
      heights: [...document.querySelectorAll('.accordion > details > summary')].map(summary => summary.getBoundingClientRect().height) }
  })
  expect(found.stack).toEqual([24, 24])
  expect(found.margin).toBe('0px')
  expect(found.alone).toBe(24)
  expect(found.heights.every(height => Math.abs(height - 40) < 0.05)).toBe(true)
  await context.close()
})

test('long, translated and right-to-left questions wrap at 320px with a doubled root, markers at the inline start', async ({ page, browser }) => {
  const translated = `<div class="accordion">
    <details lang="pt"><summary>Posso levar a minha bicicleta no barco para a outra margem do rio?</summary><p>Sim, fora das horas de ponta. Entre depois dos passageiros a pé.</p></details>
    <details lang="de"><summary>Wo sind die Fahrradabstellplätze am Anleger?</summary><p>Die Fahrradmitnahmebestimmungen hängen am Eingang.</p></details>
    <details lang="ar" dir="rtl"><summary>هل يمكنني اصطحاب دراجتي على متن العبّارة إلى الضفة الأخرى؟</summary><p>نعم، خارج ساعات الذروة.</p></details>
  </div>`

  await page.setViewportSize({ width: 320, height: 700 })
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
    for (const item of document.querySelectorAll('.accordion > details')) item.open = true
  })
  const preview = page.locator(example + ' .preview')
  expect(await page.evaluate(sideways)).toBe(0)
  expect(await preview.evaluate(p => p.scrollWidth - p.clientWidth)).toBe(0)
  for (const dir of ['ltr', 'rtl']) {
    const { page: copy, context } = await bare(browser, translated, { viewport: { width: 320, height: 700 }, root: '200%', dir })
    const found = await copy.evaluate(() => {
      const group = document.querySelector('.accordion').getBoundingClientRect()
      return [...document.querySelectorAll('.accordion > details')].map(item => {
        item.open = true
        const summary = item.querySelector('summary')
        const style = getComputedStyle(summary)
        const box = summary.getBoundingClientRect()
        const range = document.createRange()
        range.setStart(summary.firstChild, 0)
        range.setEnd(summary.firstChild, 1)
        const first = range.getBoundingClientRect()
        const start = style.direction === 'rtl' ? box.right - first.right : first.left - box.left
        return { lang: item.lang, height: box.height, lines: Math.round((box.height - 2 * parseFloat(style.paddingTop)) / parseFloat(style.lineHeight)),
          start: start / parseFloat(style.fontSize), inside: box.left >= group.left - 0.5 && box.right <= group.right + 0.5,
          overflow: [summary, ...item.children].some(element => element.scrollWidth > element.clientWidth) }
      })
    })
    expect(await copy.evaluate(sideways), dir).toBe(0)
    for (const item of found) {
      const at = dir + ' ' + item.lang
      expect(item.lines, at).toBeGreaterThan(1)

      expect(item.start, at).toBeGreaterThan(0.5)
      expect(item.inside, at).toBe(true)
      expect(item.overflow, at).toBe(false)
    }
    await context.close()
  }
})

test('nested and unrelated disclosures keep their own styles, and one author class overrides the group', async ({ page, browser }) => {

  const markup = `<div><details open class="plain"><summary>Plain</summary><p>Text</p></details>
    <div class="accordion">
      <details open class="row"><summary class="question">Question</summary><p>Answer</p>
        <details open class="nested"><summary>Nested</summary><p>Text</p></details>
      </details>
      <details><summary>Second</summary><p>Answer</p></details>
    </div></div>`
  const keys = ['display', 'padding', 'margin', 'borderTop', 'borderBottom', 'cursor', 'listStyleType', 'minBlockSize']
  const { page: copy, context } = await bare(browser, markup)
  const read = keys => copy.evaluate(keys => Object.fromEntries(['.plain', '.plain > summary', '.nested', '.nested > summary', '.row', '.row > summary']
    .map(selector => [selector, keys.map(key => getComputedStyle(document.querySelector(selector))[key]).join(' ')])), keys)
  const styled = await read(keys)
  expect(styled['.nested']).toBe(styled['.plain'])
  expect(styled['.nested > summary']).toBe(styled['.plain > summary'])
  expect(styled['.row']).not.toBe(styled['.plain'])

  const unstyled = await copy.evaluate(({ css, keys }) => {
    const style = document.createElement('style')
    style.textContent = css
    document.querySelector('link[rel=stylesheet]').replaceWith(style)
    const nested = parent => [...parent.cssRules].flatMap(rule => rule.selectorText ? [rule] : rule.cssRules ? nested(rule) : [])
    for (const rule of nested(style.sheet).filter(rule => /^:where\(\.accordion /.test(rule.selectorText))) {
      const list = rule.parentRule ?? style.sheet
      list.deleteRule([...list.cssRules].indexOf(rule))
    }
    return Object.fromEntries(['.plain', '.plain > summary', '.nested', '.nested > summary']
      .map(selector => [selector, keys.map(key => getComputedStyle(document.querySelector(selector))[key]).join(' ')]))
  }, { css, keys })
  for (const selector of Object.keys(unstyled)) expect(styled[selector], selector).toBe(unstyled[selector])
  await context.close()

  await expect(page.locator('#html > details > summary')).toHaveCSS('padding-top', '0px')

  for (const placement of ['prepend', 'append']) {
    const { page: view, context: second } = await bare(browser, markup)
    await view.evaluate(placement => {
      const style = document.createElement('style')
      style.textContent = '.row { border-block-start: 4px dashed rgb(255, 0, 0); padding-block-end: 0 } .question { padding-block: 2px; margin-block-end: 0; cursor: help }'
      document.head[placement](style)
    }, placement)
    await expect(view.locator('.row'), placement).toHaveCSS('border-top', '4px dashed rgb(255, 0, 0)')
    await expect(view.locator('.row'), placement).toHaveCSS('padding-bottom', '0px')
    await expect(view.locator('.question'), placement).toHaveCSS('padding-top', '2px')
    await expect(view.locator('.question'), placement).toHaveCSS('margin-bottom', '0px')
    await expect(view.locator('.question'), placement).toHaveCSS('cursor', 'help')
    await second.close()
  }
})

test('the group’s rules have zero specificity, select only direct items and add no motion or generated content', async ({ page }) => {
  const rules = await page.evaluate(css => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(css)
    const nested = parent => [...parent.cssRules].flatMap(rule => rule.selectorText ? [rule] : rule.cssRules ? nested(rule) : [])
    const components = [...sheet.cssRules].find(rule => rule.name === 'alma.components')
    return nested(components).filter(rule => rule.selectorText.includes('accordion')).map(rule => ({ selector: rule.selectorText, text: rule.style.cssText }))
  }, css)
  expect(rules.length).toBeGreaterThan(0)
  expect(rules.length).toBeLessThanOrEqual(5)
  for (const { selector, text } of rules) {
    expect(selector).toMatch(/^:where\(\.accordion > details[^,()]*\)$/)
    expect(selector).not.toMatch(/::|:-|\[name/)
    expect(text).not.toMatch(/transition|animation|content|list-style|display|appearance/)
  }
})
