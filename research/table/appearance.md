# Table appearance

**Owner decision, 22 December 2026.** Alma adopted horizontal rules, top-aligned cells and start-aligned captions and headings, with is-bordered, is-narrow and is-fullwidth. They use separate borders and the [final trial's](#a-heading-spanning-the-last-two-rows) separators at the start of the following row. Stripes and hover stay with authors. The [implementation notes](../../references/implementations.md#tables) describe what shipped. The report below is the study as measured, on its pinned stylesheet.

The [roadmap](../../references/roadmap.md#element-coverage) leaves five Bulma table modifiers open. This trial uses the [scrolling region, cell padding and guarded button rule](table.md) as a starting point. The proposals here await the owner's decision.

The complete guide and the [stylesheet before table styling](../typography/ordinary-base.css) are loaded in memory, with the stylesheet in the link's place. Both are identical to styleguide.html and alma.css at e9d33dd, and the [shared helper](../typography/ordinary-guide.cjs) reads the guide from git. Each candidate is added to Alma's component layer after it. Zero-specificity selectors limit the cell rules to the table's own row groups. Measurements use the guide's fonts and the three pinned browser engines. The checks compare unrounded contrast ratios.

## Recommendation

Start with horizontal rules, captions and headings aligned to the start, and cells aligned at the top. Offer is-bordered, is-narrow and is-fullwidth. Leave is-striped and is-hoverable out of Alma. The guide could show an author stripe on a known surface.

The first trial used collapsed borders. For implementation, prefer [separate borders](#drawing-each-line-once) with [rules above the following rows](#a-heading-spanning-the-last-two-rows). This keeps the lines consistent across engines and avoids a partial line underneath a spanning cell.

```css
/* The default: a rule under each row, 2px under the head and over the foot, none at the end. */
:where(.table > :is(thead, tbody, tfoot) > tr > :is(td, th)) { border-block-end: 1px solid color-mix(in srgb, currentColor 25%, transparent) }
:where(.table > thead > tr:last-child > *) { border-block-end-width: 2px }
:where(.table > tfoot > tr:first-child > *) { border-block-start: 2px solid color-mix(in srgb, currentColor 25%, transparent) }
:where(.table > :last-child > tr:last-child > *) { border-block-end-width: 0 }
:where(.table > :is(thead, tbody, tfoot) > tr > th:not([align])) { text-align: start }

/* Modifiers. is-narrow is the table study's compact padding. */
:where(.table.is-bordered > :is(thead, tbody, tfoot) > tr > :is(td, th)) { border: 1px solid color-mix(in srgb, currentColor 25%, transparent) }
:where(.table.is-narrow > :is(thead, tbody, tfoot) > tr > :is(td, th)) { padding: max(6px, 0.25em) max(7px, 0.5em) }
:where(.table.is-fullwidth) { inline-size: 100% }

/* Caption and cell alignment. */
:where(.table > caption) { text-align: start }
:where(.table > :is(thead, tbody, tfoot) > tr > :is(td, th)) { vertical-align: top }
```

The alignment checks apply these rules after the table study's rules. They leave text and backgrounds alone and add no public property.

**Stripes and hover.** Each tint towards the text pushed at least one sampled grey below 4.5:1. That held for a 1% stripe, and for 2% under the author's own selector. The [specification](../../references/specifications.md) aims for 4.5:1 on custom colours. The one alternative that kept 4.5:1 on every sample painted nothing on the light default card. Hover adds the same fill again. It follows only the pointer and offers no action of its own. These are results for the sampled surfaces, not a proof that no stripe can work.

**The author stripe, as measured.**

```css
.ledger > tbody > tr:nth-child(even) { background-color: color-mix(in srgb, currentColor 2%, transparent) }
```

On the guide's preview, the guide's own paper, the default card, lavender and navy, text and links kept 4.5:1 in both schemes and on every colour path. So did every surface on the fallback path. On the tinted and black-and-white paths, its striped rows failed on three of the five greys in each engine. The lowest values were 4.429:1 in Chromium and Firefox and 4.415:1 in WebKit. Against its surface, the stripe measured 1.029 to 1.058:1.

## Rules or a grid

The study augments the guide's real Editions example in memory. It adds a caption, row headings with links, a notes column that wraps, a plain table inside a cell and a foot. The 64-character checksum holds this table at its narrowest at every size, so it is the stress case. A second, ordinary table of prints has no checksum, notes that wrap to four lines, a Reserve button in each row and a plain table in one cell. It sits in the same 391px scripted preview at a 1280px window. A copy of it sits in a wide preview, where every cell fits on one line.

- **Width.** Rules left the width unchanged, at 859 to 859.5px at 16px and 1681.9 to 1682.6px at 32px. A grid added a pixel per vertical line: 5px for four columns, with 5px more scrolling.
- **Height.** Rules added 7px, from 610 to 617px. The head row went from 40 to 41px.
- **Ends.** In a table with only a body, the pixels just above the first row and below the last were identical to the surface in every engine. With is-bordered the same samples found the line.
- **Own cells only.** The plain table in a cell kept no border, 1px padding and no fill.
- **Head alignment.** The browser centres a th. The notes heading sat 12.2 to 12.3px in at 16px and 22.4px at 32px. With start it was within 0.5px of the start edge, in both directions.

### The colour of a line

Each line was read between two rows on ten surfaces, in both schemes, on the tinted and fallback paths:

- the guide's preview;
- the guide's own paper and ink;
- a default card;
- lavender #e2dbff and navy #263469;
- five greys from #747474 to #787878.

The figures below are against the surface. Unless stated, they are from Chromium and Firefox.

- **25% of currentColor.** 1.562 to 2.282:1. It follows the text, so it stays within a narrow band on every surface.
- **15% and 35%.** 15% was 1.301 to 1.595:1, which is faint on the greys. 35% was 1.870 to 3.129:1, and was firmest on the dark page.
- **--alma-border.** One colour per scheme.
  - In light, it was 1.926:1 on white, close to 25%'s 1.674:1 on the preview, but 1.450:1 on lavender and 6.134:1 on navy.
  - In the dark scheme it was 1.079:1 on #747474, where the rule all but disappears.
- **WebKit paints a translucent collapsed border twice.** A 25% rule painted at about 44% strength: 143 rather than 191 on white in a minimal page.
  - That gave 2.173 to 4.151:1, against 1.562 to 2.282:1 in the others.
  - With border-collapse set to separate and no border-spacing, all three engines agreed, at 1.562 to 2.284:1.
  - Opaque lines, like the token, are unaffected.

The study treats rules as decorative. The table's structure is in its markup, headings and column alignment. If the owner judges lines essential in a given table, non-text contrast asks 3:1. 25% falls short everywhere except WebKit's doubled lines on some surfaces.

### Drawing each line once

With separate borders and zero spacing, each cell can draw its own bottom edge. Above a footer the final body row already supplies 1px. The first footer row supplies the other pixel. For a grid, draw the top and start edges on the table and the other two on each cell. The [checks](appearance.spec.cjs) compare this variation with the collapsed rules above.

```css
:where(.table) { border-collapse: separate; border-spacing: 0 }
:where(.table > tfoot > tr:first-child > *) { border-block-start-width: 1px }
:where(.table.is-bordered) {
  border-block-start: 1px solid color-mix(in srgb, currentColor 25%, transparent);
  border-inline-start: 1px solid color-mix(in srgb, currentColor 25%, transparent);
}
:where(.table.is-bordered > :is(thead, tbody, tfoot) > tr > :is(td, th)) {
  border-block-width: 0 1px;
  border-inline-width: 0 1px;
}
```

- **Consistency.** All three engines measured 1.562 to 2.284:1 for the 25% separator. The Editions table kept its overall width, height and scroll range, with or without a grid, at both text sizes in both directions. The choice of border model does not resolve [clipping when a focused action starts partly in view](table.md#a-control-that-starts-partly-in-view). The ungridded head row gained 1px inside that height.
- **Cost.** The grid has to assign each edge explicitly. An author removing it must clear the table's own border as well as the cells'. Check irregular rows and spanning cells before adopting it. The sample includes a footer spanning three columns.
- **Alternative.** Mixing 25% currentColor with var(--_background, var(--alma-page)) gave an opaque line with consistent weight on Alma's own surfaces. On an author's #bfbfbf background with black text, the mix assumed white and painted exactly #bfbfbf. Text still measured 11.420:1, but the rule measured 1:1 in every engine. The translucent line gave 1.759:1 in Chromium and Firefox and 2.898:1 in WebKit with collapsed borders.

### A heading spanning the last two rows

Blue hour covers two papers, Linen and Silk. The heading belongs to the first of those rows and spans both. Clearing the border of the last row leaves a stray 1px rule below Blue hour, with both collapsed and separate borders. All three engines painted it.

The [final trial](appearance.spec.cjs) draws the separator at the start of the next row. It uses 1px between consecutive rows and consecutive bodies and 2px at the start of a body following a head or at the start of a foot. For a grid, the table supplies the bottom and inline-start edges. Each cell supplies the top and inline-end edges.

In both directions the ruled table measured 240 by 164px with no partial bottom line. The grid measured 244 by 165px. In a separate comparison with Bulma 1.0.4 using Allo Friendly, the three-column table without a checksum matched Bulma's width in all 144 combinations of browser, direction, width, text size and modifier. The only height difference was the compact table at 16px, where the indicator allowance added 4px per row.

## Caption and cell alignment

The checks find each caption's text box and the first line of text in each cell, a button's label included.

- **A centred caption scrolls away.** The Editions caption is centred over a table 859px wide. In the guide's 391px scripted preview, only 17.0 to 17.9% of its text was in view at the scroll start. In RTL the start is the right edge. At 320px none of it was in view. With start alignment the whole caption was in view in both directions. RTL hid less than a pixel where the scroll position is fractional.
- **Middle cells separate a row heading from its text.** In the Editions example's first row, First light sat 108px below the first line of its nine-line note at 16px, and 216px at 32px. At a 1280px window the first lines of the ordinary table's cells differed by up to 36px at 16px and 120px at 32px. At a 320px window and 16px they differed by up to 108px. With top alignment, every first line of plain text in every row was within 1px.
- **The cost of top alignment is beside a button.** A button's label sits inside the control's padding.
  - With top cells it was 8px below the first line beside it at 16px, and 16px at 32px.
  - In the wide copy, where each row is one line, middle cells lined the label up with the link exactly.
  - In the narrow preview, where the link wraps too, middle cells left the label 12px below the link's first line at 16px and 24px at 32px.
- **Nested tables.** vertical-align is not inherited, and the browser's own table rules reset it for the inner table's rows. The inner cells stayed middle under every candidate. A nested table started within 1px of the top of its cell under top alignment. Inner cells inherited start text alignment either way.
- **Overrides.** Unlayered author rules setting middle and a centred caption restored both, including the 108px gap.

Bulma sets top alignment on cells. Its table rules do not style the caption.

## Compact cells and full width

- **is-narrow** padded 6px by 8px at 16px, against 8px by 12px. The head row went from 41 to 37px. The Editions table was 32px narrower and 24px shorter at 16px, and 64px narrower and 96px shorter at 32px.
- **is-fullwidth** changed nothing when the table was wider than its region. The Editions scroll range stayed at 611, 468 and 993 to 994px. A short table of papers filled its region: 151.9px became 248.4px at 320px, 844.1px at 1280px, and 688.9px of 689px at a 32px root. Its nested plain table stayed at its own width, 48.3 to 48.6px at 16px and 88 to 88.4px at 32px.
- **Unlayered author rules** replaced every declaration: borders, padding, alignment, the caption, fills and full width.

## Stripes and hover

The colour sweep puts a small table with links in its first column on each of the ten surfaces above. It is measured in both schemes and on all three colour paths. Its four body rows are plain, striped, hovered, and both. For this bulk sweep, a class in a test-only copy of the candidate CSS replaces the pointer pseudo-class.

The guide's preview paints exactly Alma's --alma-page, which the checks assert, with --alma-text. The guide's own paper (#fffefa and #191917) stands in for an author's page.

**How contrast was read.**

- Each fill was read from a screenshot in the cell's padding. In every case it matched the computed colour composited over the surface's painted pixel within two levels.
- Each tint was also checked to paint a colour different from its surface. A nonzero alpha alone is no evidence: the inverse below has 16% alpha on the light default card and paints exactly the card's white.
- Text and link colours are opaque, and ratios use the painted fill.

### A tint towards the text

The fills were color-mix(in srgb, currentColor N%, transparent). Results were the same on the tinted and black-and-white paths and in both schemes.

- **2% stripe, 2% hover, 4% together.**
  - A stripe alone failed on three greys in each engine, at 4.415 to 4.493:1. Those were #757575, #767676 and #777777 in Chromium and Firefox, and #747474, #757575 and #767676 in WebKit.
  - Hover alone failed the same way.
  - Together they failed all five greys, down to 4.292:1.
  - On #767676 a striped row measured 4.429:1 in Chromium and Firefox and 4.493:1 in WebKit. This reproduces the preliminary finding.
- **1% stripe, 1% hover, 2% together.**
  - A 1% stripe alone failed one grey per engine: #767676 at 4.493:1 in Chromium and Firefox, and #757575 at 4.478:1 in WebKit.
  - The combined 2% fill failed on three greys. Across all three states that made five failing rows per engine.
- **Passes.** Every other surface passed every tint. So did every surface on the fallback path, whose lowest was 4.947 to 5.242:1.
- **Visibility.** A 2% stripe measured 1.029 to 1.058:1 against its surface, and 1.072 to 1.125:1 with hover.

### The robust alternative: a tint towards the inverse of the text

```css
:where(.table.is-striped > tbody > tr:nth-child(even)) {
  background-color: color-mix(in srgb, color(from currentColor srgb calc(1 - r) calc(1 - g) calc(1 - b)) 16%, transparent);
}
```

Hover took 16% and both 32%. This rule was measured in the checks.

- **Contrast.** Every sampled row kept 4.5:1 or more. The lowest, 4.608:1, was an unfilled grey row. On lavender, navy and the greys it raised text contrast. On the light preview it lowered it from about 15.5 to 14.8:1, because Alma's dark text inverts to a colour darker than white.
- **Visibility.**
  - It painted nothing on the light default card on both the tinted and fallback paths, because black text inverts to the card's own white.
  - It measured 1.007 to 1.009:1 on the dark preview.
  - It reached 1.351:1 on the greys, 1.780:1 with hover, and about 1.15:1 on navy.
  - On the light preview it is a warm beige.
- **Support.** It needs relative colour from currentColor. All three pinned engines support it. Without it the declaration is dropped and no stripe paints.

### Focus

- **Measured on the surfaces.** On every surface, in both schemes and on the tinted and fallback paths, the checks focused the links in the striped rows. They read the painted outline.
  - The outline matched its computed colour within two levels.
  - Against the painted fill in the gap beside it, and the fill outside it, the lowest was 4.292:1, on a striped row under the pointer on #757575.
  - The sweep's link-colour figure is a proxy, since the indicator takes the link's colour. It agreed with the painted figure within 0.1.
- **In the Editions example.** Tab moved from the region to the first and second rows' links, then on to Low tide, and Shift+Tab moved back.
  - On the plain first row the outline measured 6.413:1 against its fill. On the striped second row it measured 6.197:1, and 5.938:1 when focus within deepened that row's stripe.
  - Each stop matched in reverse.

### Hover

- **Pointer.** A real pointer filled a plain row from 255 to 251 and deepened a striped one from 251 to 246 or 247. The fill returned when the pointer left. The cursor stayed auto.
- **Keyboard.** Keyboard focus filled nothing. With :is(:hover, :focus-within), the focused plain row took 251 and the focused striped row 246 to 247, as under the pointer.
- **What it suggests.** In this markup a row is not an action. Its links already show their own state. Bulma pairs hover with selectable rows, a state Alma has not defined. The [notes](../../references/implementations.md#accessibility-review) ask for one before the first component that needs it.

### Forced colours

Under emulation every surface became the system canvas.

- **Chromium** dropped every fill.
- **Firefox** kept the 2% tint, now of the system text colour, at 1.044:1 for a stripe and 1.090:1 for both together. It dropped the inverse.
- **Rules** painted at 21:1. Text measured 19.262:1 or more.
- **WebKit** paints the author's colours under emulation, so it establishes nothing.

## Options and what would change them

1. **Default.**
   - Rules, top cells and a start caption, as recommended.
   - Or keep middle cells, which suit tables of single-line rows with controls and leave the 108px gap in wrapped rows.
   - A centred caption is safe only when the table fits.
   - Collapsed borders shorten the grid rule but darken translucent lines in WebKit.
2. **Modifiers.** Each can instead be taught as an author rule. is-narrow has the strongest case, because its max() guard protects the table study's focus indicators.
3. **is-striped.**
   - Leave it out and teach the measured author rule, as recommended.
   - Ship a currentColor tint and accept failures on mid greys.
   - Ship the inverse and accept a stripe that vanishes on the light default card and nearly on the dark page.
4. **is-hoverable.** Leave it out, or ship it with :focus-within. It keeps the tint's failures.

**What would change it.**

- A surface colour known wherever a table sits, or more headroom in Alma's text choice on mid greys, would make a framework stripe defensible.
- Selectable rows would give hover a meaning.
- Lines judged essential would need 3:1.
- Many tables of single-line rows with buttons would favour middle cells.

## Limits

- **Engines.** Headless only, with emulated forced colours in two engines. No screen reader, Windows contrast theme or print.
- **Colour samples.** Ten surfaces, chosen to include the known worst case, not the 320 samples of the established checks.
- **Not studied.** Hidden rows shifting an nth-child stripe, captions that wrap, rows of unequal length and combinations of row and column spans.
- **The stress table.** The checksum keeps it at its minimum content width, so its notes take a word per line. That comes from automatic table layout in a narrow region, not from any appearance rule.
- **What the ratios mean.** They are WCAG ratios of sRGB colours. They do not say whether a 1.03:1 stripe helps a reader follow a row.

## Reproduce

Run npm run research -- appearance.spec.cjs. It needs no cached reference files, but it needs the repository's history to read the guide. The [checks](appearance.spec.cjs) assert the differences above, including the known failures and counterexamples, and log the measurements as JSON lines. They write screenshots of the surfaces, the alignment variants and the focused rows to the test output folder.

See Bulma's [table.scss](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements/table.scss), [border-collapse](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/border-collapse), [vertical-align](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/vertical-align), [caption-side](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/caption-side), [color-mix()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/color-mix), [relative colours](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Colors/Using_relative_colors), [:focus-within](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:focus-within), [forced-colors](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/forced-colors), [contrast for text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).
