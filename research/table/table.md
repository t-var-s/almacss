# Tables: the scrolling region, cell padding, focus and squeezed buttons

**Owner decision, 22 December 2026.** Alma adopted the region with the break-word reset, the max() cell padding with a 7px floor at the sides, and the compact padding as is-narrow. For squeezed buttons the owner chose actions on one line, with more scrolling inside the region, over the guarded rule this report recommends. The [implementation notes](../../references/implementations.md#tables) describe what shipped. The report below is the study as measured, on its pinned stylesheet.

The [roadmap](../../references/roadmap.md#element-coverage) calls for a table and a scrolling region around it. This study uses [the stylesheet before table styling](../typography/ordinary-base.css), identical to alma.css at 4e580b3. It leaves borders, colour and other visual modifiers open.

Every candidate is added in memory to Alma's component layer, after the pinned stylesheet, in the complete guide at 4e580b3. The [shared helper](../typography/ordinary-guide.cjs) reads that guide from git and puts the stylesheet in its link's place. The study's cases sit in an example of their own after the guide's Editions example, so the guide's frame and colours apply. Measurements are from Chromium, Firefox and WebKit at the versions pinned for npm test, with the guide's own fonts. Figures are given in that order where they differ.

## Settled and open

**Settled by the roadmap.** A table-container class replaces the inline overflow in the [HTML chapter](../../styleguide.html#html). The region keeps its role, label and tabindex in the HTML, and the table inside keeps its native semantics.

**Open for the owner.**

- Whether the region also resets its content to break-word.
- Cell padding, and how indicators near the region's edge are protected.
- The squeezed button.

Bulma's [table-container](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements/table.scss) also sets overflow-y to hidden and a maximum width of 100%. No case here produced vertical overflow with overflow-x alone. A block already fills its container.

## Recommendation

```css
:where(.table-container) { overflow-x: auto; overflow-wrap: break-word }
:where(.table) { border-collapse: collapse }
:where(.table > :is(thead, tbody, tfoot) > tr > :is(td, th)) { padding: max(6px, 0.5em) 0.75em }
/* A compact modifier, if one is added. */
:where(.table.is-narrow > :is(thead, tbody, tfoot) > tr > :is(td, th)) { padding: max(6px, 0.25em) max(7px, 0.5em) }
:where(.table-container .button:not(:has(> *))) { display: inline-block; overflow-wrap: break-word }
```

The selectors have zero specificity. The compact modifier is an option for the owner. The last rule must follow the button and layout rules in the component layer to override a group's anywhere and the button's inline-flex. The guard leaves buttons containing icons or other elements alone.

## The region

The study table has a link at the start of each row, a 64-character checksum and a button at the end. It sits in a 220px page region, in a card whose content is 220px wide, and in 600px and 700px page regions. Text sizes are 10, 12, 16 and 32px, in both directions.

**Keyboard.** Tab from a link before the region focuses the region with a visible indicator. At 220 and 600px, the arrows reached both ends of the scroll range in both directions.

- Playwright sends no key repeat. WebKit scrolls while a key is held, so the key is held. Chromium and Firefox take bursts of five presses.
- Chromium can stop 1px short of a fractional range and return to +1 right to left.
- WebKit sometimes rested up to 11px past an edge, so the checks accept passing an edge in the direction of travel.

**The Editions example.** The checks measure the guide's original inline style, then replace it in memory with the candidate classes. They compare 320 and 1280px windows at both 16 and 32px, in both directions, with scripting on and off.

- The region was the only stop both ways. Its indicator cleared its ancestors and the sides of the window. The table stayed visible without scrolling the page sideways.
- The candidate's padding widened the table by 58px at 16px and 130px at 32px.
- Both versions scrolled locally with the arrow keys except at 1280px without scripting at 16px, where they fitted. At 1280px with doubled text, even the single pane had 667 to 798px to scroll.

The checks measure the window's inline edges only. In a bare body with no inset, the window cuts 6px from the region's own indicator.

### The break-word reset

A card gives its content overflow-wrap: anywhere, and a region keeps that.

- **With overflow-x alone.** In the 220px card the table fitted at 16px. 8 of its words were split and the region was 552, 552 and 600px tall.
- **At 32px.** The table scrolled only 55 to 56px. 9 words were split and the region was 6432, 6336 and 6432px tall.
- **With the reset.** No word was split. The region was 248px tall at 16px and 496px at 32px, and it scrolled 526 and 1248 to 1249px.

**The counterexample is a cluster.** Its direct children give anywhere to what they hold. With overflow-x alone, a region inside a div inside a cluster showed zero overflow only because the table's words split. With the reset, the div keeps its automatic minimum and takes the table's width:

- 403px past a 320px host at 16px, and 1101 to 1102px at 32px.
- 74 and 772 to 773px of document overflow at a 700px window.

The same happens with a reset on the table class instead of the region. Each of these keeps the region local:

- placing the region directly in the cluster;
- or giving the intermediate div min-inline-size: 0.

**Known failures under either rule.** A flex item that keeps its automatic minimum, and a 1fr track after an automatic one, took the table's minimum: 459 to 460px past the host and 130 to 131px of document overflow. The [automatic minimum](https://www.w3.org/TR/css-flexbox-1/#min-size-auto) belongs to the parent, so no rule on the region prevents it.

Alma's columns, grid and stack scroll locally with the reset, at no cost to the host or the document. A negative-margin variant pushed every host 6px out.

### Author overrides and nested content

Unlayered author rules replaced every candidate declaration: overflow, padding, the border model, cell padding and the button's display and wrapping. Inside the region a paragraph takes break-word, while a heading and a card keep their own anywhere. Cells keep the browser's middle alignment.

## Focus indicators at the region's edge

A scroll container clips at its padding box. Alma's indicator reaches 6px past a control.

Tab and Shift+Tab reached the exact stops in order both ways in every case: the region, the first link, the first button, the second link and the second button. Each had an indicator. The figures are the largest cut by the region's edge where focus brings the control fully into view.

- **The browser's 1px cells.** 3 to 3.8, 3 and 3 to 3.5px.
- **Compact, 0.25em 0.5em.** 2px at the bottom at 16px, 3px at 12px, 3.5px at 10px and nothing at 32px. All three engines agree.
- **Standard, 0.5em 0.75em.** 1px at 10px and nothing from 12px up.
- **6px cells.**
  - Chromium lost 0.31px at 16px in both directions, and 0.52, 0.78 and 0.81px right to left at 10, 12 and 32px.
  - WebKit lost 0.3px at 16px and 0.5px right to left at 10px.
  - Firefox lost nothing.
- **max(6px, 0.5em) 0.75em and max(6px, 0.25em) max(7px, 0.5em).** Nothing, at every size, in both directions and all three engines.
- **The same compact cells with 6px at the sides.** These kept Chromium's 0.52 and 0.78px and WebKit's 0.5px losses, which is why the candidate keeps 7px.

The whole-pixel cuts are at the top or bottom and follow the arithmetic. The fractional ones are at the sides, where scroll positions round to whole pixels.

### Padding on the cells or on the region

- **max() cell padding.** It keeps the table on the text edges. Its costs:
  - Below 12px the standard cells gain up to 1px a side.
  - Compact cells gain 2px a side at 16px and 3.5px at 10px, so compact rows get taller.
  - It protects only the cells it styles. A table without the class in the region lost 3 to 3.8px, the same as the browser's cells.
  - The outer cell also protected a button in a plain nested table. Restricting the selector to the table's own row groups left the inner cells at the browser's 1px padding. A descendant selector had padded both tables.
- **padding: 6px on the region.** It cut nothing for any table, styled or not. The table sits 6px in from the text edges, and the region is 12px taller with 12px more scroll range.
- **The other variants all fall short.**
  - Padding above and below only lost 1 to 1.5px at the sides with compact cells at 10px.
  - A negative margin scrolled a bare page 6px and pushed every host out.
  - scroll-padding changed nothing where focus already scrolled.

### A control that starts partly in view

This is separate from padding. In the 700px region the last buttons start partly visible.

- Chromium and Firefox did not scroll the region on focus. The cut was 40.31 and 39.97px with the standard cells and 46.31 and 45.97px with room on the region, because room adds to the range.
- WebKit scrolled part of the way and left 6.3px, or 0.3px with scroll-padding.
- With focus still on the button, the arrow keys moved the region to its end. The button and its whole indicator came into view in all three engines.

**A translated action at doubled text.** A region 248px wide in the 320px guide held a 196px Guardar rascunho button in a plain nested table. Its indicator would fit with 40px to spare. Starting from the unscrolled position, Tab and Shift+Tab both left 153 to 154px of the indicator and control outside the region in all three engines, in both writing directions. The arrow towards the end exposed the whole indicator.

Two further trials explain why the candidate makes no guarantee of automatic reveal. With 75% scroll padding at the inline end, the nested action came into view, but returning to the first of two actions in a 248px region lost up to 73px. Mandatory horizontal snapping to the focused control kept a button in view but prevented scrolling back with the arrows while it held focus. These trials were manual follow-ups. The checks reproduce the clipping and the arrow-key recovery.

## Squeezed buttons

The roadmap's case is a button in a cell beside "A first edition printed on lightly textured cotton paper with a deckled edge." in a 220px region, with standard cells. The study measures three things:

- **Lines**, counted from the label's line boxes. For submit inputs the study estimates the count from the available height and line height.
- **Spill**, which is text past the button's border.
- **Crowding**, which is text in the button's padding. Submit inputs expose no text range, so only their scroll overflow is measured, allowing 1px for rounding.

Each case was tried with a button, a link and a submit input, and a plain button without the class.

At 16px, with the existing anywhere against the guarded rule or the direct rule:

- **Save draft.** 6, 6 and 9 lines with split words, against 2 lines and no scrolling.
- **Guardar rascunho.** 7, 7 and 15 lines, against 2 lines and no scrolling.
- **Enregistrer le brouillon.** 8, 8 and 21 lines, against 2 lines and 2px of scrolling.
- **Zwischenspeichern.** 6, 6 and 16 lines, against 1 line and 65px of scrolling.

Nowrap and max-content keep one line but add 53 to 54px of scrolling for Guardar rascunho. At 32px the guarded rule took 2 lines for Save draft with 123px of scrolling, against the existing 9 lines with 73px. The plain button already behaves like the guarded rule.

**Where the guarded rule differs from break-word on a direct child of a cell.**

- **A group in a cell.** The guarded rule gave 2 lines with no scrolling for Guardar rascunho. The direct rule left 5, 5 and 10 lines.
- **A card.** Both gave 2 lines. The guarded rule's reset also kept the neighbour's words whole at 32px, where the direct rule split 11.
- **A fixed layout inside the region.** At 16px the guarded rule applies, with inline-block and break-word, and Zwischenspeichern wraps over 3 lines inside its 86px button, as it did before. The direct rule let it spill 29.3px, and crowded Guardar rascunho 7.5px.
  - At 32px the 64px button has about 2px for text. The guarded rule still spilled nothing but crowded 19.8 to 24.1px, where the existing rule crowded 9.9 to 12.1px by centring the letters. The direct rule spilled 2.9 to 106.8px.
- **Grids, a block and a fixed table outside a region.** The guarded rule left their measurements unchanged at both text sizes. In an author's 220px grid with auto auto or 1fr auto tracks at 32px, Zwischenspeichern still took 16 lines and the button extended 5.2 to 5.3px beyond the grid. Break-word on every button put it on one line but extended the button 258.5 to 258.7px past the grid. The comparison measures against the grid itself, not the wider guide preview.

**Icons.** The test button holds a 20px SVG and a span, with a 0.4em gap, in a fixed 220px table and an automatic 360px one.

- The guard leaves it exactly as before, in width, height, gap and centring.
- An unguarded inline-block lost the gap and dropped the label below the icon, by 16 to 238px.
- A button with an icon or a span label opts out and is still squeezed. WebKit took 4 lines at 16px in the 360px table, and every engine took 9 lines at 32px in the fixed one.

**Scope.** The same guarded rule on the table class gave identical results inside a region. It also reaches a table with the class outside any region, which then crowds as above at 32px, and misses a table without the class. The region carries the scrolling that break-word relies on, so it is the narrower scope.

Break-word on every button let Zwischenspeichern run 12.3px out of a 120px block. That variant stays rejected.

## Options and what would change them

1. **The region.** overflow-x: auto with the break-word reset, or overflow-x alone, which leaves tables in cards and clusters splitting words.
2. **Indicators.** max() cell padding, which keeps alignment and protects only styled cells. The alternative is padding: 6px on the region, which protects any content and costs 6px of inset.
3. **The squeezed button.** The guarded rule. The alternatives are break-word on a direct child, an author's nowrap, or no rule.

**What would change the recommendation.**

- Fixed layouts with narrow action columns at large text sizes favour anywhere, which centres the letters.
- Icon buttons in tight cells would need their own answer.
- Frequent plain tables, or tables without the class, would argue for room on the region.
- Tables wrapped in intermediate divs inside clusters would argue against the reset.

## Limits

- Only the guide's own fonts were used.
- Headless engines only. No screen reader, forced colours, touch, zoom, print or browser without :has().
- The checks measure geometry. Visual review also covered the translated label, fixed layout, compact cells and card.
- The button comparison covered one sentence and four translations. The scrolling trials used regions from 220 to 700px wide in addition to the guide’s Editions example.

## Reproduce

Run npm run research -- table.spec.cjs. It needs no cached reference files, but it needs the repository's history to read the guide at 4e580b3. The [checks](table.spec.cjs) assert the key differences, including known failures, and log the measurements as JSON lines.

See [overflow](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow), [overflow-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow-wrap), [outline-offset](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/outline-offset), [:has()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:has), [table-layout](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/table-layout) and the [region role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/region_role).
