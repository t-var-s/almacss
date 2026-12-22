// Offline audit of browser floors for alma.css at 8b7d45c. See release-floors.md.
// Usage: node research/browser-support/release-floors.mjs path/to/web-features-3.51.0/data.json
// The data file is https://unpkg.com/web-features@3.51.0/data.json (sha256 a9a628da…34b620).
import { readFileSync } from 'node:fs'

const data = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const browsers = ['chrome', 'firefox', 'safari', 'safari_ios', 'edge']

// Each use names the BCD keys that describe its exact syntax.
// core: no fallback, or an agreed result only the feature gives. Must be Widely available in every target.
//   readable: below it the page stays usable, so it is left out of the readable floor only.
// enhancement: guarded or with a usable fallback. Must be at least Newly available in every target.
// guide: the styleguide's own CSS, not the framework. Same rule as an enhancement.
// optional: a font stack entry or a cosmetic guide nicety. Reported, never a failure or a floor.
const uses = [
  ['core', 'cascade layers, @property and @media inside @layer', ['css.at-rules.layer']],
  ['core', 'custom properties, var() fallbacks, initial', ['css.properties.custom-property', 'css.types.var', 'css.types.global_keywords.initial']],
  ['core', 'color-scheme: light dark', ['css.properties.color-scheme']],
  ['core', 'light-dark() colours in tokens, focus and hover', ['css.types.color.light-dark']],
  ['core', 'oklch() tokens', ['css.types.color.oklch']],
  ['core', 'color-mix() in srgb, srgb-linear and oklab', ['css.types.color.color-mix']],
  ['core', 'rgb(r g b / a)', ['css.types.color.rgb.space_separated_parameters']],
  ['core', ':where() :is() :not() and plain selectors', ['css.selectors.where', 'css.selectors.where.forgiving_selector_list', 'css.selectors.is', 'css.selectors.not', 'css.selectors.next-sibling', 'css.selectors.child']],
  ['core', ':focus-visible and ::placeholder', ['css.selectors.focus-visible', 'css.selectors.placeholder']],
  ['core', 'min() max() calc()', ['css.types.min', 'css.types.max', 'css.types.calc', 'css.types.calc.nested']],
  ['core', 'grid tracks, auto-fit, named lines', ['css.properties.grid-template-columns.repeat', 'css.properties.grid-template-columns.minmax', 'css.properties.grid-column', 'css.types.flex']],
  ['core', 'subgrid in page is-full', ['css.properties.grid-template-columns.subgrid']],
  ['core', 'gap in flex and grid', ['css.properties.gap.flex_context', 'css.properties.gap.grid_context', 'css.properties.column-gap.grid_context']],
  ['core', 'logical sizes, margins, paddings and borders', ['css.properties.inline-size', 'css.properties.max-inline-size', 'css.properties.min-inline-size', 'css.properties.block-size', 'css.properties.min-block-size', 'css.properties.margin-block', 'css.properties.margin-inline', 'css.properties.margin-block-end', 'css.properties.padding-block', 'css.properties.padding-inline', 'css.properties.padding-inline-start', 'css.properties.border-block-start-width', 'css.properties.border-block-end', 'css.properties.border-inline-start', 'css.properties.border-inline-end-width']],
  ['core', 'overflow-wrap: anywhere', ['css.properties.overflow-wrap.anywhere']],
  ['core', 'appearance: none', ['css.properties.appearance']],
  ['core', 'text-align: start, border-spacing, list-style-position', ['css.properties.text-align.start', 'css.properties.border-spacing', 'css.properties.list-style-position.inside']],
  ['core', 'text-underline-offset, outline-offset', ['css.properties.text-underline-offset', 'css.properties.outline-offset']],
  ['core', '@media (forced-colors: active), @supports, print breaks', ['css.at-rules.media.forced-colors', 'css.at-rules.supports', 'css.properties.break-inside.paged_context']],
  ['core', 'system-ui in --alma-font', ['css.properties.font-family.system-ui']],
  ['core readable', ':has(+ p) for 1em between prose paragraphs (prose-paragraphs)', ['css.selectors.has']],
  ['enhancement', '@property typed column gap and minimum', ['css.at-rules.property', 'css.at-rules.property.syntax', 'css.at-rules.property.inherits', 'css.at-rules.property.initial-value']],
  ['enhancement', 'contrast-color() guard', ['css.types.color.contrast-color']],
  ['enhancement', 'color(from … srgb-linear calc() round()) and clamp()', ['css.types.color.color', 'css.types.color.color.relative_syntax', 'css.types.calc.color_component', 'css.types.round', 'css.types.clamp']],
  ['optional', 'ui-monospace in --alma-mono', ['css.properties.font-family.ui-monospace']],
  ['guide', 'light-dark() palette and :has() rules', ['css.types.color.light-dark', 'css.selectors.has']],
  ['guide', 'container queries, media range syntax, lh and dvh', ['css.at-rules.container', 'css.at-rules.media.range_syntax', 'css.types.length.lh', 'css.types.length.viewport_percentage_units_dynamic']],
  ['optional', 'guide: text-wrap: pretty, scrollbar-width: none, accent-color', ['css.properties.text-wrap.pretty', 'css.properties.scrollbar-width', 'css.properties.accent-color']],
]
const planned = ['details-name', 'dialog', 'popover', 'invoker-commands', 'dialog-closedby', 'anchor-positioning', 'scroll-snap', 'scroll-buttons', 'scroll-markers', 'grid-lanes', 'sibling-count']

const byKey = new Map()
const dupes = new Set()
for (const [id, f] of Object.entries(data.features)) {
  for (const [key, status] of Object.entries(f.status?.by_compat_key ?? {})) {
    if (byKey.has(key)) dupes.add(key)
    byKey.set(key, { id, ...status })
  }
}
const plain = v => typeof v === 'string' && /^\d+(\.\d+)*$/.test(v)
// Versions are dotted components. 17.10 follows 17.5.
const versions = new Intl.Collator('en', { numeric: true })
const later = (a, b) => a === undefined || versions.compare(b, a) > 0 ? b : a
const widely = s => s.baseline === 'high' ? s.baseline_high_date ?? 'date missing' : s.baseline_low_date
  ? `projected ${new Date(new Date(s.baseline_low_date).setUTCMonth(new Date(s.baseline_low_date).getUTCMonth() + 30)).toISOString().slice(0, 10)}`
  : 'not Baseline'
const row = (s, label) => [label.padEnd(58), String(s.baseline).padEnd(5), (s.baseline_low_date ?? '-').padEnd(10),
  widely(s).padEnd(20), ...browsers.map(b => (s.support?.[b] ?? '-').padEnd(6))].join(' ')

const failures = []
const floors = { readable: {}, core: {}, enhancement: {}, guide: {} }
console.log(['use / key'.padEnd(58), 'base ', 'newly     ', 'widely'.padEnd(20), ...browsers.map(b => b.slice(0, 6).padEnd(6))].join(' '))
for (const [role, use, keys] of uses) {
  console.log(`\n${role}: ${use}`)
  const [kind, readable] = role.split(' ')
  for (const key of keys) {
    const s = byKey.get(key)
    if (!s) { console.log(`  ${key} MISSING FROM DATA`); if (kind !== 'optional') failures.push(`${key}: missing from data`); continue }
    console.log(row(s, `  ${key} (${s.id})`))
    if (kind === 'optional') continue
    if (dupes.has(key)) failures.push(`${key}: listed by more than one feature`)
    const need = kind === 'core' ? ['high'] : ['high', 'low']
    if (!need.includes(s.baseline)) failures.push(`${key}: ${kind} needs ${kind === 'core' ? 'Widely' : 'at least Newly'} available, data says ${s.baseline}`)
    for (const b of browsers) {
      const v = s.support?.[b]
      if (!plain(v)) { failures.push(`${key}: no plain ${b} version (${v ?? 'missing'})`); continue }
      const sets = kind === 'core' ? (readable ? ['core'] : ['core', 'readable']) : [kind]
      for (const set of sets) floors[set][b] = later(floors[set][b], v)
    }
  }
}
console.log('\nplanned features (aggregate status, not checked)')
for (const id of planned) {
  const f = data.features[id]
  console.log(f?.status ? row(f.status, `  ${id}`) : `  ${id} MISSING FROM DATA`)
}

if (failures.length) {
  console.error(`\nFAIL, floors withheld:\n  ${failures.join('\n  ')}`)
  process.exit(1)
}
const date = (b, v) => data.browsers[b]?.releases.find(r => r.version === v)?.date ?? '?'
const show = (label, f) => console.log(label.padEnd(30), browsers.map(b => `${b} ${f[b]} (${date(b, f[b])})`).join(', '))
const all = Object.fromEntries(browsers.map(b => [b, later(floors.core[b], floors.enhancement[b])]))
console.log('\nfloors (highest version_added across the required keys)')
show('readable core', floors.readable)
show('supported core', floors.core)
show('core and every enhancement', all)
show('guide CSS only', floors.guide)
