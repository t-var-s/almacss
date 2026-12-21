# When should nested layouts share tracks?

18 December 2026 · [Column stacking](stacking.md) · For discussion

Subgrid meets the [browser policy](../specifications.md). [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Subgrid) lists it as Baseline Widely available. The [first exploration](exploration.md) proposed it for card groups. The prototype does not currently use it.

An ordinary nested grid divides the space it receives. A subgrid opts into the parent tracks it spans on one or both axes. Its children can contribute to sizing those tracks. The gap on a shared axis follows the parent by default and can be overridden locally. The [Grid specification](https://www.w3.org/TR/css-grid-2/#subgrids) explains why there are no extra implicit tracks on a shared axis. A child spanning one parent column cannot split that column into two using subgrid.

## Cards that people compare

Open the [study](subgrid.html) at 960px with three cards. Both groups use Alma's automatic grid. One title wraps, and a different card has the longest description. An independent grid inside each card already aligns the footers. Sharing three rows also puts every description on the same line across the group.

```css
.synchronised .tour {
  grid-row: span 3;
  grid-template-rows: subgrid;
}
```

In Chromium, the descriptions started 65, 94 and 65px from the top of each card, then 94px throughout. Combining the tallest title with the tallest description grew each card from 202 to 226px. At 125% root text the cost rose to 60px. The fourth card on its own line sized independently. Hiding the first description left the footer aligned because the study explicitly placed it in row three.

That space can help someone compare the same information across offers. For independent stories, a long headline next door can put an awkward hole between a short title and its text. A card with one wrapper around all its content would also need another subgrid through that wrapper to share the inner rows. Keep this choice with the collection that knows the card structure. [web.dev's guide](https://web.dev/articles/css-subgrid) shows how the same technique works with automatically wrapping collections.

## Two halves with different tracks

The same pair of name labels shares columns with its parent. At 960px both prototype halves are 468px wide after the gap.

- Ordinary columns give the pair one track. The names stack. In fact, at 768px the pair spans both tracks and the names sit side by side. At 769px the email panel moves alongside and the names stack.
- Multiline columns give the pair two of four tracks. The names sit side by side at 222px each. When the parent stacks, the pair spans all four tracks. The labels use only the first two. At 320px with 200% root text each gets 48px, all consumed by padding. Both labels overflow in all three engines.
- The last two examples deliberately give the parent one, two, then four or twelve tracks. The names stack below 472px, sit together above the email from 472px, and share a line with it from 968px at the default text size. These are the [previous study's trial values](stacking.md). The parent chooses when to change tracks. The pair follows automatically.

## What should be predictable?

Try 968px in the [study](subgrid.html) and compare the bars above the last two forms. Both give each name 224px and the email 472px, with 24px gaps. The first uses one, one and two tracks. The second uses three, three and six. At a 125% root, the same transition happens at 1210px. Across every sampled case the fields' positions and widths matched within 0.02px between the two layouts in each browser.

The form names the line where the surname starts. The nested pair can use that [named line through subgrid](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Subgrid#named_grid_lines), whether it sits after one track or three. The wide form also names the line where the email starts. Both templates use the same placement rules.

```css
/* Only while both names fit side by side */
.pair { display: grid; grid-template-columns: subgrid }
.pair > :first-child { grid-column: 1 / surname }
.pair > :last-child { grid-column: surname / -1 }
```

In the intermediate layout the surname line moves to the centre and the email takes its own row. In a single column the form drops the named placements and lets document order take over. The names belong to this particular form. An unrelated component cannot assume those lines exist.

Twelve is the smallest number of equal tracks that can express both thirds and quarters with whole spans. A report might place three equal summaries above four equal charts, then a half-width chart beside two quarters. Twelve is useful if all of those boundaries need to be available on one grid. If the rows share only their outside edges, separate three- and four-column grids can do the same job. [Bulma](https://bulma.io/documentation/columns/sizes/) also supports fifths, while [Carbon](https://www.carbondesignsystem.com/building-blocks/foundations/2x-grid/guidelines) starts with sixteen for repeated halving. The useful divisions depend on the design.

Two constraints argue against a permanent twelve-track foundation for all columns.

- Five or seven equal items cannot fill twelve equal tracks with whole spans. The [earlier measurements](layout.md#proportions-and-dense-rows) show how much width that leaves unused. Ordinary columns need to share the whole row equally for arbitrary counts.
- Even zero-width tracks retain their gaps. Twelve permanent tracks with eleven 1.5rem gaps need 528px just for gaps at a 32px root. A full-span child alone cannot fix that in a 320px host. Both trials change the parent template as space shrinks.

## Recommendation

Keep layout choices local. Share tracks explicitly when alignment across a boundary matters. For a pair of fields that only needs to fit its own space, an independent nested grid avoids depending on how the parent implements a half. For several field groups that must line up across rows, a parent with deliberate tracks and subgrids can express that relationship once.

Start with a recipe. Consider a public option if several real compositions need the same shared axis and span, including when fields disappear, text grows and items wrap. Making shared columns the default would make the parent's internal track count part of Alma's public behaviour. The stacking question remains open.

Run npm test -- --config references/plans/widths.config.cjs subgrid to repeat the [measurements](subgrid.spec.cjs). Chromium, Firefox and WebKit agreed on the arrangements and overflow in 16 cases each. Text offsets sometimes differed by a pixel. The width control caps the host within the window. The root control changes text and rem lengths, and the name labels are placeholders for studying geometry. This study does not assess real form interaction or full browser zoom.

Since the fifth implementation step the study loads [prototype.css](prototype.css), a copy of the stylesheet at e91e726, because the framework's columns are now a wrapping flex line. The Grid row, the single stacking width and is-multiline that the study measures exist only in that copy.
