// See native-progress in references/tests.yaml.
const { test, expect, guide } = require('./fixture.cjs')

const next = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'

const bar = '#html .example:has(> .preview progress)'
const status = '#html .example:has(> .preview [role=status])'

const uncapped = '.uncapped { max-inline-size: none }'

const copied = async page => Promise.all([bar, status].map(example => page.locator(example + ' .source code').textContent()))

async function bare(browser, html, { viewport = { width: 1280, height: 800 }, colorScheme = 'light', reducedMotion = 'no-preference', forcedColors = 'none', dir = 'ltr', root = '', author = '' } = {}) {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport, colorScheme, reducedMotion, forcedColors })
  const page = await context.newPage()
  await page.goto(guide)
  await page.evaluate(({ html, dir, root, author }) => {
    for (const style of document.querySelectorAll('style')) style.remove()
    document.body.removeAttribute('class')
    document.body.innerHTML = html
    document.documentElement.dir = dir
    document.documentElement.style.fontSize = root
    if (author) document.head.append(Object.assign(document.createElement('style'), { textContent: author }))
  }, { html, dir, root, author })
  return { page, context }
}

test('the copied examples work without script: a labelled bar with its amount beside it, and words alone for an unknown duration', async ({ page, browser, browserName }) => {
  const [html, words] = await copied(page)
  expect(words).toMatch(/^<p role="status">[^<]+<\/p>$/)
  const { page: copy, context } = await bare(browser, `<main class="page"><p><a href="#start" id="before">Before</a></p>${html}${words}<p><a href="#end">After</a></p></main>`)
  const progress = copy.getByRole('progressbar', { name: 'Uploading photos', exact: true })
  await expect(progress).toHaveCount(1)
  await expect(progress).toHaveAttribute('value', '5')
  await expect(progress).toHaveAttribute('max', '12')
  const found = await progress.evaluate(el => ({

    inside: el.textContent, label: el.labels[0].textContent, amount: el.parentElement.querySelector('span').textContent,
    position: el.position, tabIndex: el.tabIndex,
  }))
  expect(found).toEqual({ inside: '', label: 'Uploading photos', amount: '5 of 12', position: 5 / 12, tabIndex: -1 })
  await expect(copy.getByText('5 of 12', { exact: true })).toBeVisible()
  await expect(copy.getByRole('status')).toHaveText('Preparing your export. This can take a minute.')
  await expect(copy.getByRole('status')).toBeVisible()

  await copy.locator('#before').focus()
  await copy.keyboard.press(next(browserName))
  await expect(copy.getByRole('link', { name: 'After' })).toBeFocused()
  await context.close()
})

const labels = [['pt', 'ltr', 'A carregar as fotografias da viagem a Cacilhas'], ['de', 'ltr', 'Fotoübertragungsfortschrittsanzeige'],
  ['ar', 'rtl', 'جارٍ تحميل صور الرحلة إلى كاسيلهاس']]
const layouts = html => {
  const row = html.replace('<p>', '<div class="cluster">').replace('</p>', '</div>').replace(/<br>\s*/, '')
  return [
    ['page', `<main class="page">${html}</main>`],
    ['grid card', `<main class="page"><div class="grid"><div class="card card-content">${html}</div></div></main>`],
    ['nested card', `<main class="page"><div style="max-inline-size: 11rem"><div class="card card-content"><div class="card card-content">${html}</div></div></div></main>`],
    ['cluster', `<main class="page">${row}</main>`],
    ['cluster in a card', `<main class="page"><div class="card card-content">${row}</div></main>`],
  ]
}

const measure = page => page.evaluate(() => ({
  bars: [...document.querySelectorAll('progress')].map(el => {
    const parent = el.parentElement
    const style = getComputedStyle(parent)
    const box = parent.getBoundingClientRect()
    const [start, end] = [box.left + parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth),
      box.right - parseFloat(style.paddingRight) - parseFloat(style.borderRightWidth)]
    const own = el.getBoundingClientRect()
    return { name: el.closest('[data-layout]').dataset.layout, width: own.width, room: end - start, inside: own.left >= start - 0.5 && own.right <= end + 0.5 }
  }),
  scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
}))

test('at 320px with doubled text the bar stays inside narrow cards and a cluster, where the same bar without the limit can overrun', async ({ page, browser }) => {
  const [html] = await copied(page)
  const overruns = []
  for (const [lang, dir, text] of labels) {
    const markup = layouts(html).map(([name, layout], i) => `<div data-layout="${name}">${layout.replaceAll('upload', 'upload-' + i).replace('Uploading photos', text)}</div>`).join('')
    const { page: copy, context } = await bare(browser, markup, { viewport: { width: 320, height: 640 }, dir, root: '200%', author: uncapped })
    await copy.evaluate(lang => document.documentElement.lang = lang, lang)
    const capped = await measure(copy)
    expect(capped.scroll, lang).toBe(0)

    await copy.evaluate(() => { for (const el of document.querySelectorAll('progress')) el.classList.add('uncapped') })
    const native = await measure(copy)
    capped.bars.forEach((found, i) => {
      const label = lang + ' ' + found.name
      expect(found.inside, label + ' ' + found.width + ' in ' + found.room).toBe(true)

      expect(Math.abs(found.width - Math.min(native.bars[i].width, found.room)), label).toBeLessThanOrEqual(0.5)
      if (!native.bars[i].inside) overruns.push(label)
    })
    await context.close()
  }

  expect(overruns.length).toBeGreaterThan(0)
})

test('where there is room the bar keeps the width its browser chooses', async ({ page, browser }) => {
  const [html] = await copied(page)
  for (const dir of ['ltr', 'rtl']) {

    const markup = layouts(html).filter(([name]) => name !== 'nested card')
      .map(([name, layout], i) => `<div data-layout="${name}">${layout.replaceAll('upload', 'upload-' + i)}</div>`).join('')
    const { page: copy, context } = await bare(browser, markup, { dir, author: uncapped })
    const capped = await measure(copy)
    await copy.evaluate(() => { for (const el of document.querySelectorAll('progress')) el.classList.add('uncapped') })
    const native = await measure(copy)
    capped.bars.forEach((found, i) => {
      expect(found.width, dir + ' ' + found.name).toBeGreaterThan(0)
      expect(Math.abs(found.width - native.bars[i].width), dir + ' ' + found.name).toBeLessThanOrEqual(0.5)
    })
    await context.close()
  }
})

test('one author class replaces the width limit, before or after Alma', async ({ browser }) => {
  for (const placement of ['prepend', 'append']) {
    const { page, context } = await bare(browser, '<p><progress class="half" max="4" value="1"></progress></p><p><progress max="4" value="1"></progress></p>')
    await page.evaluate(placement => document.head[placement](Object.assign(document.createElement('style'), { textContent: '.half { max-inline-size: 50% }' })), placement)
    await expect(page.locator('.half'), placement).toHaveCSS('max-width', '50%')
    await expect(page.locator('progress:not(.half)'), placement).toHaveCSS('max-width', '100%')
    await context.close()
  }
})

test('the bar keeps its native appearance, colour and motion in both schemes and in forced colours', async ({ page, browser, browserName }) => {
  const [html] = await copied(page)

  const properties = ['appearance', 'accentColor', 'backgroundColor', 'borderStyle', 'display',
    'animationName', 'transitionProperty', 'forcedColorAdjust', 'colorScheme']
  const modes = [['light', 'none'], ['dark', 'none'], ...(browserName === 'webkit' ? [] : [['light', 'active']])]
  for (const [colorScheme, forcedColors] of modes) {
    const label = colorScheme + ' ' + forcedColors
    const { page: copy, context } = await bare(browser, '<main class="page">' + html + '</main>', { colorScheme, forcedColors })
    const read = () => copy.locator('progress').evaluate((el, properties) => {
      const style = getComputedStyle(el)
      return Object.fromEntries(properties.map(key => [key, style[key]]))
    }, properties)
    const alma = await read()

    await copy.evaluate(() => { document.querySelector('link[rel=stylesheet]').sheet.disabled = true })
    const browserOnly = await read()

    for (const key of properties.filter(key => key !== 'colorScheme')) expect(alma[key], label + ' ' + key).toBe(browserOnly[key])
    expect(alma.appearance, label).toBe('auto')
    expect(alma.accentColor, label).toBe('auto')
    await copy.evaluate(() => { document.querySelector('link[rel=stylesheet]').sheet.disabled = false })

    const shot = await copy.locator('progress').screenshot()
    const [value, track] = await page.evaluate(async data => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
      const ctx = canvas.getContext('2d')
      ctx.drawImage(image, 0, 0)
      return [0.2, 0.75].map(x => Array.from(ctx.getImageData(Math.floor(x * image.width), Math.floor(image.height / 2), 1, 1).data))
    }, shot.toString('base64'))
    expect(value, label).not.toEqual(track)
    await context.close()
  }
})

test('nothing in either example moves, with or without reduced motion', async ({ browser }) => {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const context = await browser.newContext({ javaScriptEnabled: false, reducedMotion })
    const view = await context.newPage()
    await view.goto(guide)
    for (const example of [bar, status]) {
      const preview = view.locator(example + ' > .preview')
      await preview.scrollIntoViewIfNeeded()
      const found = await preview.evaluate(el => ({
        animations: el.getAnimations({ subtree: true }).length,
        moving: [...el.querySelectorAll('*')].filter(child => getComputedStyle(child).animationName !== 'none').length,
        indeterminate: el.querySelectorAll('progress:indeterminate, svg, img').length,
      }))
      expect(found, reducedMotion + ' ' + example).toEqual({ animations: 0, moving: 0, indeterminate: 0 })
      const first = await preview.screenshot({ animations: 'allow' })
      await view.waitForTimeout(600)
      const second = await preview.screenshot({ animations: 'allow' })
      expect(first.equals(second), reducedMotion + ' ' + example).toBe(true)
    }
    await context.close()
  }
})
