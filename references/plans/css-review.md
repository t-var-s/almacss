# Alma CSS review: what is still open

21 December 2026 · Review closed · Its seven implementation steps are done and folded into the project

The design review of December 2026 is complete. Everything it decided and implemented now lives in the project's own documents, and this file keeps only what is still open.

- **Decisions.** The [implementation notes](../implementations.md) open with the [nine agreed principles](../implementations.md#design-principles) and describe each decision in the section it belongs to, with what it costs and what was measured.
- **Expectations.** [tests.yaml](../tests.yaml) holds what must hold, 58 expectations in all.
- **Evidence.** The studies in this folder stay as they are. The notes explain [how to run them](../implementations.md#studies) and which ones load a copy of the prototype.
- **History.** The [record](#record) lists the rounds and the steps with their commits.

Nothing below is scheduled. Each item needs a decision from the specification's owner before it has a scope. When one is decided and implemented, move it into the notes and the expectations and delete it here.

## Open decisions

- [ ] **Table.** Decided in direction by the [specification](../specifications.md#first-version), which asks for element coverage close to Bulma's. Bulma has a table, so Alma gets one. Until then the [guide's table](../../styleguide.html#html) shows the browser's defaults. Still to settle: which of Bulma's five modifiers to carry, is-bordered, is-striped, is-narrow, is-hoverable and is-fullwidth, and the border and stripe colours on the surfaces the accessibility review tested.
  - **The scrolling region around a table.** The guide's table sits in a region that sets overflow in a style attribute. Bulma's table-container is the same wrapper, automatic overflow and a maximum width of 100%, and the specification asks for Bulma's name where the behaviour matches. So it arrives with the table under that name. A class cannot supply the label and the tabindex the region needs for keyboard users, so the example keeps those. Then replace the style attribute in the guide and the sentence about it in the [notes](../implementations.md#long-words).
  - **A button squeezed by a table.** A button's label can break inside a word where a table cell, or an automatic track in an author's grid, takes its room. In a 220px table Save draft took four lines at 54 to 64px wide. The flex row is settled and this is not. The [notes](../implementations.md#controls) hold the measurements.
- [ ] **Coverage close to Bulma's.** The owner settled the scope on 21 December 2026: Bulma's elements folder, for now. The [notes](../implementations.md#element-coverage) hold the mapping and [element-coverage](../tests.yaml) the expectation. Each missing element needs a place in a step, or a recorded reason to leave it out.
  - **Missing.** box, delete, icon, loader, notification, progress, table and tag. The specification already names tags under [layout](../specifications.md#layout). It asks for close buttons under interactions too, so delete serves both scopes.
  - **Partly covered.** image. The reset keeps an image inside its container. Bulma's fixed sizes and ratios have no equivalent.
  - **Lists, quotations and figures.** Alma styles headings, paragraph spacing, links and code on plain HTML and has no rule for these three. A figure or a quotation on a page's content lines keeps the browser's 40px inline margins and starts that far in from the shared edge. Neither has a rhythm of its own in a prose group. Decide the three together.
  - **Outside the agreed scope, for now.** If coverage later means everything Bulma styles, the list grows. Of its [form controls](https://github.com/jgthms/bulma/tree/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/form) Alma has input, and only normalises textarea and select. Checkbox, radio, file and the field and label helpers are missing. Of its [components](https://github.com/jgthms/bulma/tree/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/components) Alma has card. Breadcrumb, dropdown, menu, message, modal, navbar, pagination, panel and tabs are missing. Of its [layouts](https://github.com/jgthms/bulma/tree/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/layout) Alma has container, and the page region does section's job. Hero, footer, level and media are missing. Columns and grid are covered.
  - **To watch.** The [size budget](../tests.yaml) is 50KB minified and the stylesheet is about 6KB today. The specification leaves out Bulma's helper classes and asks Alma not to generate every combination of colour, spacing and breakpoint.
- [ ] **Interactions without JavaScript.** The [specification](../specifications.md#interactions-without-javascript) names accordions, modals, close buttons, popovers, carousels and masonries and leaves the list open. The [notes](../implementations.md#interactions-without-javascript) map each to its native element and sort it by the [support policy](../implementations.md#browser-support). [interactions-without-script](../tests.yaml) holds the expectation. Nothing is built.
  - **Tried once, outside this repository's tracked files.** A modal opened by a command button, a popover opened by popovertarget and two details elements sharing a name all worked with scripting disabled in Chromium 160, Firefox 162 and Playwright's WebKit 27.2. That trial used a source's own snippets and none of Alma's CSS, so repeat it in the styleguide before relying on it. It did not read the accessibility tree and used no touch device.
  - **Not tried.** A carousel and a masonry layout. For each, find what all three engines support before choosing a mechanism.
  - **To decide when scheduling.** Names where Bulma has none, for the accordion, the carousel and the masonry layout. Whether the modal and the popover take Bulma's modal and dropdown names when their markup and behaviour differ.
- [ ] **A pressed and a current state.** Alma has no vocabulary for either. The accessibility review asked for one before the first component that needs it. An outline or a border survives forced colours and a shadow does not. The guide's scheme control now takes a border there, and its navigation still marks the current chapter by weight alone.
- [ ] **The top of a page region.** The region clears the inline edges and adds no space above its first child. A link on the first line of a page with no masthead loses about 3px of its indicator at the top of the window. A block inset on the region, a note in the guide or leaving it with the author are the choices.
- [ ] **A public spacing scale.** The three roles of spacing have independent defaults and one shared token, --alma-space. Whether Alma publishes steps of a scale is undecided. The [spacing study](spacing.md#recommendation-and-alternatives) has the alternatives.
- [ ] **When several parts of a component change together.** Proposed and not agreed: prefer natural wrapping, and use a local size query only when several parts must change at once. Exact transitions belong to the example until a need recurs. The [card study](card.md) is the starting point.
- [ ] **A tinted link on a coloured card.** A link there takes the card's text colour, so only its underline sets it apart. A link that keeps some of the page's link colour was not tried.
- [ ] **The grid's minimum.** 14rem is a provisional starting point, kept because nothing measured argued for another value. The row's 12rem and the page's 72rem were chosen against it.

## Owed to the guide

Decisions that named an example the styleguide does not show yet, and work on the guide's own layout that step 7 left.

- [ ] **Recipes in the Columns chapter.** The [principle on wrapping collections](../implementations.md#design-principles) keeps the chapter as the place to teach explicit row starts, four shared tracks for halves and quarters, and subgrid. Each is author CSS on a grid, so an example needs a style attribute or a new class. The chapter only points to the grid. The [multiline study](multiline.md) has the recipes. Decide whether the guide shows author CSS, and how, before adding them.
- [ ] **A dark band that sets its own scheme.** A focus indicator on a background Alma cannot see stays with the author, and the accessibility review asked the guide to show color-scheme on a dark band, which took a link there from 2.49:1 to 9.2:1.
- [ ] **A collection that keeps its scale, and a figure with a height limit.** Both stay with the author and the page review asked for an example of each: a filtered collection whose one result does not grow to its line, and a figure at both edges that stops growing taller.
- [ ] **A mark for an element outside the core.** A way to say that an element needs a feature that is only newly available, and to name it. Nothing needs the mark today. Design it with the first element that does, and keep it out of the copied HTML.
- [ ] **The guide's layout on Alma's own classes.** The specification asks the guide's layout to use Alma's components where it can. Its notes and property descriptions are now prose groups, which the [notes](../implementations.md#the-guides-own-chrome) describe. Its shell, chapters and examples still use none of the page region or the stack.
- [ ] **Two notes in a row.** The guide gives a note no margin, so two consecutive notes read as one paragraph with a line break. The Page, Composition and Grid chapters each open with such a pair. A prose group would set them 1em apart.
- [ ] **Let each chapter decide when the source sits beside its example.** Start with one track and try two above 44rem of the chapter's own inline size. Preserve deliberately wide examples, move the divider and corner changes with the layout and handle the introductory illustration separately.
- [ ] **The guide's 50em and 33.75em changes.** Review them once the example layout no longer depends on the window. Resize across the navigation change: at 800, 801 and 812px the full-width grid measured 682, 462 and 472px, going from two columns to one and back to two. A navigation change at 52em kept two columns either side in all three engines at the default size. Recheck with larger text first.
- [ ] **Previews 9px short at a 1280px window.** A half beside two neighbours, and a quarter beside three quarters, need an 840px row at 12rem. The guide's previews are 831px there, so its examples avoid both rows.
- [ ] **A current chapter that survives forced colours.** The navigation's current link differs only by weight there. Decide with the pressed and current state above.
- [ ] **The comparison page and the layout study.** Review the [comparison page](../../comparison.html) at 860 and 540px and its frame readouts at 520, 356 and 220px, keeping the exact 390 and 900px test viewports. Review the [layout study's](layout.html) toolbar and page at 820 and 480px.

## Open experiments

Candidate experiments from the review that nothing has needed yet. None is a commitment.

- [ ] **Switcher and Sidebar.** Compare the free [Switcher](https://every-layout.dev/layouts/switcher/) and [Sidebar](https://every-layout.dev/layouts/sidebar/) patterns with the row of columns. Try a two-panel layout, a narrow nested form and a dense row. Record when wrapping alone is enough and when several descendants need to change together.
- [ ] **Intrinsic sizing against a container query.** Use [Repeat, Auto, MinMax](https://web.dev/articles/one-line-layouts) as a reference for the grid. Compare intrinsic sizing with a container query on the same content, including what containment does to a flex item's intrinsic size.
- [ ] **Other units.** Test cap for icons, ch for numeric fields and dynamic or small viewport units when a full-height component exists. Weigh text trimming and content-sized fields as enhancements against the support policy. Check fluid headings at enlarged text sizes before changing the rem scale. Revisit rlh only if the root line height becomes intentional.
- [ ] **Should a gallery balance its rows?** [Kevin Powell's gallery](https://www.youtube.com/watch?v=UYgFF47blb0&t=212s) uses the number of direct children to choose a composition. Try using the count to set a maximum number of columns while auto-fit decides how many fit. The [fill study](fill.md) is the starting point.
  - Compare four photos with four ordinary cards. In a three-engine trial with the default minimum and gap, the gallery kept one column through 471px and fitted two at 472px. At 900px it gave two rows of two 438px cards where the grid gave three plus one. At 968px the grid fitted all four across. Decide whether to lift the two-column limit when a single row fits.
  - Four 14rem tracks plus three 1.5rem gaps need 60.5rem. Compare two pairs with a local 1rem gap that allows four across.
  - Try one through seven items, including six in two rows of three. Hide and restore the first and last cards, include a child that is not a card and nest another grid. Check which children should count. Repeat with custom minimums, relative gaps and larger text before considering an opt-in rule.
  - sibling-count() could do the counting. It counts hidden items and miscounted in Firefox 162, and under the [support policy](../implementations.md#browser-support) it can only enhance a layout that already works.

## Still to verify

What the review's evidence does not cover. The [notes](../implementations.md#accessibility-review) keep the full list.

- A screen reader, a Windows contrast theme, text-only zoom and Safari's text settings.
- Print outside Chromium's PDF output, and a page region in print.
- Content from a CMS on a page region's lines.
- Minimum browser versions for the core and for everything, which are derived at each release.

## Record

The full text of the plan as it stood when the last step finished is in the repository's history at ee3f031. Each study's report keeps its own findings and the decisions taken from it.

- **The review.** The prototype was reviewed at c9ec0d9. Ten questions about who controls the available space and which defaults have a reason to exist became the [nine principles](../implementations.md#design-principles). The [width](widths.md), [ultrawide](ultrawide.md), [stacking](stacking.md), [minimum](minimum.md), [multiline](multiline.md), [spacing](spacing.md), [control](controls.md), [card](card.md) and [scope](scope.md) studies answered them.
- **Round A, page composition.** Agreed on 18 December 2026 from the [page study](page.md). An opt-in page region with one inset, a shared limit and named lines, and an opt-in text group. Now in the notes under [page region](../implementations.md#page-region).
- **Round B, ordinary columns.** Agreed on 18 December 2026 from the [dashboard](dashboard.md) and the [everyday rows](rows.md). A row that wraps one item at a time, built as a flex line, with Bulma's size names. The specification's layout section was reworded to match. Now under [columns](../implementations.md#columns).
- **Round C, accessibility and robustness.** Agreed on 20 December 2026 from the [accessibility study](access.md). Remedies for colour inside cards, the field's boundary, long words and ordinary elements, with a list of accepted risks. Now under [accessibility review](../implementations.md#accessibility-review).
- **The design handoff.** Agreed on 20 December 2026 from the [handoff report](handoff.md) and its [candidate stylesheet](handoff.css). A 72rem limit, a 12rem row minimum, an inset of the smaller of 4% and 1.5rem, a 32em measure, 58% for a field's border and every name.
- **Seven implementation steps,** each ending with the guide, the notes, the expectations and the checks agreeing.
  1. Ordinary HTML, on 20 December 2026 at 176b4d4.
  2. Colour inside cards and the field's boundary, at 0fd6ff8.
  3. Controls, at 86c16ef.
  4. Local settings, at 9d7ab22.
  5. Columns, at 72a4839.
  6. The page region and the text group, at 8205e57.
  7. The guide itself, at b7acbf0.
- **After the steps.** Paragraphs in a prose group one em apart, at ee3f031. The owner also confirmed the 78% on a field's hover and the two declarations step 6 added beyond the candidate.
