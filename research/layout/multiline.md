# Does a second row need four columns?

Question 8 of the [CSS review](../review/css-review.md) · Direction agreed

**Keep shared alignment as a capability. Reserve an exact number of tracks for a composition that needs those divisions.** A list of results can line up across rows at any column count. A weekend itinerary might need a new row for each day. A comparison might need to reserve the position of a missing value. Each asks something different of Grid.

## Where four came from

The [specification](../../references/specifications.md#layout) asks for equal shares, fractions, alignment across rows and stacking in document order. [Bulma’s multiline option](https://bulma.io/documentation/columns/options/) enables [Flexbox wrapping](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/grid/columns.scss#L840-L842). Its examples choose item widths separately.

Alma’s first prototype in 2e84852 introduced four equal tracks, a two-track half and the provisional [columns-multiline expectation](../../references/tests.yaml) together. The [guide](../../styleguide.html#columns) repeats a half beside two quarters. Four equal tracks express those fractions exactly. The [layout study](layout.md#cards-that-fit) also used them for ordinary city cards. Those cards share edges without needing quarters.

The [existing browser check](../../tests/layout.spec.cjs) removes the final item and verifies that the preceding item keeps its width and position. That is a useful check for an incomplete final row. Removing a card from the middle asks a different question. Should the next item occupy the gap?

## One weekend, four arrangements

Open the [study](multiline.html) at 1000px, uncheck Omit garden, then check it again. The same six visits always appear in time order. Saturday starts with a featured museum visit. Sunday ends with a featured cruise. Each card includes its day and time, so the sequence remains intelligible when it stacks.

With all six visits, the prototype, nested pairs and subgrid agree within 0.01px. Saturday is a 488px half followed by two 232px quarters. Sunday reverses the proportions. The three interior boundaries together explain where four equal tracks are useful. Remove Saturday’s final visit and the three arrangements diverge.

- **One multiline list.** Sunday market moves into Saturday’s last quarter. The cruise still spans a half, but now starts one quarter into the second row. The browser has preserved the track widths and reading order. Nothing in that list says when Sunday begins a row.
- **Nested automatic grids.** Each day owns two halves. One half contains a pair of short visits. Lunch grows from 232px to 488px when the garden disappears. The cruise stays in the right half of Sunday. This is a good fit for independent visits when lunch can use the space. The alignments depend on matching gaps and available widths between groups.
- **One subgrid per day.** Each day starts across the full parent and shares its column lines. Lunch stays 232px wide, leaving a quarter empty. The day wrapper establishes the boundary. The explicit two-track spans and placement establish the proportions. Preserving that empty slot pays off when its position conveys information, as in the [return date example](grid-only.md#what-happens-when-a-field-disappears).

The fourth arrangement drops the editorial emphasis. **One ordinary auto-fit grid** places four equal 232px cards above two at 1000px with all visits present. That is useful for independent search results. The day boundary occurs in the middle of a row.

### Can the collection keep days apart without a fixed count?

Enable Start Sunday on a new row. The only extra declaration in each flat list is equivalent to this author rule on the first Sunday visit.

~~~css
.first-on-sunday { grid-column-start: 1 }
~~~

With normal [row placement](https://www.w3.org/TR/css-grid-2/#auto-placement-algo), starting at the first line moves the visit to the next available row. At 1000px the prototype now matches the subgrid even when the garden disappears. In the equal grid at 1600px all six visits would ordinarily fit side by side. With the new start they form two rows of three, each card about 517px wide. [Auto-fit collapses the other three tracks](https://www.w3.org/TR/css-grid-2/#auto-repeat) because neither row uses them. There is no track count calculation or width query.

The marker must stay on the first visible visit. Hiding that visit would lose the break. Use a group when the day matters in the document structure or filtering is common. A visual break alone supplies no accessible group name. The study keeps ordinary placement throughout. Dense packing can move later content into earlier holes and separate visual order from [reading and keyboard order](https://www.w3.org/TR/css-grid-2/#order-accessibility).

## Narrow columns, larger text and different gaps

- At 720px with all visits, the prototype stacks in six rows. The equal grid fits three 224px cards per row. Both grouped designs use four rows, keeping the pairs side by side and the features full width. At 769px the prototype jumps to four tracks of 174.25px. The grouped arrangements still give each short visit about 373px.
- At 960px the prototype’s quarters are 222px. Both grouped trials wait until 968px for four 224px tracks, which the prototype’s 60rem container cannot reach at a 16px root. Short place names may warrant a smaller preference. Use the [content-first approach](https://www.youtube.com/watch?v=FNxoKhpEegA&t=1204s) to decide what has to fit.
- At 968px, raising the root to 125% puts the grouped examples back into pairs. Raising only the local text to 125% keeps four tracks because the trials use rem. The longer names wrap. At 320px with a 200% root, each visit takes its own full row in all four arrangements.
- Change the gap to 2rem at 968px. The nested grids include the actual gap in their preferred width and delay the four-way split until 992px. The subgrid trial’s container query still assumes 1.5rem and opens at 968px with 218px quarters. That cost belongs to the chosen query. [Subgrid](https://www.w3.org/TR/css-grid-2/#subgrids) can also follow an automatic parent when intermediate track counts are acceptable.

## Recommendation and open decision

Teach the automatic grid first for interchangeable items. It already aligns incomplete rows and has an [agreed default density](minimum.md). Mark a new row when that alone expresses the design. Group related content when it must stay together. For deliberate fractions, keep a documented Grid example with explicit shared tracks and an appropriate narrow arrangement. A request to span two automatic tracks [only yields a half when there are four](spans.md).

This gives the composition responsibility for the relationship between items, as in [CUBE CSS](https://cube.fyi/composition.html). [Every Layout’s Switcher](https://every-layout.dev/layouts/switcher/) is useful when the whole group should stack together. Our itinerary also benefits from intermediate pairs. [GOV.UK](https://design-system.service.gov.uk/styles/layout/) offers deliberate fractional arrangements including quarters. Those are useful when the author knows which divisions matter.

We chose to drop the dedicated is-multiline modifier from the planned API, keep four shared tracks as a recipe in the Columns chapter and leave the general collection free to change count. A ready-made four-track modifier would give authors and agents a short, predictable way to mix halves and quarters in a flat list, with no placement rules for ordinary items. It would still need a narrow policy and a way to distinguish a missing slot from an invitation to flow into it. The name is-multiline alone conveys very little of that behaviour.

Reconsider a built-in pattern if several real layouts need the same fractions, empty positions and transitions with optional items, larger text and local gaps. This review leaves the existing class and provisional expectation intact. It does not settle the wider [columns API question](columns.md).

## Reproduce

Run npm run research -- multiline.spec.cjs. The [study checks](multiline.spec.cjs) exercise 136 combinations per engine in Chromium, Firefox and WebKit. They compare position, width, row membership, visual sequence and horizontal overflow. They do not measure comprehension or assistive technology output. All choices of place names, emphasis and trial widths belong to this example.

Since the fifth implementation step the study loads [prototype.css](../review/prototype.css), a copy of the stylesheet at e91e726, because the framework's columns are now a wrapping flex line. The Grid row, the single stacking width and is-multiline that the study measures exist only in that copy.
