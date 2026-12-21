# Alma implementation notes

## Design principles

The CSS review of December 2026 agreed nine principles with the specification's owner. The layout, control and spacing decisions in these notes each follow from one of them. Every principle names the section that applies it and the study that holds its evidence.

- **Design tokens inherit. Layout decisions stay local. Components share values when they should change together.** A collection decides how much room its cards need and how far apart they sit. Each card arranges its own contents in the space it receives. Matching numbers alone do not make two layouts change together, so an author who wants that says so, for example with a shared custom property. Applied in [local settings](#local-settings). Evidence in the [scope study](plans/scope.md).
- **Design with Baseline newly available features. Keep essential behaviour usable with Baseline widely available CSS.** Start with readable content, usable controls, visible focus and a layout that reflows in document order. Newer capabilities improve that experience and are never what it rests on. Applied in [browser support](#browser-support). Evidence in the [browser policy study](plans/baseline.md).
- **Prefer native layout algorithms over reproducing their decisions through CSS arithmetic.** Give the browser its constraints, such as a preferred track width and a gap, and let it decide how many tracks fit. Calculating a width from a design requirement is useful. Predicting Grid's answer on a child disagrees with it at fractional widths and under zoom. Applied in the [grid](#auto-fitting-grid) and the [columns](#columns). Evidence in the [rounding study](plans/rounding.md).
- **Give collections a useful default density. Let each collection override it. Items must remain usable below their preferred width.** An unconfigured grid fits as many items across as its preferred track width allows. A gallery can choose smaller thumbnails and a form can reserve more. A narrow parent can still leave less room than requested, so components reflow. Applied in the [grid](#auto-fitting-grid), whose 14rem is a starting point and not a guarantee that every action fits. Evidence in the [grid minimum study](plans/minimum.md).
- **Let Grid align wrapping collections. Give specific compositions responsibility for row breaks, fractions and reserved spaces.** The is-multiline modifier is retired. A grid lines items up across rows, and an explicit row start, four shared tracks for halves and quarters or a subgrid belong to the composition that needs them. Applied in the [grid](#auto-fitting-grid) and in what the [columns](#columns) give up. Evidence in the [multiline study](plans/multiline.md). The Columns chapter does not teach those recipes yet, which the [review plan](plans/css-review.md#owed-to-the-guide) tracks.
- **Give layout gaps, component padding and paragraph spacing independent defaults. Share a spacing token only when those distances should change together.** Grids and cards both start at 1.5rem, and changing the gap between cards leaves their padding and the rhythm of their text alone. Applied in [spacing and composition](#spacing-and-composition) and in the 1em between paragraphs of a [text group](#text-group). Evidence in the [spacing study](plans/spacing.md).
- **Preserve familiar single-line proportions as minimums. Let controls grow with their content and groups reflow before individual labels wrap.** A button and a single-line field take 2.5em as a minimum. A cluster moves the action below its field first, and a label that still needs room wraps and the button grows. Applied in [controls](#controls). Evidence in the [control study](plans/controls.md).
- **Give each region one inset. Let regions share their edges. Let content choose how far it extends.** The document stays fluid. A region that opts in keeps its content off the edge and inside a common limit, its children line up on shared lines, and a figure or a collection can ask for more room without leaving that structure. Applied in the [page region](#page-region) and the [text group](#text-group). Evidence in the [page study](plans/page.md) and the [width](plans/widths.md) and [ultrawide](plans/ultrawide.md) studies.
- **Let a row of items wrap one at a time. Give each item a minimum and let a sized item keep its share.** A flex line holds items that belong on one line. Grid aligns collections, page lines and anything that shares tracks across rows. A row that must never split is its composition's own decision. Applied in [columns](#columns). Evidence in the [dashboard study](plans/dashboard.md) and the [everyday rows](plans/rows.md).

When alternatives compete, judge them in this order.

1. Accessibility and robustness
2. Intrinsic responsiveness
3. Visual quality and familiar Bulma proportions
4. Composability
5. Customisability
6. Simplicity and a small public API

For each question, describe the wanted behaviour in plain language, with an example where it helps and a counterexample where it gets in the way. Decide whether it belongs in Alma's defaults, in an optional pattern or on the author's page before choosing a number, a unit or a selector.

## Overriding

All of Alma lives in cascade layers, declared once at the top of the stylesheet in this order:

```css
@layer alma.reset, alma.tokens, alma.base, alma.components, alma.utilities;
```

- Author CSS outside any layer beats every Alma rule, whatever its specificity and wherever it is linked. This is what lets a single class in the author’s stylesheet override a component.
- Component, component part and modifier selectors are wrapped in :where(), so they have zero specificity. Specificity only decides between selectors in the same layer. Authors who layer their CSS should give their own layer higher priority than Alma.
- Alma uses no !important. The one allowed exception keeps ordinarily hidden elements hidden, because component display values would otherwise override the browser’s default. Important declarations in a layer beat unlayered ones, so authors reveal such an element by removing the attribute rather than overriding the rule. The rule leaves hidden="until-found" to the browser.

Colours and other tokens are changed through public custom properties instead, as described under custom property names.

## Page region

The document stays fluid and the body takes no padding. A region opts in with the page class, on the body, a main element or a band, and then keeps its content off the edge and inside one limit. The [guide's first example](../styleguide.html#html) sits in one and the [Page chapter](../styleguide.html#page) shows the rest. The [page study](plans/page.md) compared four ways to build it, and the [handoff report](plans/handoff.md) has the measurements behind the values and the names.

- **Lines.** The region is a grid of five tracks: an inset, a flexible track, the content, a flexible track and an inset. The lines around them are named full, wide and content. Direct children sit between the content lines, so every block shares one start and one end. A child with is-wide spans the wide lines, inside the inset. A child with is-full spans the full lines and reaches both edges.
- **Inset.** The smaller of 4% and 1.5rem, read from --alma-page-inset. That is 12.8px at 320px, 15.6px at 390px and 24px from 600px. It clears the 6px a focus indicator needs. A percentage does not grow with the reader's text when room is shortest. At 320px with a 200% root it left 294px for text, where a fixed 1.5rem left 224px.
- **Limit.** 72rem, read from --alma-page-limit. Up to a 1200px window a region is the same as a fluid page. It is the width Bulma's container shows between 1216 and 1407px, and the first limit at which the grid fits a fourth 14rem track. A limit of 100% removes the limit and keeps the inset. The keyword none is not a length. It makes the whole template invalid, and the region then loses its lines and its inset.
- **A full child.** It is a grid of its own whose columns are a [subgrid](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Subgrid) of the region's. Its children return to the content lines and can ask for wide or full again. It adds no inset, so a masthead's links and a figure's caption line up with the text.
- **The container.** It stays a centred block of 60rem with no setting, for use inside other layouts. Inside a region it centres between the content lines. 60rem is 960px at a 16px root, the first of [Bulma's desktop widths](https://bulma.io/documentation/layout/container/). The review found no reason to make it the limit of a whole page, so it is no longer where a page gets its width.
- **Opt-in.** A page with no region still starts at the edge of the window and loses one side of a focus indicator there. An automatic inset on a body with no region was the alternative. It pulled a full-width band in from both edges, so the guide's first example, the README's first snippet and the agent skill each show the region instead.
- **Names.** Bulma's section pads its block too and has no lines, so the region is not called section. In Bulma is-full is a column as wide as its row. In Alma it means something only on a child of a page region.

Two declarations go beyond the [candidate](plans/handoff.css). Each was measured first.

- **A full child has no inline margins.** A figure brings the browser's 40px. With them a full figure stopped 40px short of each edge, and the engines disagreed about what was inside it. At 1440px Chromium and WebKit drew the picture 40px in and Firefox 24px in, and at 390px WebKit kept the caption 40px in where the others returned it to the content lines. With an inline margin of zero all three put the figure and its picture at both edges and the caption on the content lines.
- **A region can also be a stack.** A region has no rhythm of its own. Paragraphs, cards and rows of columns keep their block margins, and a grid, a cluster or a figure has none. With both classes on one element the stack's single track used to replace the region's lines, and the content was squeezed into a 55px column at the end. The region's rules now follow the stack's in the stylesheet and set the column gap to zero, on the region and on a full child. The lines hold, and the stack's gap separates the rows.

What the region costs, and what an author does instead.

- **Children are grid items.** Each fills its lines. A button or a link placed directly in a region is as wide as the content, 1152px at a 1440px window, so put it in a paragraph or a group. Margins between children no longer collapse. With Alma's one-directional block margins every block still lands in the same place.
- **A float on a direct child does nothing.** Inside a child it works as usual, so wrap floated or imported content in one element.
- **A picture reaches both edges only up to its own width.** A 1600px image as a full child of a 3440px region is 1600px wide at the start edge. How far a picture stretches and how tall it may grow stay with the author. In the page study a figure at both edges was 225px tall at 1440px and 538px at 3440px.
- **No limit protects a single result.** A collection filtered down to one card still grows to its line: 1152 by 874px inside the 72rem limit at 1440px. Keeping a lone result small is the collection's choice, through a limit of its own or tracks that stay empty.
- **A figure or a quotation on the content lines keeps the browser's margins,** and starts 40px in from the shared edge. This is the same gap in ordinary HTML that [element coverage](#element-coverage) records.
- **The region has no block inset.** It keeps the inline edges clear. A link on the first line of a region at the very top of the window still loses about 3px of its indicator there, until the page has a masthead or the author adds space above.
- **One inset per region.** A full child adds none. A second page region inside a child adds its own.

A full child with position set to sticky stayed at the top of the window in all three engines. Right-to-left text mirrors the lines. Round C accepted that a figure sized by the region's inline size grows very large in vertical writing. Print and content from a CMS are untested.

### Text group

A group with the prose class takes a maximum inline size of 32em, read from --alma-measure. It is start aligned and no element gets a measure by default. An em follows the group's own text. At 16px the block is 512px in every typeface and engine measured, where 60ch moved by 19px between engines. In Allo full lines averaged 68 characters in English and 64 in Portuguese, close to the 66 the review aimed for, following the [US Web Design System](https://designsystem.digital.gov/components/typography/). [WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html) asks at AAA for a way to keep lines to 80 characters and allows other defaults. A rule on every paragraph was the alternative. It narrowed fields grouped in paragraphs and left a list item beside the text at 151 characters.

The measure was first tried on nine paragraphs of the specification, each of at least 250 characters, at a 1440px viewport and a 16px root, in Allo Friendly and system-ui in all three engines. Only full lines were counted. At 60rem they averaged 126 to 129 characters and the longest reached 137. At 32em they averaged 65.6 with Allo and 66.6 with system-ui, and the longest had 74. At 52ch the averages ran from 65.1 to 68, because a [ch is the advance of the zero](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length#ch), which is wider than many letters and spaces. These are samples. Wording, typeface, script and wrapping all move the result.

A long word breaks through the [rule for all text](#long-words), so the group needs none of its own.

**Paragraphs.** One paragraph directly followed by another is 1em from it, in place of the 1.5rem between ordinary blocks. The owner chose this on 21 December 2026 from the [spacing study's](plans/spacing.md#what-should-prose-follow) proposal, inside prose only, which is the scope Bulma's content class gives it.

- **An em of the paragraph.** At the default size the two are 16px apart, and 20px at a 20px root or in a group with 20px text. A larger opening paragraph keeps more room below it.
- **Only between paragraphs.** The rule selects a paragraph with :has(+ p). A paragraph before a heading, a list or a card keeps 1.5rem, so a passage still separates from what follows it. The last paragraph has no margin. Without :has() every paragraph keeps 1.5rem. The Baseline check raised no warning for it.
- **Anywhere in the group.** A paragraph inside a quotation or a card in the group follows the same rule.
- **A layout's gap still wins.** The rule sits before the layout rules in the same layer. Direct children of a stack give up their block margins as before, in a stack inside the group and in a group that is also a stack.
- **An override still works.** The selector has no specificity, so a plain rule on paragraphs from an author or a reader's stylesheet replaces it. With 2em after each paragraph the two measured 32px apart.
- **Not covered.** A hidden paragraph still counts as the next one, so the paragraph before it takes 1em whatever follows. Lists, quotations and figures have no rhythm of their own yet.

## Spacing and composition

The [composition example](../styleguide.html#composition) combines three independent layout classes. They can share an element with an existing component. The cards in the example are themselves columns.

- A container uses the available inline size up to 60rem and centres itself with automatic inline margins. It adds no padding. A [page region](#page-region) supplies the page's inset and holds the container between its content lines.
- A stack uses one Grid track sized with minmax(0, 1fr). It places items in document order and keeps them at the start if extra height is available.
- A cluster uses [wrapping Flexbox](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/flex-wrap) with centred cross-axis alignment. A direct input with the input class starts at 14rem and grows or shrinks to fit. A button uses its natural width. When the pair cannot fit together, the input fills its line and the action moves to the next. An action wider than that line wraps its label, as described under [controls](#controls).

Set --alma-gap to a single nonnegative length on the layout it should space. Stacks, clusters, columns and grids fall back to --alma-space (1.5rem). Button groups retain their 0.75rem default. Only --alma-space controls card padding and ordinary block spacing.

### Local settings

A gap belongs to the layout that sets it, and a preferred minimum to the grid or the row of columns that sets it. Every layout class sets --alma-gap to initial on itself, and a grid and a row do the same for --alma-column-min. For an unregistered property [initial activates the var() fallback](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/var), so a value inherited from a section, a wrapper or the root is dropped and the layout uses its own default. The resets have zero specificity inside Alma's layer. A style attribute or any author rule on the layout itself still wins, including zero and relative lengths. The [scope study](plans/scope.md) has the comparison that led here.

- **Why.** With inheritance, restating the default 1.5rem on a grid of cards doubled the space between the buttons inside each card, from 12 to 24px. At a constant 600px slot the outer gap and minimum changed a card's height from 563 to 707px.
- **What authors give up.** A setting on the root or a section no longer configures the layouts below it. In the [guide's example](../styleguide.html#composition) a gap on the stack used to reach the row of cards and the cluster. It now spaces the stack's three items and the other two keep 1.5rem.
- **Sharing on purpose.** A nested layout follows its parent by setting --alma-gap to inherit. With no gap set on the parent it keeps its own default. For layouts further apart, set the property on each with one selector, or give each the same custom property of the author's own.
- **What still travels.** Colour and typography. --alma-space, so a section that sets it to 2rem still gets 32px card padding and 32px default gaps. The private computed gap and minimum of a row, which its columns need.
- **Columns.** A row reads --alma-column-min with its own default of 12rem, and resets it as the grid does. A minimum set on a row does not reach a row or a grid inside it.

[Margins can add to a Grid or Flexbox gap](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/gap). Stacks, clusters, columns, grids and button groups clear block margins on their direct children. A heading inside a card keeps its usual margin unless that card is itself a layout. Author margins still win through the cascade. The [composition checks](../tests/composition.spec.cjs) measure visible edges, including zero gaps, rather than relying on computed gap alone.

## Controls

A button and a single-line input take a minimum block size of 2.5em in place of a fixed height. One 1.5em line, the padding and the borders already add up to 2.5em, so the ordinary sizes still measure 30, 40, 50 and 60px at a 16px root and match Bulma within 1px. The minimum keeps that height when a tighter line height would lose it. The [control study](plans/controls.md) compares natural sizing, a minimum and a fixed height.

- **A label that wraps.** A button has a maximum inline size of 100%, normal white space and overflow-wrap set to anywhere. A cluster or a button group still moves a whole button to the next line first, because [Flexbox collects its lines](https://www.w3.org/TR/css-flexbox-1/#algo-line-break) from each item's natural width. Only a button wider than its own line wraps its label, and then it grows. In the [guide's 13rem group](../styleguide.html#buttons) the label takes two lines in a 64px button, and a 37-letter word with nowhere to break stays inside.
- **White space is set, not inherited.** A submit input keeps the browser's own white-space value of pre. With the button class alone its value stayed on one line and was cut at the button's edge. With normal it wraps to the same 64px in all three engines.
- **Wrapped lines are centred.** A native button centres its text and a link does not. Before text-align was set, the second line of a wrapped link sat 49px left of centre. Bulma sets the same declaration.
- **Logical sizes.** The minimum, the field's inline size, the caps on a button and a card and the padding of both controls are logical. In vertical writing a field runs the length of its line and stays 40px thick. With the physical padding shorthand both controls measured 48px thick there, and the [accessibility study](plans/access.md) saw Firefox run a field with a physical width 65px past a short item.
- **Print.** Inside the print media query a card, a button and a field avoid a break inside. In Chromium's PDF output a four-line card set across the edge of a sheet was split at seven of nine positions before the rule and at none after. A wrapped button was whole at all nine even before it. Firefox and Safari print output is untested. The [check](../tests/controls.spec.cjs) reads the declaration under print emulation in all three engines.

**A button keeps its width beside flexible neighbours.** The value anywhere also lowers a button's smallest width to about one letter. In an author's 260px flex row that does not wrap, beside a paragraph, a button labelled Save draft was squeezed to 67px and broke its label inside a word, over four lines. A button therefore sets flex-shrink to 0. It keeps its natural 108px there and the paragraph gives way, as it did when the label could not wrap. A button wider than the whole row is still held by its maximum inline size and wraps. The owner chose this on 21 December 2026 from three measured remedies.

- **What it gives up.** Several buttons in a flex row that does not wrap overflow it, 347px in 260px for three, where without the declaration they wrapped at their words. A button group wraps, so use one.
- **What it leaves open.** A table still squeezes a button. In a 220px table beside a long cell the same button took four lines at 54 to 64px wide, and an automatic track in an author's grid can do the same. Until that is decided an author sets white-space to nowrap on such a button. Decide with the table.
- **Not adopted.** A minimum inline size of fit-content gave the same results in every case measured. Leaving out anywhere, so a button inherits the body's break-word, keeps whole words in the row and the table, and then an unbroken label outside a layout leaves its button: 257px of text in a 200px button.

## Columns

A [row of columns](../styleguide.html#columns) is one wrapping flex line. Its columns are its direct children, as in the grid, the stack and the cluster. Bulma's column class is accepted and carries no rule of its own, so a missing class cannot break a row. The [dashboard study](plans/dashboard.md) and the [everyday rows](plans/rows.md) compare this row with a Grid row that stays together, and the [handoff report](plans/handoff.md) has the measurements behind the values.

- **Unsized columns.** Each starts at the row's minimum and grows with a factor of 9999, so the unsized columns on a line share its spare width equally. An inline minimum of zero lets long text wrap inside its share.
- **Wrapping.** [Flexbox collects its lines](https://www.w3.org/TR/css-flexbox-1/#algo-line-break) from each column's starting width. One that does not fit moves to the next line on its own, and each line distributes its own space. With a 16px root and the default gap, three unsized columns share a line from 624px. At 623px two share the first line and the third fills the second. Below 408px they stack. There is no breakpoint and no container query, so a row no longer needs containment.
- **The minimum.** 12rem, read from --alma-column-min on the row. It is a [local setting](#local-settings), as on the grid, and each layout has its own default. The starting width is the smaller of the minimum and 100%, so a column in a row narrower than the minimum takes the row and no more. On the dashboard 11rem was the least that never broke a word. 12rem leaves a padded card 9rem for its words. The grid's 14rem failed the comparison with Bulma, where a half beside two neighbours sits on one line at 900px.
- **Sized columns.** The five names are Bulma's: is-one-quarter, is-one-third, is-half, is-two-thirds and is-three-quarters. Each sets the internal --_share and one rule turns it into a starting width of (row + gap) × share − gap. That is the width Bulma gives the content of such a column, so a third beside two thirds, or four quarters, fill a row exactly. A sized column grows with a factor of 1 against its neighbours' 9999. Beside an unsized column it stayed within 0.2px of its share in rows up to 2000px wide. Fifths and twelfths are left out.
- **Alone, a sized column fills its line.** With nothing unsized on its line a sized column grows. A lone half is as wide as the row, and two quarters become two halves. The prototype kept a lone half at half. The owner confirmed the change at the handoff.
- **Never narrower than the minimum.** A sized column starts at the larger of its share and the minimum. In a 600px row a quarter measures 192px where its share would be 132px.
- **Asking for more than a row.** Two halves fill a line and a third column fills the next. Two columns of two thirds take a line each. A Grid row in the dashboard study ran past its edge in both cases, by 56 and 392px.
- **Shares that add up exactly.** Rounding does not tip the last column onto a new line. Across 1,892 row widths from 700 to 1400px in steps of 0.37px and five gaps, thirds and halves that add up to a row never wrapped in any engine. Rows with a quarter wrapped only below 840px, where the quarter is held to the minimum.
- **A starting width.** The row has an inline size of 100%. Beside a 120px sidebar in an author's 900px flex row it measures 780px. Left to its content there, the candidate measured 294px and stacked.
- **Source order.** Columns keep the order of the source on screen and for the keyboard, in both text directions, however unevenly the row has wrapped.

Use --alma-gap on the row to set a gap such as 1rem or 1lh independently of padding. The row copies its gap and its minimum into the private --_alma-column-gap and --_alma-column-min properties, which the columns' starting widths read. Their [@property registrations](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@property) use an inherited length so the row resolves each once. A column with a different font size or line height inherits the computed length, so an em or lh value means the row's text. Both public properties remain untyped so each layout resolves relative lengths in its own context. Changing column-gap alone bypasses the share calculation. See the [unit experiments](plans/layout.md#choosing-units).

What the row gives up, and what an author does instead.

- **Lines do not share tracks.** A column on the second line is not aligned with one on the first. Use the grid when they should line up. The is-multiline modifier and its four shared tracks are retired, and the [multiline study](plans/multiline.md) explains when to start a new row, group items or reserve a place instead.
- **Lines can be uneven.** A row leaves one column alone on its last line at full width where the prototype stacked them all. A half beside two neighbours needs 840px, and so does a quarter beside three quarters. At a 1280px window the guide's previews are 831px wide, so its examples use rows that fit in 624px and show the half in a row that wraps on purpose.
- **A row that must stay on one line.** Set flex-wrap to nowrap on the row in the author's own stylesheet. Seven columns in a 320px row stayed on one line with nothing outside it. They are then narrower than the minimum.
- **A box sized by its content.** In a dialog, a popover or a float the row takes its width from what it holds, where the prototype's contained row measured 0px. Three short cards in a float measured 294px, less than two minimums, and stacked. Give such a box a width when its row should open.
- **No column sized by its content.** Bulma's is-narrow has no equivalent. A cluster already holds items at their natural width.

## Auto-fitting grid

Use the [grid class](../styleguide.html#grid) for a collection whose column count depends on the space each item needs. Put items directly inside the grid. Use columns for a deliberate split such as a half beside two equal neighbours.

The preferred minimum is 14rem so it scales with the root text size. Set --alma-column-min to a positive length on the grid to suit the content. It is a [local setting](#local-settings), so a value on an ancestor does not reach the grid. The [minmax()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/minmax) minimum is capped at 100% so even a narrow sidebar gets one full-width track. A maximum of 1fr distributes spare space evenly.

With a 16px root and the default 1.5rem gap, two 224px tracks fit at 472px, three at 720px and four at 968px. These widths follow from the minimum and gap. The grid needs no breakpoint. In [repeat()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/repeat), auto-fit collapses tracks that are empty across the entire grid. Two cards can therefore fill a wide row. With five cards in three columns, the last two stay aligned with the first two above them. The [grid checks](../tests/grid.spec.cjs) exercise both cases, live resizing and nested content.

## Choosing CSS units

Choose a unit by deciding what should cause the measurement to change. Alma currently uses rem for the shared type and spacing scales, em for control proportions and heading margins, fr for distributing a grid's free space and percentages for a column's share of its row. Keep fine borders, shadows and focus outlines independent of text size.

When revisiting a component, check [MDN’s guide to numeric data types](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Values_and_units/Numeric_data_types) and the [length reference](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length) for alternatives. For example, try lh for spacing tied to a line of text, cap for an icon aligned with capitals and ch for a field sized around digits. Check the effect of changing the root font, local font, line height and available space independently. For font metrics, compare Allo with the fallback font.

- **Pixels that stay.** The stylesheet keeps a small set of absolute lengths on purpose. The 3px focus outline and its 3px offset give a constant edge and separation. A control's 1px border has three matching subtractions in its padding, which keep the em-based insets, so change the four together. The fine shadows of a field, a button and a card's edge stay fine as text grows, and the larger card shadow already scales in em.
- **No viewport queries.** Flexbox wraps controls and columns, and Grid fits collections and page lines, so no rule asks how wide the window is. The stylesheet's queries are about the environment: two feature queries for colour, forced colours and print. Colour schemes come through color-scheme and light-dark(), and there is no motion to suppress.
- **Lengths in a media query.** [Media query units](https://www.w3.org/TR/mediaqueries-4/#units) use initial values, so an em there follows the reader's font preference and ignores the page's own root rule. Changing the root size in CSS cannot test a font preference. The [guide's chrome](#the-guides-own-chrome) relies on this.

## Browser support

Review the relevant MDN feature pages when starting a new exploration and before a release. Check the specific syntax and compatibility data, then verify the behaviour in the styleguide. Record findings that affect a decision alongside the example or implementation notes.

The [specification](specifications.md) targets Baseline newly available features, with fallbacks for core functionality. That gives two rules.

- **Whatever can be made to work with Baseline widely available features is core, and has to work with them.** The test is feasibility, not importance. A newer feature may improve something core as an enhancement. It then needs a fallback that keeps the page usable and readable, as the colour paths without contrast-color() are.
- **Whatever cannot be made to work that way is not core.** It is supported where the features it needs are newly available and gets no fallback below that. A modal that opens without script is the owner's example. The styleguide makes the distinction clear: an element outside the core says so in its chapter and names the feature it needs.

Layout is core, because Grid and Flexbox can always produce a working layout. So a layout cannot rely on a newer feature, however fundamental that feature could become. The sibling functions are the owner's example. [sibling-count()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/sibling-count) and sibling-index() could shape how a row or a gallery divides its space, and until they are widely available Alma may use them only to enhance a layout that already works without them.

Which side an element falls on is judged at each release, since features become widely available over time. Nothing in Alma today is outside the core. Nothing uses a feature that is not yet newly available, unless the page works fully without it. Derive two sets of minimum Chromium, Firefox and Safari versions at each release, one for core functionality and one for everything, and record them alongside the browser tests rather than fixing them in advance.

Run npm run compatibility after changing alma.css and before a release. The [Stylelint configuration](../stylelint.config.mjs) uses [stylelint-plugin-use-baseline](https://github.com/ryo-manba/stylelint-plugin-use-baseline) at the widely available level. The command checks only the distributed stylesheet. The rule reports warnings so an intentional use of a newer feature can stay while it is reviewed.

For each warning, check the exact syntax on MDN and decide which rule applies. Ask first whether the same result can be had with widely available features. If it can, the feature is an enhancement: test the fallback with the feature disabled and document it here. If it cannot, the element is outside the core: confirm the feature is newly available, record the dependency here and mark the element in the styleguide. Review any guard flagged as redundant against the release browser targets before removing it. A clean report covers only the syntax recognised by the pinned plugin. Recheck the plugin’s data when preparing a release.

The first audit with stylelint-plugin-use-baseline 1.5.0 on 17 December 2026 produced two warnings. The row's minimum added a third on 21 December 2026, a second property registration. Keep all three visible for release review.

- The plugin flags @property twice. Treat the typed column gap and the typed column minimum as enhancements. The [column checks](../tests/layout.spec.cjs) remove both registrations and verify that the default 1.5rem gap still gives the correct split and that the default 12rem minimum still decides when a column wraps. Custom em and lh values can resolve differently on a column with its own typography in those browsers.
- The plugin calls the inner button colour guard unnecessary. In an isolated check it gave that verdict for both ordinary color() and [relative color()](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Colors/Using_relative_colors). Keep the guard until the release targets support the complete expression with relative channels and round(). The [colour checks](../tests/colour.spec.cjs) exercise the black and white fallback with this guard removed from the test stylesheet.

States use color-mix() and light-dark(). Separate @supports checks guard contrast-color() and relative colours with round(). Running current browser builds exercises all three CSS paths but does not establish a minimum supported browser version.

## Custom property names

The [styleguide reference](../styleguide.html#properties) lists the public --alma- properties. Internal properties start with --_. Each component resets --_variant to its surface colour, then a modifier such as is-primary supplies a variant. A local or inherited --alma-color wins over the variant. Setting --alma-color directly in modifiers would mask the value inherited from a section.

The optional --alma-color-text takes precedence over automatic text selection. Both local properties are deliberately unset by default. A card resets both on its direct children, so its colour stops at the card. Keep the token list in the guide in sync with the stylesheet.

## Text colour on custom backgrounds

The button palette covers Primary, Info, Success, Warning and Danger. Primary uses azure blue, oklch(68% 0.17 248), and renders as #259DFB with #011021 text at rest in sRGB. Info uses a lighter cyan. Ordinary hyperlinks use --alma-focus independently of the button palette.

A button or input mixes its local colour with 6% black on hover and 12% while active in the light scheme. The dark scheme mixes toward white instead. The mix uses OKLab. This direction avoids making already dark surfaces disappear against a dark page. A global rule requiring every interaction to darken would reject the intended dark scheme.

- Button labels take a tint from their actual background in each state. Where contrast allows, the tint is 25% of the background mixed with 75% black in OKLab. This is equivalent to multiplying each linear sRGB channel by 0.25 cubed, or 1/64.
- To keep custom colours readable, the relative colour expression uses the background’s relative luminance Y. Below 0.179 the label is white. From 0.179 through 0.182 it is black. Above 0.182 the multiplier rises from zero to 1/64 at Y = 0.1898125. Applying the full tint immediately at the black-to-white crossover would drop below 4.5:1.
- Where relative colour calculations are unavailable, contrast-color() chooses black or white. Inputs and cards use that choice directly.
- Without contrast-color(), the fallback mixes 20% white into the background in linear sRGB. The resulting luminance is at least 0.20, enough for the full button tint and plain black input and card text. This lightens surfaces even in dark mode. These calculations assume opaque sRGB colours. Translucent backgrounds, compositing over images and wide-gamut inputs remain outside the evidence.
- Authors overriding the text colour own the contrast of that pairing. The first example with forced white text on purple fell to 3.54:1 in the fallback. The guide now uses dark purple on lavender, which passes both paths.

### Inside a card

A card paints its own background, so the page's colours cannot be trusted on it. On the guide's lavender card in the dark scheme a link and its focus indicator measured 1.31:1 while the card's text measured 15.81:1. The [accessibility study](plans/access.md) has the comparison of remedies.

- **Links and indicators.** A card with a colour of its own sets the internal --_accent to its text colour. Links, focus outlines and a focused field's border read var(--_accent, var(--alma-focus)). A card on the default surface leaves --_accent unset and keeps the page's link colour. The test for a colour of its own is a color-mix() that names --alma-color. With no colour set the declaration is invalid, and an unregistered custom property then computes to nothing instead of inheriting, so a default card nested in a coloured one also keeps the page's colour.
- **Without contrast-color().** That path lightens every card, a default one included, so every card lends its text colour. There a default card's link went from 2.27:1 to 5.31:1 in the dark scheme. The plain rule sits outside the feature query and the selective one inside it.
- **Controls.** The card's direct children reset --alma-color and --alma-color-text to initial. Buttons and fields inside return to their own colours. Before this a primary button in a coloured card had the card's fill and a transparent border. It now measures 2.17:1 against lavender and 4.1:1 against navy. A section that paints nothing still passes its colour on, and an author who wants a card's controls to match it sets the colour on them.
- **What it costs.** On a coloured card only the underline tells a link from the text around it. In the dark scheme a pale card holds the page's dark controls, which are legible and heavy.

### Field boundary

A field on a white page is white, so its border is all that marks it. The border token measured 1.93:1 there, and a fixed colour cannot follow a coloured surface. A field now takes 58% of its own text colour, as the hover rule already took 36%. A plain button keeps the token, because its label identifies it.

- 58% measures 5.33:1 against the field's fill on white and 6.15:1 in the dark scheme. It is the first amount at which a default field reaches 3:1 on every colour path: 3.06:1 inside a default card in the dark scheme without contrast-color(). Bulma 1.0.4 draws 1.41:1, so this line is deliberately firmer. The [handoff report](plans/handoff.md#fifth-finding--58-is-the-first-amount-that-marks-a-default-field-on-every-path) compares the amounts.
- A field with a colour of its own can still fall short where its text has little contrast to spare. 36 of 320 sample colours stayed under 3:1.
- Hover has to stay firmer than rest, so a field's hover takes 78%, which the owner confirmed on 21 December 2026. A focused field's border takes the accent described above.
- Hovering a focused field replaces its accent border with the hover border, as it did before. The outline still shows the focus.

### Forced colours

Forced colours remove shadows, and a card's edge is a shadow. Inside the forced-colors media query a card draws a 1px outline in CanvasText, set 1px inwards so its size does not change. Buttons and fields keep their borders there, and a primary button's transparent border becomes visible, which is why it stays.

The [contrast checks](../tests/colour.spec.cjs) cover the palette and 232 custom samples per state and scheme. A second sweep uses the same samples as a card's colour and reads the link, the indicator, the field's border and the controls inside, on all three paths. They include the failed clamp() example, five greys around the black-to-white decision and a red close to the full tint threshold. For the sweep, a test-only copy of the CSS substitutes classes for the two pointer pseudo-classes. Browser canvas pixels provide sRGB channels for the ratio calculation. Separate pointer tests use the linked stylesheet unchanged. This is a sample, not proof for every colour.

## Accessibility review

The review tested the agreed patterns and the prototype for accessibility and robustness before anything was implemented. The patterns held in right-to-left text, with a real browser font preference, under a model of zoom, with text spacing overrides and in forced colours. The failures were in the prototype's colours and in what it did with ordinary HTML, and each remedy is described in its own section: [inside a card](#inside-a-card), the [field boundary](#field-boundary), [forced colours](#forced-colours), [ordinary elements](#ordinary-elements-in-a-narrow-container), [long words](#long-words), the logical sizes and print rule under [controls](#controls) and the [guide's own chrome](#the-guides-own-chrome). The [accessibility study](plans/access.md) holds the measurements.

The owner accepted these risks on 20 December 2026. Each is a known limit, not an oversight.

- **A page with no page region** starts at the edge of the window and loses one side of a focus indicator there.
- **A table or an author's own flex row** can still be pushed wide by one long word. The guide shows a scrolling region for a table.
- **A focus indicator on a background Alma cannot see** stays with the author. Setting color-scheme on a dark band took a link there from 2.49:1 to 9.2:1. The guide does not show this yet.
- **Any clipping ancestor** cuts a 6px indicator. The guide's navigation was the example and now leaves room for it.
- **A field's boundary on a mid-tone surface** can stay under 3:1 where the field has a colour of its own.
- **A plain button's border** stays under 3:1 on white. Its label identifies it.
- **On a coloured card only the underline** tells a link from the text around it. An author who removes underlines removes that cue.
- **Print.** A page that sets the dark scheme itself printed text at 2.85:1 in Chromium, and role colours are lost without printed backgrounds.
- **Vertical writing.** A figure sized by the page's inline size grows very large.

What the evidence does not establish.

- No screen reader was run.
- Forced colours were emulated in Chromium and Firefox, with no Windows contrast theme. WebKit does not paint them under emulation.
- Zoom was modelled as a narrower viewport at a higher pixel ratio. Text-only zoom and Safari's text settings were not tested.
- A real font preference was set in Firefox and Chromium only.
- Print was checked in Chromium's PDF output only.
- The contrast sweeps are samples of opaque sRGB colours, not proof for every colour.

Alma has no pressed or current state of its own yet. Decide one before the first component that needs it. An outline or a border survives forced colours and a shadow does not.

## Allo font delivery

The core stylesheet names Allo at the head of the sans-serif stack and loads no font files. A separate optional stylesheet contains the @font-face rules and ships with Allo’s WOFF2 files, copyright notices and SIL Open Font License.

- Choose between the full variable font, the smaller Friendly build with roundness fixed at 50, and a subset. Measure each download separately from the CSS size budget.
- Map Allo’s drawn obliques to font-style: italic so browsers do not synthesise a slant, and check this in all three engines.
- Set font-display so text stays readable while the font loads, and tune the fallback stack so the swap shifts the layout as little as possible.

## Cross-browser normalisation

The reset includes the box model, body margin and form typography from [modern-normalize](https://github.com/sindresorhus/modern-normalize), with its MIT notice and an [upstream record](../UPSTREAMS.yaml). Alma supplies the font stack and line height. The typography rule covers button, input, optgroup, select and textarea, as upstream does. With only buttons and inputs covered, a select stayed at 13.3px in Chromium and Firefox and 11px in WebKit while the page's text was 32px.

All three engines gave the unclassed text input a 16px font and 24px line height on the test machine. Native padding was 1px by 2px in Chromium and Firefox and 4px by 8px in WebKit. Their borders also differed. Browsers keep their own line height on a select, so only its font family and size follow the page. Test the properties Alma sets on plain elements. Reserve strict control geometry for the input and button classes. Revisit individual normalisation rules when the guide covers more native controls.

### Ordinary elements in a narrow container

Two rules in the reset are Alma's own. Images and video take a maximum inline size of 100% and an automatic block size, so an image keeps the proportions of its width and height attributes as it shrinks. Inputs, selects and textareas take the same maximum. Both use :where(), so any author rule replaces them.

- Before these rules a 640px image scrolled a 320px page by 320px in all three engines. With a 200% root a plain text field ran 23 to 124px past the same page.
- With a 32px font preference the [guide's plain field](../styleguide.html#html) left its preview by 130px in Firefox and 22px in Chromium at a 1031px viewport. It now fits at every measured width in both.
- The cap follows the container. A field in an author's flex row can still be held wide by its neighbours unless the row lets it shrink.

### Long words

The body sets overflow-wrap to break-word, which every element inherits. A word breaks only when it cannot fit on a line by itself. At 320px an unbroken key used to run 127px past the viewport in a paragraph and 167px in a list. The [accessibility study](plans/access.md#fourth-finding--a-long-word-needs-a-rule-on-all-text) compares the alternatives.

- The value [anywhere also lowers an element's smallest width](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow-wrap). Applied to all text it stopped every overflow and split ordinary words in a table whose columns had shrunk to between 33 and 52px.
- With break-word a table or an author's own flex row can still be pushed wide by one long word. Put a wide table in a labelled region that scrolls and can take keyboard focus, as the [guide's example](../styleguide.html#html) does. That example sets overflow in a style attribute because Alma has no class for it yet.
- Headings, cards and the direct children of layouts keep anywhere. There it also lets a layout item shrink below its longest word.

## Element coverage

The [specification](specifications.md#first-version) asks for element coverage close to Bulma's. For now that means [Bulma's elements](https://github.com/jgthms/bulma/tree/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements) at the commit in the [upstream record](../UPSTREAMS.yaml). Its other form controls, components and layouts are outside this scope, except where the specification asks for them by another route, as it does for [interactions without JavaScript](#interactions-without-javascript). Close does not mean identical. An element counts as covered when Alma offers the same thing under Bulma's class name, or styles the plain HTML that the class exists to style in Bulma.

- **Covered by a class.** button.
- **Covered on plain HTML.** Bulma resets every element and restores typography through title, block and content. Alma styles headings, paragraph spacing, links and code without a class, so it needs none of the three. Lists, quotations and figures have no rule yet. The text group, prose, sets a reading measure and brings paragraphs closer. It is not Bulma's content.
- **Partly covered.** image. The reset keeps an image inside its container. Bulma's fixed sizes and ratios have no equivalent.
- **Missing.** box, delete, icon, loader, notification, progress, table and tag. A table brings Bulma's table-container with it, for the [scrolling region](#long-words) the guide writes by hand today.

Each missing element goes through the styleguide first, like any other change. Leaving one out is a decision to record here with its reason. The [review plan](plans/css-review.md#open-decisions) tracks which are scheduled.

### Interactions without JavaScript

The [specification](specifications.md#interactions-without-javascript) asks separately for interface elements whose interaction needs no script, and names accordions, modals, close buttons, popovers, carousels and masonries. The list is open. This scope stands beside Bulma's elements and reaches into Bulma's components.

- **Accordion.** The details element, with the name attribute for a group where one item is open at a time. Bulma has no equivalent, so the name is Alma's to choose.
- **Modal.** The [dialog element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog) and its backdrop, opened by a button through the [Invoker Commands API](https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API). Bulma's modal needs a script to add is-active, so only the class name carries over.
- **Close button.** Bulma's delete, which is also one of the missing elements above. One piece of work serves both scopes.
- **Popover.** The [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API), opened by popovertarget. Bulma's dropdown is the nearest component.
- **Carousel and masonry.** Bulma has neither. Nothing has been tried for either.

The [support policy](#browser-support) sorts each one by whether widely available features can make it work. An accordion can, since the details element is enough, so it is core and the name attribute only enhances it. A modal that opens without script cannot, since it depends on the command button, so it is outside the core and the styleguide says so. Sort the popover, the carousel and the masonry layout the same way when each is built, against the support data of that day.

Nothing here is built. No rule in the stylesheet styles a dialog, a popover or a details element yet, and the guide has no example of one. The remaining questions are in the [review plan](plans/css-review.md#open-decisions).

## Styleguide tooling

[styleguide.html](../styleguide.html) and [alma.css](../alma.css) form the portable prototype. Open the HTML directly or copy both files together. There are no other required assets. The examples are ordinary HTML inside preview containers. The guide’s inline script displays their markup, handles copying, tracks navigation and changes the scheme, example colour, layout gap or column minimum. The width slider resizes only the grid preview frame so its pixel measurement stays out of the copied HTML. The stylesheet and examples render with scripting disabled.

A browser test holds the preview content widths fixed, disables the guide’s inline styles and checks that typography, colours, box model and display stay the same inside each example. A layout needed by an example belongs in the copied markup. For example, the buttons class supplies Flexbox wrapping and gaps.

### The guide's own chrome

The guide's bar, navigation, notes and source listings are styled by the page's own style element, outside Alma's layers. These rules keep that chrome as accessible as the examples it frames, and have it follow what it teaches. The [chrome checks](../tests/chrome.spec.cjs) cover each.

- **Text in rem, layout changes in em.** Every font size is in rem, and so are the three lengths that must grow with the text: the height of the bar, the width of the sidebar and the scroll offsets. The three media queries are in em, at 64.375, 50 and 33.75em, which are the former 1030, 800 and 540px. [Media queries in em use the browser's font size](https://www.w3.org/TR/mediaqueries-4/#units) and ignore the page's own root rule, so a reader with a 32px preference gets the 800px layout up to 1600px, as full-page zoom would give. Borders, icons, radii and paddings stay in pixels. At the default size the wide layout is the same picture as before, pixel for pixel in all three engines. The narrow layout keeps every box where it was and differs only at the two ends of the navigation strip.
- **Two sizes stop growing where room runs out.** In the narrow layout the brand is capped at 8.5vw and the title at 12vw. At a 320px window with a 200% root the brand would otherwise meet the scheme control, and the title would run under the illustration beside it.
- **Icons beside text grow with it.** The brand's mark is sized in em and the icons in the navigation and the source link in rem. The scheme buttons and the copy buttons hold no text and keep their 32px.
- **Room for the indicator.** The navigation scrolls, so its box clips. It takes 6px of inline padding and the same negative margin, which leaves its links where they were and gives the 6px a focus indicator needs. As a strip, Chromium and WebKit leave a link that is already partly visible where it is when it takes focus. A focusin listener calls scrollIntoView with the nearest alignment, and a scroll padding of 8px keeps the link clear of the edge at whole-pixel scroll positions. Firefox also stops on the scrolling navigation itself before its first link.
- **A pressed state without colour.** The scheme control marks its pressed button with a fill and a shadow. Forced colours remove both, so inside that media query the pressed button takes a 2px border in ButtonText. Alma still has no pressed or current state of its own, which stays open in the [review plan](plans/css-review.md#open-decisions).

- **Running text at Alma's measure.** Each note and each property description has the prose class, so the [text group](#text-group) gives it 32em of its own text, 480px at the guide's 15px. The guide's own limit of 72ch is gone. With it the notes averaged 86 to 96 characters on full lines and reached 102, and the descriptions averaged up to 121 and reached 127 at a 1700px window. They now average 59 to 66 and reach 74 at most. WebKit breaks its lines earlier under text-wrap set to pretty, which is the 59. Where the window is wider than the measure the page is 4 to 5% taller, 14469px for 13775px at a 1440px window and 16868px for 16192px at 800px. At 390px the window is already narrower than the measure and nothing moves. This is the first of Alma's classes the chrome uses. The [specification](specifications.md#styleguide) asks its layout to use Alma's components where it can, and the page region and the stack are not used yet.

The marker for the current chapter reads its threshold in rem, 155px at the default size, so it keeps pace with the scroll offsets.

### Iterating in the browser

Start a framework change by writing the example HTML in styleguide.html. Open the complete guide in Playwright and inspect it with the current alma.css. Any of Chromium, Firefox or WebKit can be the working browser. Keep that page open while refining the CSS. Playwright is a development tool and adds no dependency to the shipped files.

Keep the full source text in the Playwright process, starting from the file on disk. Pass each revision to the same page. This example replaces only the Alma link on the first call and reuses its position on subsequent calls.

```js
async function previewCSS(page, source) {
  await page.evaluate(css => {
    let style = document.querySelector('style[data-alma-preview]')
    if (!style) {
      const link = document.querySelector('link[rel="stylesheet"][href="alma.css"]')
      if (!link) throw new Error('Cannot locate the Alma stylesheet')
      style = document.createElement('style')
      style.dataset.almaPreview = ''
      link.replaceWith(style)
    }
    style.textContent = css
  }, source)
}
```

Editing the original source preserves comments, layer declarations and rule order. An extra unlayered rule could win in the preview and lose once placed in Alma’s component layer. Inspect the rendered examples, computed styles and dimensions as needed. Exercise relevant interaction states, both schemes and affected layouts. The current guide and stylesheet share a directory, so relative URLs resolve from the same location.

Save the exact source string that produced the chosen result. Reload the guide from disk with no injection, restore the same viewport, scheme and interaction state, and compare with the preview. Then check the saved files in the other two engines. In this repository, npm test exercises all three. Rerun the affected checks after any fixes. The author reviews the complete saved guide before a consumer project uses the change on the page that prompted it.

## Visual comparison

[The comparison page](../comparison.html) is for Alma developers. Run npm run compare to rebuild its snapshot from the current stylesheet and styleguide. The [setup](../tests/comparison-setup.cjs) verifies and caches Bulma 1.0.4, Allo Friendly and their licences in dist. A clean checkout needs the first run. The portable styleguide has no dependency on this page or its data.

Two isolated frames render the same examples with the same font. The examples omit the local card and column overrides to show each framework’s defaults. The width control can render 390px or 900px viewports, scaled down to fit. The button state control replays each framework’s hover and active selectors in place. Button transitions are disabled so that the displayed sRGB values and ratios refer to the final state. The geometry test still uses the original stylesheets.

Tinted darks displays Alma’s source colours. Black or white previews the former label treatment, and the primary checkbox temporarily substitutes Bulma’s turquoise. These controls affect only the comparison page.

## Agent skill

The [specification](specifications.md#building-your-own-alma-with-an-agent) calls for an agent skill in the open Agent Skills format. It lives at skill/alma/SKILL.md.

- The skill contains only instructions. It explains how to get the stylesheet and styleguide of a pinned Alma version and copy them into the author’s project. Alma’s source stays at the repository root as the one editable copy, and nothing is copied into the skill at release time.
- The project records the Alma version it was copied from in alma/VERSION. To bring in a later release, the agent can fetch both that version and the new one, apply the differences to the author’s Alma and show the result in the styleguide for review. Whether Alma promises this kind of update is still open.
- The download location depends on where Alma is published, which is still open. Until then, the skill leaves that step as a placeholder and asks the author for the files.
- In this repository, the skill stays outside .agents/skills, so agents developing Alma never load it as their own instructions. The README tells them that skill/ is source shipped to Alma’s users.
- SKILL.md starts with a role check. If the working directory is the Alma repository itself, the agent stops following the skill and works from the README instead.
- Test the skill by installing it in a separate project outside this repository, where none of Alma’s development context applies.

## Local testing and continuous integration

Playwright Test runs the [browser suite](../tests) against the file on disk. The first run used Chromium 160.0.8195.19, Firefox 162.0 and WebKit 27.2 on macOS. The [lockfile](../package-lock.json) pins the Playwright build available with those browsers. Use the same version locally or through the managed CLI. The framework has no runtime dependency on the runner.

- Run npm test on each change. Keep checks for overrides, colour scope, text contrast in all three paths, keyboard operation, control sizing and wrapping labels, plain elements and long words in a narrow container, column widths and alignment, source portability and guide isolation. Check that equal columns fill the row. Equality alone would pass a row of five tiny tracks with most of the container empty.
- Run npm run compare for release work and geometry changes. The [comparison test](../tests/geometry.spec.cjs) uses the same pinned Bulma 1.0.4 and Allo Friendly as the visual comparison. It reuses the guide’s button, input and two rows of cards. Compare visible card edges, spacing and control dimensions within 1px. Bulma uses padded column wrappers and negative margins where Alma uses Grid gaps. Requiring identical wrapper padding would reject the same visible result. All three engines passed this comparison.
- Review the full guide for visual quality. Check minimum browser versions, stylesheet size and optional font delivery before release. Validate the agent skill separately in a consumer project. These are separate from routine component checks.

Continuous integration can run these same scripts when a provider is chosen.

On 21 December 2026 the suite had 165 checks across the three engines. 163 passed and 2 were skipped in WebKit, which has no font size setting to drive and does not paint forced colours under emulation. The Baseline check reported the three warnings described under [browser support](#browser-support).

### Finishing a change

Every change to the framework ends with the guide, these notes, the expectations and the checks agreeing.

1. Add the smallest example that shows the change to the complete [styleguide](../styleguide.html).
2. Write or extend the checks and see them fail on the current stylesheet in all three engines.
3. Change the stylesheet, then run npm test and npm run compatibility. Run npm run compare when geometry or the compared examples change.
4. Run the [studies](#studies) as well. Pin any study whose measurements the change alters.
5. Record the decision here with what it costs and what was measured, and put what must hold into [tests.yaml](tests.yaml). Update the README and the agent skill where an author or an agent would otherwise write the old pattern.

A value or a declaration that goes beyond what was agreed is measured first and reported to the owner for confirmation.

## Studies

[references/plans](plans) holds the studies behind these notes. Each is a page that opens from disk, a report beside it and a set of exploratory checks. They are evidence and stay separate from the framework: nothing in the stylesheet, the styleguide or the established suite depends on them. The [review plan](plans/css-review.md) lists what is still open and where each closed round's record is.

Run the exploratory suite from the project root. A new study adds its checks to the testMatch list in the [configuration](plans/widths.config.cjs).

~~~sh
npm test -- --config references/plans/widths.config.cjs
~~~

On 21 December 2026 it had 261 checks, of which 254 passed and 7 were skipped where an engine could not establish the result. The two suites exercise different CSS. The established one protects the framework. The exploratory one compares isolated alternatives and deliberately reproduces failures.

- **A study is a record of its commit.** [prototype.css](plans/prototype.css) is the stylesheet at e91e726, before the review's first change. A study that measured something a later change removed loads that copy, so its findings stay reproducible. These do: the accessibility study and its side-by-side view, the control study, the card page of the scope study, and the layout, dashboard, Grid recipes, fractions, multiline, columns, subgrid, stacking and width pages.
- **The other studies stay on the live stylesheet.** They carry the rules they compare or measure something no change has touched: the page study, the everyday rows and the spacing, spans, responsive tracks, rounding, minimum and fill studies. The handoff pages load the [candidate stylesheet](plans/handoff.css), which wrote every agreed decision under its proposed names before implementation.
- **Checks on the live guide follow the guide.** The accessibility checks that open the styleguide with a font preference assert what it does now.
- **Pin a study when a change alters what it measured.** Point its page at the prototype copy and say so at the top of its report. A check that only logs can pass while both sides of its comparison have quietly become the same, which is how the scope study was found.

To run a review, read the README, the specification, these notes and the expectations, then check which findings still hold in the current checkout. A passing check describes the framework and may encode a choice worth challenging. Keep review edits inside references/plans until the owner agrees a decision. Present the strongest alternatives under the same conditions, with a counterexample to the preferred one, what would change the recommendation and the smallest decision the owner needs to make. Record only explicit agreements as decisions and leave unresolved points visible. Cite public sources only.

## Firefox startup on macOS

On 17 December 2026, Playwright CLI 0.1.26 launched Chromium and WebKit on macOS 27.2.1, but its managed Firefox 162 build exited with “Could not find profile folder.” Supplying an explicit Firefox profile directory still failed. Pointing CFFIXED_USER_HOME at a fresh temporary directory for the Firefox CLI invocation allowed Firefox to launch and run a CSS Grid check. See [Playwright issue 42768](https://github.com/microsoft/playwright/issues/42768) for a related macOS report.

The pinned build reproduced the failure. The [fixture](../tests/fixture.cjs) applies this workaround only to Firefox on macOS.

1. Create a fresh temporary directory for the test run.
2. Pass its path as CFFIXED_USER_HOME in the Firefox launch environment, preserving other inherited variables. Leave the parent process, global CLI configuration and other browsers unchanged.
3. Validate the directory and move it to Trash after Firefox exits, including when tests fail. macOS protects some subdirectories against direct removal.

Recheck the default launch after Playwright upgrades. Remove the workaround once Firefox starts and runs the checks without it on affected Macs.
