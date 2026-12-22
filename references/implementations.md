# Alma implementation notes

For open work see the [roadmap](roadmap.md). The [development guide](development.md) covers changes and checks. The [research index](../research/README.md) links to the studies behind these decisions.

## Design principles

The [CSS review of December 2026](../research/review/css-review.md) agreed nine principles with the specification's owner. The layout, control and spacing decisions in these notes each follow from one of them. Every principle names the section that applies it and the study that holds its evidence.

- **Design tokens inherit. Layout decisions stay local. Components share values when they should change together.** A collection decides how much room its cards need and how far apart they sit. Each card arranges its own contents in the space it receives. Matching numbers alone do not make two layouts change together, so an author who wants that says so, for example with a shared custom property. Applied in [local settings](#local-settings). Evidence in the [scope study](../research/layout/scope.md).
- **Design with Baseline newly available features. Keep essential behaviour usable with Baseline widely available CSS.** Start with readable content, usable controls, visible focus and a layout that reflows in document order. Newer capabilities improve that experience and are never what it rests on. Applied in [browser support](#browser-support). Evidence in the [browser policy study](../research/browser-support/baseline.md).
- **Prefer native layout algorithms over reproducing their decisions through CSS arithmetic.** Give the browser its constraints, such as a preferred track width and a gap, and let it decide how many tracks fit. Calculating a width from a design requirement is useful. Predicting Grid's answer on a child disagrees with it at fractional widths and under zoom. Applied in the [grid](#auto-fitting-grid) and the [columns](#columns). Evidence in the [rounding study](../research/layout/rounding.md).
- **Give collections a useful default density. Let each collection override it. Items must remain usable below their preferred width.** An unconfigured grid fits as many items across as its preferred track width allows. A gallery can choose smaller thumbnails and a form can reserve more. A narrow parent can still leave less room than requested, so components reflow. Applied in the [grid](#auto-fitting-grid), whose 14rem is a starting point and not a guarantee that every action fits. Evidence in the [grid minimum study](../research/layout/minimum.md).
- **Let Grid align wrapping collections. Give specific compositions responsibility for row breaks, fractions and reserved spaces.** The is-multiline modifier is retired. A grid lines items up across rows, and an explicit row start, four shared tracks for halves and quarters or a subgrid belong to the composition that needs them. Applied in the [grid](#auto-fitting-grid) and in what the [columns](#columns) give up. Evidence in the [multiline study](../research/layout/multiline.md). The [Columns chapter](#recipes-in-the-columns-chapter) teaches them as recipes of author CSS.
- **Give layout gaps, component padding and paragraph spacing independent defaults. Share a spacing token only when those distances should change together.** Grids and cards both start at 1.5rem, and changing the gap between cards leaves their padding and the rhythm of their text alone. Applied in [spacing and composition](#spacing-and-composition) and in the 1em between paragraphs of a [text group](#text-group). Evidence in the [spacing study](../research/layout/spacing.md).
- **Preserve familiar single-line proportions as minimums. Let controls grow with their content and groups reflow before individual labels wrap.** A button and a single-line field take 2.5em as a minimum. A cluster moves the action below its field first, and a label that still needs room wraps and the button grows. Applied in [controls](#controls). Evidence in the [control study](../research/controls/controls.md).
- **Give each region one inset. Let regions share their edges. Let content choose how far it extends.** The document stays fluid. A region that opts in keeps its content off the edge and inside a common limit, its children line up on shared lines, and a figure or a collection can ask for more room without leaving that structure. Applied in the [page region](#page-region) and the [text group](#text-group). Evidence in the [page study](../research/layout/page.md) and the [width](../research/layout/widths.md) and [ultrawide](../research/layout/ultrawide.md) studies.
- **Let a row of items wrap one at a time. Give each item a minimum and let a sized item keep its share.** A flex line holds items that belong on one line. Grid aligns collections, page lines and anything that shares tracks across rows. A row that must never split is its composition's own decision. Applied in [columns](#columns). Evidence in the [dashboard study](../research/layout/dashboard.md) and the [everyday rows](../research/layout/rows.md).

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

The document stays fluid and the body takes no padding. A region opts in with the page class, on the body, a main element or a band, and then keeps its content off the edge and inside one limit. The [guide's first example](../styleguide.html#html) sits in one and the [Page chapter](../styleguide.html#page) shows the rest. The [page study](../research/layout/page.md) compared four ways to build it, and the [handoff report](../research/review/handoff.md) has the measurements behind the values and the names.

- **Lines.** The region is a grid of five tracks: an inset, a flexible track, the content, a flexible track and an inset. The lines around them are named full, wide and content. Direct children sit between the content lines, so every block shares one start and one end. A child with is-wide spans the wide lines, inside the inset. A child with is-full spans the full lines and reaches both edges.
- **Inset.** The smaller of 4% and 1.5rem, read from --alma-page-inset. That is 12.8px at 320px, 15.6px at 390px and 24px from 600px. It clears the 6px a focus indicator needs. A percentage does not grow with the reader's text when room is shortest. At 320px with a 200% root it left 294px for text, where a fixed 1.5rem left 224px.
- **Limit.** 72rem, read from --alma-page-limit. Up to a 1200px window a region is the same as a fluid page. It is the width Bulma's container shows between 1216 and 1407px, and the first limit at which the grid fits a fourth 14rem track. A limit of 100% removes the limit and keeps the inset. The keyword none is not a length. It makes the whole template invalid, and the region then loses its lines and its inset.
- **A full child.** It is a grid of its own whose columns are a [subgrid](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Subgrid) of the region's. Its children return to the content lines and can ask for wide or full again. It adds no inset, so a masthead's links and a figure's caption line up with the text.
- **The container.** It stays a centred block of 60rem with no setting, for use inside other layouts. Inside a region it centres between the content lines. 60rem is 960px at a 16px root, the first of [Bulma's desktop widths](https://bulma.io/documentation/layout/container/). The review found no reason to make it the limit of a whole page, so it is no longer where a page gets its width.
- **Opt-in.** A page with no region still starts at the edge of the window and loses one side of a focus indicator there. An automatic inset on a body with no region was the alternative. It pulled a full-width band in from both edges, so the guide's first example, the README's first snippet and the agent skill each show the region instead.
- **Names.** Bulma's section pads its block too and has no lines, so the region is not called section. In Bulma is-full is a column as wide as its row. In Alma it means something only on a child of a page region.

Two declarations go beyond the [candidate](../research/review/handoff.css). Each was measured first.

- **A full child has no inline margins.** A figure brings the browser's 40px. With them a full figure stopped 40px short of each edge, and the engines disagreed about what was inside it. At 1440px Chromium and WebKit drew the picture 40px in and Firefox 24px in, and at 390px WebKit kept the caption 40px in where the others returned it to the content lines. With an inline margin of zero all three put the figure and its picture at both edges and the caption on the content lines.
- **A region can also be a stack.** A region has no rhythm of its own. Paragraphs, cards and rows of columns keep their block margins, and a grid, a cluster or a figure has none. With both classes on one element the stack's single track used to replace the region's lines, and the content was squeezed into a 55px column at the end. The region's rules now follow the stack's in the stylesheet and set the column gap to zero, on the region and on a full child. The lines hold, and the stack's gap separates the rows.

What the region costs, and what an author does instead.

- **Children are grid items.** Each fills its lines. A button or a link placed directly in a region is as wide as the content, 1152px at a 1440px window, so put it in a paragraph or a group. Margins between children no longer collapse. With Alma's one-directional block margins every block still lands in the same place.
- **A float on a direct child does nothing.** Inside a child it works as usual, so wrap floated or imported content in one element.
- **A picture reaches both edges only up to its own width.** A 1600px image as a full child of a 3440px region is 1600px wide at the start edge. How far a picture stretches and how tall it may grow stay with the author. In the page study a figure at both edges was 225px tall at 1440px and 538px at 3440px. The [recipe below](#a-picture-with-a-height-limit) shows one way to fill the width and stop growing taller.
- **No limit protects a single result.** A collection filtered down to one card still grows to its line: 1152 by 874px inside the 72rem limit at 1440px. Keeping a lone result small is the collection's choice, through a limit of its own or tracks that stay empty. The [Grid chapter's recipe](#filtered-results-that-keep-their-width) shows the second.
- **A figure or a quotation on the content lines keeps the browser's margins,** and starts 40px in from the shared edge. This is the same gap in ordinary HTML that [element coverage](#element-coverage) records.
- **The region has no block inset.** It keeps the inline edges clear. A link on the first line of a region at the very top of the window loses 3 to 5px of its 6px indicator there. For a page that starts with a link, [the recipe](#room-above-a-first-link) shows how to leave an em above it.
- **One inset per region.** A full child adds none. A second page region inside a child adds its own.

A full child with position set to sticky stayed at the top of the window in all three engines. Right-to-left text mirrors the lines. Round C accepted that a figure sized by the region's inline size grows very large in vertical writing. The page study did not cover print or content from a CMS.

### A band with its own scheme

Authors who set a background need to check text, links and focus indicators against it. The [Page chapter's recipe](../styleguide.html#page-dark-band) shows a full-width masthead on #16213a followed by a section in the page's colours. Its author CSS is listed beside its HTML, as in the [Columns recipes](#recipes-in-the-columns-chapter), and adds no public Alma class or property.

- **color-scheme set to dark on the band.** Alma's tokens are light-dark() values. A custom property inherits unresolved, so a rule that reads a token on an element inside the band resolves it in the band's scheme. In the light scheme a link and its focus indicator went from 2.49:1 to 9.2:1 against the band in all three engines.
- **color restated as var(--alma-text).** The color property inherits a colour the body has already resolved in the page's scheme. With color-scheme alone, the band's text stayed dark at 1.03:1 in the light scheme. Declared on the band, the token resolves there, at 13.4:1. The [recipe checks](../tests/recipes.spec.cjs) remove each declaration in turn to show that both are needed.
- **Colours on screen only.** The background, the scheme and the colour sit inside @media screen, so on paper the band takes the page's scheme and colour and paints nothing. The checks read this under print emulation in all three engines. In Chromium's PDF of the copied recipe with backgrounds omitted, the heading printed in #20242d on white at 15.54:1. Print output in other engines remains unverified.
- **One em of block padding on the band.** Outside the media query, the padding leaves 16px above and below the content at the default size, enough for the 6px indicator. The band itself meets the top of the page.
- **No inline padding.** The band's text sits on the region's content lines, level with the section after it, and the band reaches both edges.
- **A link on a line of its own.** The band holds a heading, whose colour is inherited, and a paragraph with only its link. The 6px indicator then covers no punctuation before the link. The link leads to a section inside the example through an id that is unique in the guide, and its timetable is labelled as a sample.
- **Forced colours.** Emulated in Chromium and Firefox, the system colours replace the band's. Text measured 21:1, and the link and its indicator at least 9.4:1. WebKit does not paint forced colours under emulation.

What it costs. Everything inside the band takes the dark scheme, so a card or a control placed there takes its dark colours whatever the page's scheme. The author still owns the contrast of the background they choose. A page that sets the dark scheme itself still prints pale text, as [recorded below](#accessibility-review).

### Room above a first link

The [Page chapter's recipe](../styleguide.html#page-first-link) puts a link to the gallery's opening hours on the first line. The owner chose to keep the region's default and show padding-block-start set to 1em on a class of the site's own. Mastheads can still meet the top of the window and adjacent regions can meet without a gap.

- **Why 1em.** It follows the region's own text size. Without the padding the 6px indicator lost 3px in Chromium, 4px in Firefox and 3.4px in WebKit at the default size, and up to 5px with a 10px root. With the padding, the outline cleared the top of the window and the rounded corners of the preview.
- **Verification.** The [recipe checks](../tests/recipes.spec.cjs) reach the link with the keyboard in the guide and on a page with only Alma, the copied HTML and CSS and no script. They cover both schemes, English, Portuguese and Arabic, 320 and 1280px windows, roots of 10, 16 and 32px and local text from 0.75 to twice the root size. The region after the example still meets it without a gap. The guide's [bottom scroll padding](#the-guides-own-chrome) also leaves room when tabbing into this example from the masthead.

### A picture with a height limit

The [Page chapter's recipe](../styleguide.html#page-panorama) puts the first example's 1600 by 400 river in a full figure with its caption on the text lines. One class of the site's own on the image sets inline-size to 100%, max-block-size to 12rem, object-fit to cover and object-position to 50% 60%. The image keeps its alt text and its width and height attributes, and the recipe adds no public Alma class or property.

- **What it adds.** The default picture keeps its proportions up to its own width. At 960px it is 240px tall, and at 3440px it is 1600 by 400px at the start edge. With a 16px root, the recipe's picture is the same below 768px, where a quarter of the width is less than 12rem. From there it stays 192px tall, and at 3440px it is 3440 by 192px. The cap follows the root, so with a 32px root it is 240px at 960px and 384px at 3440px.
- **Cropping.** Past the cap cover keeps the picture's proportions and crops its top and bottom. The focal point depends on the picture. This river's water line starts 60% of the way down at both ends and in the middle, and 50% 60% keeps it there at any width. Measured over every column in all three engines, the line stayed in the crop across 73.1% of the width at 3440px, against 52.3% centred. At 5120px it was 37.2%, against 44.6% centred, but centring lost it at the ends and the middle. Without cover, a photograph would be squashed and this drawing would keep its proportions in the middle of the box.
- **What it costs.** A tall subject can lose its top or bottom on a wide screen, and no single position suits every picture. Art direction with a picture element and a different crop stays with the author.
- **Verification.** The [recipe checks](../tests/recipes.spec.cjs) list, copy and isolate it like the other recipes, with and without scripting. On a page with only Alma and the copied HTML and CSS they cover 320, 768, 960 and 3440px at the default and a doubled root, both schemes, the region's own inset and limit, and a long Portuguese caption with an unbroken word. The caption stays on the content lines at its natural height, and the default figure on the same page keeps its own width and proportions. The checks read the water line from screenshots at 3440 and 5120px. Removing the width, the cap, cover or the position each fails them in all three engines.

### Text group

A group with the prose class takes a maximum inline size of 32em, read from --alma-measure. It is start aligned and no element gets a measure by default. An em follows the group's own text. At 16px the block is 512px in every typeface and engine measured, where 60ch moved by 19px between engines. In Allo full lines averaged 68 characters in English and 64 in Portuguese, close to the 66 the review aimed for, following the [US Web Design System](https://designsystem.digital.gov/components/typography/). [WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html) asks at AAA for a way to keep lines to 80 characters and allows other defaults. A rule on every paragraph was the alternative. It narrowed fields grouped in paragraphs and left a list item beside the text at 151 characters.

The [line length study](../research/typography/measure.md) compares 32em with 60rem and 52ch across fonts and engines.

A long word breaks through the [rule for all text](#long-words), so the group needs none of its own.

**Paragraphs.** One paragraph directly followed by another is 1em from it, in place of the 1.5rem between ordinary blocks. The owner chose this on 21 December 2026 from the [spacing study's](../research/layout/spacing.md#what-should-prose-follow) proposal, inside prose only, which is the scope Bulma's content class gives it.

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

A gap belongs to the layout that sets it, and a preferred minimum to the grid or the row of columns that sets it. Every layout class sets --alma-gap to initial on itself, and a grid and a row do the same for --alma-column-min. For an unregistered property [initial activates the var() fallback](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/var), so a value inherited from a section, a wrapper or the root is dropped and the layout uses its own default. The resets have zero specificity inside Alma's layer. A style attribute or any author rule on the layout itself still wins, including zero and relative lengths. The [scope study](../research/layout/scope.md) has the comparison that led here.

- **Why.** With inheritance, restating the default 1.5rem on a grid of cards doubled the space between the buttons inside each card, from 12 to 24px. At a constant 600px slot the outer gap and minimum changed a card's height from 563 to 707px.
- **What authors give up.** A setting on the root or a section no longer configures the layouts below it. In the [guide's example](../styleguide.html#composition) a gap on the stack used to reach the row of cards and the cluster. It now spaces the stack's three items and the other two keep 1.5rem.
- **Sharing on purpose.** A nested layout follows its parent by setting --alma-gap to inherit. With no gap set on the parent it keeps its own default. For layouts further apart, set the property on each with one selector, or give each the same custom property of the author's own.
- **What still travels.** Colour and typography. --alma-space, so a section that sets it to 2rem still gets 32px card padding and 32px default gaps. The private computed gap and minimum of a row, which its columns need.
- **Columns.** A row reads --alma-column-min with its own default of 12rem, and resets it as the grid does. A minimum set on a row does not reach a row or a grid inside it.

[Margins can add to a Grid or Flexbox gap](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/gap). Stacks, clusters, columns, grids and button groups clear block margins on their direct children. A heading inside a card keeps its usual margin unless that card is itself a layout. Author margins still win through the cascade. The [composition checks](../tests/composition.spec.cjs) measure visible edges, including zero gaps, rather than relying on computed gap alone.

## Controls

A button and a single-line input take a minimum block size of 2.5em in place of a fixed height. One 1.5em line, the padding and the borders already add up to 2.5em, so the ordinary sizes still measure 30, 40, 50 and 60px at a 16px root and match Bulma within 1px. The minimum keeps that height when a tighter line height would lose it. The [control study](../research/controls/controls.md) compares natural sizing, a minimum and a fixed height.

- **A label that wraps.** A button has a maximum inline size of 100%, normal white space and overflow-wrap set to anywhere. A cluster or a button group still moves a whole button to the next line first, because [Flexbox collects its lines](https://www.w3.org/TR/css-flexbox-1/#algo-line-break) from each item's natural width. Only a button wider than its own line wraps its label, and then it grows. In the [guide's 13rem group](../styleguide.html#buttons) the label takes two lines in a 64px button, and a 37-letter word with nowhere to break stays inside.
- **White space is set, not inherited.** A submit input keeps the browser's own white-space value of pre. With the button class alone its value stayed on one line and was cut at the button's edge. With normal it wraps to the same 64px in all three engines.
- **Wrapped lines are centred.** A native button centres its text and a link does not. Before text-align was set, the second line of a wrapped link sat 49px left of centre. Bulma sets the same declaration.
- **Logical sizes.** The minimum, the field's inline size, the caps on a button and a card and the padding of both controls are logical. In vertical writing a field runs the length of its line and stays 40px thick. With the physical padding shorthand both controls measured 48px thick there, and the [accessibility study](../research/accessibility/access.md) saw Firefox run a field with a physical width 65px past a short item.
- **Print.** Inside the print media query a card, a button and a field avoid a break inside. In Chromium's PDF output a four-line card set across the edge of a sheet was split at seven of nine positions before the rule and at none after. A wrapped button was whole at all nine even before it. Firefox and Safari print output is untested. The [check](../tests/controls.spec.cjs) reads the declaration under print emulation in all three engines.

**A button keeps its width beside flexible neighbours.** The value anywhere also lowers a button's smallest width to about one letter. In an author's 260px flex row that does not wrap, beside a paragraph, a button labelled Save draft was squeezed to 67px and broke its label inside a word, over four lines. A button therefore sets flex-shrink to 0. It keeps its natural 108px there and the paragraph gives way, as it did when the label could not wrap. A button wider than the whole row is still held by its maximum inline size and wraps. The owner chose this on 21 December 2026 from three measured remedies.

- **What it gives up.** Several buttons in a flex row that does not wrap overflow it, 347px in 260px for three, where without the declaration they wrapped at their words. A button group wraps, so use one.
- **What it leaves open.** A table still squeezes a button. In a 220px table beside a long cell the same button took four lines at 54 to 64px wide, and an automatic track in an author's grid can do the same. Until that is decided an author sets white-space to nowrap on such a button. Decide with the table.
- **Not adopted.** A minimum inline size of fit-content gave the same results in every case measured. Leaving out anywhere, so a button inherits the body's break-word, keeps whole words in the row and the table, and then an unbroken label outside a layout leaves its button: 257px of text in a 200px button.

## Columns

A [row of columns](../styleguide.html#columns) is one wrapping flex line. Its columns are its direct children, as in the grid, the stack and the cluster. Bulma's column class is accepted and carries no rule of its own, so a missing class cannot break a row. The [dashboard study](../research/layout/dashboard.md) and the [everyday rows](../research/layout/rows.md) compare this row with a Grid row that stays together, and the [handoff report](../research/review/handoff.md) has the measurements behind the values.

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

Use --alma-gap on the row to set a gap such as 1rem or 1lh independently of padding. The row copies its gap and its minimum into the private --_alma-column-gap and --_alma-column-min properties, which the columns' starting widths read. Their [@property registrations](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@property) use an inherited length so the row resolves each once. A column with a different font size or line height inherits the computed length, so an em or lh value means the row's text. Both public properties remain untyped so each layout resolves relative lengths in its own context. Changing column-gap alone bypasses the share calculation. See the [unit experiments](../research/layout/layout.md#choosing-units).

What the row gives up, and what an author does instead.

- **Lines do not share tracks.** A column on the second line is not aligned with one on the first. Use the grid when they should line up. The is-multiline modifier and its four shared tracks are retired, and the [multiline study](../research/layout/multiline.md) explains when to start a new row, group items or reserve a place instead. The [recipes](#recipes-in-the-columns-chapter) show all three.
- **Lines can be uneven.** A row leaves one column alone on its last line at full width where the prototype stacked them all. A half beside two neighbours needs 840px, and so does a quarter beside three quarters. The guide's wide previews reach 840px from a 1274px window and measure 844px at 1280px, so its first Columns example shows a quarter beside three quarters on one line there. It shows the half in a row that wraps on purpose.
- **A row that must stay on one line.** Set flex-wrap to nowrap on the row in the author's own stylesheet. Seven columns in a 320px row stayed on one line with nothing outside it. They are then narrower than the minimum.
- **A box sized by its content.** In a dialog, a popover or a float the row takes its width from what it holds, where the prototype's contained row measured 0px. Three short cards in a float measured 294px, less than two minimums, and stacked. Give such a box a width when its row should open.
- **No column sized by its content.** Bulma's is-narrow has no equivalent. A cluster already holds items at their natural width.

### Recipes in the Columns chapter

The [Columns chapter](../styleguide.html#columns) shows two ways to arrange a collection with Grid. Each recipe keeps its layout rules in the author's stylesheet and adds no public Alma classes or properties. The [multiline study](../research/layout/multiline.md) compares the alternatives.

- **[Start a group on a new row](../styleguide.html#columns-new-row).** The first Saturday departure has the starts-row class. It starts at the first grid line while auto-fit decides how many columns fit. If filtering hides that departure, move the class to the first one still visible. The break is visual, so each card also names its day.
- **[Share tracks across groups](../styleguide.html#columns-shared-tracks).** A day is a section with a heading. It spans the trip’s grid and shares its column lines through subgrid. On four tracks a visit takes a quarter and trip-half takes two quarters. Saturday's free afternoon leaves a space that Sunday cannot fill. The items stay in document order.
- **Choosing widths.** Two 12rem visits with a 1.5rem gap need 25.5rem. Four need 52.5rem or 840px at the default text size. The study's 14rem visits would need 968px, more than the widest preview at about 963px. The guide fits four at a 1280px window, where the preview is 844px wide. Both queries measure the trip. Recalculate both thresholds if the gap or minimum changes. In a box sized by its contents, give the trip an explicit width because inline size containment excludes its contents from intrinsic sizing.
- **Copying both parts.** The example and its style element in the head share a data-recipe name. The guide lists the preview's HTML and the style element's CSS separately, removing only the guide's indentation. Each listing has its own label, copy button and status. With scripting off the same rules still style the example.
- **Verification.** In [the recipe checks](../tests/recipes.spec.cjs) the copied examples on a page with only Alma and the listed CSS matched the guide within 0.5px in both schemes in all three engines. The checks cover widths from 320 to 1700px, doubled text, long Portuguese names, an unbroken word and a hidden departure. The Bulma comparison keeps its original examples because the recipes need site-specific CSS.

## Auto-fitting grid

Use the [grid class](../styleguide.html#grid) for a collection whose column count depends on the space each item needs. Put items directly inside the grid. Use columns for a deliberate split such as a half beside two equal neighbours.

The preferred minimum is 14rem so it scales with the root text size. Set --alma-column-min to a positive length on the grid to suit the content. It is a [local setting](#local-settings), so a value on an ancestor does not reach the grid. The [minmax()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/minmax) minimum is capped at 100% so even a narrow sidebar gets one full-width track. A maximum of 1fr distributes spare space evenly.

With a 16px root and the default 1.5rem gap, two 224px tracks fit at 472px, three at 720px and four at 968px. These widths follow from the minimum and gap. The grid needs no breakpoint. In [repeat()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/repeat), auto-fit collapses tracks that are empty across the entire grid. Two cards can therefore fill a wide row. With five cards in three columns, the last two stay aligned with the first two above them. The [grid checks](../tests/grid.spec.cjs) exercise both cases, live resizing and nested content.

### Filtered results that keep their width

By default, one card fills the row. For a catalogue where filtering should preserve card width, the [Grid chapter's recipe](../styleguide.html#grid-filtered) uses auto-fill in place of auto-fit. The site's own class keeps the empty tracks, the 14rem fallback and the cap at 100% of the available space. Authors can still set --alma-column-min and --alma-gap on the grid. The recipe adds no public Alma class or property.

- **Trade-off.** In a 3392px grid at a 3440px window, a lone card measured 3392px with auto-fit and 238.77px with auto-fill in all three engines. Two results occupied the first 502px. This leaves most of the row empty but keeps the first result in place, as in the [ultrawide](../research/layout/ultrawide.md) and [page](../research/layout/page.md) studies. Below the preferred minimum one card still fills its line.
- **In the guide.** The slider example and the recipe each have an h3 above their cards’ h4 headings. At a 1280px window with the controls untouched, the Lisbon cards start within 0.1px of one another and both measure about 265px wide. The card beside the taller Funchal card is 24px taller than the single result. The [grid checks](../tests/grid.spec.cjs) also verify that moving either slider leaves the recipe and its listings unchanged.
- **Verification.** The [recipe checks](../tests/recipes.spec.cjs) compare a single result with the first card of a full grid from 160 to 3392px, in both directions, with translated text, a larger root and local overrides. Start and width agree within 0.1px as neighbours are shown, hidden and removed. An ordinary nested grid keeps auto-fit. At 320px with a 4rem minimum on the inner grid, switching it to auto-fill shrank its one item from 272px to 74.66px.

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

See the [compatibility check](development.md#checking-browser-support) for how to assess warnings.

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

A card paints its own background, so the page's colours cannot be trusted on it. On the guide's lavender card in the dark scheme a link and its focus indicator measured 1.31:1 while the card's text measured 15.81:1. The [accessibility study](../research/accessibility/access.md) has the comparison of remedies.

- **Links and indicators.** A card with a colour of its own sets the internal --_accent to its text colour. Links, focus outlines and a focused field's border read var(--_accent, var(--alma-focus)). A card on the default surface leaves --_accent unset and keeps the page's link colour. The test for a colour of its own is a color-mix() that names --alma-color. With no colour set the declaration is invalid, and an unregistered custom property then computes to nothing instead of inheriting, so a default card nested in a coloured one also keeps the page's colour.
- **Without contrast-color().** That path lightens every card, a default one included, so every card lends its text colour. There a default card's link went from 2.27:1 to 5.31:1 in the dark scheme. The plain rule sits outside the feature query and the selective one inside it.
- **Controls.** The card's direct children reset --alma-color and --alma-color-text to initial. Buttons and fields inside return to their own colours. Before this a primary button in a coloured card had the card's fill and a transparent border. It now measures 2.17:1 against lavender and 4.1:1 against navy. A section that paints nothing still passes its colour on, and an author who wants a card's controls to match it sets the colour on them.
- **What it costs.** On a coloured card only the underline tells a link from the text around it. In the dark scheme a pale card holds the page's dark controls, which are legible and heavy.

### Field boundary

A field on a white page is white, so its border is all that marks it. The border token measured 1.93:1 there, and a fixed colour cannot follow a coloured surface. A field now takes 58% of its own text colour, as the hover rule already took 36%. A plain button keeps the token, because its label identifies it.

- At 58% the default field reaches 3:1 on every tested colour path. A field with its own colour can still fall short. See the [border measurements](../research/colour/contrast.md#field-borders).
- Hover has to stay firmer than rest, so a field's hover takes 78%, which the owner confirmed on 21 December 2026. A focused field's border takes the accent described above.
- Hovering a focused field replaces its accent border with the hover border, as it did before. The outline still shows the focus.

### Forced colours

Forced colours remove shadows, and a card's edge is a shadow. Inside the forced-colors media query a card draws a 1px outline in CanvasText, set 1px inwards so its size does not change. Buttons and fields keep their borders there, and a primary button's transparent border becomes visible, which is why it stays.

The [colour study](../research/colour/contrast.md) describes the samples, fallback paths and limits of the contrast checks.

## Accessibility review

The review tested the agreed patterns and the prototype for accessibility and robustness before anything was implemented. The patterns held in right-to-left text, with a real browser font preference, under a model of zoom, with text spacing overrides and in forced colours. The failures were in the prototype's colours and in what it did with ordinary HTML, and each remedy is described in its own section: [inside a card](#inside-a-card), the [field boundary](#field-boundary), [forced colours](#forced-colours), [ordinary elements](#ordinary-elements-in-a-narrow-container), [long words](#long-words), the logical sizes and print rule under [controls](#controls) and the [guide's own chrome](#the-guides-own-chrome). The [accessibility study](../research/accessibility/access.md) holds the measurements.

The owner accepted these risks on 20 December 2026. Each is a known limit, not an oversight.

- **A page with no page region** starts at the edge of the window and loses one side of a focus indicator there.
- **A table or an author's own flex row** can still be pushed wide by one long word. The guide shows a scrolling region for a table.
- **A focus indicator on a background Alma cannot see** stays with the author. Setting color-scheme on a dark band took a link there from 2.49:1 to 9.2:1. The guide shows [a band with its own scheme](#a-band-with-its-own-scheme).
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

The core stylesheet names Allo at the head of the sans-serif stack and loads no font files. Only the [comparison](#visual-comparison) and some studies load a cached font today. The [planned opt-in package](roadmap.md#release-preparation) will ship a separate @font-face stylesheet with Allo’s WOFF2 files, copyright notices and SIL Open Font License.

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

The body sets overflow-wrap to break-word, which every element inherits. A word breaks only when it cannot fit on a line by itself. At 320px an unbroken key used to run 127px past the viewport in a paragraph and 167px in a list. The [accessibility study](../research/accessibility/access.md#fourth-finding--a-long-word-needs-a-rule-on-all-text) compares the alternatives.

- The value [anywhere also lowers an element's smallest width](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow-wrap). Applied to all text it stopped every overflow and split ordinary words in a table whose columns had shrunk to between 33 and 52px.
- With break-word a table or an author's own flex row can still be pushed wide by one long word. Put a wide table in a labelled region that scrolls and can take keyboard focus, as the [guide's example](../styleguide.html#html) does. That example sets overflow in a style attribute because Alma has no class for it yet.
- Headings, cards and the direct children of layouts keep anywhere. There it also lets a layout item shrink below its longest word.

## Element coverage

The [specification](specifications.md#first-version) asks for element coverage close to Bulma's. For now that means [Bulma's elements](https://github.com/jgthms/bulma/tree/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements) at the commit in the [upstream record](../UPSTREAMS.yaml). Its other form controls, components and layouts are outside this scope, except where the specification asks for them by another route, as it does for [interactions without JavaScript](#interactions-without-javascript). Close does not mean identical. An element counts as covered when Alma offers the same thing under Bulma's class name, or styles the plain HTML that the class exists to style in Bulma.

- **Covered by a class.** button.
- **Covered on plain HTML.** Bulma resets every element and restores typography through title, block and content. Alma styles headings, paragraph spacing, links and code without a class, so it needs none of the three. Lists, quotations and figures have no rule yet. The text group, prose, sets a reading measure and brings paragraphs closer. It is not Bulma's content.
- **Partly covered.** image. The reset keeps an image inside its container. Bulma's fixed sizes and ratios have no equivalent.
- **Missing.** box, delete, icon, loader, notification, progress, table and tag. A table brings Bulma's table-container with it, for the [scrolling region](#long-words) the guide writes by hand today.

Each missing element goes through the styleguide first, like any other change. Leaving one out is a decision to record here with its reason. The [roadmap](roadmap.md#open-decisions) lists the remaining decisions.

### Interactions without JavaScript

The [specification](specifications.md#interactions-without-javascript) asks separately for interface elements whose interaction needs no script, and names accordions, modals, close buttons, popovers, carousels and masonries. The list is open. This scope stands beside Bulma's elements and reaches into Bulma's components.

- **Accordion.** The details element, with the name attribute for a group where one item is open at a time. Bulma has no equivalent, so the name is Alma's to choose.
- **Modal.** The [dialog element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog) and its backdrop, opened by a button through the [Invoker Commands API](https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API). Bulma's modal needs a script to add is-active, so only the class name carries over.
- **Close button.** Bulma's delete, which is also one of the missing elements above. One piece of work serves both scopes.
- **Popover.** The [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API), opened by popovertarget. Bulma's dropdown is the nearest component.
- **Carousel and masonry.** Bulma has neither. Nothing has been tried for either.

The [support policy](#browser-support) sorts each one by whether widely available features can make it work. An accordion can, since the details element is enough, so it is core and the name attribute only enhances it. A modal that opens without script cannot, since it depends on the command button, so it is outside the core and the styleguide says so. Sort the popover, the carousel and the masonry layout the same way when each is built, against the support data of that day.

Nothing here is built. No rule in the stylesheet styles a dialog, a popover or a details element yet, and the guide has no example of one. The remaining questions are in the [roadmap](roadmap.md#open-decisions).

## Styleguide tooling

[styleguide.html](../styleguide.html) and [alma.css](../alma.css) form the portable prototype. Open the HTML directly or copy both files together. There are no other required assets. The examples are ordinary HTML inside preview containers. A recipe in the Page, Columns or Grid chapter also has author CSS in a style element of its own, described under [recipes](#recipes-in-the-columns-chapter). The guide’s inline script displays their markup and that CSS, handles copying, tracks navigation, keeps keyboard focus clear of the sticky chrome and changes the scheme, example colour, layout gap or column minimum. The width slider resizes only the grid preview frame so its pixel measurement stays out of the copied HTML. The stylesheet and examples render with scripting disabled, and the guide then offers none of the tools that need the script.

A browser test holds the preview content widths fixed, disables the guide’s own inline styles and checks that typography, colours, box model and display stay the same inside each example. All rules needed by an example come from Alma, the copied markup or the recipe's listed CSS.

### The guide's own chrome

The guide uses Alma for its page lines, introductory stack and text groups. Its own style element adds rules for the bar, navigation, notes and source listings outside Alma's layers. These rules keep that chrome as accessible as the examples it frames, and have it follow what it teaches. The [chrome checks](../tests/chrome.spec.cjs) cover each.

- **A page region for the shell.** The body has the page class. The bar is a full child, so its background and rule reach both edges while its contents return to the content lines, and the shell sits on the same lines. The body sets --alma-page-inset to 4% and --alma-page-limit to 83.5rem, 1336px at the default size. The guide's own width rule was 91% up to 1336px, so the edges moved out by 1.6px at 320px and 6.4px at 1280px. At the default size both limits are reached by 1469px. The bar and the navigation stay sticky down to the last chapter, and source, keyboard and reading order are unchanged.
- **Room for Bulma's tightest rows.** The extra half percent is what lets a wide preview hold a half beside two neighbours, or a quarter beside three quarters, which need 840px at 12rem. Previews measured 831px at a 1280px window and now measure 844px in all three engines. They reach 840px from 1274px.
- **A limit in rem.** The former 1336px became 83.5rem, as Alma's own limit is in rem. Nothing changes at the default size. With a 200% root at a 1700px window the content lines are 1564px apart instead of 1336px, and wide previews are 1041px instead of 813px.
- **The examples keep Alma's defaults.** A page region in an example would otherwise inherit the guide's inset and limit, so every preview sets both back to initial. The [guide checks](../tests/guide.spec.cjs) render each example at the same width with Alma and any listed recipe CSS. They compare computed styles, overflow-wrap and every public custom property. Without the reset the first example's region takes the guide's values in all three engines.
- **Stacks where the spacing is one distance.** The title and its line in the introduction are a stack with a 16px gap, which is the margin the title had. Chapters are not stacks. Their parts sit 10, 18, 20, 22 or 24px apart, and one gap would move most of them. The stack's direct children also take overflow-wrap anywhere, which they pass to anything inside, so an example placed directly in a stack would no longer show what it shows on an author's page.
- **A preview that shows the start of a page.** A preview with the at-start class takes no gutter above its example and gives its top corners the frame's inner radius of 13px, clipping what it holds. The masthead recipe and the page that starts with a link use it. With the usual gutter, a strip of the page about 30px tall sat above the band at 1280px and looked like the region inset the guide teaches against. The class is the guide's own and stays out of the copied HTML's styling. Each recipe's link keeps its whole 6px indicator inside the clipped preview and its rounded corners. Ordinary previews keep the same gutter above and below. The [chrome checks](../tests/chrome.spec.cjs) measure the band's top against the frame with and without scripting.
- **Heading order.** The Cards chapter now follows the same structure as Grid. The introductory note separates the h2 from the first h3. Putting the headings together left 40px of empty space below the chapter title. Each example has an h3 and the city names use h4, matching the titles in Grid. Using h3 for the cities split Lisbon across two lines at 320px with doubled text in all three engines. With h4 it fits on one line in the default font. At the comparison's 390 and 900px widths with Allo, changing h5 to h4 increased each city card's height from 106 to 112.8px. Bulma resets the heading to 16px and its cards stay at 96px. The [outline check](../tests/chrome.spec.cjs) covers every chapter and example with and without scripting, including the six heading levels shown in HTML elements.
- **Notes in a row.** Two consecutive notes are one prose group holding two paragraphs, so they sit 1em apart, 15px at the guide's size, where they used to read as one paragraph with a line break. The Page, Composition and Grid chapters each open with such a group.
- **Chapters decide their own layout.** Each chapter is a size container, so its examples and its reference respond to the room the chapter has rather than to the window. The guide's earlier rules repeated each change in a media query, which gave the reference a different answer at the same chapter width depending on the navigation.
- **A source beside its example from 47rem of chapter.** An example has one column by default and its source sits below it. The script adds the source, so with scripting disabled the preview fills its frame. From 47rem of chapter the source moves beside the example, and the divider and the rounded corners move with it. A wide example always keeps its source below. At the default size this happens from a 1072px window, where the chapter measures 752.7px, instead of 1031px. A threshold at 44rem was considered. Just before the sidebar the chapter measures 46.92rem, so it would have opened two panes there and closed them again as the sidebar appeared. The [chrome checks](../tests/chrome.spec.cjs) widen the window across every change and check that the sources and the Grid chapter's cards never go back to fewer columns, and set the chapter's width directly at a fixed window.
- **The property reference in a narrow chapter.** At up to 32rem of the chapter's width each name sits above its description. The narrow layout no longer forces this, so at an 800px window the reference keeps two columns in a 736px chapter, as it does at 817px in a 531px one. Removing the 12px between columns there lets even the four longest names fit on one line at 320px with a 200% root in the tested fonts. At 801px with the same root the original reference ran 111 to 120px past the window. A track capped at 40% was tried and broke every name and most descriptions over several lines.
- **Text and layout follow the reader’s font size.** The guide sizes text, the height of the bar and the width of the sidebar in rem. The brand and the title also respond to the space available. The two media queries are in em, at 51 and 33.75em, which are 816 and 540px at the default size. The second only hides the source link's label. [Media queries in em use the browser's font size](https://www.w3.org/TR/mediaqueries-4/#units) and ignore the page's own root rule, so a reader with a 32px preference gets the narrow layout up to 1632px, as full-page zoom would give. Borders, icons, radii and paddings stay in pixels.
- **Scroll offsets in em on the root.** The offset that keeps a followed chapter clear of the bar, and of the strip below it in the narrow layout, is set on the root as 6.75em and 8.5em, the bar's 4.75rem or 3.875rem plus the room below it. On the root an em is the root's own size. WebKit resolves rem there against 16px, so with a 200% root the offset stayed at 136px instead of 272px, and following any of the ten chapter links left its heading 67px under the strip at 320 by 680px and 45px under the bar at 817 by 390px. Chromium and Firefox resolved both units alike. The [chrome checks](../tests/chrome.spec.cjs) follow every link with the keyboard at the default and a doubled root, on both sides of the navigation's change, and check that the heading clears the bar and the strip and that its link becomes current.
- **Keyboard focus in the chapters.** At 320 by 680px with doubled text, Shift+Tab in Firefox left 9px of the Large button’s focus indicator and 39px of the Editions region under the strip. Tabbing forward left part of 9 stops below the window in Firefox, 14 in Chromium and 29 in WebKit. Scroll margins helped. Even with bottom scroll padding, scrollIntoView at the nearest edge still cut off 3 to 51px of buttons and the textarea at 816 by 390px.
- **Correcting the browser’s scroll.** The guide waits two frames for native focus scrolling to settle in WebKit. If keyboard focus is still on the same element, the guide scrolls the window just far enough to reveal the outline between the sticky bar or strip and the bottom edge. A tall region such as Editions starts just below the strip when it cannot fit. This can produce a second small movement. Pointer focus skips the correction. The browser still handles caret scrolling, scrolling inside the table and all focus scrolling when scripting is off. The [chrome checks](../tests/chrome.spec.cjs) walk the guide in both directions and hold the right arrow until the table scrolls. A quick press in WebKit can end before scrolling starts.
- **Room below a control without scripting.** The guide reserves 1em with scroll-padding-bottom on its root. This leaves page layout and the copied examples unchanged. Without this rule, tabbing from the masthead to the first link recipe at 1280 by 860px cut the indicator by 4.1px in Chromium, 5.2px in Firefox and 3.3px in WebKit. With it, at least 9px remained below the indicator. The [chrome checks](../tests/chrome.spec.cjs) follow the link to its target with scripting disabled.
- **Limits of native focus scrolling.** In a forward keyboard walk without scripting at 320 by 680px with doubled text, reserving 1em reduced the number of clipped stops from 27 to 3 in WebKit, 12 to 1 in Chromium and 9 to 8 in Firefox. A fixed 6px left 18 clipped in WebKit. All three still clipped the textarea. The guide's script corrects these cases when enabled.
- **Tools only where the script runs.** The scheme switch, colour picker and three sliders start hidden with their labels, readouts and instructions. The script reveals them before measuring the layout. Without it, the notes explain the CSS, View CSS drops its divider and no chapter claims to be current. Previously seven inactive controls remained visible and HTML elements stayed current even at #grid. A noscript element alone would miss the case where a content security policy blocks the script. The [chrome checks](../tests/chrome.spec.cjs) cover both cases and normal operation at 320px with a doubled root and at 1280px with the default root. They set text size before loading the fragment and check where the heading lands. WebKit on macOS skips a native colour input when tabbing, so the checks compare the picker with a plain colour input in the same browser.
- **A navigation change that keeps the cards' columns.** At 50em the sidebar took the Grid chapter's cards from two columns to one at 801px, and they returned to two at 803px with the guide's 4% inset. At 52em they went from three to two with real 20 and 32px font preferences. At 51em the cards keep two columns on both sides of the change at the default size and with real 20 and 32px preferences, in Chromium and Firefox, and at the default size in WebKit, which has no preference to drive.
- **The brand stops growing where room runs out.** In the narrow layout it is capped at 8.5vw. At a 320px window with a 200% root it would otherwise meet the scheme control.
- **An intro arranged by its own width.** The intro fills main, so main is a size container and the intro, its title and the illustration respond to it rather than to the window or the chapters. Above 32rem the illustration sits beside the title and its line, at 37% of the intro, and the title is capped at 12cqi. Up to 32rem the illustration takes 34% in the title's top corner, the line below runs under both, and the title is capped at 13cqi and 3rem. This replaces the 64.375em change to the illustration's width and the 33.75em rearrangement. With a 200% root the sidebar leaves the intro about 350px from an 817px window, and the title broke into two or three lines anywhere from 541 to 1030px. It now stays on one line, at 45.6px at 817px. That is still smaller than the 60px chapter headings there. A title as large as a heading would leave the illustration about a fifth of the intro beside it. At the default size a 320px window now gives a 38px title instead of 35px.
- **Sliders that wrap.** Each slider has at least 5rem of track and grows to 14rem, or 12rem beside the Grid chapter's other slider. Its label, track and output wrap in that order where they do not fit on one line, and each output reserves its longest value, 7ch for the gap and 6ch for the others, so the row holds still while the value changes. With 6ch for the gap, 0.25rem wrapped the output at a 363px window with a 200% root, and the track jumped from about 166 to 272px. At a 320px window with a 200% root the column minimum had no track and the preview width 8 to 10px. Both now measure about 190px, and the label and the output keep their for attributes.
- **Icons beside text grow with it.** The brand's mark is sized in em and the icons in the navigation and the source link in rem. The scheme buttons and the copy buttons hold no text and keep their 32px.
- **Copy feedback in the listing's header.** The label and a live status share one grid cell beside the button. While the status shows, the label stays available to assistive technology. Giving both the same line height keeps the button and code still. At 320px with a doubled root, putting feedback inside the button moved the code down 36px. If clipboard access fails, the guide selects that listing's code and tries the browser's copy command. If that also fails, Copy selection prompts the reader to copy it manually.
- **Room for the indicator.** The navigation scrolls, so its box clips. It takes 6px of inline padding and the same negative margin, which leaves its links where they were and gives the 6px a focus indicator needs. As a strip, Chromium and WebKit leave a link that is already partly visible where it is when it takes focus. The focusin listener scrolls the navigation to reveal the link and its indicator. It allows for the navigation’s scroll padding of 8px at each side and, where there is room, 9px above and below in the strip or a line plus 6px in the sidebar. The listener used to call scrollIntoView, which may also scroll the window. Firefox also stops on the scrolling navigation itself before its first link.
- **Keeping the page still while tabbing through the sidebar.** Starting 2000px down at 817 by 390px with doubled text, tabbing from View CSS through the links and back moved the page up to 116px down and 169px up from its starting point in Chromium and in WebKit without scripting. Scripted WebKit reached 207px down and 273px up. The browser was trying to keep the focused link inside the root’s scroll padding. Above 51em, while the navigation has focus, the root reserves only the bar’s 4.75em at the top. Chapters take the remaining 2rem as a scroll margin. Without it, pressing Enter put the heading flush against the bar in Firefox and WebKit. The strip keeps its offsets.
- **Fitting the sidebar under the bar.** The 56px above the first heading now belongs to its margin. As padding it combined with the 24px below the links to force an 80px minimum on the sidebar. With doubled text in a 230px tall window, WebKit clipped 2px of the indicator on ten of nineteen stops. The sidebar also accounts for the bar’s 1px rule. This keeps the initial positions and puts the sticky sidebar 1px lower as the page scrolls.
- **Room around a focused link.** Without scripting Firefox sometimes left part of a link outside the sidebar. One line of scroll padding still cut Grid at 391px tall. Two lines clipped every stop in Chromium at 275px with doubled text. The sidebar reserves a line plus the 6px indicator at each end, shrinking to 6px as space runs out. The guide’s script reads the same padding. If the link still cannot fit, its own 10px of padding above and below shrinks equally. At 215px tall with doubled text, the bar leaves 62px. A 45px line and its indicator leave 2.5px of padding on either side. Keeping 10px lost about 15px of the indicator and link in all three engines. The [chrome checks](../tests/chrome.spec.cjs) walk the sidebar in both directions from the top and partway down, with and without scripting. A window too short for the bar, one line and its indicator still cannot show all three.
- **Keeping the focused or current link in view.** The strip scrolled to the current link only when the chapter changed, and the sidebar never did, so a resize could hide it. Narrowing from 817 to 816px with focus on CSS properties left that link 317px outside the strip, or 1020px with a 200% root. Going to 817 by 390px left it 381px below the short sidebar. On each resize, and on reaching a new chapter, the guide now scrolls only the navigation to show the focused link, or else the current one. It reads the outline and scroll padding instead of fixed lengths. A visible link stays put. Scrolling within the chapter leaves the navigation where the reader put it. When space is tight the link shares the spare room evenly, so with exactly 12px to spare its indicator stays whole. If the link and indicator cannot fit, their start stays visible. With the French label Éléments de la page at 337px and doubled text, WebKit clipped 0.73px of the indicator. Rounding the scroll distance reduced that to 0.17px. The cost is a layout read per resize. A root size change without a resize does not trigger it. The [chrome checks](../tests/chrome.spec.cjs) cover both directions, both roots, focus, Enter, no focus, links that just fit or overflow and reading between chapters. They record any scripted window movement.
- **A shell that stays a grid.** At 51em and below, the shell keeps one minmax(0, 1fr) column with no gap. The navigation and main occupy separate rows, so their margins cannot collapse. Switching from grid to block took WebKit back to the top of the guide. Switching to flex, removing sticky positioning or disabling scroll anchoring also lost the position. The [chrome checks](../tests/chrome.spec.cjs) scroll 10000px down and cross between 816 and 817px in both directions at 740px tall, with and without scripting, at the default and twice the default text size. WebKit used to return to 0 or 1px. It now stays at 10000px, as Chromium does. Firefox adjusted to between 9853.6 and 10050.4px. Reflow can still bring another chapter into view. The guide leaves the scroll position to the browser and marks the chapter now visible when scripting is enabled.
- **A pressed state without colour.** The scheme control marks its pressed button with a fill and a shadow. Forced colours remove both, so inside that media query the pressed button takes a 2px border in ButtonText. Alma still has no pressed or current state of its own, which stays open in the [roadmap](roadmap.md#open-decisions).
- **Running text at Alma's measure.** Each note and property description uses the prose class. At the guide's 15px text size the limit is 480px. This [shortens the lines](../research/typography/measure.md#applying-it-to-the-guide) and makes the guide slightly taller at wide viewports.

The marker for the current chapter reads its threshold in rem, 155px at the default size, so it keeps pace with the scroll offsets.

## Visual comparison

The [comparison page](../comparison.html) compares Alma with Bulma 1.0.4 using Allo Friendly on both sides. The [development guide](development.md#visual-comparison) explains how to rebuild it.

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
