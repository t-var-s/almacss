# Progress and a separate loader

22 December 2026 · [Roadmap](../../references/roadmap.md#element-coverage) · [Element inventory](../review/element-inventory.md#investigate-native-progress)

The roadmap asks for a labelled progress element in its determinate and indeterminate states before deciding whether a separate loader serves a need. This study tests alma.css as it was at e1a5e0f in Chromium 160.0.8195.19, Firefox 162.0 and Playwright WebKit 27.2 on macOS, headless, with the locked Playwright 1.66.0-alpha-2026-12-10. It records evidence for the first release and decides no API.

## How to repeat it

From the project root, with the locked dependencies in place:

```sh
node research/interactions/progress.mjs
node research/interactions/progress.mjs --json > /some/dir/progress.json
node research/interactions/progress.mjs --shots /absolute/new/directory/outside/the/repository
```

The script opens [progress.html](progress.html) and replaces its link to ../../alma.css with the stylesheet from e1a5e0f, read with git show and checked against its SHA-256 digest, 9d4d18df…aaa47b6. It stops with a message if that commit is missing from the local history or the digest differs. A later alma.css, for example one where progress has joined the reset, therefore cannot become the baseline. Opening the HTML file directly uses today's alma.css instead. Each candidate is then added as a style element in Alma's layers.

The run takes about a minute for the three engines. It needs no server or downloads and writes nothing unless asked for screenshots. These go only to a directory that does not exist yet and whose parent resolves, through any symbolic links, outside the repository, and no file is overwritten. Firefox gets the same temporary CFFIXED_USER_HOME as the [test fixture](../../tests/fixture.cjs). The script closes each browser and moves that directory to the Trash even when a step fails.

The original measurements used the live link at e1a5e0f. A second run after the close button landed used the same stylesheet from Git and reproduced the overflow, keyboard order and motion results.

The fixture holds eight bars, each named by a label element:

- 30% in English followed by a Cancel button, 0% and an indeterminate bar described by a visible status paragraph.
- 70% with a long Arabic label in right-to-left text.
- 45% with a long Portuguese label in a grid card, and 90% in a warning-coloured card.
- 50% with a long German compound in a card nested in a card, inside an 11rem wrapper.
- 1 of 4 beside its label in a cluster.
- A spinner drawn by the fixture alone, hidden from assistive technology, beside the words Loading results. It stops under reduced motion. It stands in for any separate loader and is not a candidate.

The layout comparisons ran at 320px with a 200% root and at 1280px with a 16px root, both in light and dark. Separate checks at 1280px covered reduced motion, emulated forced colours and keyboard order.

## Candidates

Every rule is written as it would ship, at zero specificity. All three engines read back both selectors as :where(progress).

```css
/* fix: join the existing reset rule for inputs */
@layer alma.reset { :where(progress) { max-inline-size: 100% } }

/* accent: the fix plus the colour links and focus already use */
@layer alma.components { :where(progress) { accent-color: var(--_accent, var(--alma-focus)) } }

/* fixed: the fix plus one accent for both schemes, the light value of --alma-focus */
@layer alma.components { :where(progress) { accent-color: #3453ce } }
```

A fourth rule is a probe only. Of the rules tried, it is the one that stopped the native motion:

```css
@media (prefers-reduced-motion: reduce) { :where(progress:indeterminate) { appearance: none } }
```

## Findings

### Size

- **Native widths differ by engine.** Chromium and WebKit draw a progress element 10em wide and 1em high: 160 by 16px at a 16px root and 320 by 32px at a 32px root. Firefox stretches it across a stack or a grid track, 1152px at 1280px and 516px in a grid card, and uses 10em only inline, 162px in the cluster. Its box is 18px high.
- **Painted thickness is thinner than the box.** 8px of 16px in Chromium, 8px of 16px in WebKit, or 10px in dark, and 6px of 18px in Firefox.
- **Unmodified, the bar overflows.** At 320px with a 200% root, Chromium and WebKit scrolled the page sideways by 109px. Plain bars passed their container by 25.6px, the grid cards by 121.6px and the nested card by 217.6px. Firefox scrolled 15px, from the inline bar in the cluster, 27.6px past its box. At 1280px with a 16px root, the nested card still overflowed by 80px in Chromium and WebKit.
- **max-inline-size: 100% removes every overflow** in the three engines at both sizes. The nested bar measured 80px at the wide setting and 102.4px at the narrow setting. Nothing else changed: wide bars kept 160px in Chromium and WebKit and stretched in Firefox. Reset rules already apply the same maximum to inputs, selects and textareas.

### Name, value and keyboard

- **The label names the bar.** Playwright's accessibility snapshot covered four bars: the English 30%, the indeterminate bar, the Arabic 70% and the counter. Each was a progressbar named by its label's text in all three engines. This snapshot is computed by Playwright from the DOM, so it shows that the markup is correct, not what each platform exposes. The Portuguese and German bars were not part of it.
- **Chromium's own tree**, read through the DevTools protocol, covered all eight bars and named each by its label, including the Portuguese and German ones. It exposed value 30 with minimum 0 and maximum 100, and value 1 with maximum 4 for the counter. Valuetext was empty in every case, so the text inside the element ("1 of 4") does not reach assistive technology there. The HTML standard treats that content as fallback for [browsers without the element](https://html.spec.whatwg.org/multipage/form-elements.html#the-progress-element). It is not a label. The indeterminate bar had no value, and its aria-describedby status appeared as its description.
- **The status paragraph** had the status role in all three snapshots. Firefox's and WebKit's platform trees were not inspected.
- **No bar is a keyboard stop.** Tab went from Cancel upload to the link after the bars in Chromium and Firefox, and Option+Tab did the same in WebKit, the macOS default for reaching buttons and links.

### Colour and contrast

Value against track, measured from paint on the middle row of the 30% and 70% bars, and the 90% bar for the card. Pixel runs are read left to right, so the value of the right-to-left 70% bar is the run on the right. The 0% bar gives only its track. The indeterminate bar has no stable value, so the script reports its colours for one frame and no ratio. WCAG's [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) asks for 3:1 and exempts a component whose appearance the browser determines and the author has not modified.

- **Native.**
  - Chromium 3.3 to 3.8 in light and 5.3 to 5.7 in dark.
  - Firefox 3.1 to 3.4 in both. Its track stayed light (#e9e9ed) in the dark scheme, although its native select turned dark (rgb 43 42 51).
  - WebKit 3.1 to 3.2 in light and 2.9 to 3.2 in dark.
- **accent with light-dark().**
  - Chromium 5.0 to 5.7 in both.
  - WebKit 4.7 to 7.3 in both.
  - Firefox 4.0 to 4.9 in light but 1.3 to 1.5 in dark, because the dark focus colour #abc4ff sits on Firefox's light track.
- **fixed, #3453ce in both schemes.**
  - Chromium 5.0 to 5.6. In dark it switched to a light track (#efefef) for the dark accent.
  - Firefox 4.0 to 4.9.
  - WebKit 4.7 to 5.1. In dark it lightened the accent to #69a0f4 on its dark track.
- **Inside a warning card.** The card's --_accent is black: 15.8:1 to 17.3:1. WebKit in dark recoloured it to #c4b0ad on #4a4746, 4.5:1.
- **The empty track against the page**, from the 30% and 0% bars, measured only 1.15 to 1.30 in light in all engines and variants. In dark it measured 1.46 in WebKit and 1.62 in Chromium. A 0% bar, and most of an indeterminate one, is hard to see on a white page whatever accent is chosen.

The engines treat the accent differently. Chromium can change the track, WebKit can change the accent, and Firefox changes neither. A colour that passes in one engine does not predict the others, as the [Modern Web Guidance note on accent-color](https://github.com/GoogleChrome/modern-web-guidance-src/blob/ec6923b5e7d765b132bf5096f0b0b2361ddaa8d2/features/accent-color.md) also warns for Safari.

### Forced colours

- **Chromium**, emulated, painted the value in system colours, 16.6:1 on white and 14.4:1 on black, with or without an accent.
- **Firefox**, emulated, painted #2e8be8 on white, 3.5:1, ignoring the accent. Its emulation stayed light when the dark scheme was requested.
- **WebKit** reported the media query as matching but painted nothing differently, as earlier studies found.
- **The spinner closes into a full ring.** Forced colours replace every border colour, transparent ones included ([CSS Color Adjustment](https://www.w3.org/TR/css-color-adjust-1/#forced-colors-properties)). Chromium and Firefox computed CanvasText on all four sides, and the drawn pixels doubled from 62–63 to 123–147.

### Motion

The script compares three frames over about 0.6s.

- **Every engine animates the native indeterminate bar under reduced motion.** Across runs, Chromium moved a 32px block (900 to 950 changed pixels), Firefox slid a 382px segment (3,700 to 7,000) and WebKit pulsed the whole bar (1,244). The ranges were the same with and without the preference and with the accent. document.getAnimations() listed none, so the motion belongs to the browser's own drawing.
- **Animation: none on the element did nothing.** ::-moz-progress-bar and ::-webkit-progress-bar did nothing either while the native appearance remained.
- **Of the four rules tried, only appearance: none stopped it, and the result misleads.** Chromium and WebKit drew a flat grey bar (#808080) with no value. Firefox drew a full blue bar (#0064b4) that reads as complete. Bulma's route to a still bar distinct from 0% styles the vendor pseudo-elements, which the [inventory](../review/element-inventory.md#investigate-native-progress) notes adds specificity and falls outside the support policy's data. No other route was tried.
- **The 0% bar never moved.** The motion check did not include the other determinate bars. The fixture's spinner stopped under reduced motion in all engines. Stopped, it is an open ring that no longer says anything is happening.

### What a separate loader would add

- No role, name or value. The words beside it carry the meaning, as a status message would without it.
- Motion, which Alma would own, unlike the browser's bar, so the [reduced-motion expectation](../../references/tests.yaml) applies to it directly. Under that preference it becomes a static ring.
- A different shape in forced colours, where the gap that implies rotation closes.
- Only one advantage over a bar: it fits inside a line or a button. A loading button is already deferred in the [inventory](../review/element-inventory.md#omit-or-defer-with-a-recorded-reason) as a question about its label, state and motion.

Nothing measured here argues for a loader class in the first release.

## Options

1. **Document plain HTML only.** Show a labelled determinate bar and an indeterminate one paired with visible status text, with no CSS. Cost: sideways scrolling at 320px with doubled text in Chromium and WebKit, and in narrow cards at any size.
2. **Add max-inline-size: 100% to the reset.** One selector at zero specificity removes every overflow measured. Native colours and motion stay the browser's, and widths still differ by engine. *Recommended as the smallest change that clears the robustness failure.*
3. **Option 2 plus an accent.** The colour then matches links and focus. light-dark() fails in Firefox dark at 1.3 to 1.5. A single dark value passed 4:1 everywhere, but engines then repaint the track or the accent themselves, and coloured cards lose their colour unless the rule reads --_accent. Forced colours ignore it. It is an enhancement with a native fallback, and the [release audit](../browser-support/release-floors.md) already treats accent-color as appearance only.
4. **A full restyle like Bulma's**, using appearance: none and vendor pseudo-elements. It gives one look, a visible track and control over motion. Alma would also have to draw the indeterminate state, add specificity and depend on selectors that the compatibility data does not cover. It does not fit the first release.
5. **For work of unknown duration, a status message without a bar.** It goes alongside any of the options above for determinate work. Nothing moves, so the guide meets the strict reduced-motion expectation without an exception. The words carry the state, and a status role can announce a change. The cost is the absence of any visual sign of activity between messages.

```html
<p role="status">Preparing export. This can take a minute.</p>
```

For indeterminate work, every option needs visible text that says what is happening, so a reader who cannot see the motion, or has asked for less of it, still knows. The status role lets assistive technology announce changes to that text. aria-describedby on the bar links the two in Chromium.

## What would change the recommendation

- **If the owner counts the browser's own animation** against the [reduced-motion expectation](../../references/tests.yaml), Options 1 to 3 can no longer show an indeterminate bar in the guide. Use Option 5 for unknown durations, or accept Option 4. WCAG's [understanding of pause, stop, hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) treats a loading animation as essential when it shows that work is ongoing, but Alma's own expectation is stricter.
- **If Firefox draws a dark progress track**, light-dark() becomes viable for an accent.
- **If a consistent width matters more than native widths**, test inline-size: 100%, which was not tried here. It would also stretch the inline bar in a cluster.
- **If a real screen reader** announces the status text poorly, or the counter as 25% rather than 1 of 4, the guide may need aria-valuetext in its example. Only Chromium's tree was read.
- **If a Windows contrast theme** paints the value differently from emulation, or WebKit with real forced colours erases the fill, the forced-colours conclusions change.

## Limits of the evidence

- Headless engines on one Mac. No real assistive technology, Windows contrast themes, iOS or Android rendering.
- Forced colours are emulated. Firefox's emulation ignores the dark scheme, and WebKit's is not painted.
- Colours come from one row of pixels at a device scale of 1, so antialiased edges are excluded. The contrast figures are measured, not specified.
- Motion counts compare three frames over about 0.6s and only detect change.
- The fixture uses Alma's fallback system font because Allo is not linked.
