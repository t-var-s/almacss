// Delta audit of browser floors from 8b7d45c to c7e856e, see release-floors-delta.md#reproduce.
import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const [dataPath, ...flags] = process.argv.slice(2)
const unpinned = flags.includes('--unpinned')
const pinnedSha = 'a9a628dadd5a907cbe2265e5563b0ce56b8825254a642c76d93c6d0da634b620'
const base = '8b7d45c'
const audited = 'c7e856e'
const browsers = ['chrome', 'edge', 'firefox', 'safari', 'safari_ios']
const required = ['core', 'example', 'outside']
const optional = ['tap', 'allo']

const uses = [
  ['core', 'progress capped like other form controls', [['html.elements.progress', 'progress']],
    [['alma.css', 'textarea, progress)', true]]],
  ['core readable', ':has(> .button-mark) for the pressed and current line', [['css.selectors.has', 'has']],
    [['alma.css', ':has(> .button-mark)', true]]],
  ['core', 'state selectors: case-insensitive attribute, :not() list', [['css.selectors.attribute.case_insensitive_modifier', 'case-insensitive-attributes'], ['css.selectors.not.selector_list', 'not']],
    [['alma.css', '[aria-pressed="true" i]', true], ['alma.css', ':not([aria-current=""], [aria-current="false" i])', true]]],
  ['core', 'state line geometry: absolute inset-inline and inset-block-end, clamp()', [['css.properties.position.absolute', 'absolute-positioning'], ['css.properties.inset-inline', 'logical-properties'], ['css.properties.inset-block-end', 'logical-properties'], ['css.properties.pointer-events', 'pointer-events'], ['css.types.clamp', 'min-max-clamp']],
    [['alma.css', 'inset-inline: 0.75em', true], ['alma.css', 'clamp(2px, 0.125em, 4px)', true]]],
  ['core', 'close button: inline grid, place-content, round ring, hover and active tints', [['css.properties.display.inline-grid', 'grid'], ['css.properties.place-content.context_grid', 'grid'], ['css.properties.border-radius', 'border-radius'], ['css.selectors.hover', 'user-action-pseudos'], ['css.selectors.active', 'user-action-pseudos'], ['css.selectors.disabled', 'input-selectors'], ['css.types.color.color-mix', 'color-mix']],
    [['alma.css', 'display: inline-grid', true], ['alma.css', 'border-radius: 50%', true], ['alma.css', 'color-mix(in srgb, currentColor 18%, transparent)', true]]],
  ['core', 'tag and tag group: flex wrap, flex-shrink, font shorthand', [['css.properties.flex-wrap', 'flexbox'], ['css.properties.flex-shrink', 'flexbox'], ['css.properties.font', 'font-shorthand']],
    [['alma.css', 'font: 0.75rem/1.5 var(--alma-font)', true], ['alma.css', ':where(.tags) { gap', true]]],
  ['core', 'accordion: details borders and summary padding', [['html.elements.details', 'details'], ['html.elements.summary', 'details'], ['css.selectors.last-of-type', 'nth-of-type'], ['css.properties.border-block-start', 'logical-properties']],
    [['alma.css', '.accordion > details:last-of-type', true], ['alma.css', 'details[open] > summary', true]]],
  ['core popover', 'open popover card: .card:popover-open with max-block-size', [['css.selectors.popover-open', 'popover'], ['css.properties.max-block-size', 'logical-properties']],
    [['alma.css', ':where(.card:popover-open)', true], ['alma.css', 'max-block-size: 92%', true]]],

  ['example', 'popover card: attribute, explicit show and hide buttons, autofocus', [['html.global_attributes.popover', 'popover'], ['html.elements.button.popovertarget', 'popover'], ['html.elements.button.popovertargetaction', 'popover'], ['html.global_attributes.autofocus', 'autofocus']],
    [['styleguide.html', 'popovertargetaction="hide" aria-label="Close" autofocus', true]]],
  ['example', 'popover fallback and float: @supports not selector(), float: inline-end', [['css.at-rules.supports.selector', 'supports'], ['css.properties.float.inline-end', 'logical-properties']],
    [['styleguide.html', '@supports not selector(:popover-open)', true], ['styleguide.html', 'float: inline-end', true]]],
  ['example', 'close button: dialog open in flow, form method="dialog", grid layout', [['html.elements.dialog', 'dialog'], ['html.elements.dialog.open', 'dialog'], ['html.elements.form.method', 'form'], ['css.properties.grid-area', 'grid']],
    [['styleguide.html', '<dialog class="ferry-notice" open', true], ['styleguide.html', '<form method="dialog">', true]]],
  ['example', 'progress with max and value', [['html.elements.progress.max', 'progress'], ['html.elements.progress.value', 'progress']],
    [['styleguide.html', '<progress id="upload" max="12" value="5">', true]]],
  ['example', 'accordion: independent details and summary', [['html.elements.details.open', 'details']],
    [['styleguide.html', '<div class="accordion">', true]]],

  ['outside', 'command modal: command and commandfor', [['html.elements.button.command', 'invoker-commands'], ['html.elements.button.commandfor', 'invoker-commands']],
    [['styleguide.html', 'command="show-modal" commandfor="bike-rules"', true]]],
  ['outside', 'command modal: modal dialog, :modal page lock with :has()', [['api.HTMLDialogElement.showModal', 'dialog'], ['css.selectors.modal', 'modal'], ['css.selectors.has', 'has'], ['css.properties.overflow.hidden', 'overflow-shorthand']],
    [['styleguide.html', 'html:has(dialog.bike-rules:modal) { overflow: hidden }', true]]],

  ['tap', 'tap outside a popover', [['api.HTMLElement.popover', 'popover']], []],

  ['report', 'details name for exclusive opening, suggested in prose only', [['html.elements.details.name', 'details-name']],
    [['styleguide.html', 'give the items a shared <code>name</code>', true]]],
  ['report', 'guide script: closest(\':is(:modal, :popover-open)\') in a forgiving list', [['api.Element.closest', 'dom'], ['css.selectors.is.forgiving_selector_list', 'is'], ['css.selectors.modal', 'modal'], ['css.selectors.popover-open', 'popover']],
    [['styleguide.html', "closest(':is(:modal, :popover-open)')", true]]],
  ['allo', 'Allo: @font-face, WOFF2, swap, weights and the variable roman', [['css.at-rules.font-face', 'font-face'], ['css.at-rules.font-face.src', 'font-face'], ['css.at-rules.font-face.WOFF_2', 'font-face'], ['css.at-rules.font-face.font-display', 'font-display'], ['css.at-rules.font-face.font-weight', 'font-weight'], ['css.at-rules.font-face.font-style', 'font-style'], ['css.properties.font-weight.number', 'font-weight'], ['css.properties.font-variation-settings', 'font-variation-settings']],
    [['allo/allo.css', 'font-weight: 100 900', true], ['allo/allo.css', 'font-display: swap', true]]],
]
const unkeyed = [
  'form method="dialog" (no key under form method, assumed with dialog as in native-coverage.md)',
  'command="show-modal" value (compat data tracks no show-modal or close value)',
  '@font-face font-weight range 100 900 for the variable roman',
  'role="status", aria-pressed, aria-current, aria-labelledby, aria-hidden (ARIA has no compat keys)',
]

const failures = []
const unavailable = Object.fromEntries(optional.map(set => [set, []]))
if (!dataPath) { console.error('usage: node release-floors-delta.mjs data.json [--unpinned]'); process.exit(2) }
const raw = readFileSync(dataPath)
const sha = createHash('sha256').update(raw).digest('hex')
const citable = sha === pinnedSha
if (!citable && !unpinned) failures.push(`data sha256 ${sha} is not the pinned ${pinnedSha}`)
let data = {}
try { data = JSON.parse(raw) } catch (e) { failures.push(`data is not JSON: ${e.message}`) }

const sources = new Map()
const source = (rev, path) => {
  const id = `${rev}:${path}`
  if (!sources.has(id)) {
    try { sources.set(id, execFileSync('git', ['show', id], { cwd: here, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) }
    catch { sources.set(id, null) }
  }
  return sources.get(id)
}

const byKey = new Map()
for (const [id, f] of Object.entries(data.features ?? {}))
  for (const [key, status] of Object.entries(f.status?.by_compat_key ?? {}))
    byKey.set(key, [...(byKey.get(key) ?? []), { id, ...status }])

const plain = v => typeof v === 'string' && /^\d+(\.\d+)*$/.test(v)
const versions = new Intl.Collator('en', { numeric: true })
const later = (a, b) => a === undefined || versions.compare(b, a) > 0 ? b : a
const top = (...sets) => Object.fromEntries(browsers.map(b => [b, sets.reduce((v, s) => s[b] === undefined ? v : later(v, s[b]), undefined)]))
const fmt = s => [String(s.baseline).padEnd(5), (s.baseline_low_date ?? '-').padEnd(10), (s.baseline_high_date ?? '-').padEnd(10),
  ...browsers.map(b => (s.support?.[b] ?? '-').padEnd(6))].join(' ')

const floors = { core: {}, plain: {}, readable: {}, example: {}, outside: {}, tap: {}, allo: {} }
console.log(`delta ${base}..${audited}, data sha256 ${sha}${citable ? '' : ' UNPINNED'}`)
console.log(['use / key (feature)'.padEnd(72), 'base ', 'newly     ', 'widely    ', ...browsers.map(b => b.slice(0, 6).padEnd(6))].join(' '))
for (const [role, use, keys, anchors] of uses) {
  const [kind, ...tags] = role.split(' ')
  console.log(`\n${role}: ${use}`)
  for (const [path, text, isNew] of anchors) {
    const now = source(audited, path), then = source(base, path)
    if (now === null) { failures.push(`${path}: not readable at ${audited}`); continue }
    if (!now.includes(text)) failures.push(`${path} at ${audited} lacks ${JSON.stringify(text)}`)
    if (isNew && then?.includes(text)) failures.push(`${path} at ${base} already has ${JSON.stringify(text)}`)
  }
  for (const [key, expected] of keys) {
    const entries = byKey.get(key) ?? []
    const problems = []
    const label = `  ${key} (${expected})`.padEnd(72)
    if (entries.length !== 1) {
      console.log(`${label} ${entries.length ? `LISTED BY ${entries.map(e => e.id).join(', ')}` : 'MISSING FROM DATA'}`)
      problems.push(entries.length ? 'listed by more than one feature' : 'missing from data')
    } else {
      const s = entries[0]
      console.log(`${label} ${fmt(s)}`)
      if (s.id !== expected) problems.push(`belongs to ${s.id}, expected ${expected}`)
      const need = ['core', 'example'].includes(kind) ? ['high'] : ['high', 'low']
      if (kind !== 'report' && !need.includes(s.baseline))
        problems.push(`${kind} needs ${need.length === 1 ? 'Widely' : 'at least Newly'} available, data says ${s.baseline}`)
      for (const b of browsers) if (!plain(s.support?.[b])) problems.push(`no plain ${b} version (${s.support?.[b] ?? 'missing'})`)
      if (!problems.length) {
        const sets = kind === 'core'
          ? ['core', ...(tags.includes('popover') ? [] : ['plain']), ...(tags.length ? [] : ['readable'])]
          : [kind]
        for (const set of sets) if (floors[set]) for (const b of browsers) floors[set][b] = later(floors[set][b], s.support[b])
      }
    }
    const reasons = problems.map(p => `${key}: ${p}`)
    if (required.includes(kind)) failures.push(...reasons)
    else if (optional.includes(kind)) unavailable[kind].push(...reasons)
  }
}
console.log('\nunkeyed, not checked by this script')
for (const u of unkeyed) console.log(`  ${u}`)

const histTimeout = 30000
const histStart = Date.now()
const hist = spawnSync(process.execPath, [join(here, 'release-floors.mjs'), dataPath], { encoding: 'utf8', timeout: histTimeout, maxBuffer: 1 << 26 })
const histFloors = {}
for (const line of (hist.stdout ?? '').split('\n')) {
  const m = line.match(/^(readable core|supported core|core and every enhancement)\s+(.*)$/)
  if (m) histFloors[m[1]] = Object.fromEntries([...m[2].matchAll(/(\w+) ([\d.]+) \(/g)].map(([, b, v]) => [b, v]))
}
if (hist.error || hist.signal) failures.push(`release-floors.mjs did not finish: ${hist.error?.code ?? hist.error?.message ?? ''} signal ${hist.signal} after ${Date.now() - histStart}ms (limit ${histTimeout}ms), ${(hist.stdout ?? '').length} bytes of output`)
else if (hist.status !== 0) failures.push(`release-floors.mjs exited ${hist.status}: ${(hist.stderr ?? '').trim().split('\n').slice(1).map(l => l.trim()).join('; ')}`)
else for (const name of ['readable core', 'supported core', 'core and every enhancement'])
  for (const b of browsers) if (!plain(histFloors[name]?.[b])) failures.push(`historical ${name}: no ${b} floor`)

if (failures.length) {
  console.error(`\nFAIL, every estimate withheld:\n  ${failures.join('\n  ')}`)
  process.exit(1)
}
const date = (b, v) => data.browsers?.[b]?.releases?.find(r => r.version === v)?.date ?? '?'
const line = (label, f, was) => console.log(label.padEnd(46), browsers.map(b => `${b} ${f[b]}${was && was[b] !== f[b] ? ` (was ${was[b]})` : ''} ${date(b, f[b])}`).join(', '))
const optionalLine = (label, set, ...with_) => unavailable[set].length
  ? console.log(label.padEnd(46), `UNAVAILABLE: ${unavailable[set].join('; ')}`)
  : line(label, top(...with_, floors[set]))
const histCore = histFloors['supported core'], histAll = histFloors['core and every enhancement']
const core = top(histCore, floors.core, floors.example)
const all = top(histAll, floors.core, floors.example, floors.outside)
console.log(`\nestimates from compat data${citable ? '' : ', UNPINNED DATA, NOT CITABLE'}. Not tested on these versions.`)
console.log('required')
line('core: stylesheet and core examples', core, histCore)
line('everything: with examples and command modal', all, histAll)
console.log('detail')
line('core stylesheet without popover rule', top(histCore, floors.plain), histCore)
line('core stylesheet', top(histCore, floors.core), histCore)
line('readable core stylesheet', top(histFloors['readable core'], floors.readable), histFloors['readable core'])
line('everything, stylesheet only', top(histAll, floors.core), histAll)
line('command modal alone', floors.outside)
console.log('optional')
optionalLine('core and outside tap', 'tap', core)
optionalLine('everything and outside tap', 'tap', all)
optionalLine('Allo', 'allo')
