# Alma CSS review and work plan

20 December 2026 · Prototype reviewed at c9ec0d9 · Design agreed · All seven implementation steps done

**Start with the [open questions](#open-with-no-step-yet).** The design review is complete and its [seven implementation steps](#implementation) are done. [Round A](#round-a--page-composition), [Round B](#later-rounds), [Round C](#later-rounds) and the [design handoff](#later-rounds) are closed and their decisions are recorded. The [nine principles](#agreed-design-principles) are agreed. Each open question needs a decision before it has a scope.

The [specification](../specifications.md) sets the goals. The current CSS and [tests](../tests.yaml) record how the prototype behaves. The studies are separate from the framework.

## Review status

We have explored all ten questions and agreed on nine principles. The strongest result is that Alma can keep Bulma’s familiar proportions while letting the browser respond to the space available. In the [control study](controls.md), all four ordinary sizes matched Bulma. In a narrow card the same button could grow to show its entire label.

Round A settled who owns the page edge, the shared boundary and the reading measure. Alma will offer all three as opt-in patterns and keep the document fluid. Round B settled ordinary columns. Alma keeps a small row for sized items, built as a flex line whose items wrap one at a time. The values in both stay provisional. No layout question from the first ten remains open. The [question summaries](#design-review-before-implementation) distinguish decisions from proposals.

Round C reviewed accessibility and robustness. The patterns agreed in Rounds A and B held in right-to-left text, with a real browser font preference, under a zoom model, with text spacing overrides and in forced colours. The failures were in the prototype's colours and in what it does with ordinary HTML. Each now has an agreed remedy or is a recorded risk. No decision from Round A or B was reopened.

The handoff wrote every agreed decision into one [candidate stylesheet](handoff.css) and ran the established checks against a copy of the project that used it. 15 of the 39 checks failed in each engine, all on local layout settings and columns, and the comparison with Bulma passed. The [report](handoff.md) proposed each open value and name, and all were agreed on 20 December 2026.

The framework has taken the [first step](#implementation). Ordinary images, video and fields stay inside their container, a select and a textarea take the page's font, and a long word breaks when it cannot fit. That removed the [guide overflow with enlarged text](#3-make-the-guide-respond-to-its-readers) and the [unbroken word that scrolls a phone sideways](page.md#sixth-finding--a-text-group-works-where-a-rule-on-paragraphs-does-not). The [second step](#implementation) removed the [themed link and focus contrast problem](#4-check-contrast-inside-themed-components) and gave a field a border that can be found. The third, fourth and fifth steps replaced the earlier controls, the inherited layout settings and the columns. The sixth added the page region, which keeps a [focus indicator from being cut at the page edge](page.md#fourth-finding--alma-already-decides-the-page-edge) wherever a page opts in, and the text group. The seventh moved the guide's own text to rem, so it [follows a reader's font size](#3-make-the-guide-respond-to-its-readers), and gave its navigation room for the indicator.

## How to run the next review

Read the [project introduction](../../README.md), [specification](../specifications.md), [implementation notes](../implementations.md), [test expectations](../tests.yaml) and [earlier layout exploration](layout.md). Use the [question summaries](#design-review-before-implementation) to find the relevant studies. Check which findings still hold in the current checkout. A passing test describes the prototype and may encode a choice worth challenging.

Judge alternatives in descending order of importance.

1. Accessibility and robustness
2. Intrinsic responsiveness
3. Visual quality and familiar Bulma proportions
4. Composability
5. Customisability
6. Simplicity and a small public API

Keep all review edits in references/plans/. Leave alma.css, the main styleguide, specifications.md, implementations.md, tests.yaml and established tests untouched. Follow the [browser policy](baseline.md). Read the private library’s introduction and relevant notes before exploring its sources. Check public originals when the evidence is incomplete and cite public URLs only. Distinguish product requirements, inherited conventions and candidate CSS.

For each round, present the strongest alternatives under the same conditions. Include a counterexample to the preferred approach, what would change the recommendation and the smallest decision the user needs to make. Pause for discussion before dependent work. Record only explicit agreements as decisions. Leave unresolved points visible.

### Round A — Page composition

**Decision to bring back.** What should Alma provide for the page edge, a shared content boundary and a readable text measure? For each, consider a framework default, an opt-in pattern and leaving it to the author. A decision about who owns a constraint can stand even if its value remains provisional.

The [width study](widths.md) tested the regions separately. The [ultrawide study](ultrawide.md#third-finding--a-common-edge-is-a-real-design-choice) found that independently sized regions can start far apart. The missing case is a single task that crosses those boundaries. Use questions 1, 2 and 5 together. Use the collection, [card](card.md), [spacing](spacing.md) and [control](controls.md) decisions as constraints.

- [x] **Build one realistic page.** Reuse the [existing examples](widths.html) where practical. Include a masthead, introductory prose, a wide figure, filters, a changing results grid and pagination. Keep source order, content, typography and component rules the same across alternatives. Make it possible to remove a filter and switch between one, a few and many results.
- [x] **Compare boundaries.** Try a fluid page, one shared centred limit and local limits for related regions. Use the current 60rem container as a reference. Hold the prose measure and gutters constant first. Then vary one at a time. Compare an opt-in text group with unrestricted prose and one outer inset with a repeated nested inset. Show how a figure can reach the viewport edge. Treat 72rem, 32em and the earlier gutter sizes as trials.
- [x] **Inspect the transitions.** Compare a narrow phone, a constrained region, a desktop and an ultrawide viewport. Include 320px and 3440px, enlarged text, a fallback font and a longer translation. Check just before and after a track appears or a filter moves. Reuse the [reading measurements](#measurements) where relevant.
- [x] **Verify and show the result.** Use Playwright in Chromium, Firefox and WebKit. Check focus visibility, reading order, clipping, horizontal overflow, text line lengths, shared edges, card widths and track counts. Show the user the most revealing visual comparisons. Distinguish measured geometry from judgments about reading comfort and orientation.
- [x] **Record the findings.** Save or extend a runnable HTML study, its exploratory checks and a short Markdown report here. Link them from this section. Include reproduction steps, browser results, limitations, the recommended division of responsibilities and the evidence against it. Identify affected expectations without editing them.

**Decisions.** Agreed on 18 December 2026 after reviewing the [report](page.md), the [same page](page.html) under each boundary, its [side-by-side view](page-compare.html) and the [checks](page.spec.cjs) in three engines.

- **Page edge.** Alma keeps content off the edge only in regions that opt in. Body gets no padding. The region applies one inset and nested layouts add none. Start from the smaller of a percentage and 1.5rem, with a setting for the amount.
- **Shape.** The opt-in pattern is a page grid with named lines. Direct children sit between the content lines. A child can ask for the wide lines, inside the inset, or the full lines, at the edge. A full child passes the lines to its own children with subgrid. The container remains a plain centred limit for use inside other layouts.
- **Shared boundary.** The document stays fluid. The limit belongs to the opt-in pattern and is overridable. Authors decide whether a page has one, the value for their content and which regions extend past it.
- **Reading measure.** Alma provides an opt-in text group as a class with a setting. It is start aligned, uses a font-relative maximum and breaks long words. No element gets a measure by default.

**Deferred.**

- The default limit. 60rem stays provisional until the design handoff. With the 14rem track minimum and 1.5rem gap it stops half a rem short of a fourth track.
- The inset amount, the 32em measure and every class and property name. The study's page, wide, full and prose are placeholders.
- Whether breaking long words belongs to the text group alone or to all text. Decide in Round C.
- A page with no layout classes still starts at the viewport edge and cuts the focus indicator there. This follows from choosing opt-in. The guide and its first example should show the pattern.
- Page lines with floated or CMS content, sticky regions, print, right-to-left text and vertical writing. Test these before implementation.
- A filtered collection that keeps its scale and a height limit for a figure that reaches the edge. Both stay with the author and each needs an example in the guide.

Use the [study configuration](widths.config.cjs) and [width checks](widths.spec.cjs) as a starting point. Add any new study spec to the configuration’s testMatch list. Run the exploratory suite from the project root.

~~~sh
npm test -- --config references/plans/widths.config.cjs
~~~

**Round A is closed.** Ordinary columns, the separate accessibility review and implementation remain for the later rounds.

### Later rounds

- [x] **Round B — Ordinary columns.** Start with [stacking](stacking.md), [Grid recipes](grid-only.md#open-decision) and [responsive tracks](responsive-tracks.md). Compare a dedicated split with parent-authored Grid in the same form or dashboard. Put a half between changing neighbours, hide and restore one, then enlarge the text. Show which edges and fractions survive and when the group should stack. Bring back a recommendation on the ordinary columns API and its narrow behaviour. Place the examples inside a page region from Round A. Keep the decision to retire is-multiline intact.
  - **Decisions.** Agreed on 18 December 2026 after reviewing the [dashboard report](dashboard.md), the [same dashboard](dashboard.html) built five ways, its [side-by-side view](dashboard-compare.html), the [everyday rows](rows.md) on [one order page](rows.html) and the checks for [both](dashboard.spec.cjs) [studies](rows.spec.cjs) in three engines.
    - **The split.** Alma keeps a small dedicated row for items that belong on one line. Its one job beyond the automatic grid is a sized item whose neighbours share the rest. For known positions it is a convenience, since a careful author can write the same row.
    - **The narrow rule.** Items wrap one at a time. Each unsized item starts at a minimum the row can set and takes any spare width. An item that does not fit moves to the next line on its own. The fixed 48 threshold goes. A row that stays together until it stacks all at once was the alternative.
    - **The mechanism.** The row is one wrapping flex line. Grid stays for collections, page lines and anything that shares tracks across rows. The [specification](../specifications.md#layout) said columns use CSS Grid. Its owner approved new wording on 18 December 2026. It now gives Grid to items that line up across rows and treats columns as a wrapping Flexbox group.
    - **The sizes.** Ship Bulma's names for a half, thirds and quarters through one formula, (row + gap) × share − gap. Leave fifths and twelfths out.
  - **Deferred.**
    - The default minimum, chosen together with the page limit. Four items of 14rem need 60.5rem, half a rem more than the provisional 60rem limit.
    - Every class and property name, and whether an item needs a class of its own. The studies used the row's direct children.
    - A sized item alone fills its line, and beside nothing unsized it grows. Today's expectation keeps a lone half at half. Confirm this at the handoff.
    - A recipe for a row that must never split, such as a weekday strip. The [version that stays together](dashboard.md#fourth-finding--only-some-css-can-take-that-setting) is the starting point.
    - A content-sized column like Bulma's is-narrow.
    - sibling-count() as a later enhancement for counting, once it is safe. It [counts hidden items](rows.md#would-sibling-functions-or-a-hiding-class-help) and miscounted in Firefox 162.
    - Right-to-left text, vertical writing, print and forced colours on the flex line. Which recipe authors and agents write without a class was not measured.
- [x] **Round C — Accessibility and robustness.** Reproduce the [contrast](#4-check-contrast-inside-themed-components) and [guide reflow](#3-make-the-guide-respond-to-its-readers) failures in isolated examples or in-memory trials. Check keyboard navigation, focus against actual surfaces, forced colours, browser font preferences and narrow layouts. Include the relevant [responsive checks](#responsive-decisions). Add the unbroken word and the focus indicator at the page edge from [Round A](page.md#fourth-finding--alma-already-decides-the-page-edge). Report failures, candidate remedies and outstanding risks for review before implementation.
  - **Decision to bring back.** Which failures must be fixed before implementation, which remedy to use for each, and which risks are accepted and recorded.
  - **Test the agreed patterns as well as the prototype.** The page lines, the text group, the wrapping row and the control rules exist only in the study pages. Check them in the [page](page.html), [dashboard](dashboard.html) and [order page](rows.html). Check contrast, focus and guide reflow in the prototype.
  - **Carried over from Rounds A and B.**
    - Whether breaking long words belongs to the text group alone or to all text.
    - A page with no layout classes starts at the viewport edge and cuts the focus indicator. The edge stays opt-in. Decide what the guide and its first example must show.
    - Right-to-left text, vertical writing, forced colours and print on the page lines and the wrapping row.
    - Reading and keyboard order when a row wraps unevenly. It followed the source in left-to-right text.
    - Browser font preferences, zoom and text spacing overrides. The studies so far set the root size in CSS.
  - **Out of scope.** Default values and names, which belong to the handoff. The decisions of Rounds A and B stand unless a failure here requires reopening one.
  - **Decisions.** Agreed on 20 December 2026 after reviewing the [report](access.md), the [isolated cases](access.html) with each remedy on the same content, the [side-by-side view](access-compare.html) of the visual choices and the [checks](access.spec.cjs) in three engines.
    - **Links and indicators on a coloured card.** A card with a colour of its own hands its text colour to the links and focus indicators inside it. A card on the default surface keeps the page's link colour. Without contrast-color() every card hands on its text colour. On the lavender card in the dark scheme the link and its indicator measured 1.31:1. With the remedy none of 320 sampled card colours fell below 4.5:1. Handing on the text colour in every card and adding a halo in the page colour were the alternatives.
    - **Controls in a coloured card.** A card keeps its colour to itself. The controls inside it return to their own colours. A section with no paint of its own still passes its colour on. Today a primary button in a coloured card has no fill of its own and a transparent border.
    - **Field boundary.** A field takes its border from its own text colour, as the hover rule already does. A plain button keeps today's line. The border token measured 1.93:1 on white, and a darker token passed there and failed on a coloured card.
    - **Long words.** All text breaks a word only when the word cannot fit on a line by itself. The text group needs no rule of its own. This settles the choice Round A deferred. Breaking anywhere was the alternative. It stopped all sideways scrolling and split ordinary words in a table.
    - **Ordinary elements.** Images, video and form fields stay within their container. A select and a textarea take the page's font. These belong in the reset and base, where ordinary HTML is promised.
    - **Page edge.** The edge stays opt-in, as Round A decided. The guide's first example, the README's first snippet and the agent skill each show the page region. An automatic inset for a body with no page region was the alternative. It pulled a full-width band in from both edges.
  - **Fix during implementation.**
    - A card's edge in forced colours, where its shadow disappears. An outline inside the forced-colours media query restores it with no change to geometry.
    - Logical sizes on the field and the card. One physical width overflowed by 65px in Firefox in vertical writing.
    - One print rule that keeps a card and a control on one sheet.
    - The guide: its own typography in rem, room for the focus indicator in its navigation, a pressed state that survives forced colours and a first example inside a page region. Capping the plain field removed every measured overflow with a 32px font preference, so the guide needs no rule of its own for that. The chapter query remains a layout improvement.
    - A pressed and a current state in Alma's own vocabulary before the first component that needs one. An outline or a border survives forced colours and a shadow does not.
  - **Accepted risks.**
    - A page with no page region starts at the viewport edge and loses one side of a focus indicator there.
    - A table or an author's own flex row can still be pushed wide by one long word. The guide should show a scrolling wrapper for tables.
    - A focus indicator on a background Alma cannot see stays with the author. The guide should show color-scheme on a dark band, which took a link there from 2.49:1 to 9.2:1.
    - Any clipping ancestor cuts a 6px indicator. The guide's navigation is the example.
    - A field's boundary on a mid-tone surface can stay under 3:1, depending on the amount chosen.
    - A plain button's border stays under 3:1 on white. Its label identifies it.
    - On a coloured card only the underline tells a link from the text around it. An author who removes underlines removes that cue.
    - A page that sets the dark scheme itself printed text at 2.85:1 in Chromium, and role colours are lost without printed backgrounds.
    - A figure sized by the page's inline size grows very large in vertical writing.
  - **Not established.** No screen reader was run. Forced colours were emulated in Chromium and Firefox, with no Windows contrast theme. Zoom was modelled as a narrower viewport at a higher pixel ratio. Text-only zoom and Safari's text settings were not tested. A real font preference was set in Firefox and Chromium only. Print was checked in Chromium's PDF output only.
  - **Deferred.**
    - How much of the text colour goes into a field's border. At 46% it measured 3.45:1 on white and stayed under 3:1 on 177 of 320 sampled surfaces. At 62% it stayed under on 23 and is much firmer than Bulma's line. Settle it at the handoff.
    - Every selector and property name, and where each rule sits in Alma's layers. The remedies were unlayered rules in a study page. Check each again where it finally lives.
    - A tinted link that keeps some of the page's link colour on a coloured card. It was not tried.
  - **Round C is closed.** The design handoff and implementation remain.
- [x] **Design handoff.** Reconcile the approved decisions with the [expectations to revisit](#what-the-checks-establish). Settle the default limit, inset and measure and the names for the page pattern. Settle the row's default minimum with that limit, and its names. Settle how much of the text colour goes into a field's border. List remaining decisions, proposed changes and validation for the first implementation step. Stop for explicit implementation scope before changing the framework or its contracts.
  - **Decisions.** Agreed on 20 December 2026 after reviewing the [report](handoff.md), the [candidate stylesheet](handoff.css), the [page](handoff.html) that uses it under these names, the [side-by-side view](handoff-compare.html) and the [checks](handoff.spec.cjs) in three engines.
    - **Page limit.** 72rem. 60rem and 84rem were the alternatives. The container stays at 60rem.
    - **Row minimum.** 12rem, read from --alma-column-min with the row's own default. 11rem was the least that never broke a word on the dashboard. 14rem failed the comparison with Bulma at 900px.
    - **Edge inset and measure.** The smaller of 4% and 1.5rem, and 32em, as studied.
    - **Field border.** 58% of the field's text colour, the first amount to reach 3:1 for a default field on every colour path. 46%, 54% and 62% were the alternatives.
    - **Names.** page, is-wide, is-full and prose. --alma-page-limit, --alma-page-inset and --alma-measure. columns with Bulma's five size names on its direct children.
    - **A sized item alone fills its line.** The expectation that keeps a lone half at half changes with the columns.
    - **Implementation.** Seven steps, in the order of the [report](handoff.md#the-first-implementation-step). The first was authorised with these decisions.
  - **Found while writing the candidate.**
    - The row still needs an inline size of 100%. Beside a sidebar in an author's flex row it measured 294px of 780px without one.
    - A field's hover has to become firmer with its resting border. Today's 36% would lighten it.
    - Every remedy from Round C worked inside Alma's layers at zero specificity.
  - **Deferred to their steps.** Paragraph spacing inside the text group, the amount on a field's hover, which step 2 set at 78% for confirmation, a content-sized column and the fate of the layout study's four checks. The [report](handoff.md#smaller-decisions-that-can-wait-for-their-step) lists each with a recommendation.
  - **The design handoff is closed.**

### Implementation

Each step ends with the guide, the notes, the expectations and the checks agreeing. Name the scope before starting the next one. Follow [Finishing each change](#finishing-each-change).

- [x] **Step 1 · Ordinary HTML.** Done on 20 December 2026.
  - **Stylesheet.** The reset's font rule covers button, input, optgroup, select and textarea. Images and video take a maximum inline size of 100% and an automatic block size. Inputs, selects and textareas take the same maximum. The body sets overflow-wrap to break-word.
  - **Guide.** The [HTML elements chapter](../../styleguide.html#html) gained a select and a textarea, a long unbroken word, an image wider than its preview and a table inside a scrolling region.
  - **Contracts.** [normalisation-consistent](../tests.yaml) was extended and long-words is new. The [implementation notes](../implementations.md#cross-browser-normalisation) record both rules and the choice of break-word.
  - **Validation.** The established suite grew from 117 to 120 checks and all pass. Both new checks failed on the previous stylesheet, where the image ran 715px and the long word 693px past a 320px preview. The comparison with Bulma passed and the Baseline check kept its two warnings. With a real 32px font preference the guide's plain field fits at all eight measured widths in Firefox and Chromium, where it had left its preview by 130 and 22px.
  - **The accessibility study now loads a copy of the prototype.** Four of its checks assert failures this step repaired. Its pages use [prototype.css](prototype.css), the stylesheet at e91e726, so the findings stay reproducible. Its one check on the live guide's reflow now asserts that the overflow is gone. Pin another study the same way when a later step changes what it measured.
  - **Left as found.** A plain table has no styling of its own, so the new example looks bare, and its scrolling region sets overflow in a style attribute. Both are tracked under [Open, with no step yet](#open-with-no-step-yet). A select keeps the browser's line height, which the expectation now states.
- [x] **Step 2 · Colour inside cards and the field's boundary.** Done on 21 December 2026.
  - **Stylesheet.** A card with a colour of its own lends its text colour to links, focus indicators and a focused field's border, through the internal --_accent. Without contrast-color() every card does. A card's direct children reset --alma-color and --alma-color-text. A field's border takes 58% of its text colour at rest and 78% on hover. A card draws an outline under forced colours.
  - **Guide.** The [Cards chapter](../../styleguide.html#cards) gained a coloured card and a default card, each with a link, a field and a primary button. The property reference says what --alma-color, --alma-border and --alma-focus now do.
  - **Contracts.** [colour-local-scope](../tests.yaml), contrast-built-in, contrast-custom and focus-visible were reworded or extended. field-boundary and forced-colours are new. The [implementation notes](../implementations.md#inside-a-card) gained three sections. The agent skill tells an agent to follow the card when a new component paints its own background.
  - **Validation.** The established suite grew from 120 to 132 checks and all pass. The four new checks failed on the previous stylesheet in every engine. One sweeps the sample colours as a card's colour on all three colour paths. Another reaches each card's link from the keyboard in both schemes. The comparison with Bulma passed, the Baseline check kept its two warnings and the exploratory suite kept 236 passed and 7 skipped. No study needed pinning.
  - **Confirmed.** The 78% on a field's hover, by the owner on 21 December 2026. The handoff recorded only that hover must be firmer than 58%, and 78% was the candidate's value.
  - **Left as found.** Hovering a focused field replaces its accent border with the hover border, as it did before. The outline still shows the focus.
- [x] **Step 3 · Controls.** Done on 21 December 2026.
  - **Stylesheet.** A button and a field take a minimum block size of 2.5em in place of a height. A button drops nowrap for a maximum inline size of 100%, normal white space, overflow-wrap set to anywhere and centred text, and sets flex-shrink to 0. The field's sizes, the card's cap and both controls' padding are logical. A print rule asks a card, a button and a field to avoid a break inside.
  - **Guide.** The [Buttons chapter](../../styleguide.html#buttons) gained a button and a link whose labels wrap in a 13rem group. The [Inputs chapter](../../styleguide.html#inputs) gained a field above a wrapped action in a 13rem cluster.
  - **Contracts.** [cluster-wrap](../tests.yaml), keyboard-operation and focus-visible were extended. control-minimum, writing-modes and print-whole are new. The [implementation notes](../implementations.md#controls) gained a section on controls. The agent skill tells an agent to size a control with a minimum and logical properties.
  - **Validation.** The established suite grew from 132 to 147 checks and all pass. The five new checks failed on the previous stylesheet in every engine. They read the label's lines at a 100% and a 200% root, an unbroken word, a submit input, a tighter line height, the keyboard on a wrapped action in both schemes, vertical writing, the print declaration and a button beside text in a flex row. The comparison with Bulma passed and the Baseline check kept its two warnings. The exploratory suite kept 236 passed and 7 skipped once the control study was pinned.
  - **The control study now loads the prototype copy.** One of its checks asserts the fixed height and the single line this step removed. [controls.html](controls.html) and its comparison with the guide's sizes use [prototype.css](prototype.css), as the accessibility study has since step 1.
  - **Added beyond the candidate.** Three declarations the [candidate](handoff.css) did not have, reported on 21 December 2026 with no objection. Each was measured first and none changes an ordinary control in horizontal writing.
    - white-space set to normal. The [control study's trial](controls.md#is-a-minimum-necessary) had it and the candidate dropped it. Without it a submit input with the button class kept its value on one line and cut it at the button's edge.
    - text-align set to center. A wrapped link's second line sat 49px left of centre while a native button centred its own. Bulma sets the same.
    - Logical padding. With the physical shorthand a control in vertical writing measured 48px thick, above the 2.5em the minimum promises.
  - **Found and decided.** The agreed overflow-wrap value, anywhere, let a button be squeezed to a few letters wherever its neighbours took its room. In an author's 260px flex row that does not wrap, Save draft took four lines in a 67px button where the prototype kept 108px. The owner chose flex-shrink set to 0 on 21 December 2026, from the three remedies in the [notes](../implementations.md#controls). Several buttons in such a row now overflow it where they would have wrapped. A table still squeezes a button, which is tracked under [Open, with no step yet](#open-with-no-step-yet).
  - **Print, as measured.** In Chromium's PDF output a card set across the edge of a sheet was split at seven of nine positions before the rule and at none after. A button was already whole without it. The established check reads only the declaration, since writing a PDF needs Chromium and a PDF reader.
- [x] **Step 4 · Local settings.** Done on 21 December 2026.
  - **Stylesheet.** Two rules. Every layout class sets --alma-gap to initial on itself and a grid does the same for --alma-column-min, so an inherited value is dropped and each var() falls back to that layout's default. A setting on the layout itself still applies.
  - **Guide.** The [Composition chapter](../../styleguide.html#composition) keeps its markup and its slider. The slider now moves the stack's own three items, and the row of cards and the cluster keep 1.5rem. Its note says so and names inherit as the way to follow a parent. The property reference tells an author to set both properties on the layout.
  - **Contracts.** [layout-gap](../tests.yaml) and grid-fit were reworded. The [implementation notes](../implementations.md#local-settings) gained a section on local settings, and the grid's notes no longer offer an ancestor. The agent skill tells an agent where to set a gap and to add a new layout to the reset.
  - **Validation.** The established suite keeps 147 checks and all pass. Three were rewritten first and failed on the previous stylesheet in every engine: the stack's gap against the nested layouts and the cards, a gap on the root, a section and a wrapper against a gap on the layout, and the grid's two settings from its chapter. They also cover an author's class, zero, inherit and --alma-space. The comparison with Bulma passed, the Baseline check kept its two warnings and the exploratory suite kept 236 passed and 7 skipped.
  - **The scope study now loads the prototype copy.** It compares inherited settings with local ones and only logs, so it passed while both sides had quietly become local. [card.html](card.html) and the [scope checks](scope.spec.cjs) use [prototype.css](prototype.css) and show the two policies apart again.
  - **Left for step 5.** A row does not read --alma-column-min yet, so only the grid resets it. The row joins that rule when it takes its 12rem minimum.
  - **Worth knowing.** --alma-gap on the root now does nothing. A site-wide change goes through --alma-space, which also moves card padding and block spacing, or through a selector that names the layouts.
- [x] **Step 5 · Columns.** Done on 21 December 2026.
  - **Stylesheet.** A row of columns is one wrapping flex line with an inline size of 100%. An unsized column starts at the row's minimum, 12rem unless --alma-column-min is set on the row, and takes any spare width. Five size classes set a share and one rule turns it into a starting width of (row + gap) × share − gap, never less than the minimum. The row joins the reset of --alma-column-min, and its minimum is registered as a length like its gap. The container query, the 48 threshold, the half's own rule, the rule for two halves, is-multiline and the column class's rule are gone.
  - **Guide.** The [Columns chapter](../../styleguide.html#columns) has four examples: equal columns with a third beside two thirds and a quarter beside two neighbours, a 34rem row where a half and one neighbour share a line and the other wraps, the nested name fields, and an address row that sets its own 8rem minimum for a quarter beside three quarters. Every example keeps Bulma's column class, so the comparison page shows the same markup on both sides, and the checks build their rows without it. The is-multiline example is gone and the closing note points to the grid. The property reference gives --alma-column-min both defaults. The [README](../../README.md) gained a paragraph on columns.
  - **Contracts.** [columns-grid](../tests.yaml) became columns-wrap and columns-stack-narrow became columns-item-minimum. columns-multiline is retired. columns-aligned-rows now names the grid. columns-unsized-equal, columns-sized-fraction, columns-gap-length, columns-two-halves, keyboard-operation and bulma-class-names were reworded or extended, so there are 52 expectations. The [implementation notes](../implementations.md#columns) replaced the section on column tracks with one on columns, and every link to it follows. The agent skill tells an agent when to use a row and how to add a size.
  - **Validation.** The ten column checks were rewritten first. Eight failed on the previous stylesheet in every engine, and the two that held were equal shares and the gap measured on the row, as the handoff found. All pass now. They cover every size, gap and position, shares that add up to a row at fractional widths, one column wrapping at a time, the minimum on the row and from an ancestor, an em minimum, both registrations removed, a sidebar, a box sized by its content, nested rows, the keyboard in both text directions and a row set not to wrap. The comparison with Bulma passed all six checks, now with a third, two thirds and a quarter in the compared example. The Baseline check reports three warnings, the two from before and the second registration the handoff predicted.
  - **The count went down.** The established suite has 129 checks, from 147. The layout study's six checks, 18 across the engines, moved to the exploratory suite, which grew from 243 to 261 with 254 passed and the same 7 skipped.
  - **The layout study is a record of its commit.** The handoff proposed retiring its four column checks. Once [layout.html](layout.html) loads [prototype.css](prototype.css) its other two checks describe the prototype as well, so all six moved together and still run against the page they were written for.
  - **Eight more studies now load the prototype copy.** The [dashboard](dashboard.html), [Grid recipes](grid-only.html) and their [fractions](fractions.html), [multiline](multiline.html), [columns](columns.html), [subgrid](subgrid.html), [stacking](stacking.html) and [width](widths.html) pages each use the prototype's columns as one side of a comparison. Eight of their checks failed in every engine until they were pinned, and the others only log. The everyday rows and the page study carry their own row and stay on the live stylesheet.
  - **Decided as the handoff recommended.** No column sized by its content, since a cluster holds items at their natural width. A row that must never split is one declaration on the row, which the guide's closing note names.
  - **Measured before writing.** Shares that add up to a row never tipped a column onto a new line through rounding: 1,892 widths, five gaps, three engines. The handoff's checks had not asserted that.
  - **Found.**
    - **The guide's preview is 9px short for two common rows.** A half beside two neighbours, and a quarter beside three quarters, need an 840px row at 12rem. At a 1280px window the guide's previews are 831px, so either row would show wrapped there, and Bulma shows both on one line. The examples avoid it: the rows in the first example fit in 624px, the half is in the row that wraps on purpose and three quarters is in the row with an 8rem minimum. At 11rem the same rows need 776px. The value stays as agreed. This is the tablet counterexample from the [handoff](handoff.md#third-finding--11rem-is-the-least-that-never-broke-a-word-and-12rem-buys-margin-on-phones-and-in-cards), met on a laptop.
    - **A float gives a row only the width of its words.** Three short cards in a floated box measured 294px and stacked. The prototype measured 0px there. The [notes](../implementations.md#columns) record it as a limit.
  - **Left as found.** The chapter teaches no recipe for shared tracks, row starts or subgrid, which the [principle on wrapping collections](#agreed-design-principles) asked it to keep. It is tracked under [Open, with no step yet](#open-with-no-step-yet).
- [x] **Step 6 · The page region and the text group.** Done on 21 December 2026.
  - **Stylesheet.** A page region is a grid of five tracks with named lines. Its children sit on the content lines, a child with is-wide on the wide lines and a child with is-full on the full lines. A full child is a subgrid, so its own children return to the same lines. The inset is the smaller of 4% and 1.5rem and the limit is 72rem, read from --alma-page-inset and --alma-page-limit. A prose group takes a maximum inline size of 32em, read from --alma-measure.
  - **Guide.** The [first example](../../styleguide.html#html) now sits in a page region, and its note says why. A new [Page chapter](../../styleguide.html#page) opens the layout section, with a prose group, a wide grid and a full figure in one region. Both previews drop the guide's own inline padding so the region supplies the edge. The property reference lists the three settings. The [README's](../../README.md) first snippet has a body with the page class.
  - **Contracts.** [page-lines](../tests.yaml) and prose-measure are new and focus-visible gained the page edge, so there are 54 expectations. The [implementation notes](../implementations.md#page-region) gained a section on the page region and the text group. The agent skill gives each page a region when it sets Alma up and tells an agent not to write its own wrapper.
  - **Validation.** Six new checks, written first, failed on the previous stylesheet in every engine. The established suite went from 129 to 147 and all pass. They place every kind of child at seven widths from 320 to 3440px, at two root sizes and in both text directions, then change the limit and the inset. They also cover a region that is a stack, a band that sticks, a float inside a child, the measure, the keyboard at the inline edge and the guide's own example. The comparison with Bulma passed and the Baseline check kept its three warnings. Subgrid and named lines raised none.
  - **Tested before writing, as Round A asked.** A full band with position set to sticky stayed at the top of the window in all three engines. A float does nothing on a direct child and works inside one. Print and content from a CMS are still untested.
  - **Added beyond the candidate.** Two declarations the [candidate](handoff.css) did not have, each measured first. The owner accepted both on 21 December 2026.
    - An inline margin of zero on a full child. A figure brings the browser's 40px. With them a full figure stopped 40px short of each edge and the three engines placed its picture and caption on different lines.
    - A column gap of zero on the region and on a full child, with the region's rules placed after the stack's. A region with the stack class used to lose its lines and squeeze its content into a 55px column. It now keeps them, and the stack's gap spaces its rows. The guide's example uses this, since a region has no rhythm of its own.
  - **Not adopted in this step.** Paragraph spacing of 1em inside the text group. It was still a proposal, so paragraphs there kept 1.5rem. The owner chose it afterwards, and the record is under [Open, with no step yet](#open-with-no-step-yet).
  - **Found.**
    - **Every direct child of a region fills its lines.** A button placed directly in one is as wide as the content. The guide's note, the README's snippet and the skill each put it in a paragraph.
    - **The region has no block inset.** A link on the first line at the very top of the window still loses about 3px of its indicator there. The check reads the inline edges, which the region owns.
    - **A limit of none breaks the region.** It is not a length, so the template becomes invalid and the content returns to the edges. 100% removes the limit and keeps the inset, and the reference says so.
    - **A picture reaches both edges only up to its own width,** and a figure or a quotation on the content lines keeps the browser's 40px margins.
- [x] **Step 7 · The guide itself.** Done on 21 December 2026. The stylesheet did not change.
  - **Text in rem.** Every font size in the guide's own styles is in rem, with the height of its bar, the width of its sidebar and its scroll offsets. The three media queries moved to em at the same widths, so a font preference changes the layout as zoom does. The brand's mark and the icons beside text grow with the text. Icon buttons, borders and paddings stay in pixels.
  - **Room in the navigation.** The navigation takes 6px of inline padding and the same negative margin, so its links stay where they were and the scrolling box no longer cuts their indicators. As a strip it now brings a focused link fully into view. Chromium and WebKit left a partly visible link where it was, which is how [Round C](access.md#eighth-finding--the-guide) found four links focused outside the strip.
  - **A pressed state in forced colours.** The pressed scheme button takes a 2px border inside the forced-colours media query, where its fill and shadow are gone.
  - **Contracts.** [styleguide-text-size](../tests.yaml) and styleguide-navigation-focus are new and styleguide-scheme-switch gained forced colours, so there are 56 expectations. The [implementation notes](../implementations.md#the-guides-own-chrome) gained a section on the guide's own chrome.
  - **Validation.** Four new checks, written first, failed on the previous guide in every engine. The established suite has 159 checks: 157 pass and 2 are skipped in WebKit, which has no font size setting to drive and does not paint forced colours under emulation. The checks read every text element at a 100% and a 200% root, open the guide at nine widths in Firefox and Chromium launched with a real 32px preference, reach each navigation link from the keyboard as a sidebar and as a strip, and photograph the scheme button in both states under forced colours. The comparison with Bulma passed and the Baseline check kept its three warnings. The exploratory suite kept 254 passed and 7 skipped.
  - **The same picture at the default size.** Screenshots of the whole guide with the previous styles and the new ones were compared pixel by pixel at eleven widths. From 801px up they are identical in all three engines. Below that every box is where it was. The strip is 6px wider at each end, which shows a little more of a link cut by its edge, and Chromium draws the strip's text with slightly different anti-aliasing.
  - **Two sizes are capped in the narrow layout.** At a 320px window with a 200% root the brand met the scheme control and the title ran under the illustration. The brand stops at 8.5vw and the title at 12vw. Neither cap applies at the default size.
  - **The study check on the live guide follows.** The [accessibility checks](access.spec.cjs) asserted that the guide's text stayed at 15, 15 and 13px under a 32px preference. They now assert 28, 30 and 26px and one pane at 1031px.
  - **Removed while there.** The two rules duplicated inside the 1030px query.
  - **Left for later.** Letting each chapter decide when the source sits beside its example, a review of the 800 and 540px changes, the 9px the previews lack for a half beside two columns at a 1280px window, and a current state for the navigation that survives forced colours. Its current link still differs by weight there. The first two are listed under [the guide's readers](#3-make-the-guide-respond-to-its-readers) and [responsive decisions](#responsive-decisions).

### Open, with no step yet

Work that an implementation step or a change to the specification exposed and no step owns. Each needs a decision before it has a scope. Add to this list whenever a step leaves something as found, and move an item into a step once it is decided.

- [x] **Paragraph spacing in a prose group.** Decided and done on 21 December 2026. Deferred to [step 6](#implementation) and not decided there. The [proposal](spacing.md) was 1em between paragraphs in place of 1.5rem, inside prose only, the scope Bulma's content class gives it. The owner said yes.
  - **Stylesheet.** Inside a prose group a paragraph directly followed by another takes 1em after it. A paragraph before a heading, a list or a card keeps 1.5rem, as the study's experiment did. The rule uses :has() and sits before the layout rules, so a stack's direct children still take its gap alone. The measure moved up with it.
  - **Guide.** The prose group in the [Page chapter](../../styleguide.html#page) gained a second paragraph, and its note names the distance.
  - **Contracts.** [prose-paragraphs](../tests.yaml) is new, so there are 57 expectations. The [notes on the text group](../implementations.md#text-group) describe the rule and what it leaves alone.
  - **Validation.** One new check and one extended, written first, failed on the previous stylesheet in every engine. The established suite has 162 checks: 160 pass and 2 are skipped in WebKit. The comparison with Bulma passed, the Baseline check kept its three warnings and raised none for :has(), and the exploratory suite kept 254 passed and 7 skipped. No study needed pinning. The [page study](page.html) already set 1em in its own styles.
  - **Left as found.** A hidden paragraph still counts as the next one. Lists, quotations and figures in a group have no rhythm of their own, which the coverage item below owns.
- [ ] **The top of a page region.** Found in [step 6](#implementation). The region clears the inline edges and adds no space above its first child. A link on the first line of a page with no masthead loses about 3px of its indicator at the top of the window. A block inset on the region, a note in the guide or leaving it with the author are the choices.
- [ ] **Figures and quotations on a page's lines.** Found in [step 6](#implementation). Both keep the browser's 40px inline margins and start that far in from the shared edge. Decide with the missing rules for lists, quotations and figures under coverage below.
- [ ] **Recipes in the Columns chapter.** Left by [step 5](#implementation). The agreed principle keeps the chapter as the place to teach explicit row starts, four shared tracks for halves and quarters, and subgrid. Each is author CSS on a grid, so an example needs a style attribute or a new class. The chapter now only points to the grid. The [multiline study](multiline.md) has the recipes. Decide whether the guide shows author CSS, and how, before adding them.
- [ ] **A button squeezed by a table.** Found in [step 3](#implementation). A button's label can break inside a word where a table cell, or an automatic track in an author's grid, takes its room. In a 220px table Save draft took four lines at 54 to 64px wide. The flex row is settled and this is not. The [notes](../implementations.md#controls) hold the measurements. Decide with the table.
- [ ] **Table.** Decided in direction by the [specification](../specifications.md#first-version), which since 20 December 2026 asks for element coverage close to Bulma's. Bulma has a table, so Alma gets one. Until then the [guide's table](../../styleguide.html#html) shows the browser's defaults. Still to settle in its own step: which of Bulma's five modifiers to carry, is-bordered, is-striped, is-narrow, is-hoverable and is-fullwidth, and the border and stripe colours on the surfaces [Round C](#later-rounds) tested.
- [ ] **The scrolling region around a table.** The guide's table sits in a region that sets overflow in a style attribute. Bulma's table-container is the same wrapper, automatic overflow and a maximum width of 100%, and the specification already asks for Bulma's name where the behaviour matches. So it arrives with the table under that name. A class cannot supply the label and the tabindex the region needs for keyboard users, so the example keeps those. Then replace the style attribute in the guide and the sentence about it in the [implementation notes](../implementations.md#long-words).
- [ ] **Coverage close to Bulma's.** The new sentence reaches past the table. Its owner settled the scope on 21 December 2026: Bulma's elements folder, for now. This is where Alma stands against [those elements](https://github.com/jgthms/bulma/tree/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements) at the commit in [UPSTREAMS.yaml](../../UPSTREAMS.yaml). The [implementation notes](../implementations.md#element-coverage) hold the mapping and [element-coverage](../tests.yaml) the expectation. Nothing here is scheduled. Each missing element needs a place in a step, or a recorded reason to leave it out.
  - **Covered.** button.
  - **Covered without a class.** Bulma's title, block and content style what Alma styles on plain HTML: headings, paragraph spacing, links and code. Lists, quotations and figures inside prose have no rule yet. The agreed text group, prose, sets a measure and is not Bulma's content.
  - **Partly covered.** image. The reset keeps an image inside its container. Bulma's fixed sizes and ratios have no equivalent.
  - **Missing.** box, delete, icon, loader, notification, progress, table and tag. The specification already names tags under [layout](../specifications.md#layout). It asks for close buttons under interactions too, so delete serves both scopes.
  - **Outside the agreed scope, for now.** If coverage later means everything Bulma styles, the list grows. Of its [form controls](https://github.com/jgthms/bulma/tree/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/form) Alma has input, and only normalises textarea and select. Checkbox, radio, file and the field and label helpers are missing. Of its [components](https://github.com/jgthms/bulma/tree/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/components) Alma has card. Breadcrumb, dropdown, menu, message, modal, navbar, pagination, panel and tabs are missing. Of its [layouts](https://github.com/jgthms/bulma/tree/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/layout) Alma has container, and the agreed page region does section's job. Hero, footer, level and media are missing. Columns and grid are covered.
  - **To watch.** The [size budget](../tests.yaml) is 50KB minified and the stylesheet is about 6KB today. The specification still leaves out Bulma's helper classes and asks Alma not to generate every combination of colour, spacing and breakpoint.
  - **Scope.** Agreed on 21 December 2026. Element means Bulma's elements folder, for now, which adds the eight missing classes. The wider reading would add about thirty and is set aside, not ruled out.
- [ ] **Interactions without JavaScript.** The [specification](../specifications.md#interactions-without-javascript) has asked for these since e91e726, and neither the notes nor the expectations reflected it until 21 December 2026. It names accordions, modals, close buttons, popovers, carousels and masonries and leaves the list open. This is a second scope beside Bulma's elements. It brings in a modal and something like a dropdown, which the elements folder alone would have left out. The [implementation notes](../implementations.md#interactions-without-javascript) map each to its native element and [interactions-without-script](../tests.yaml) holds the expectation. Nothing is built or scheduled.
  - **Tried once, outside this repository's tracked files.** A modal opened by a command button, a popover opened by popovertarget and two details elements sharing a name all worked with scripting disabled in Chromium 160, Firefox 162 and Playwright's WebKit 27.2. That trial used a source's own snippets and none of Alma's CSS, so repeat it in the styleguide before relying on it. It did not read the accessibility tree and used no touch device.
  - **Not tried.** A carousel and a masonry layout. For each, find what all three engines support before choosing a mechanism.
  - **Decided by the specification's owner on 21 December 2026.** Alma targets Baseline newly available features, with fallbacks for core functionality. Core is defined by feasibility: whatever can be made to work with widely available features is core and has to work with them. Whatever cannot is outside the core, is supported as newly available with no fallback, and is marked in the styleguide. A modal that opens without script is outside. Layout is core, so the sibling functions stay an enhancement however useful they become, which keeps [Round B's deferral](#later-rounds) of sibling-count(). The [implementation notes](../implementations.md#browser-support) and [baseline-core](../tests.yaml) now say so.
  - **Owed to the guide.** A way to mark an element as outside the core and name the feature it needs. Nothing needs the mark today. Design it with the first element that does, and keep it out of the copied HTML.
  - **To decide when scheduling.** Names where Bulma has none, for the accordion, the carousel and the masonry layout. Whether the modal and the popover take Bulma's modal and dropdown names when their markup and behaviour differ.

## Agreed design principles

**Design tokens inherit. Layout decisions stay local. Components share values when they should change together.**

Give each layout consistent defaults. A collection decides how much room its cards need and how far apart they sit. Each card decides how to arrange its own contents in the space it receives. When several layouts should change together, let the author make that relationship explicit, for example by referencing a shared design token. Matching numbers alone do not establish that relationship.

The [scope study](scope.md) records the evidence and a candidate implementation. The principle is agreed, and [step 4](#implementation) adopted its two resets.

**Design with Baseline Newly available features. Keep essential behaviour usable with Baseline Widely available CSS.**

Start with readable content, usable controls, visible focus and a layout that reflows in document order. Use newer capabilities to improve that experience. A featured card can become an ordinary full-width card when a span calculation is unavailable. Its meaning and actions must remain clear. Verify the enhanced and fallback paths, including narrow containers and enlarged text.

The [browser policy study](baseline.md) records the decision. This follows the [release policy](../specifications.md#accessibility-and-appearance). It does not make any particular enhancement a requirement.

**Prefer native layout algorithms over reproducing their decisions through CSS arithmetic.**

Give the browser the constraints it needs. For example, a collection can specify a preferred track width and a gap. Let Grid determine how many tracks fit. Calculating a width from a design requirement is useful. Independently predicting Grid’s answer on a child risks disagreement at fractional widths and under zoom, as the [rounding study](rounding.md) shows.

**Give collections a useful default density. Let each collection override it. Items must remain usable below their preferred width.**

An unconfigured grid should fit as many items across as its preferred track width allows. The [grid minimum study](minimum.md) keeps 14rem as a starting point for ordinary cards. A gallery can choose smaller thumbnails and a form can reserve more space. A narrow parent can still leave less room than requested, so components must be able to reflow.

**Let Grid align wrapping collections. Give specific compositions responsibility for row breaks, fractions and reserved spaces.**

Drop the dedicated is-multiline modifier from the planned API. Keep the Columns chapter and teach automatic grids, explicit row starts and subgrid there. Show four shared tracks as a recipe for halves and quarters. The [multiline study](multiline.md) explains when each is useful. Ordinary equal and fractional columns remain a separate question.

**Give layout gaps, component padding and paragraph spacing independent defaults. Share a spacing token only when those distances should change together.**

Ordinary grids and cards can both start at 1.5rem. Adjusting the gap between cards should leave their padding and prose rhythm alone. A compact theme can explicitly connect those values. The [spacing study](spacing.md) compares the effects and explores a type-relative default for prose.

**Preserve familiar single-line proportions as minimums. Let controls grow with their content and groups reflow before individual labels wrap.**

Give buttons and single-line inputs a minimum height of 2.5em. A cluster can move the action below its field. If the label still needs more room, the button grows vertically. Keep the input single-line and centre controls of unequal height when they share a line. The [control study](controls.md) compares natural sizing, a minimum and a fixed height.

**Give each region one inset. Let regions share their edges. Let content choose how far it extends.**

Keep the document fluid. A page region that opts in keeps its content off the edge and inside a common limit. Its children line up on shared grid lines. A figure or a collection can ask for more room without leaving that structure. Nested layouts add no inset of their own. Prose joins an opt-in text group with a font-relative measure. The [page study](page.md) compares the alternatives on one task. The handoff settled the values and the names, and [step 6](#implementation) adopted the region and the text group.

**Let a row of items wrap one at a time. Give each item a minimum and let a sized item keep its share.**

Use a flex line for items that belong on one line. Each item takes an equal part of the spare width and moves to the next line when it would drop below the row's minimum. A sized item keeps a half, a third or a quarter of the row beside the others. Grid aligns collections, page lines and anything that shares tracks across rows. A row that must never split is its composition's own decision. The [dashboard study](dashboard.md) and the [everyday rows](rows.md) compare the alternatives. The handoff settled the names and a 12rem minimum, and [step 5](#implementation) adopted the row.

## Design review before implementation

A decision records an agreed direction. A proposal still needs discussion. The [review rounds](#how-to-run-the-next-review) track what to investigate next.

Consider three pages side by side in the discussion. An article needs comfortable lines of text. A settings form may need room for labels and controls beside a sidebar. A gallery may benefit from using all the available width. Which constraints should all three share, and which belong to the content or its author?

### Who controls the available space?

The [first width review](widths.md) and [interactive study](widths.html) compare these five questions together. The [page study](page.md) settles questions 1, 2 and 5 on a single task.

1. **Page width.** What should stop a page growing? Should centring content imply a maximum width? Why should the article, form and gallery share a 60rem limit, if they should share one at all?
   - **Decision.** Keep the page fluid. A region opts into a centred, overridable limit that its children share. On [one page](page.md#second-finding--a-limit-buys-one-edge-and-pays-in-rows) a 72rem limit changed nothing below 1200px and cost rows above it. The [ultrawide study](ultrawide.md) gives no reason to make 60rem or 72rem universal. The default remains open and 60rem is provisional.
2. **Reading width.** Which blocks need a comfortable line length? Should prose establish its own measure while a figure, table or form on the same page can extend further?
   - **Decision.** Limit an opt-in group of prose with a class and a setting, leaving other elements free to grow. The [32em trial](widths.md#2-reading-width) gave about 66 characters per full line in one English sample. A limit on every paragraph narrowed form controls and [left a list item at 151 characters](page.md#sixth-finding--a-text-group-works-where-a-rule-on-paragraphs-does-not). 32em is provisional.
3. **Collection width.** If the items remain usable, should a collection keep adding tracks as space grows? When should item count or a preferred composition take precedence?
   - **Decision.** Let the ordinary grid fit as many tracks as the available space allows. A collection can choose a local limit. [Balancing a gallery](fill.md) or keeping a lone result small remains a composition choice. A page limit [does not make that choice](page.md#third-finding--no-boundary-protects-a-single-result) for the collection.
4. **Component width.** What is the first thing that becomes hard to use as space shrinks? When can the browser wrap items naturally, and when must several parts change together in response to their own available space?
   - **Decision.** Layout preferences stay local. The [card](card.md) arranges its parts in the space it receives. **Proposal.** Prefer natural wrapping and use a local size query when several parts need to change together. Exact transitions belong to the example until a recurring need emerges.
5. **Gutters.** Who owns the space at the edges of the viewport? How should a nested section preserve alignment without adding the same inset twice? How can one region span the full width?
   - **Decision.** Apply one inset per region through an opt-in [page grid with named lines](page.md#fifth-finding--four-ways-to-build-it-one-geometry). Body stays unpadded. At 520px the [second inset](widths.md#5-gutters) cost a grid column. A figure spans the full lines to reach the edge. The amount is provisional.

The 60rem cap first appeared in the experimental [weekend itinerary](layout.html#page) in commit bd49e77. Commit 81f97aa made it a framework default and a test expectation. At a 16px root it equals 960px, the first of [Bulma’s three desktop widths](https://bulma.io/documentation/layout/container/). Bulma chose widths divisible by 12 and 16. The history gives no reason for making that first width a universal limit in Alma.

### Which defaults have a reason to exist?

6. **Column stacking.** Why should two, three and seven columns all switch at max(48em, 48rem)? What must fit inside the narrowest track after gaps and padding, especially beside a half column? Consider the choice of threshold separately from how it responds to font size.
   - **Decision.** Keep a small dedicated row for sized items and build it as a flex line. Let its items wrap one at a time above a minimum the row can set, and drop the single threshold. The [comparison](stacking.html) shows why one threshold struggles. On [one dashboard](dashboard.md#seventh-finding--items-can-wrap-one-at-a-time-instead) wrapping never broke a word and stacked far less than a row that stays together. The [half among changing neighbours](grid-only.md#open-decision) keeps its share on that line. The specification's Layout section was changed to match.
7. **Grid minimum.** What content made 14rem a useful minimum? Would a photo, a card with a translated action and a field beside a button lead us to the same value independently?
   - **Decision.** Supply an overridable preference. Keep 14rem provisionally. The [comparison](minimum.html) shows why a track minimum cannot guarantee that every action fits.
8. **Multiline columns.** Which layouts require four shared tracks? What alignment should survive across rows, and when should the number of tracks be free to change?
   - **Decision.** Retire is-multiline from the planned API. Keep the Columns chapter. The [weekend comparison](multiline.html) shows when to start a new row, group items or reserve an empty place.
9. **Spacing.** Should card padding, layout gaps and the rhythm between paragraphs all start at 1.5rem? If an author changes one, which others should follow? Consider the difference between sharing an initial value and sharing a custom property.
   - **Decision.** Give the three roles independent defaults. **Proposal.** Try 1em between consecutive paragraphs in normal flow. The [reading samples](spacing.html) compare it with 1lh and 1.5rem. A public spacing scale remains open.
10. **Control height.** Is 2.5em a minimum, a preferred single-line proportion or a fixed constraint? What should stay aligned when a button wraps beside a single-line input?
    - **Decision.** Use 2.5em as a minimum. The [comparison](controls.html) shows why letting a label wrap inside a fixed-height button can still put text outside its boundary.

### What the checks establish

The review run passed all 117 established checks across Chromium, Firefox and WebKit. Step 1 added one check, step 2 four and step 3 five, so the suite now has 147. Step 4 rewrote three and added none. Step 5 rewrote the ten column checks and moved the layout study's six to the exploratory suite, which left 129. Step 6 added six, so the suite had 147 again. Step 7 added four for the guide's own chrome, which makes 159, two of them skipped in WebKit. Paragraph spacing in prose added one, which makes 162. Of 243 exploratory checks, 236 passed and 7 were skipped because that engine could not establish the result. With the layout study's checks there are 261. The two suites exercise different CSS. The first protects the current prototype. The second compares isolated alternatives and deliberately reproduces failures. The [page checks](page.spec.cjs) add one complete page for the width, inset, measure, collection and control decisions. The [dashboard](dashboard.spec.cjs) and [row](rows.spec.cjs) checks put the column decisions inside that page region. The [accessibility checks](access.spec.cjs) put a link, a focused control and a field on coloured cards and run the agreed patterns in right-to-left text, vertical writing, forced colours, enlarged text and print. The [handoff checks](handoff.spec.cjs) set each open value on those study pages and run the candidate stylesheet under its proposed names.

When implementation begins, revisit these [expectations](../tests.yaml) alongside the [implementation notes](../implementations.md). The [handoff report](handoff.md#expectations-to-change) sorts every expectation into unchanged, extend, reword, replace, retire or new, from a run of the established checks against the candidate.

- **Local settings.** Review layout-gap, grid-fit and columns-gap-length. Hold a card’s width constant while changing the outer gap and track minimum. Check that the card’s layout, padding and text spacing remain independent. Then change its available width and verify that it reflows.
- **Alignment.** Preserve columns-aligned-rows for the grid. Replace the provisional four-track requirement in columns-multiline with examples that test the intended edges, source order and incomplete rows.
- **Ordinary columns.** Replace columns-grid with checks on the relationship: equal shares, a stated share beside unsized items and wrapping in source order. Replace the 48 threshold in columns-stack-narrow with the item minimum and one-at-a-time wrapping. Extend columns-sized-fraction to thirds and quarters and review its lone half. Review columns-two-halves, where an unsized third item now fills the next line. Keep columns-unsized-equal, columns-gap-length and bulma-class-names. The [implementation notes](../implementations.md#columns) on containment no longer apply to a flex line. The 100% starting width still does, as the [candidate](handoff.md#first-finding--the-candidate-breaks-what-the-decisions-changed-and-nothing-else) showed beside a sidebar.
- **Page composition.** Keep container-width, since the container still adds no padding. Review it if the default limit changes. Add expectations for the page lines: one inset per region, children on shared lines, a full child reaching both edges and a nested region that adds no inset. Add the text group’s measure and its handling of an unbroken word. Extend focus-visible to a control at the page edge.
- **Controls.** Keep the ordinary geometry checks. Extend cluster-wrap, keyboard-operation and focus-visible to a translated action wider than its own line. Verify the full label, control bounds, input editing and focus against the actual surrounding surface.
- **Accessibility.** Extend contrast-built-in and contrast-custom from button labels to a link, a focus indicator and a field boundary on a card, on all three colour paths. Review colour-local-scope, since a card no longer passes its colour to its controls. Name the surfaces in focus-visible. Add select, textarea and the cap on fields and media to normalisation-consistent. Add expectations for a long word at 320px and for boundaries and indicators in forced colours. The [report](access.md#expectations-this-would-affect) lists each one.

### How to decide

For each question, describe the desired behaviour in plain language, give an example where it helps and a counterexample where it gets in the way. Decide whether it belongs in Alma’s defaults, an optional pattern or the author’s page. Record any unresolved trade-off before choosing a number, unit or selector.

The existing material is enough for this discussion. [Every Layout’s Axioms](https://every-layout.dev/rudiments/axioms/) uses reading width to explore the scope of a design rule. [CUBE CSS on composition](https://cube.fyi/composition.html) examines what a layout should control about its children. [GOV.UK’s layout guidance](https://design-system.service.gov.uk/styles/layout/) offers a concrete example of when content warrants a wider page. Return to these sources if a specific question remains open.

The numbered sections below are reference notes and candidate experiments. Follow the [review rounds](#how-to-run-the-next-review) for the order of work. Interpret any suggested changes to the guide or established tests as future implementation work.

## 1. Let controls grow with their content

The [control rules](../../alma.css) set a height of 2.5em and prevent button labels from wrapping. The cluster can move a button onto a new line, but the label can still be wider than that line.

In a 240px cluster, “Save changes and continue” fitted at a 16px root. At 20px the cluster needed 286–287px, at 24px it needed 339px and at 32px it needed 451–452px. A trial with automatic button height, a minimum block size of 2.5em, a maximum inline size of 100%, normal white space and overflow-wrap anywhere kept the cluster within 240px. All existing [button examples](../../styleguide.html#buttons) retained their dimensions at the default font size.

The [control study](controls.md) completed the following experiments. The framework adopted its rules in [step 3](#implementation).

- [x] Add narrow examples with a short action, a long translation and an unbroken label. Try both a cluster and a button group. Keep the text input single-line.
- [x] Test the trial rules in all three engines. Let the action move to its own line before wrapping the label. Check keyboard focus, text spacing and whether very tall buttons still look acceptable.
- [x] Check the existing 30, 40, 50 and 60px single-line heights at a 16px root and compare the ordinary controls with Bulma. Exercise larger fonts independently of viewport width.

## 2. Give prose a comfortable line length

Alma sets body text to 1rem with a line height of 1.5. Paragraphs fill their containing block. The [container](../../styleguide.html#composition) centres a layout up to 60rem wide. A standalone paragraph can be wider still. The guide limits notes to 72ch and the [layout study](layout.html) limits its section descriptions to 76ch.

Aim for about 66 characters per full line of sustained English prose, including spaces, following the [US Web Design System](https://designsystem.digital.gov/components/typography/). Short labels, narrow cards and the last line of a paragraph have different constraints. [WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html) is an AAA criterion about providing a way to limit lines to 80 characters or glyphs, or 40 for CJK. It allows other defaults.

### Measurements

At a 1440px viewport and 16px root, render the nine ordinary paragraphs of at least 250 characters from the [specification](../specifications.md) after replacing Markdown links with their labels. Exclude headings and lists. Group characters by rendered line using DOM ranges, trim outside whitespace and omit each paragraph’s last line from averages. Repeat with Allo Friendly and macOS system-ui in Chromium, Firefox and WebKit.

- At 60rem, full lines averaged 126–129 characters across the six runs. The longest reached 137.
- At 32em, the averages were 65.6 with Allo and 66.6 with system-ui. The longest line had 74 characters.
- At 52ch, averages ranged from 65.1 to 68. The longest line also had 74 characters. A [ch measures the advance of the zero glyph](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length#ch), which is wider than many letters and spaces in these fonts.
- In the actual guide, the 14 notes at 72ch averaged 87–95 characters on non-final lines. The longest line including final lines reached 100. Trying 32em with 1rem text brought those averages to 59–66 and the longest line to 72.

These are sample measurements. Wording, typeface, script and wrapping all affect the result.

- [ ] Start with max-inline-size of 32em on guide notes. Compare 52ch and 32em on a long-form example with headings, paragraphs, lists, links and inline code. Check how the text reads before and after the font loads.
- [x] Try an opt-in prose wrapper alongside a wider grid or form. A global paragraph cap would also constrain paragraphs used to group full-width inputs in the [guide](../../styleguide.html#inputs). The [page study](page.md#sixth-finding--a-text-group-works-where-a-rule-on-paragraphs-does-not) compared the two.
- [x] Check narrow screens, enlarged text, another language and unbroken URLs. Test that prose shrinks to fit and wide siblings retain their space. Avoid exact line-break assertions tied to a single font or platform. The page study covered these on one page. An unbroken word overflowed in the prototype until [step 1](#implementation).

## 3. Make the guide respond to its readers

With Firefox’s default font set to 32px, Alma’s ordinary button text grew to 32px. Desktop navigation and descriptions stayed at 15px and source text at 13px. At a 1030px viewport the native name input had a 704px preview. Increasing the viewport to 1031px activated the two-pane example layout, leaving a 352px preview with 130px of overflow.

The [accessibility study](access.md#eighth-finding--the-guide) reproduced this with a real 32px preference and tried the remedies in memory at eight widths. Capping the field alone removed the overflow, and [Round C](#later-rounds) put that cap in the framework's base. The chapter query alone did not remove it at 320 and 390px. [Step 1](#implementation) added the cap to the reset. The guide's own layout is unchanged.

- [x] Move guide typography and shared spacing to rem. Use em for details that should follow local text. Check the sticky header, navigation, scroll offsets, copy controls, source listings and property reference together. [Step 7](#implementation) moved the text, the bar, the sidebar and the scroll offsets, and left paddings and gaps in pixels.
- [x] Give the [plain text input](../../styleguide.html#html) a maximum inline size of 100% in the example or in a carefully scoped base rule. Keep the copied markup faithful and preserve native behaviour. Avoid a guide-only rule that changes controls inside previews. Step 1 put it in the reset for every input, select and textarea.
- [ ] Let each chapter’s available inline size decide when the example and source fit side by side. Start with one track and trial two above 44rem. Preserve deliberately wide examples, move divider and corner changes with the layout and handle the introductory illustration separately. Remove the duplicated details and summary rules at 1030px.
- [x] Repeat the trial at 320, 390, 800, 801, 1030, 1031, 1280 and 1440px with 16, 20 and 32px roots. Combining the input cap and chapter query removed the measured page and input-preview overflow in these cases. Also check actual browser font preferences, [text enlargement](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) and [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).

## 4. Check contrast inside themed components

Inserting an ordinary link in the [lavender Lisbon card](../../styleguide.html#cards) gave the card text 15.81:1 contrast in both schemes. The link and its outline had 4.83:1 in light mode and 1.31:1 in dark mode. Both use the page’s focus colour while the card keeps its pale background. The light input border measured 1.93:1 against white.

The [accessibility study](access.md) completed the first two experiments and exercised the third. The failure is wider than this card. Without contrast-color() every card fails in the dark scheme, and a primary button inside any coloured card loses its fill. The [Round C decisions](#later-rounds) record the remedies, and [step 2](#implementation) put them in the stylesheet.

- [x] Add a card with an inline link and a focusable control. Try light and dark surfaces in both schemes, including the colour fallbacks. Compare an underlined link inheriting the card’s text colour with a separate local link colour.
- [x] Test focus indicators against the surrounding surface. Check 4.5:1 for ordinary text and 3:1 for the focus indicator. Assess the input boundary wherever it identifies the field, following [non-text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).
- [x] Exercise forced colours and keyboard navigation. Extend the [colour checks](../../tests/colour.spec.cjs) beyond button labels and the [guide checks](../../tests/guide.spec.cjs) beyond the presence of a solid outline. Step 2 extended the colour checks to links, indicators, field borders and a card's edge under forced colours.

## 5. Retain the useful exceptions

### Absolute lengths

The [framework](../../alma.css) contains eleven pixel lengths across seven lines. Keep them for now.

- The 3px focus outline and 3px offset give a consistent visible edge and separation.
- A 1px control border and three matching subtractions in the padding preserve the intended em-based insets. Change these together.
- The input’s 1px offset and 2px blur, the button’s 1px offset and 3px blur and the card’s 1px edge stay fine as text grows. The larger card shadow already scales in em.

The guide, comparison page and layout study contained 119, 108 and 124 explicit absolute lengths respectively. Keep pixel measurements for experimental widths, reported dimensions and comparison tolerances. Review text and spacing first. The number of pixel values is an inventory, not a quality target.

### Responsive decisions

Alma has no media queries. Flexbox wraps controls, Grid fits collections and a named container query handles deliberate column arrangements. Step 5 removed that query, so what follows describes the prototype. The current condition inline-size > max(48em, 48rem) accounts for both row text and root-sized controls. The [layout study findings](layout.md#choosing-units) explain that choice and how cqi measures the row from a half column. Whether 48 is the right multiplier across layouts remains open. The two colour guards are feature queries.

- [ ] Review the guide’s 800px and 540px page changes after moving example layout out of the 1030px query. Try font-relative thresholds where text determines fit. [Media query units](https://www.w3.org/TR/mediaqueries-4/#units) use initial values, so changing the author’s root rule alone cannot test a browser font preference.
- [ ] Resize the whole guide across the navigation change, as in [Powell’s sidebar example](https://www.youtube.com/watch?v=FNxoKhpEegA&t=1176s). At 800, 801 and 812px the full-width grid measured 682, 462 and 472px, going from two columns to one and back to two. Trying 52em for the navigation kept two columns either side of the change in all three engines at default size. Recheck the range with larger text and revised gutters before choosing a threshold.
- [ ] Review the [comparison page](../../comparison.html) at 860px and 540px and its frame readouts at 520px, 356px and 220px. Preserve exact 390px and 900px test viewports. Review the [study](layout.html) toolbar and page at 820px and 480px.
- [ ] Keep viewport queries for page-wide composition when needed. Use media queries for environmental preferences when there is a behaviour to adapt. The core already follows colour schemes through color-scheme and light-dark() and has no motion to suppress.

## 6. Explore before adding more API

- [ ] Compare the free [Switcher](https://every-layout.dev/layouts/switcher/) and [Sidebar](https://every-layout.dev/layouts/sidebar/) patterns with the existing study. Try a two-panel layout, a narrow nested form and a dense row. Record when wrapping alone suffices and when several descendants need to change together. Keep the known case where eleven neighbours beside a half get about 4.4px each visible in the study.
- [ ] Use [Repeat, Auto, MinMax](https://web.dev/articles/one-line-layouts) as a reference for the existing grid. Prioritise examples that compare intrinsic sizing with a container query on the same content, including the effect of containment on a flex item’s intrinsic size.
- [x] Try logical sizes on controls and cards with actual vertical writing and right-to-left examples. The [accessibility study](access.md#seventh-finding--the-agreed-patterns-held) did. Keep rem for the shared type and spacing scales, em for local proportions and lh for gaps tied to a line. Revisit rlh only if the root line height becomes intentional.
- [ ] Test cap for icons, ch for numeric fields and dynamic or small viewport units when a full-height component exists. Evaluate text trimming and content-sized fields as enhancements against the release support policy. Check fluid headings at enlarged text sizes before changing the current rem scale.

### Should a gallery balance its rows?

[Kevin Powell’s gallery](https://www.youtube.com/watch?v=UYgFF47blb0&t=212s) uses the number of direct children to choose a composition. For Alma, try using the count to set a maximum number of columns while auto-fit decides how many fit. Keep the general grid and half-column sizing unchanged during the study.

- [ ] Compare four photos with four ordinary cards in the [layout study](layout.html#collection). In a three-engine trial with the default minimum and gap, the gallery kept one column through 471px and fitted two at 472px. At 900px it gave two rows of two 438px cards where the grid gave three plus one. At 968px the grid fitted all four across. Decide whether to lift the two-column limit when a single row fits.
- [ ] Repeat inside the 60rem container. [Start with the minimum card width](https://www.youtube.com/watch?v=FNxoKhpEegA&t=1204s) and include gaps. Four 14rem tracks plus three 1.5rem gaps need 60.5rem. Compare two pairs with a local 1rem gap that allows four across. Check the effect on nested layouts before changing any defaults.
- [ ] Try one through seven items, including six in two rows of three. Hide and restore the first and last cards, include a non-card child and nest another grid. Check which children should count and whether the inner grid keeps its own minimum. Repeat with custom minima, relative gaps and larger text before considering an opt-in gallery rule.

## Finishing each change

Use this section only during an authorised implementation phase.

Start with the complete [styleguide](../../styleguide.html). Add the smallest example that exposes the issue, then exercise the proposed change in Chromium, Firefox and WebKit. Run npm test and npm run compatibility for stylesheet changes, plus npm run compare for geometry changes. The review baseline was 117 passing tests and two existing compatibility warnings concerning @property and the inner relative-colour guard. After step 7 it is 157 passing tests with 2 skipped in WebKit, and three warnings, the third being the row's registered minimum.

Move adopted decisions into [implementation notes](../implementations.md) and verifiable expectations into [tests.yaml](../tests.yaml). Keep experiments and unresolved choices here.
