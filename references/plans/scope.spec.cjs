// npm test -- --config references/plans/widths.config.cjs scope
// Compare behaviour in memory. None of these policies are release assertions.
const { test } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')
const { readFileSync } = require('node:fs')
// The stylesheet at e91e726. The framework made these settings local in the fourth implementation step.
const prototype = readFileSync(join(__dirname, 'prototype.css'), 'utf8')

test('compare inherited and local layout preferences', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.evaluate(css => {
    document.querySelector('link[rel=stylesheet]').replaceWith(Object.assign(document.createElement('style'), { textContent: css }))
  }, prototype)
  await page.addStyleTag({ path: join(__dirname, 'scope.css') })
  const guide = await page.evaluate(() => {
    const root = document.documentElement
    const stack = document.querySelector('#composition .stack')
    const columns = stack.querySelector('.columns')
    const cluster = stack.querySelector('.cluster')
    const row = document.querySelectorAll('#columns .columns')[1]
    const grid = document.querySelector('#grid .grid')
    const width = el => Math.round(el.getBoundingClientRect().width)
    const gap = el => getComputedStyle(el).columnGap
    const composition = () => [gap(stack), gap(columns), gap(cluster),
      getComputedStyle(stack.querySelector('.card-content')).paddingInlineStart]
    const count = () => [...grid.children].filter(el =>
      el.getBoundingClientRect().top === grid.firstElementChild.getBoundingClientRect().top).length
    const half = () => [gap(row), width(row.firstElementChild)]
    grid.style.width = '900px'
    row.style.cssText = 'width:900px;font:16px/1.5 sans-serif'
    row.firstElementChild.style.font = '24px/2 sans-serif'
    stack.style.setProperty('--alma-gap', '0.5rem')
    grid.parentElement.style.setProperty('--alma-gap', '0')
    row.parentElement.style.setProperty('--alma-gap', '2rem')
    const current = [composition(), count(), half()]
    root.toggleAttribute('data-local-layouts', true)
    const local = [composition(), count(), half()]
    const author = document.createElement('style')
    author.textContent = `
      .weekend > :is(.columns, .cluster) { --alma-gap: inherit }
      .catalogue { --alma-gap: 0 }
      .split { --alma-gap: 2rem }
    `
    // Exercise an unlayered rule before the Alma stylesheet.
    document.head.prepend(author)
    stack.classList.add('weekend')
    row.classList.add('split')
    grid.classList.add('catalogue')
    const explicit = [composition(), count(), half()]
    row.style.setProperty('--alma-gap', '1lh')
    const relative = half()
    row.classList.remove('split')
    row.style.removeProperty('--alma-gap')
    row.style.gap = '2rem'
    const native = half()
    stack.classList.remove('weekend')
    stack.style.setProperty('--alma-space', '2rem')
    const space = composition()
    return { current, local, explicit, relative, native, space }
  })
  await page.goto(pathToFileURL(join(__dirname, 'card.html')).href)
  await page.evaluate(() => document.fonts.ready)
  const nested = await page.evaluate(() => {
    const rows = []
    tools.elements.place.value = 'grid'
    for (const [outerGap, size] of [['', 1224], ['1.5rem', 1224], ['0', 1200], ['3rem', 1248]]) {
      tools.elements.size.value = size
      tools.elements.outerGap.value = outerGap
      for (const [scope, minimum] of [['prototype', 'inherit'], ['prototype', 'reset'], ['local', 'inherit']]) {
        tools.elements.scope.value = scope
        tools.elements.minimum.value = minimum
        show()
        const distance = second.getBoundingClientRect().left - slot.getBoundingClientRect().right
        rows.push([scope, minimum, distance, tools.querySelector('output').value])
      }
    }
    return rows
  })
  const shared = await page.evaluate(() => {
    tools.elements.outerGap.value = ''
    tools.elements.size.value = '1248'
    tools.elements.scope.value = 'local'
    show()
    const catalogue = document.createElement('div')
    catalogue.className = 'catalogue stack'
    stage.before(catalogue)
    catalogue.append(document.createElement('h2'), stage)
    catalogue.firstChild.textContent = 'Prints'
    const author = document.createElement('style')
    author.textContent = `
      .catalogue { --catalogue-gap: 2rem }
      .catalogue, .catalogue > .grid { --alma-gap: var(--catalogue-gap) }
    `
    document.head.append(author)
    return ['', '1rem'].map(value => {
      catalogue.style.setProperty('--catalogue-gap', value)
      const gap = el => getComputedStyle(el).columnGap
      return [gap(catalogue), gap(stage), gap(card), gap(card.querySelector('.stack')),
        gap(card.querySelector('.buttons')), getComputedStyle(card).paddingInlineStart]
    })
  })
  console.log(JSON.stringify({ browserName, guide, nested, shared }))
})
