# Which values and names does Alma start with?

20 December 2026 · [Design handoff of the CSS review](css-review.md#record) · Agreed on 20 December 2026

**The agreed decisions fit in one stylesheet and break only the expectations they set out to change.** Written out as a candidate, they failed 15 of the 39 established checks, all on local layout settings and columns. The other 24 passed, and so did the comparison with Bulma. Five values and one set of names are left to agree. I propose a 72rem limit, a 12rem row minimum, the inset and measure the studies already used, and 58% of the text colour in a field's border.

Open the [page](handoff.html) from disk. It uses the [candidate stylesheet](handoff.css) and the proposed names, and its controls change each value under discussion. Open [the comparison](handoff-compare.html) to see one value three ways. Change Compare to The row minimum, then Screen to 430 × 900.

The handoff changed only the study files. All seven proposals below were then agreed as written, and the [first step](css-review.md#record) has been implemented. The rest of this report reads as it did when the proposals were made.

## What we did

- **Wrote the decisions down as CSS.** The [candidate](handoff.css) is alma.css with every decision of Rounds A, B and C applied, inside Alma's layers. Lines marked PROPOSED carry a name or a value from this report. Read the changes with the command below.
- **Ran the established checks against it.** A scratch copy of the project used the candidate as its stylesheet. Which checks fail is the measured list of expectations to revise.
- **Set each open value on the earlier study pages.** The limit and the inset on the [Round A page](../layout/page.html), the row minimum on the [Round B dashboard](../layout/dashboard.html) and [everyday rows](../layout/rows.html), the border on the [Round C surfaces](../accessibility/access.html). Each candidate value met the conditions its round had already used.
- **Checked the candidate on one page** in Chromium, Firefox and WebKit, under the names it would ship with.

~~~sh
git diff --no-index alma.css research/review/handoff.css
~~~

## The decisions to make

Each has a recommendation, the strongest alternatives and what would change my mind. The evidence follows in the findings.

1. **Page limit.** 72rem. The alternatives are 60rem and 84rem.
2. **Row minimum.** 12rem. The alternatives are 11rem and the grid's 14rem.
3. **Edge inset.** The smaller of 4% and 1.5rem, as studied. The alternative is the smaller of 5% and 1.5rem.
4. **Reading measure.** 32em, as studied.
5. **Field border.** 58% of the field's text colour. The alternatives are 46%, 54% and 62%.
6. **Names.** A page region is page. Its children ask for more room with is-wide and is-full. The text group is prose. The settings are --alma-page-limit, --alma-page-inset and --alma-measure. The row keeps columns, takes Bulma's size names and reads its minimum from --alma-column-min.
7. **A sized item alone fills its line.** Confirm it, and change the expectation that keeps a lone half at half.

Then comes the scope of the first implementation step. I propose [ordinary HTML in the reset and base](#the-first-implementation-step).

## First finding · The candidate breaks what the decisions changed, and nothing else

The established suite has 39 checks in each of three engines. Against the unchanged framework all 117 pass. Against the candidate 72 pass and 45 fail, which is the same 15 checks in every engine. A sixteenth fails until the guide's property reference lists the three new settings.

- **Local settings, three checks.** A gap set on a stack no longer reaches the columns and the cluster inside it. A gap set on a wrapper no longer reaches its grid. This is the [first principle](../../references/implementations.md#design-principles) at work.
- **Columns, eight checks.** The fixed 48 threshold, the computed display of grid, the lone half, the third item after two halves and is-multiline.
- **The layout study, four checks.** [That page](../layout/layout.html) loads the framework's own columns, so its checks describe the prototype's row.
- **What held.** Every colour and contrast check, the cluster, the grid's track counts, control heights of 30, 40, 50 and 60px, normalisation, keyboard operation, overrides, zero specificity and guide isolation. The half still uses the gap measured on its row when a column has larger text. The default gap still works without property registration.

The comparison with Bulma 1.0.4 passed all six of its checks with the candidate. The Baseline check reported three warnings: today's two and a second property registration, for the row's minimum. Named lines, subgrid and the forced colours query raised none. Without comments and spare whitespace the stylesheet grows from about 6.1KB to 7.5KB.

Writing the rules in their layers settled what Round C left open and turned up three things no study had.

- **Where each rule lives.** The caps and the five controls' font go in the reset. Long words, the link colour and the indicator go in the base. Everything else goes in components. The utilities layer stays empty. No remedy needed more specificity than zero.
- **The row still needs a starting width.** The plan expected the 100% inline size to go with containment. Beside a 120px sidebar in an author's flex row, a row without it measured 294px in a 780px space and stacked. Left to its content, a wrapping row reports the width of its words. With 100% it filled the 780px. The candidate keeps the declaration.
- **A field's hover has to move with its border.** Today's hover mixes 36% of the text colour into the border. Any resting amount on the table is firmer than that, so hovering would lighten the line. The candidate uses 78% on hover.
- **A row minimum of 14rem fails the comparison with Bulma.** See the third finding.

## Second finding · 72rem is the width Bulma shows on most screens, and the first that frees the grid

On the [Round A page](../layout/page.html) with 24 results and a 16px root, the same grid gave these arrangements from a 1200px window upwards.

- **60rem.** Three cards of 304px in eight rows. Pagination started 3065px below the filters. A fourth 14rem track needs 60.5rem, so it never arrives.
- **72rem.** Four cards of 270px in six rows, and 2201px. Up to a 1200px window this page is identical to a fluid one.
- **84rem.** Five cards of 250px in five rows at 1440px, and 1790px.
- **64rem.** Four cards of 238px. It frees the fourth track and nothing else.

The Portuguese action stayed on one line only in the 304px cards. It wrapped inside its button at every wider limit, as the [control rule](../controls/controls.md) allows. With a 125% root at 1440px, 60rem gave three cards of 380px and 72rem four of 323px.

Bulma's own container is 960px from a 1024px window, 1152px from 1216px and 1344px from 1408px. So 60rem matches Bulma only between 1024 and 1215px. 72rem matches it between 1216 and 1407px, which covers the common 1280 and 1366px laptops, and 84rem matches it above that.

- **Counterexample.** At 72rem the default cards are 34px narrower and a long translated action takes two lines. A page of three wide cards with one-line actions reads better at 60rem.
- **What would change it.** If the guide's own pages or the first real sites mostly hold forms and prose, 60rem with a row minimum of 12rem or less is coherent. If collections dominate, 84rem matches Bulma on large screens. The limit is one setting for an author either way.
- **The container.** It stays at 60rem with no setting, so the existing expectation holds. It is a narrower centred block for use inside other layouts, and the two numbers differ on purpose.

## Third finding · 11rem is the least that never broke a word, and 12rem buys margin on phones and in cards

The wrapping row on the [Round B dashboard](../layout/dashboard.html) was swept from 320 to 2200px in the same eleven situations, with one minimum for all three rows. Totals are pixels of row width, sampled every 8px. All three engines agreed on every figure.

- **9rem.** 688px strained, 984px fully stacked, 11168px uneven.
- **10rem.** 312px strained, 2024px stacked, 12160px uneven.
- **11rem.** None strained, 3264px stacked, 12968px uneven.
- **12rem.** None strained, 4304px stacked, 13960px uneven.
- **14rem.** None strained, 6584px stacked, 15760px uneven.

In system-ui and Georgia the result was the same: 10rem broke words across 248 to 288px, and 11, 12 and 14rem broke none. So 11rem is the floor on that page and every step above it costs stacking.

Four equal items, or a half beside two, open on one line at 48.5rem with 11rem, 52.5rem with 12rem and 60.5rem with 14rem. Inside the page region those are windows of 824, 888 and 1016px.

- **14rem cannot be the row's default.** Inside a 60rem limit none of the three rows opened at any window, which confirms [Round B](../layout/dashboard.md#sixth-finding--the-minimum-and-the-page-limit-have-to-be-chosen-together). Inside 72rem they opened from 1016px. And the comparison with Bulma failed in all three engines, because at its 900px width Bulma's columns sit side by side and the row had wrapped. With 11 or 12rem it passed.
- **A padded card needs the extra rem.** On the [handoff page](handoff.html) a customer card takes a third of its row. At 11rem it broke the email address across 240px of the sweep. At 12 and 14rem it broke nothing. A card's padding takes 3rem, so 11rem leaves 8rem for words and 12rem leaves 9rem.
- **A pair on a phone.** Two unsized items share a line from a 409px window at 11rem and from 444px at 12rem. The widest current phones are 430 to 440px. At 12rem every phone in portrait stacks a pair, as Bulma does. At 11rem the larger ones show two items of about 180px.
- **A minimum cannot protect every item.** On the [everyday rows](../layout/rows.html) the customer panel holds an address with no place to break. It was strained across 1940px at 11rem, 1768px at 12rem and 1392px at 14rem. One declaration on that row is the remedy. A minimum of 16rem removed the strain. The three fields beside it never strained at any value.

The row reads --alma-column-min, as the grid does, and falls back to its own default. This is the shape --alma-gap already has, where button groups fall back to 0.75rem.

- **Counterexample.** Four totals open 64px later than at 11rem, so a 834px tablet shows three and one where 11rem shows four.
- **What would change it.** If wide phones should show pairs, or tablets matter more than cards, take 11rem. One number for the grid and the row is simpler to teach, and it is not available while the comparison with Bulma stands.

## Fourth finding · The inset and the measure the studies used still hold

**Inset.** Five candidates ran on the Round A page at eight widths and two root sizes. Every one cleared the 6px a focus indicator needs.

- **The smaller of 4% and 1.5rem.** 12.8px at 320px, 15.6px at 390px and 24px from 600px. At 320px with a 200% root it left 294px and about 20 characters a line.
- **The smaller of 5% and 1.5rem.** 16px at 320px and 24px from 480px. It left 288px and 19 characters.
- **A floor of 1rem, or a fixed 1rem.** 16px at 320px. With a 200% root the floor doubles to 32px and leaves 256px and 16 characters.
- **A fixed 1.5rem,** as Bulma's section uses. 24px everywhere. With a 200% root it left 224px and 14 characters.

A length in rem grows with the reader's text exactly when room is shortest. The percentage does not. I would keep 4%, because every check in Rounds A and C used it. Take 5% if 12.8px looks tight against the glass of a 320px phone, which no study could judge. The cost is 6px of text width there.

**Measure.** The opening paragraph was measured at seven widths, in three typefaces and two languages. Figures are average and longest characters on full lines in Allo.

- **28em.** 59 and 61 in English, 54 and 58 in Portuguese.
- **30em.** 63 and 67, then 58 and 63.
- **32em.** 68 and 72, then 64 and 66. The block was 512px in every typeface and engine.
- **34em.** 73 and 77, then 70 and 71.
- **36em.** 77 and 77, then 71 and 74.
- **60ch.** 77 and 82 in Allo. The block was 589px in Allo, 605px in system-ui in Chromium and Firefox and 586px in WebKit.

32em sits on the 66 characters [the plan](../../references/implementations.md#text-group) aimed for and stays under 75 in Georgia. A measure in ch moved by 19px between engines for the same text.

## Fifth finding · 58% is the first amount that marks a default field on every path

Sixteen amounts from 40 to 70% ran on the Round C surfaces. Ratios are the border against the field's own fill. A field on a white page is black text on white, so each amount is a plain grey there.

- **Today's token.** 1.93:1 on white. Bulma 1.0.4 draws 1.41:1.
- **46%.** 3.45:1 on white, the grey #8a8a8a. 4.38:1 in the dark scheme.
- **54%.** 4.61:1 on white, the grey #757575. 5.58:1 in the dark scheme.
- **58%.** 5.33:1 on white, the grey #6b6b6b. 6.15:1 in the dark scheme.
- **62%.** 6.19:1 on white, the grey #616161. 6.83:1 in the dark scheme.

Two things separate them.

- **The path without contrast-color().** The [support policy](../browser-support/baseline.md) calls it the essential one. There a field in the dark scheme is mid grey with black text, and inside a default card the card is the same grey, so the border is all that marks it. It measured 2.42:1 at 46%, 2.84:1 at 54%, 3.06:1 at 58% and 3.30:1 at 62%.
- **A field with a colour of its own.** Over the 320 sample colours the border stayed under 3:1 on 177 at 46%, 66 at 54%, 36 at 58% and 23 at 62%. Without contrast-color() those counts were 212, 51, 1 and none. The first and last reproduce Round C.

A default field on a pale card is a third case, now that a card keeps its colour to itself. On the guide's lavender card the border measured 2.60:1 against the card at 46%, 3.47:1 at 54% and 4.01:1 at 58%.

- **Counterexample.** 58% is nearly four times the contrast of Bulma's line and visibly heavier than 46%. The [comparison](handoff-compare.html) shows all six together in both schemes.
- **What would change it.** If the look matters more than the older path, take 46 or 54% and record the dark default card as an accepted risk. A second amount for the path without contrast-color() would also work, one declaration outside the feature query. It gives two lines to explain.

## Sixth finding · The names

Three rules shaped them. Bulma's name where Alma does the same thing. A modifier starts with is-. A public property says which class it belongs to, as --alma-column-min does.

- **page.** The region that keeps its content off the edge and inside the limit. It can be the body, a main element or a band. Bulma's section is the nearest word, but a section pads its block too and has no lines, so the behaviour differs.
- **is-wide and is-full.** A child of a page asks for the space inside the inset, or for both edges. A full child becomes a region for its own children. They return to the content lines and can ask again. Bulma says is-fluid for a container without a limit and is-fullwidth for a button, and those are the alternative pair.
- **prose.** The text group. Bulma's content class styles the HTML inside it, which is a different job.
- **--alma-page-limit, --alma-page-inset and --alma-measure.** The shorter --alma-limit and --alma-inset are the alternative. The page colour is already --alma-page, so the longer names sit beside it in the reference.
- **columns, with is-half, is-one-third, is-two-thirds, is-one-quarter and is-three-quarters.** Round B agreed Bulma's names. The row's items are its direct children, as in the grid, the stack and the cluster. Bulma's column class still works and carries no rule of its own, so a missing class cannot break a row.
- **--alma-column-min.** One setting for the grid and the row, each with its own default.

Two costs are worth knowing. In Bulma a column marked is-full takes the whole row, and in Alma the name only means something on a page's child. And a full child is laid out as a grid, so it cannot also be a cluster. The cluster goes inside it, as the masthead on the page shows.

## What the candidate confirms

All 48 handoff checks passed, 16 in each engine. The engines agreed within 0.1px.

- **Page lines.** In 96 arrangements per engine every block on the content lines shared one start and one end within 0.5px. The masthead, figure and footer reached both edges and their contents returned to the content lines. Right to left mirrored exactly. Nothing scrolled sideways from 320 to 3440px at either root size.
- **Columns.** A sized item beside an unsized one kept its share within 0.1px across 462 arrangements per engine, with every named size, three gaps and larger text in the items. No line had unused space. Alone, a sized item filled its line. Alone in a box sized by its content, the row of fields kept 681 to 757px. A setting on the row applied and the same setting on an ancestor did not travel.
- **A row that must never split.** One declaration on the row, flex-wrap set to nowrap, kept seven items on one line at 320px with nothing outside.
- **Ordinary elements.** At 320 and 390px and both root sizes a long key, a long address, a 640px image, a plain field, a select and a textarea all stayed inside. The select and the textarea took the body's size.
- **Colour.** On six surfaces, three colour paths and two schemes, every text and link measured at least 4.5:1 and every indicator at least 3:1. Over the 320 samples none fell short on any path. A default card kept the page's link colour where contrast-color() exists. Without it the link there measured 5.31:1, where the prototype gave 2.27:1.
- **Keyboard.** 45 stops followed the source at 320 and 1440px and in right to left at 390px. Every indicator showed in full.
- **Forced colours.** A card computed a 1px solid outline in all three engines.

## Expectations to change

This is the reconciliation of the decisions with [tests.yaml](../../references/tests.yaml). No expectation was edited. Each change belongs to the step that brings its CSS.

- **Unchanged.** override-single-class, override-no-important, override-layers, override-zero-specificity, no-build-step, button-tinted-labels, contrast-text-override, container-width, grid-empty-tracks, columns-gap-length, colour-schemes, reduced-motion, baseline-core, bulma-geometry, bulma-side-by-side, size-budget, the three font expectations, the five styleguide expectations and the three skill expectations.
- **Extend.**
  - public-property-prefix lists the three new settings.
  - normalisation-consistent adds select, textarea and optgroup, and the caps on images, video and fields.
  - contrast-built-in and contrast-custom add a link and an indicator on a card, on all three colour paths.
  - focus-visible names its surfaces: the page, a default card and a coloured card, in both schemes. It adds a control at the page edge inside a page region.
  - keyboard-operation adds right to left and an unevenly wrapped row.
  - cluster-wrap adds an action wider than its own line, which now wraps inside its button.
  - bulma-class-names adds the five size names. It says Bulma's row markup works unchanged and stops requiring the column class.
- **Reword.**
  - colour-local-scope. A section's colour still reaches the buttons inside it. A card keeps its colour to itself.
  - layout-gap. A gap set on a layout applies to that layout. It no longer inherits into the layouts inside.
  - grid-fit. The same for the minimum and the gap. The track counts stay.
  - columns-unsized-equal. Unsized items that fit on one line share it equally.
  - columns-sized-fraction. Halves, thirds and quarters by one formula, beside at least one unsized item. Alone, a sized item fills its line. Never narrower than the row's minimum.
  - columns-two-halves. Two halves fill a line. A third item fills the next.
  - columns-aligned-rows. It moves to the grid, where rows share tracks. Each line of a row distributes its own space.
- **Replace.**
  - columns-grid becomes the relationship: a wrapping group whose items keep source order.
  - columns-stack-narrow becomes the item minimum. An item that does not fit moves to the next line on its own. The minimum follows the root size. A nested row decides for itself. Beside a sidebar the row uses the space left.
- **Retire.** columns-multiline, with the modifier.
- **New.**
  - Long words. Text in normal flow causes no sideways scrolling at 320px.
  - Page lines. One inset per region, children on shared lines, a full child at both edges and a nested region that adds no inset.
  - The text group's measure.
  - Forced colours. Every component keeps a visible boundary and a visible indicator.
  - A field's boundary reaches 3:1 against its own fill where the field has its default colour.

The [implementation notes](../../references/implementations.md) change with them: spacing and composition, column tracks, custom property names, text colour on custom backgrounds, cross-browser normalisation and the two Baseline warnings, which become three.

## The first implementation step

I propose seven steps. Each ends with the guide, the notes, the expectations and the checks agreeing. The order follows the review's priorities and keeps each diff readable.

1. **Ordinary HTML.** The reset and the base.
2. **Colour inside cards and the field's boundary.** Links and indicators on a card, the card keeping its colour, the border amount, the card's edge in forced colours.
3. **Controls.** The 2.5em minimum, labels that wrap, logical sizes and the print rule.
4. **Local settings.** The gap and the minimum stay on the layout that sets them.
5. **Columns.** The wrapping row, the five sizes and the end of is-multiline.
6. **The page region and the text group.** With the guide's first example, the README's first snippet and the agent skill.
7. **The guide itself.** Its typography in rem, room for the indicator in its navigation and a pressed state that survives forced colours.

**Step 1 in full.** It needs no name and none of the values above, and it repairs every page that links the stylesheet.

- **Stylesheet.** Three changes. The reset's font rule covers button, input, optgroup, select and textarea. Images and video get a maximum inline size of 100% and an automatic block size, and input, select and textarea the same maximum. The body gets overflow-wrap set to break-word.
- **Guide.** The HTML elements chapter gains a select, a textarea, an image wider than its preview and a long unbroken word. It shows a table inside a scrolling wrapper, which Round C asked for.
- **Notes.** Cross-browser normalisation records the five controls and the two caps. A short entry explains why break-word was chosen over anywhere.
- **Expectations.** normalisation-consistent is extended, and the long words expectation is new.
- **Checks.** The guide's normalisation check grows to the five controls. A new check opens the guide at 320px and at a 200% root and reads its scroll width.

Validation for this step.

- npm test, expecting the 117 checks and the new ones to pass. I applied these three changes alone to a scratch copy and all 117 passed.
- npm run compare, expecting no change in geometry. It passed on the same copy.
- npm run compatibility, expecting the same two warnings.
- The [accessibility checks](../accessibility/access.spec.cjs) for ordinary elements and long words, read against the real stylesheet instead of the study's remedies.
- The whole guide in both schemes in three engines, then once in Firefox with a 32px font preference. The plain field should stay inside its preview at 1031px.

## Smaller decisions that can wait for their step

- **Paragraph spacing inside the text group.** 1em between paragraphs is still [a proposal](../layout/spacing.md). I would adopt it inside prose only, which is the scope Bulma gives it. Decide in step 6.
- **--alma-space.** It stays the shared starting value for block spacing, card padding and default gaps. Each role already has its own override. A public scale remains open.
- **A content-sized column,** like Bulma's is-narrow. Leave it out. The cluster already holds items at their natural width.
- **The layout study's four checks.** They describe the prototype's columns. Retire them in step 5 and keep the page as a record of its commit.
- **The older anywhere rules** on headings, cards and layout children. Keep them. They also let an item shrink, which break-word does not.
- **A pressed and a current state.** Before the first component that needs one, as Round C recorded.

## Evidence against the proposals

- **Against 72rem.** It is a second number beside the container's 60rem. Every earlier screenshot of the prototype is 960px wide.
- **Against 12rem.** It rests on two pages and one card. The honest range is 11 to 12rem, and the difference between them is a judgement about phones.
- **Against one setting for two layouts.** An author may read --alma-column-min as one value. It has two defaults.
- **Against 58%.** It moves the look further from Bulma than any other change in this review. The case that needs it is a browser without contrast-color(), in the dark scheme, with a field inside a default card.
- **Against page.** The same word is the page colour's setting. A header with class page reads oddly.
- **Against the candidate as evidence.** It is one stylesheet tried on one new page and on the guide's existing examples. The guide has no page region yet, so the edge decision is untested there.
- **Against step 1 first.** It changes how plain images and fields size on every existing page that links the stylesheet. That is the intent, and it is still a visible change.

## Reproduce and limits

~~~sh
npm run research -- handoff.spec.cjs
~~~

The [checks](handoff.spec.cjs) ran 16 tests in each of Chromium 160, Firefox 162 and WebKit 27.2 and all 48 passed. Nine set values on the earlier study pages and log what they find. Seven run the candidate and assert what the three rounds agreed. With them the exploratory suite has 243 checks, of which 236 passed and the same 7 were skipped. Dimensions are logged as observations.

The run against the established suite used a copy of the project in a temporary folder, with the candidate in place of alma.css. To repeat it, copy the stylesheet, the guide, tests, dist and the configuration files to a new folder, replace alma.css there and run npm test and npm run compare inside it.

Values are rounded CSS pixels with Allo and a 16px root unless stated. Ratios are WCAG 2 contrast ratios from colours the browser resolved through a canvas. The engines agreed on every sample count except one colour of 320 at a rounding boundary. Stacking totals depend on each page's wording and on an 8 or 12px sampling step. They compare values with each other and do not predict another page. Phone widths are arithmetic from the inset and the minimum, not device tests. Forced colours were read from computed styles under emulation. No screen reader was run. The older colour paths are the candidate's own rules with the newer ones removed, which exercises the CSS and not an older browser.
