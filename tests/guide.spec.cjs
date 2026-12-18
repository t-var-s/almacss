const { test, expect, guide } = require('./fixture.cjs')
const { readFileSync } = require('node:fs')
const css = readFileSync(require.resolve('../alma.css'), 'utf8')

test('copyable HTML matches each live example, including edits', async ({ page }) => {
  await page.locator('.picker input').fill('#5432ff')
  await expect(page.locator('#colours .source').first()).toContainText('#5432ff')
  await page.locator('#gap').fill('0.5')
  await expect(page.locator('#composition .source')).toContainText('--alma-gap: 0.5rem')
  await page.locator('#column-min').fill('18')
  await expect(page.locator('#grid .source')).toContainText('--alma-column-min: 18rem')
  expect(await page.locator('.preview').evaluateAll(examples => examples.every(example => {
    const parsed = document.createElement('template')
    parsed.innerHTML = example.nextElementSibling.querySelector('code').textContent
    const tidy = html => html.trim().replace(/>\s+</g, '><')
    return tidy(parsed.innerHTML) === tidy(example.innerHTML)
  }))).toBe(true)
  await page.locator('.copy').first().click()
  await expect(page.locator('.copy').first()).toHaveText(/Copied|Copy selection/)
})

test('guide follows the system and can switch schemes explicitly', async ({ page }) => {
  const card = page.locator('#cards .card').last()
  const paint = () => card.evaluate(e => getComputedStyle(e).backgroundColor)
  await page.emulateMedia({ colorScheme: 'light' })
  const light = await paint()
  await page.emulateMedia({ colorScheme: 'dark' })
  const dark = await paint()
  expect(light).not.toBe(dark)
  for (const [name, expected] of [['Light', light], ['Dark', dark], ['Light', light], ['Follow system', dark]]) {
    await page.getByRole('button', { name, exact: true }).click()
    expect(await paint()).toBe(expected)
  }
})

test('native keyboard activation, focus ring and input editing', async ({ page, browserName }) => {
  const button = page.locator('#buttons .button').first()
  await button.evaluate(b => b.addEventListener('click', () => b.textContent = 'Pressed'))
  await page.locator('#colours .copy').last().focus()
  // macOS WebKit reserves plain Tab for text controls by default.
  await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
  await expect(button).toBeFocused()
  await expect(button).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Space')
  await expect(button).toHaveText('Pressed')
  await page.locator('#inputs .input').first().focus()
  await page.keyboard.type('ada@example.com')
  await expect(page.locator('#email')).toHaveValue('ada@example.com')
})

test('standalone source, zero-specificity components and documented tokens', async ({ page, browser }) => {
  const bare = await browser.newPage({ javaScriptEnabled: false })
  const requests = []
  bare.on('request', request => requests.push(request.url()))
  await bare.goto(guide)
  await expect(bare.locator('#buttons .button').first()).toHaveCSS('height', '40px')
  await expect(bare.locator('link[rel=stylesheet]')).toHaveAttribute('href', 'alma.css')
  expect(requests.filter(url => ![guide, new URL('alma.css', guide).href].includes(url))).toEqual([])
  expect(css).not.toMatch(/@font-face|url\(/)
  await bare.close()
  const tokens = [...new Set(css.match(/--alma-[\w-]+/g))].sort()
  expect((await page.locator('.tokens dt').allTextContents()).sort()).toEqual(tokens)
  expect(css.match(/!important/g)).toHaveLength(1)
  expect(css).toMatch(/\[hidden\].*display: none !important/)
  const rules = await page.evaluate(css => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(css)
    const nested = parent => [...parent.cssRules].flatMap(rule =>
      rule.selectorText ? [rule.selectorText] : nested(rule))
    return {
      layers: [...sheet.cssRules].map(rule => rule.name ?? [...rule.nameList]),
      components: nested([...sheet.cssRules].find(r => r.name === 'alma.components')),
    }
  }, css)
  const order = ['alma.reset', 'alma.tokens', 'alma.base', 'alma.components', 'alma.utilities']
  expect(rules.layers).toEqual([order, ...order.slice(0, 4)])
  for (const selector of rules.components) expect(selector).toMatch(/^:where\(.*\)$/)
})

test('one author class wins before or after Alma, including on hover', async ({ page }) => {
  const button = page.locator('#buttons .button').first()
  await button.evaluate(el => el.classList.add('author'))
  await button.hover()
  for (const placement of ['prepend', 'append']) {
    await page.evaluate(placement => {
      document.querySelector('#author')?.remove()
      const style = document.createElement('style')
      style.id = 'author'
      style.textContent = '.author { background: navy; color: white; border-radius: 0 }'
      document.head[placement](style)
    }, placement)
    await expect(button).toHaveCSS('background-color', 'rgb(0, 0, 128)')
    await expect(button).toHaveCSS('border-radius', '0px')
    await expect(button).toHaveCSS('color', 'rgb(255, 255, 255)')
  }
})

test('guide styles do not leak into copyable examples', async ({ page }) => {
  const differences = await page.evaluate(() => {
    document.querySelector('details').open = true
    const examples = [...document.querySelectorAll('.preview')]
    // Keep the content widths fixed when removing the guide's gutters.
    // Otherwise centred containers legitimately gain automatic margins.
    const widths = examples.map(example => {
      const style = getComputedStyle(example)
      return example.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
    })
    const properties = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'color',
      'backgroundColor', 'borderRadius', 'display', 'margin', 'padding', 'boxSizing', 'gap', 'flexWrap']
    function measure() {
      return examples.flatMap(example => [...example.querySelectorAll('*')].map(element => {
        const style = getComputedStyle(element)
        return properties.map(key => style[key]).join(' ')
      }))
    }
    const before = measure()
    document.querySelector('style').sheet.disabled = true
    examples.forEach((example, i) => example.style.width = widths[i] + 'px')
    return measure().flatMap((plain, i) => plain === before[i] ? [] : [{ plain, guide: before[i] }])
  })
  expect(differences).toEqual([])
})

test('normalisation, control heights and reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const selector of ['#html .preview button', '#name']) {
    const native = page.locator(selector)
    await expect(native).toHaveCSS('font-size', '16px')
    await expect(native).toHaveCSS('line-height', '24px')
    await expect(native).toHaveCSS('box-sizing', 'border-box')
    await expect(native).toHaveCSS('margin-top', '0px')
  }
  for (const [modifier, height] of [['.is-small', 30], ['', 40], ['.is-medium', 50], ['.is-large', 60]]) {
    for (const selector of ['#inputs .input', '#buttons .button']) {
      const field = page.locator(selector + modifier).first()
      await expect(field).toHaveCSS('height', height + 'px')
    }
  }
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test('mobile navigation reaches each example and the source link opens Alma', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 790 })
  for (const section of ['buttons', 'composition', 'columns', 'grid', 'properties', 'html']) {
    const link = page.locator(`.nav a[href="#${section}"]`)
    await link.click()
    await expect(link).toHaveAttribute('aria-current', 'location')
    await expect(page.locator('#' + section + ' > h2')).toBeInViewport()
  }
  await page.getByRole('link', { name: 'View CSS' }).click()
  await expect(page).toHaveURL(new URL('alma.css', guide).href)
  await expect(page.locator('body')).toContainText('@layer alma.reset')
})
