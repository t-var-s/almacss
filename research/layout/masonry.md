# Does a masonry layout earn a place in Alma's first release?

22 December 2026 · Alma at 2b21f87 · [Native coverage](../interactions/native-coverage.md) · [Filling unused space](fill.md) · [Study script](masonry.cjs)

**In this sample, no script-free masonry treatment showed a clear case for the first release. The evidence leans towards keeping the auto-fitting grid and deferring masonry, with no class and no recipe. The [implementation notes](../../references/implementations.md#interactions-without-javascript) record the owner's decision.**

**What was found.** A multi-column layout with break-inside: avoid is widely available and worked in all three engines. It shortened the collections by 7.5 to 31%. A reader scanning across the top met 6 to 16 of 36 pairs out of document order. In 10 to 12 of the 16 multi-lane cases per engine, forward Tab scrolled the page back, by up to 980px.

**Grid lanes.** Grid lanes on top of Alma's grid changed nothing in Chromium 160 and Firefox 162: each lanes variant gave the grid's exact positions in all 28 cases per engine. In Playwright's WebKit 27.2 lanes shortened the same collections by 9.8 to 35.4%, and forward Tab never scrolled the page back. With the default tolerance, one card in 16 cases started 9.6px above the card before it. At 1280px, a sideways scan of the illustrations put 8 of 15 overlapping pairs in the guide and 8 of 21 on the copy in the opposite order to the document. Cards kept their column edges but lost the shared tops of rows.

**Focus order.** Tab and Shift+Tab followed the document in all 504 cases. The strongest case for lanes was the unordered illustrated collection. WebKit fitted up to two more whole cards on the first screen and the other engines kept the grid unchanged.

## How it was compared

The script reads styleguide.html and alma.css from git at 2b21f87 and serves them through Playwright routes, changed only in memory.

- **The guide.** A new chapter before the property reference holds each collection in the guide's example and preview markup, with the treatment's author CSS in the guide's head.
- **The copy.** The same HTML then goes alone onto a page that links only Alma, with class="page" on its body.
- **Scripting.** It is disabled in both. A smaller pass repeats three treatments in the guide with the guide's script enabled.
- **Engines.** Chromium 160, Firefox 162 and Playwright's WebKit 27.2 ran on macOS. WebKit results come from that build, not from Safari.

Each collection sits between a link before it and a link after it. The keyboard walk focuses the first link and presses Tab until it reaches the second, then does the same backwards with Shift+Tab. Playwright's WebKit follows the macOS setting that skips links on Tab, so WebKit walks use Option+Tab and Option+Shift+Tab.

The study used three sizes.

- 320px wide with a 200% root. This models 400% zoom of a 1280px window with doubled text.
- 720px, which gives two lanes.
- 1280px, which gives four lanes on the copied page and three beside the guide's navigation.

English ran at all three. German and right-to-left Arabic ran at 320 and 1280px. Forced colours were emulated in Chromium and Firefox. WebKit does not paint them under emulation.

### Two collections

Each has nine article cards with class="card card-content", a heading link and a paragraph.

- **Notes from the coast path.** The order carries no meaning. Six cards open with an illustration at 4:3, 3:4, 16:9, 1:1, 3:5 or 4:3, and three have no picture. Two cards add a second link. One of these is a 92-character URL used as its own link text.
- **Ferry service changes in 2026.** The order is chronological, from 12 January to 14 December. Each card starts with a time element, and its text runs from one line to three sentences. One card adds a second link.

The German texts lengthen headings with compounds such as Dünenbepflanzungsarbeiten. The Arabic version sets dir="rtl" on a wrapper around the collection.

### Treatments

Each treatment adds a class next to grid on the same element, so --alma-column-min and --alma-gap keep their meaning. The compacted sizes exclude Alma itself.

- **grid.** Alma unchanged. Cards in a row stretch to the tallest.
- **columns.** 240 bytes. display: block with columns of var(--alma-column-min, 14rem). The gap serves as column-gap and as a block-end margin on every card but the last. Each card gets break-inside: avoid.
- **columnsSplit.** The same without break-inside, as a control for fragmentation.
- **lanes.** 66 bytes. Inside @supports (display: grid-lanes), display: grid-lanes. The grid's own auto-fit template stays.
- **lanesTight.** 111 bytes. The same with fit-tolerance: 0px, under a supports test for both.
- **lanesInOrder.** 123 bytes. The same with fit-tolerance: infinite.

```css
.notes.is-columns { display: block; columns: var(--alma-column-min, 14rem); column-gap: var(--alma-gap, var(--alma-space)) }
.notes.is-columns > * { break-inside: avoid }
.notes.is-columns > :not(:last-child) { margin-block-end: var(--alma-gap, var(--alma-space)) }

@supports (display: grid-lanes) { .notes.is-lanes { display: grid-lanes } }
```

### What was measured

- **Density.** The collection's height compared with the grid's at the same size. On the copied page, also the number of whole cards on the first screen.
- **Upward steps.** In document order, how often a card's top edge is more than 1px above the previous card's. This is geometry, not scrolling.
- **Row scan.** Cards sorted by their top edge, then by inline start. Each pair that this order puts against the document order counts as an inversion, out of 36 pairs for nine cards. This models a reader who finishes one card and looks for the next one at the top of the layout.
- **Side by side.** Pairs of cards in different lanes whose vertical extents overlap. A pair counts as reversed when the later card stands at the inline start of the earlier one. In right-to-left text inline start is on the right. This models a reader who scans across at a given height. A reversed pair is a disagreement between that model and the document, not a defect in itself.
- **Column scan.** Cards sorted by lane, then by top edge, with the same inversion count. This models a reader who goes down each lane first.
- **Keyboard order.** Whether Tab and Shift+Tab visited the links in document order.
- **Backward scrolling.** How far the page's scroll position moved against the direction of the walk. It is read immediately after each key. A settled pass waits 100ms after each key, enough for scripted scrolling two frames later.
- **Link box outside the viewport.** Whether the focused link's bounding box extended past the viewport, read immediately after the key. It ignores sticky chrome and the focus outline. A link of several lines can be taller than the viewport. This is not a measure of focus visibility.
- **Fragments.** Cards with more than one client rectangle or wider than one and a half lanes, and links whose client rectangles jump up a column.
- **Filtering.** Hiding the second card, counting the cards that moved or changed lane, then restoring it and comparing with the original layout.

## What held everywhere

- **Tab followed the document.** In all 504 cases, 168 per engine across the guide and the copy, Tab visited every link in document order and Shift+Tab visited them in reverse. No treatment changes the focus order. They only change how far it diverges from what is on screen.
- **Reflow.** At 320px with a 200% root every treatment gave one lane. The heights agreed within 0.7px, so at these sizes masonry changes nothing.
- **Oversized content.** The long URL and the 3:5 illustration fitted their cards. No card and no page overflowed sideways at any size or in any language without an override.
- **Forced colours.** Grid, columns and lanes kept the same positions in Chromium and Firefox, and every card drew its 1px outline.
- **The guide's script.** With it enabled, the illustrated notes in the guide gave the same positions and the same Tab order at 320 and 1280px in all three engines.
- **Support.** Only WebKit accepted display: grid-lanes, fit-tolerance and flow-tolerance. No engine accepted grid-template-rows: masonry, the earlier syntax still found in some guidance, so a rule guarded by it never applied. Only Chromium accepted reading-flow: grid-rows.
- **Baseline data.** stylelint-plugin-use-baseline 1.5.0 lists columns since 2017 and break-inside: avoid and column-span: all since 2020 as widely available. It gives grid-lanes no Baseline status. The [editor's draft](https://drafts.csswg.org/css-grid-3/) defines grid lanes, and [MDN's guide](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Grid_lanes) marks them experimental.

## Density

These figures are for the copied page in English, compared with the grid at the same size.

- **Notes at 1280px.** Grid 1381px with 4 whole cards on the first screen. Columns 983px, 28.8% shorter, with 7. Lanes in WebKit 894px, 35.3% shorter, with 6. lanesInOrder 1048px, 24.1% shorter, with 7.
- **Notes at 720px.** Grid 2424px with 2 cards. Columns 1672px, 31% shorter, with 3. Lanes in WebKit 1697px, 30% shorter, with 3.
- **Timeline at 1280px.** Grid 852px with 8 cards. Columns 703px, 17.5% shorter, with 8. Lanes in WebKit 650px, 23.7% shorter, with 9.
- **Timeline at 720px.** Grid 1222px with 4 cards. Columns 1073px, 12.2% shorter, with 6. Lanes in WebKit 1097px, 10.2% shorter, with 6.

The 16 cases per engine with more than one lane cover the guide and the copy, German and Arabic.

- **Columns** saved 7.5 to 31% in every engine.
- **Lanes** saved 9.8 to 35.4% in WebKit and nothing elsewhere. **lanesTight** saved 9.8 to 35.4%. **lanesInOrder** saved 5 to 26.5%.
- **Content.** Text-heavy cards of similar height gained least. Illustrations of mixed shapes gained most.

## Order

No treatment agreed with every scan. The scans are models, and which one a collection invites depends on its design. [WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/meaningful-sequence.html) asks that a meaningful reading sequence be programmatically determinable. It also asks that [focus order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html) preserve meaning and operability. This study did not assess conformance. In a grid, reading down a lane meets 1, 5, 9, which gives 10 to 12 column-scan inversions.

- **Grid.** There were 0 row-scan and 0 side-by-side inversions in every case. Rows suggest reading across, and that matches the document.
- **Columns.** There were 0 column-scan and 0 side-by-side inversions, but 6 to 16 of 36 row-scan inversions. Across the top of the timeline at 1280px a reader meets 12 January, 15 April, 20 July and 14 December. Unlike newspaper text, cards separated by equal gaps give little visual sign that they flow down a column. For the chronological set that matters. For the unordered notes it may not.
- **Lanes in WebKit.** Each card goes into the lane that ends highest, but a lane within the tolerance counts as tied. The [draft's section 4.2](https://drafts.csswg.org/css-grid-3/) gives fit-tolerance a default of 1em, and an explicit 1em gave identical positions in all 16 multi-lane cases. Upward steps appeared in 1 of the 16 cases: in the guide's German timeline at 1280px, 14 December starts at 566.4px, 9.6px above 25 October at 576px. That case had 1 row-scan inversion and the other 15 had none. The sideways scan reversed 2 to 8 pairs per layout. In the illustrated notes at 1280px that was 8 of 15 pairs in the guide and 8 of 21 on the copy. In the copied timeline at 1280px, 25 October sits in the second lane at 310px, to the left of 20 July and 9 September. The draft notes that this placement can depart from the document order.
- **lanesTight, the counterfactual.** With fit-tolerance: 0px the German timeline lost its upward step. Its reversed side-by-side pairs rose from 4 to 5 of 13 and its height from 823.2 to 832.8px. The other 15 cases were identical to the default. A smaller tolerance traded one kind of disorder for another here, and nothing changed elsewhere.
- **lanesInOrder.** With fit-tolerance: infinite WebKit placed the cards in turn: 1, 5, 9 in the first lane, as in the grid. This keeps the fallback's lanes, but tops no longer rise in order. There were upward steps in 14 of 16 cases, up to 498px, with 0 to 4 row-scan inversions and 0 to 5 reversed side-by-side pairs. It was never shorter than lanes.
- **Translations.** On the copied page, German and Arabic moved the column breaks in all four translated collections, and the notes went from pairs to threes. In the guide's narrower preview, the breaks stayed where they were. Lanes put the same cards in the same lanes in all three languages here. That held for these texts and is not guaranteed.

### Tab and the page

Since Tab follows the document, the layout decides how far the page scrolls. The figures are for forward Tab in the 16 multi-lane cases per engine, read immediately after each key. The settled pass covered English at 720 and 1280px, on the copy and in the guide, for grid, columns and lanes. It gave the same steps within 1px. With the guide's script enabled, Firefox's guide timeline at 1280px in columns scrolled back 23px instead of 357px. All other settled values matched the immediate ones within 1px.

- **Columns.** The page scrolled back in 12 cases in Chromium and Firefox and 10 in WebKit. The largest jumps were 980, 976 and 955px, at 720px when focus left the long URL for the top of the second column. A collection that fits the window does not scroll back: Chromium's copied notes at 1280px did not.
- **Grid.** The grid is not free of this. It scrolled back in 5 cases per engine. In the copied notes at 720px, Tab from the Dune boardwalk heading, below its 3:5 illustration, to the Picnic spot heading at the top of the card beside it scrolled back 466px in all three engines.
- **Lanes.** In Chromium and Firefox lanes are the grid, with the same 5 cases. In WebKit the page never scrolled back in 16 cases.
- **lanesInOrder in WebKit.** The largest jump was 730px.

**Link box outside the viewport.** Counts are summed over every stop of every walk.

- **Chromium.** In the multi-lane cases, 0 for grid and lanes, 5 for columns and 2 for columnsSplit. Over all 28 cases per treatment, 12, 12, 17 and 14.
- **Firefox.** In the multi-lane cases, 9 for grid and lanes, 5 for columns and 11 for columnsSplit. Over all cases, 30, 30, 26 and 32.
- **WebKit.** In the multi-lane cases, 0 for grid, lanes and columns, and 6 for columnsSplit. Over all cases, 7, 7, 7 and 13. The first link sometimes fell outside the viewport immediately after a key. On one repeat this raised the lanes counts to 1 and 8 in the guide’s German notes at 1280px. On another, the narrow English timeline in the grid and the narrow Arabic notes in lanes took each layout’s overall count to 8. The keyboard order and card positions were unchanged. In 12 repeats per layout, the first link was in view 150ms after arrival in both directions.

Most counts outside the multi-lane cases come from the one-lane 320px cases, where every treatment gives the same layout. The numbers differ by engine and by treatment, so they should not be read as focus visibility in either direction.

## Fragmentation

- **Without break-inside.** Cards split across columns in 12 of 16 cases in Chromium and Firefox and 15 in WebKit. A link itself split across a column in 1 case in Chromium and Firefox, and 4 links in 3 cases in WebKit. Its outline was then drawn in two places. In Firefox, hiding and restoring one card changed two layouts by more than 1px, with a maximum shift of 570px. Smaller shifts of up to 0.3px varied between runs.
- **With break-inside: avoid.** No card split and every layout came back exactly.
- **A margin at the break.** In 10 of 16 cases WebKit started a column 24px below the others, carrying the card's margin across the break. Chromium and Firefox dropped it. [CSS Fragmentation](https://www.w3.org/TR/css-break-3/#break-margins) truncates margins at an unforced break. A recipe would need a different way to space cards in WebKit.

## Filtering and overrides

- **Hiding the second card.** In the grid every later card moved back one slot, and 7 of the 8 remaining cards changed lane. Columns kept 5 to 8 of them in their column. Lanes in WebKit changed the lane of 4 to 7 and moved one card up to 906px.
- **A featured card.** The override is author CSS supplied to the first note for this study, not Alma's default.
  - At 1280px, grid-column: span 2 left holes in the grid, which was 1400px tall. Lanes in WebKit packed around it in 1067px.
  - In columns, column-span: all put the card above the others and made the collection 1572px tall, taller than the grid, with 8 or 9 row-scan inversions.
- **Unguarded span 2 at 320px.** It adds an implicit track to the auto-fitting grid. The page overflowed sideways by 131px, and the other cards fell into the narrow track. The collection grew to 20,212px in all three engines, and WebKit lanes overflowed by 131px too.
- **A full-row override.** grid-column: 1 / -1 stayed safe at both sizes. At 320px it matched the plain grid with no overflow. At 1280px the card took the whole 1152px row: grid 1670px, lanes in WebKit 1427px.
- **The guide's own example.** The [halves and quarters recipe](../../styleguide.html#columns-shared-tracks) already uses 1 / -1 by default. It applies span 2 only inside a container query that guarantees four tracks.

## Grid lanes in WebKit

**What WebKit gained.** A shorter page, up to two more whole cards on the first screen, and no backward scrolling for Tab in these cases. Where lanes are unsupported, the same CSS is the grid. Each lanes variant gave the grid's exact positions in all 28 cases per engine in Chromium and Firefox, 56 per variant across the two engines.

**How it fails.**

- **Reach.** Only the WebKit build ran it. Safari itself was not tested.
- **Rows.** Cards keep the shared column edges in the [specification](../../references/specifications.md#layout). They lose the horizontal alignment that helps readers scan across a row.
- **Order.** The sideways scan disagreed with the document on as many as 8 pairs in a layout. At the default tolerance an item can start slightly above its predecessor, and a filter can reshuffle the lanes.
- **Syntax.** The draft is still changing, and WebKit accepts both fit-tolerance and flow-tolerance. The guard fails safely if the display value changes, but a value inside it can stop working silently.
- **The older keyword.** grid-template-rows: masonry matched no engine, so an enhancement guarded by it never applies.

## Evidence for the owner's decision

**The option the evidence favours.** Keep the grid and defer masonry: no class and no recipe in the first release.

- **A columns recipe.** It is the only widely available option. It reorders the row scan in every engine and needs break-inside plus a spacing workaround for WebKit. Where the collection is taller than the window, Tab can scroll the page back by most of a screen. In the chronological set it runs across the rows against the order the author wrote. For unordered notes this may matter less.
- **A lanes enhancement on Alma's grid.** It is safe, small and has no effect outside WebKit. On by default it would give up row alignment and reorder side-by-side cards for WebKit readers only. An opt-in class would add public API for a draft feature with one implementation.
- **lanesInOrder or lanesTight.** Neither kept both scans in order. lanesInOrder was taller than lanes in 14 of the 16 multi-lane cases and tied it in both timelines at 720px. lanesTight differed in one case and traded an upward step for a reversed pair.

**The counterexample.** Take an unordered set of illustrations, such as the notes at 720 or 1280px. WebKit lanes are 30 to 35% shorter than the grid and fit one or two more cards on the first screen. Tab never scrolled back, and Chromium and Firefox get the grid unchanged. For an author who knows the order carries no meaning and accepts reshuffled lanes, the 66 bytes may be worth it. That author can add them in their own stylesheet.

**What could change the balance.**

- Grid lanes becoming Baseline newly available, which requires support across all the core browsers.
- A reading-flow value that follows grid-lanes placement, so that sequential navigation could follow a sideways scan. Chromium accepts reading-flow for grids today, but none of the [values MDN lists](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/reading-flow) covers lanes or columns.
- A gallery composition that the owner decides need not share row edges. Lanes would then compete with the [balanced gallery](fill.md) idea rather than with the grid.
- Testing with people, or with screen readers, showing how readers actually move through a staggered layout.

## Repeat the study

The script needs Playwright at the version in package-lock.json and access to commit 2b21f87. It starts no server and changes no tracked file. Firefox uses the same profile workaround as [the test fixture](../../tests/fixture.cjs).

- **Output.** Pass a directory that does not exist yet, outside the repository. The script writes results.json and 75 screenshots there, and prints one line per English case on the copied page.
- **Screenshots.** Cards carry their document position as a numbered badge, added only for the screenshots.
- **Engines.** MASONRY_ENGINES limits the run to a comma-separated list. A full run took about three minutes, most of it in the settled walks.

```sh
run_tmp="$(mktemp -d "${TMPDIR%/}/agent-masonry.XXXXXX")"
touch "$run_tmp/.agent-task-temp"
node research/layout/masonry.cjs "$run_tmp/out"
```

In results.json each engine lists its version, the support probes and 168 cases. Each case has its positions in items, the measures above, keyboard, hideSecond and sameAsGrid. The extras hold the featured overrides, forced colours, the guide with its script, and the settled walks with and without that script. For WebKit they also hold the comparison of the default tolerance with an explicit 1em.

## Limits

- **People and assistive technology.** No screen reader or other assistive technology was run. Nobody was observed reading these layouts. The scans are models, and reading order was inferred from the document and the focus walk.
- **Focus visibility.** It was not measured. The link-box count is a geometric proxy with the exclusions listed above.
- **Zoom and colours.** Zoom was modelled as a 320px window with a 200% root. Forced colours were emulated, and WebKit does not paint them.
- **Sample.** Nine cards and two collections. Longer collections give columns more room to balance and lanes more chances to reorder.
- **Grid lanes.** They ran in one engine build, Playwright's WebKit 27.2, against a draft that is still changing.
