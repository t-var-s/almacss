# Who sets the width?

18 December 2026 · First five questions in the [CSS review](../review/css-review.md#record) · For discussion

Open the [width study](widths.html) from disk. The prints, article and settings share one host. Change Page limit from 60rem to 72rem, then to By section. Watch where the left edges move. A host width can narrow the example inside the browser. The readout shows the width actually available.

**Working principle.** Give each constraint to the smallest part of the design that can explain it. Neighbouring sections may need a common edge. A paragraph needs a readable line. A collection needs space for its items. A form needs its labels and controls to stay understandable together. Those are four different reasons to stop growing or change arrangement.

The [specification](../../references/specifications.md) asks for familiar proportions, ordinary HTML, easy overrides, aligned Grid columns, naturally wrapping groups, keyboard access and broad browser support. It leaves all five width policies open. The [existing expectations](../../references/tests.yaml) for container-width, grid-fit, grid-empty-tracks, cluster-wrap, columns-stack-narrow and layout-gap are evidence of earlier choices. A green check establishes what happens, including when that behaviour is unhelpful.

## 1. Page width

The [ultrawide follow-up](ultrawide.md) and [scaled comparison](ultrawide.html) test what happens without a page maximum through 5120 CSS pixels. The 72rem example below is a comparison point, with no evidence to promote it to a default.

**What should a centred page give us?** Shared edges make a title, navigation, illustration and form feel related. Large side margins can waste space a catalogue could use. Centring a block with automatic inline margins only becomes visible once something makes that block narrower than its parent.

The weekend itinerary in bd49e77 tried 60rem. Commit 81f97aa made it the container default. Its equivalence to 960px at a 16px root is only partial precedent. [Bulma](https://bulma.io/documentation/layout/container/) uses 960, 1152 and 1344px at successive desktop sizes, selected for divisibility by 12 and 16. Alma's Grid divides fractional pixels. We have no requirement for those divisors.

We tried continuous limits matching each of those widths at the default font, no limit, and separate limits by section. At 1440px with 24px edges and six prints, the same grid produced these arrangements.

- 60rem gave two rows of three at 304px. This is the most balanced of the three for six prints.
- 72rem gave four above two at 270px. Four prints fit a single row.
- 84rem gave five above one at about 250px. The last print was isolated despite the extra room.
- Fluid gave five above one at about 259px. With seven prints and a 1920px host it gave seven across, but the settings panel had 1559px inside it.
- By section kept that seven-print row, a 1152px panorama, 512px prose and 648px inside the form. It also introduced three different outer edges. Compare with Start aligned prose to see the cost of losing a shared left edge.

We also put exactly the same six-item auto-fitting grid inside Bulma 1.0.4's section and container, then inside a continuous 72rem limit with an outer inset of up to 1.5rem. From a 1023px to a 1024px viewport, Bulma's [section padding](https://github.com/jgthms/bulma/blob/1.0.4/sass/layout/section.scss) grew from 24 to 48px per side. The usable width went from 975 to 928px. Four tracks became three and the fourth returned at 1216px. The continuous alternative went from 975 to 976px and retained four. The [960px cap](https://github.com/jgthms/bulma/blob/1.0.4/sass/layout/container.scss) alone would also have lost the fourth. This is a hybrid experiment with Alma's grid, not a claim about Bulma's own columns.

**Direction.** Leave the document fluid. Keep an opt-in centred container with one continuous, overridable maximum for related regions. A class that only centres a full-width block would do little. A dense collection can sit outside that limit. Keep the actual number open. For the next comparison I would start with 72rem for a mixed page and 60rem for a small form or editorial group. Neither is a reading measure. One native max-inline-size override can express the difference.

[Carbon](https://carbondesignsystem.com/elements/2x-grid/usage/) distinguishes documentation and dense interfaces. [GOV.UK](https://design-system.service.gov.uk/styles/layout/) offers a default with room for wider content. Both make a good case for a useful starting point. Neither establishes Alma's number. If real mixed pages repeatedly need unrelated limits, prefer an author recipe. If common edges consistently improve orientation, favour one documented limit with deliberate exceptions. Reconsider steps only for a composition that needs a discrete change.

## 2. Reading width

**Which lines need limiting?** Someone reading consecutive paragraphs has to find the start of the next line. A field in a paragraph, a figure, a short label and a data table have other jobs. Alma's base paragraphs fill their parent. The first guide used 72ch for notes and the [earlier study](layout.md) used 76ch for descriptions. Neither came from a reading test.

[Every Layout's Axioms](https://every-layout.dev/rudiments/axioms/) makes a strong case for a pervasive measure with exceptions. That works best where the author knows which elements are exceptions. Alma accepts ordinary HTML in unfamiliar contexts. With the 72rem page, applying 32em to every paragraph narrowed the two paragraph-wrapped inputs from 648 to 512px. Their grid areas stayed the same. A rule on paragraphs also misses list items and leaves a heading on a different measure.

Try Article, then change Reading limit and Sample. We measured non-final lines of the opening paragraph in each language, separately in Allo Friendly, system-ui and Georgia with script fallback. At 16px in a 960px region, the English sample averaged about 128–136 characters per full line across runs. A 32em block gave 68–72 in English, 64–67 in Portuguese and 32–34 in Japanese. The earlier [nine-paragraph sample](../../references/implementations.md#text-group) averaged closer to 66. Different texts matter.

- At 32em the block stayed 512px wide when we attached Allo after system-ui. This paragraph stayed six lines in all three engines. Another paragraph can still rewrap.
- At 52ch the block changed from 524 to 510px in Chromium and Firefox, moving from five to six lines. WebKit went from 508 to 510px and retained six. [The ch unit](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length#ch) follows the advance of zero. It can adapt well when that metric represents the typeface. It cannot count prose characters.
- Set Prose & labels to 1.25em. A local 32em maximum follows that size to 640px where space permits. Setting it once on a wrapper keeps headings, paragraphs and lists together. Setting 32em independently on a large heading would widen it. On a narrow host the wrapper shrinks, and the long archive key breaks as needed.

**Direction.** Offer an opt-in reading pattern for runs of prose, starting at max-inline-size of 32em on the text group. Let the composition choose start alignment or automatic margins. Keep the wide figure between text groups, with a measured caption. For a CMS emitting one uninterrupted article, test a scoped rule on its direct children with explicit wide exceptions before requiring repeated wrappers. Start with a recipe while we establish demand.

[USWDS](https://designsystem.digital.gov/components/typography/) gives 66 as a long-text target. [WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html) concerns an available adjustment at AAA, including limits of 80 characters or 40 for CJK. An average cannot establish conformance or reading comfort. Prefer another measure if readers, more scripts or representative fonts show better tracking with it. Favour a built-in pattern if authors repeatedly have to reconstruct the same grouping.

## 3. Collection width

**What does one more track buy?** Search results reward seeing more entries. Four related prints may read better as pairs. In bd49e77 the itinerary cards tried a 14rem minimum. In d50e795 Grid adopted auto-fit so sparse items could use spare space while later rows stayed aligned. The specification's alignment requirement for columns does not prescribe a gallery composition.

In Prints, compare four items at 60rem. Four current tracks need 4 × 14rem + 3 × 1.5rem = 60.5rem. The lack of a fourth track is predictable. Whether it is a problem depends on the work.

- Auto-fit gave three above one. A 1rem local gap gave four at 228px. The gap saved space at the cost of a tighter rhythm and smaller items.
- A 44rem local limit gave two pairs at 340px. That example is just below the 45rem needed for three tracks with these inputs. It also limits six items to three rows and loses alignment with the wider section. It illustrates an editorial choice without counting children.
- With two items, auto-fit gave 468px each and auto-fill gave 304px each with an unused slot. [Auto-fit collapses tracks empty across the grid](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/repeat). Switching to auto-fill will not balance a fourth item under three.
- Switch to Cards with action. At 60rem a 304px card left 256px after padding. The Portuguese action needed 227px. At 72rem the fourth track reduced that interior to 222px. The prototype button intruded 5px into padding even without page overflow. In the wrapping trial it grew from 40 to 64px. The prints alone had no such cost.

**Direction.** Let the general grid use the available width and preserve track alignment. Authors can limit the collection, reserve empty places or choose a deliberate composition. [Powell's quantity-based gallery](https://www.youtube.com/watch?v=UYgFF47blb0&t=212s) gives an editorial reason to count children. A hidden item, heading, filter or nested grid can break the correspondence between a child count and a set of works. Prefer an explicit local composition until repeated real galleries favour the same count rule at multiple widths. Favour auto-fill where filtering should preserve thumbnail scale. Revisit the minimum separately with actual content.

## 4. Component width

The [card follow-up](card.md) and [interactive example](card.html) use the existing grid both outside and inside a card. They test what happens when two layout decisions inherit the same minimum.

**What should change together?** The prototype inherited a 769px viewport switch in 2e84852. The [layout study](layout.md#sidebar-and-nested-form) moved the decision to the row and tested root and local fonts. The cluster took a different route, letting an input and a natural-width action wrap. A better place to measure does not establish a universal threshold.

Try Settings, a host of 824px and the Portuguese action. With the flex sidebar, 464px remain inside the form. The action itself fits. The action plus the input's preferred 224px and 24px gap need about 510px, so moving the action down works. When even the action cannot fit, wrapping the group again cannot help.

- At 823px the sidebar was above the form and the form had 727px inside. At 824px it moved alongside, leaving 464px. By 880px the action fitted beside the input again. With Alma columns the same reversal started at 817px. This is [Powell's sidebar problem](https://www.youtube.com/watch?v=FNxoKhpEegA&t=1176s) in miniature.
- Flex · wider form reserved 36rem instead of 32rem for the panel. The sidebar joined at 888px, leaving 528px inside. The action stayed beside the input through the sampled transition. The cost was delaying the sidebar even with a short Save. Derive a reserve from the task only if keeping the pair together matters.
- At 824px the two independently wrapping fields produced 405 and 254px inputs. With 20px labels the first input stayed beside its label and the second moved below. The coordinated trial used 11em for labels, 1em between tracks and a preferred 14em for the field. Its 26em panel query gave two aligned 272px inputs at 16px and stacked both at 20px with 464px each. Always stacking preserved alignment too, at the cost of more height.

**Direction.** Use natural wrapping for independent actions. Start related fields stacked. If common alignment improves scanning, let one local query move them together. [Every Layout's Sidebar](https://every-layout.dev/layouts/sidebar/) lets the parts negotiate space. [CUBE CSS](https://cube.fyi/composition.html) gives the parent responsibility for arranging them. The parent still cannot fix a child's no-wrap label. Use [inline-size containment](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/container-type) only where the parent allocates width. In the earlier study a contained auto-sized flex item collapsed.

If readers complete the form just as easily with stacked fields, omit the query. If actual translations, text spacing or differing control sizes routinely defeat the reserve, change the arrangement. The trial's units and sidebar budget are local examples. The column switch remains open. The [control review](../controls/controls.md) settled on a 2.5em minimum.

## 5. Gutters

**Who keeps content off the viewport edge?** The prototype container has no padding. Its parent or author supplies it. The guide independently uses 91% up to 1336px. Bulma separates section and container. [USWDS](https://designsystem.digital.gov/utilities/layout-grid/) bundles page margins with the grid container, a convenient alternative when it is used once.

Try a 72rem limit and change Inset. Once applies [logical padding](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/padding-inline) of min(4%, 1.5rem) to the outer section. The percentage uses the containing block. Twice repeats it on the nested section. Inside cap puts it inside the border-box maximum.

- At 520px one inset left 478px. Two left 440px and lost the second track. At 1016px one left 968px and two left 920px, losing the fourth.
- At 1440px padding outside the maximum left 1152px. Padding inside it left 1104px. Both models work if the meaning of the maximum is explicit.
- At 320px with a 32px root, fixed 1.5rem edges left 224px, then 128px inside the padded form. The percentage-limited trial left 294px, then 198px. Removing edges entirely left 224px inside the form but brought unpadded content flush against the host.

**Direction.** Give each full-width region one edge inset outside its centred content. Let nested stacks and grids use the resulting space. Keep card padding local. The tinted article demonstrates a full-width background. For truly edge-to-edge media put the media in an unpadded sibling between inset regions. A page Grid with named lines is worth trying if frequent breakouts make these wrappers cumbersome. Avoid escaping a nested parent with viewport widths.

Start with an author example. A single padded page wrapper becomes attractive if most pages have no breakouts and authors repeatedly forget edges. Revisit the amount if focus outlines approach the edge, typography crowds narrow panels or actual page designs need more breathing room. A shared gutter value need not be coupled to card padding or track gaps.

## Evidence and limits

Run npm run research -- widths.spec.cjs for the [measurement script](widths.spec.cjs). It uses the project fixture and prints observations without adding release assertions. The [study](widths.html) uses the linked prototype unchanged and [study controls](widths.js). The optional comparison cache supplies Allo Friendly and Bulma 1.0.4. Without it the page uses fallback fonts and the corresponding comparisons are skipped.

Chromium, Firefox and WebKit agreed on the main geometry on macOS. Values above are rounded CSS pixels with 16px root text and Allo unless stated. The line counts use DOM ranges, trim outside spaces and omit the final line. The swap attaches a loaded font to a fallback sample, isolating the change of metrics from network timing.

At actual viewport widths of 320, 390, 824 and 1440px with 100%, 125% and 200% root settings, the wrapping trial showed no horizontal scroll overflow in the document, first card caption or action group. The prototype at 320px and 200% produced 223px of document overflow. Even with wrapping, the large settings heading split mid-word and the narrow input showed only part of its value. This is a [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) probe. Browser zoom, user font settings, keyboard focus, assistive technology and reading preference need separate evaluation before adoption. The project Baseline check reported no warnings on the isolated study CSS. Recheck exact syntax against the release policy before promotion.

## Discussion before the remaining five questions

- Should an opt-in container provide a familiar shared edge by default, or should the author always choose the limit? Compare 60rem, 72rem and By section with four and six prints.
- Should a measured text group and a single outer inset be part of Alma's first documented composition, or should Alma supply a dedicated class for either? A common example can establish the behaviour before we name it.

The next questions are column stacking, grid minimum, multiline tracks, spacing and control height. Their answers depend on which outer constraints authors can rely on and which content must remain usable inside them.

Since the fifth implementation step the study loads [prototype.css](../review/prototype.css), a copy of the stylesheet at e91e726, because the framework's columns are now a wrapping flex line. The Grid row, the single stacking width and is-multiline that the study measures exist only in that copy.
