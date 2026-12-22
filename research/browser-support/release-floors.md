# Which browser versions does alma.css need?

22 December 2026 · alma.css at 8b7d45c · [Support policy](../../references/implementations.md#browser-support) · [Baseline study](baseline.md) · [Native coverage](../interactions/native-coverage.md)

The [implementation notes](../../references/implementations.md#browser-support) ask for minimum versions for the core and for everything at each release. This note derives both from the data, reviews the three warnings of the pinned Stylelint rule and lists remaining checks. Nothing here changes the framework.

Support data comes from [web-features 3.51.0](https://unpkg.com/web-features@3.51.0/data.json), tagged at commit [975f1b5](https://github.com/web-platform-dx/web-features/tree/975f1b58c18121726925b6fd9a7f8fa8cd0cd1dd), SHA-256 a9a628dadd5a907cbe2265e5563b0ce56b8825254a642c76d93c6d0da634b620. Its per-key versions come from [browser compat data](https://github.com/mdn/browser-compat-data/tree/8fa7da97587c1a9a784323fdc9867c59b9a39dce), and notes on partial support are quoted from that commit. A floor is the highest version_added among the keys for the exact syntax. Edge matches Chrome at both framework floors. Older features can differ. The data lists dialog from Chrome 37 and Edge 79. Projected Widely dates add 30 months to Newly available.

## Floors

- **Supported core: Chrome and Edge 123, Firefox 121, Safari and Safari on iOS 17.5.** light-dark() sets Chrome and Safari, and :has() sets Firefox. Every core key is Widely available. light-dark() was the last, on [13 November 2026](https://webstatus.dev/features/light-dark).
- **Firefox 120 is readable but misses an agreed result.** It has light-dark() but not :has(). The rule :where(.prose p:has(+ p)) sits in a forgiving selector list, from Firefox 82, so the browser drops only that selector. With :has( renamed in memory, all three pinned engines kept the rule and spaced the paragraphs 24px apart instead of 16px. That is readable, but [prose-paragraphs](../../references/tests.yaml) asks for 1em, and applies_to_all requires every expectation at the derived minimum versions. The owner chose 1em on 21 December 2026 ([text group](../../references/implementations.md#text-group)). :has() has been [Widely available since 19 June 2026](https://webstatus.dev/features/has), so under the policy it is core and not an enhancement.
- **Everything in alma.css: Chrome and Edge 147, Firefox 146, Safari 26.** [contrast-color()](https://webstatus.dev/features/contrast-color) sets all three on its own. Newly available since 10 April 2026, projected Widely on 10 October 2028.
- **Between the floors.**
  - Chrome 123 to 146, Firefox 121 to 145 and Safari 17.5 to 18.x take the lightened path. Each surface mixes 20% white in linear sRGB. A button's label is dark and tinted, 25% of its background mixed into black in OKLab. Fields and cards get black text, and every card lends its text colour to links and focus.
  - Firefox 121 to 127 has no @property, so columns take the fallback that the column checks exercise.
  - Firefox ESR 115 is below the floor. ESR 128 and 140 get the core on the lightened path. ESR 153 gets everything.
- **The guide's own CSS: Chrome 123, Firefox 121, Safari 17.5.** This covers only the CSS in styleguide.html, not the framework and not the guide's script. light-dark() and :has() set these versions. Container queries, media range syntax, lh and dvh are all lower. text-wrap: pretty, scrollbar-width: none and accent-color only change appearance, so the audit lists them without letting them set a floor.
- **Tested versions.** Only the pinned Chromium 160.0.8195.19, Firefox 162.0 and Playwright WebKit 27.2 ran Alma. No browser at any floor has been run.

## light-dark() has no fallback

alma.css uses light-dark() in the page, text, surface, border and focus tokens and in the hover and active mixes. The plugin's data treats it as Widely available, so it is not reported, and no check removes it.

To test this, load a page that links only Alma, with a link, a plain and a primary button, a field and a card. In memory, rename light-dark( and contrast-color( together. That approximates Chrome 111 to 122, which have oklch() and color-mix() but neither function. Emulate the dark scheme and focus the field. The three pinned engines agreed.

- The field's outline style was none. The outline shorthand reads var(--_accent, var(--alma-focus)), so it is invalid at computed-value time in either scheme.
- The plain button and the field lost their borders, since the border shorthand reads --alma-border.
- The field and the card were transparent with black text on a dark canvas.
- Page text, links and the plain button's label took the canvas text colour. The primary button was lightened and kept its tinted dark label.

Visible focus, a field's edge and readable text are essential, so the floor includes light-dark(). A renamed function in a current engine only approximates an older one.

## The three warnings

stylelint-plugin-use-baseline 1.5.0 reports the @property rules at lines 36 and 43 and calls the guard at line 136 unnecessary.

- **@property, twice.** An enhancement, as the notes say. [Registered custom properties](https://webstatus.dev/features/registered-custom-properties) became Newly available on 9 July 2024 with Firefox 128, projected Widely on 9 January 2027. The plugin keeps warning until its bundled data changes. In the pinned engines a 1em gap on a 20px row computed to 20px on a 10px child, and stayed 1em with the registrations removed. Each engine therefore accepts a registration inside @layer.
- **The inner guard.** The plugin reads color() as the [color function](https://webstatus.dev/features/color-function), Widely available since 9 November 2025. Its bundled table has no contrast-color entry, and no sample declaration of relative colour or round() produced a warning. The complete expression needs [relative colour](https://webstatus.dev/features/relative-color), Newly available since 16 September 2024 and projected Widely on 16 March 2027. Compat data marks Safari 16.4 to 17.x partial because "calculations with channel values do not work correctly" ([color.json](https://github.com/mdn/browser-compat-data/blob/8fa7da97587c1a9a784323fdc9867c59b9a39dce/css/types/color.json)). round() is Widely available since 17 November 2026. Alma rounds plain numbers, so the later Safari 17.2 key for mixed types does not apply.
- **The guard excludes no browser in this data.** It sits inside the contrast-color() query. Chrome 147, Firefox 146 and Safari 26 already have full relative colour, from Chrome 119, Firefox 128 and Safari 18, and round(). The plugin's verdict is right for the wrong reason. The notes' condition for removing the guard, that the release targets support the complete expression, already holds for every browser inside the outer query. Plain contrast-color() without the tint is reached only when the colour checks delete the inner rule. The guard still protects an engine that implements contrast-color() without the full relative colour expression.

## What the warnings leave out

- **Plugin coverage.** Run through the plugin API at both levels, sample declarations of contrast-color(), relative color(), color(srgb-linear …), color-mix(in srgb-linear …), round(), :has() and subgrid gave no warning. The plugin checks functions inside custom properties, and it flagged anchor-size() there. ui-monospace was flagged as a font-family value but not inside --alma-mono. A clean report covers only what the plugin recognises.
- **subgrid.** Widely available since [15 March 2026](https://webstatus.dev/features/subgrid). It sits below the core floor and has no fallback. With the value renamed in an 800px window, an is-full region's child lost the page lines in all three engines. With the single word Name, its left edge moved from 24px to about 379px in Chromium. The exact displacement depends on the content.
- **color-mix() in srgb-linear.** Compat data has no key for each colour space. The pinned engines accept it, and the first color-mix() releases are below the floor.
- **Not Baseline, not relied on.** ui-monospace heads a stack that ends in monospace. [hidden until-found](https://webstatus.dev/features/hidden-until-found) is only exempted by the reset, and browsers without it hide the element through their own stylesheets.
- **No floor effect.** alma.css has no nesting selector. It puts @media, @supports and @property inside @layer, and one @supports inside another. Lengths are px, em, rem, %, fr, min() and max(). The grid’s auto-fit track and table rules use widely available features, including logical cell borders and start-aligned text.

## Planned features

These are not in alma.css. Each line gives the aggregate status in the same data.

- details name: Newly 3 September 2024. Chrome 120, Firefox 130, Safari 17.2.
- dialog: Widely since 14 September 2024.
- popover: Newly 27 January 2025. Chrome 116, Firefox 125, Safari 17, Safari on iOS 18.3. See the [native coverage map](../interactions/native-coverage.md#what-a-popover-needs).
- Invoker commands: Newly 12 December 2025. Chrome 135, Firefox 144, Safari 26.2. These versions would be the floor for a modal opened without script, outside the core.
- dialog closedby: Newly 14 December 2026. Chrome 134, Firefox 141, Safari 27.3.
- Anchor positioning: Newly 8 December 2026. Chrome 157, Firefox 162, Safari 27.
- sibling-count(): Newly 18 August 2026. Chrome 138, Firefox 154, Safari 26.2.
- Scroll snap: Widely available. Scroll buttons and markers: Chrome and Edge 135 only. Grid lanes: Safari 27.2 only.

## Verification still needed

- Run the complete guide in Chrome 123, Firefox 121 and Safari 17.5, including iOS. Check focus, field edges, card text in both schemes, the lightened path and 1em prose spacing. Run Firefox 120 to confirm the 24px fallback.
- Run the column checks' em and lh cases in Firefox 127, the last version without @property.
- Compare the tinted path in Chrome 147, Firefox 146 and Safari 26 with the pinned results. Check that a default card nested in a coloured one keeps the page's link colour. That relies on a custom property that names an unset --alma-color becoming guaranteed-invalid.
- Check forced colours with a real Windows contrast theme in Chrome or Edge and Firefox. The pinned suite emulates forced colours, and in WebKit the emulation does not paint them. No macOS setting is known to trigger forced colours in Safari, so it is untested there. Check real touch and screen readers too.

## Reproduce

```sh
run_tmp="$(mktemp -d "${TMPDIR%/}/agent-floors.XXXXXX")"
curl -fsSLo "$run_tmp/data.json" https://unpkg.com/web-features@3.51.0/data.json
shasum -a 256 "$run_tmp/data.json"
node research/browser-support/release-floors.mjs "$run_tmp/data.json"
```

[release-floors.mjs](release-floors.mjs) maps each use to its compat keys and role and prints the readable core, supported core, everything and guide floors. It exits 1 and withholds the floors in these cases.

- A required key is missing or listed by two features.
- A core key is not Widely available.
- An enhancement or guide key is not at least Newly available.
- A target has a missing or ranged version.

Optional keys and planned features are only reported. Update the list when alma.css changes.

Nine negative controls each edited one entry in a copy of the data.

- These exited 1:
  - light-dark() set to baseline false with Firefox removed
  - light-dark() removed
  - subgrid set to low, and separately :has() set to low
  - contrast-color() set to false
  - contrast-color() given Safari ≤26
  - a second feature claiming the light-dark() key
- These exited 0 with unchanged floors:
  - ui-monospace removed and scrollbar-width set to false with Safari removed
  - grid lanes removed

For the in-memory checks, use the preview function from the [development guide](../../references/development.md#iterating-in-the-browser) on a page that links only Alma. Each variant changes the source at 8b7d45c in one way: renaming light-dark( and contrast-color( together, renaming :has( alone, removing both @property rules, or renaming the subgrid value.
