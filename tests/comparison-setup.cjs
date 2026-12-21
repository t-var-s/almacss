const { createHash } = require('node:crypto')
const { mkdirSync, readFileSync, writeFileSync, existsSync } = require('node:fs')
const { join } = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')

const root = join(__dirname, '..')
const output = join(root, 'dist')
const bulma = 'https://cdn.jsdelivr.net/npm/bulma@1.0.4'
const allo = 'https://raw.githubusercontent.com/joshpuckett/allo/966975b4ea954dcdbb8eabd15e4fbfa313433775'

async function reference(file, url, hash) {
  const path = join(output, file)
  const verified = bytes => createHash('sha256').update(bytes).digest('hex') === hash
  if (existsSync(path) && verified(readFileSync(path))) return
  const response = await fetch(url)
  if (!response.ok) throw Error(`${url} returned ${response.status}`)
  const bytes = Buffer.from(await response.arrayBuffer())
  if (!verified(bytes)) throw Error('Unexpected contents for ' + url)
  writeFileSync(path, bytes)
}

// The examples the comparison renders on both sides. The recipes in the Columns chapter
// need author CSS of their own, which Bulma would not have, so they stay out.
function comparedExamples() {
  // Compare defaults. The guide deliberately customises a card and some
  // rows of columns to teach local overrides, which Bulma would ignore.
  for (const element of document.querySelectorAll('#cards [style], #columns [style]')) {
    for (const key of [...element.style]) {
      if (key.startsWith('--alma-')) element.style.removeProperty(key)
    }
    if (!element.style.length) element.removeAttribute('style')
  }
  const previews = id => [...document.querySelectorAll('#' + id + ' .example:not([data-recipe]) > .preview')].map(e => e.innerHTML)
  const palette = document.querySelector('#buttons .buttons')
  return {
    palette: [...palette.children].map(button => button.outerHTML),
    buttons: previews('buttons'),
    inputs: previews('inputs'),
    cards: previews('cards'),
    columns: previews('columns'),
    html: previews('html'),
  }
}

// One snapshot per comparison run. Local files work without a server or CORS.
module.exports = async function prepareComparison() {
  mkdirSync(output, { recursive: true })
  await Promise.all([
    reference('bulma.css', bulma + '/css/bulma.css',
      'ee66316c24a2f62971913bce50e10847349b9cd6d05538ca54825589b75b5901'),
    reference('Bulma-LICENSE.txt', bulma + '/LICENSE',
      'fbe7d8ec18b72eded15d79ca73da5eef9e8e258f5f1aff83e4e993e69752279c'),
    reference('Allo.woff2', allo + '/fonts/webfonts/AlloVariableFriendly.woff2',
      '4ca1c2d0ea559d193f638f3eefdad054b1eb838866eac115465556120a351ddb'),
    reference('Allo-OFL.txt', allo + '/OFL.txt',
      'abd0d6f604be7d1471efaa0bf89bca030d4a666437bfb507b85974d127902690'),
  ])
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ javaScriptEnabled: false })
    await page.goto(pathToFileURL(join(root, 'styleguide.html')).href)
    const examples = await page.evaluate(comparedExamples)
    const snapshot = {
      examples,
      bulma: readFileSync(join(output, 'bulma.css'), 'utf8'),
      alma: readFileSync(join(root, 'alma.css'), 'utf8'),
      font: readFileSync(join(output, 'Allo.woff2')).toString('base64'),
    }
    writeFileSync(join(output, 'comparison-data.js'), 'window.comparison = ' + JSON.stringify(snapshot) + '\n')
    console.log('View the comparison at ' + pathToFileURL(join(root, 'comparison.html')))
  } finally {
    await browser.close()
  }
}
module.exports.examples = comparedExamples
