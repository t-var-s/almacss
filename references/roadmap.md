# Alma roadmap

The [December CSS review](../research/review/css-review.md) is complete. These items are unscheduled. The specification owner decides their scope. When a change lands, record the decision in the [implementation notes](implementations.md), update the [expectations](tests.yaml) and remove the item here.

- [Framework decisions](#open-decisions) cover elements, interactions and defaults.
- [Styleguide work](#owed-to-the-guide) covers missing examples and the guide's layout.
- [Optional experiments](#open-experiments) collect questions worth testing when a use case arises.
- [Verification](#still-to-verify) and [release preparation](#release-preparation) cover the gaps between the prototype and a release.

## Open decisions

### Element coverage

- [ ] **Coverage close to Bulma's.** The [agreed scope](../research/review/css-review.md#scope-of-the-bulma-comparison) is Bulma's elements folder. The [notes](implementations.md#element-coverage) hold the mapping and [element-coverage](tests.yaml) the expectation. Each missing element needs a place in a step, or a recorded reason to leave it out.
  - **Missing.** box, delete, icon, loader, notification, progress, table and tag. The specification already names tags under [layout](specifications.md#layout). It asks for close buttons under interactions too, so delete serves both scopes.
  - **Partly covered.** image. The reset keeps an image inside its container. Bulma's fixed sizes and ratios have no equivalent.
  - **Lists, quotations and figures.** Alma styles headings, paragraph spacing, links and code on plain HTML and has no rule for these three. A figure or a quotation on a page's content lines keeps the browser's 40px inline margins and starts that far in from the shared edge. Neither has a rhythm of its own in a prose group. Decide the three together.
  - **To watch.** The [size budget](tests.yaml) is 50KB minified and the stylesheet is about 6KB today. The specification leaves out Bulma's helper classes and asks Alma not to generate every combination of colour, spacing and breakpoint.
- [ ] **Table.** Add a table and a table-container. Decide which of Bulma's modifiers to support (is-bordered, is-striped, is-narrow, is-hoverable and is-fullwidth). Test borders and stripes on the surfaces in the [accessibility study](../research/accessibility/access.md).
  - Replace the inline overflow style in the [guide](../styleguide.html#html) with table-container and update the [notes](implementations.md#long-words). Keep the region's label and tabindex in the HTML.
  - Decide how to handle a button squeezed by a table cell or an automatic grid track. In a 220px table, [Save draft wrapped to four lines](implementations.md#controls) at 54 to 64px wide.

### Native interactions and states

- [ ] **Interactions without JavaScript.** The [specification](specifications.md#interactions-without-javascript) names accordions, modals, close buttons, popovers, carousels and masonries and leaves the list open. The [notes](implementations.md#interactions-without-javascript) map each to its native element and sort it by the [support policy](implementations.md#browser-support). [interactions-without-script](tests.yaml) holds the expectation. Nothing is built.
  - **Tested in isolation.** The [disclosure trial](../research/interactions/disclosure.md) covered a modal, popovers and an accordion without Alma. Repeat it in the styleguide with scripting disabled. Check focus, scrolling, touch and assistive technology.
  - **Not tried.** A carousel and a masonry layout. For each, find what all three engines support before choosing a mechanism.
  - **To decide when scheduling.** Names where Bulma has none, for the accordion, the carousel and the masonry layout. Whether the modal and the popover take Bulma's modal and dropdown names when their markup and behaviour differ.
- [ ] **A pressed and a current state.** Alma has no vocabulary for either. The accessibility review asked for one before the first component that needs it. An outline or a border survives forced colours and a shadow does not. The guide's scheme control now takes a border there, and its navigation still marks the current chapter by weight alone.

### Layout and colour defaults

- [ ] **The top of a page region.** The region clears the inline edges and adds no space above its first child. A link on the first line of a page with no masthead loses about 3px of its indicator at the top of the window. A block inset on the region, a note in the guide or leaving it with the author are the choices.
- [ ] **A public spacing scale.** The three roles of spacing have independent defaults and one shared token, --alma-space. Whether Alma publishes steps of a scale is undecided. The [spacing study](../research/layout/spacing.md#recommendation-and-alternatives) has the alternatives.
- [ ] **When several parts of a component change together.** Decide whether to prefer natural wrapping and reserve local size queries for coordinated changes. Exact transitions belong to the example until a need recurs. The [card study](../research/layout/card.md) is the starting point.
- [ ] **A tinted link on a coloured card.** A link there takes the card's text colour, so only its underline sets it apart. A link that keeps some of the page's link colour was not tried.
- [ ] **The grid's minimum.** 14rem is a provisional starting point, kept because nothing measured argued for another value. The row's 12rem and the page's 72rem were chosen against it.

## Owed to the guide

### Examples and documentation

- [ ] **Recipes in the Columns chapter.** The [principle on wrapping collections](implementations.md#design-principles) keeps the chapter as the place to teach explicit row starts, four shared tracks for halves and quarters, and subgrid. Each is author CSS on a grid, so an example needs a style attribute or a new class. The chapter only points to the grid. The [multiline study](../research/layout/multiline.md) has the recipes. Decide whether the guide shows author CSS, and how, before adding them.
- [ ] **A dark band that sets its own scheme.** A focus indicator on a background Alma cannot see stays with the author, and the accessibility review asked the guide to show color-scheme on a dark band, which took a link there from 2.49:1 to 9.2:1.
- [ ] **A collection that keeps its scale, and a figure with a height limit.** Both stay with the author and the page review asked for an example of each: a filtered collection whose one result does not grow to its line, and a figure at both edges that stops growing taller.
- [ ] **A mark for an element outside the core.** A way to say that an element needs a feature that is only newly available, and to name it. Nothing needs the mark today. Design it with the first element that does, and keep it out of the copied HTML.

### Guide layout and navigation

- [ ] **The guide's layout on Alma's own classes.** The specification asks the guide's layout to use Alma's components where it can. Its notes and property descriptions are now prose groups, which the [notes](implementations.md#the-guides-own-chrome) describe. Its shell, chapters and examples still use none of the page region or the stack.
- [ ] **Two notes in a row.** The guide gives a note no margin, so two consecutive notes read as one paragraph with a line break. The Page, Composition and Grid chapters each open with such a pair. A prose group would set them 1em apart.
- [ ] **Let each chapter decide when the source sits beside its example.** Start with one track and try two above 44rem of the chapter's own inline size. Preserve deliberately wide examples, move the divider and corner changes with the layout and handle the introductory illustration separately.
- [ ] **The guide's 50em and 33.75em changes.** Review them once the example layout no longer depends on the window. Resize across the navigation change: at 800, 801 and 812px the full-width grid measured 682, 462 and 472px, going from two columns to one and back to two. A navigation change at 52em kept two columns either side in all three engines at the default size. Recheck with larger text first.
- [ ] **Previews 9px short at a 1280px window.** A half beside two neighbours, and a quarter beside three quarters, need an 840px row at 12rem. The guide's previews are 831px there, so its examples avoid both rows.
- [ ] **A current chapter that survives forced colours.** The navigation's current link differs only by weight there. Decide with the pressed and current state above.
- [ ] **The comparison page and the layout study.** Review the [comparison page](../comparison.html) at 860 and 540px and its frame readouts at 520, 356 and 220px, keeping the exact 390 and 900px test viewports. Review the [layout study's](../research/layout/layout.html) toolbar and page at 820 and 480px.

## Open experiments

Candidate experiments from the review that nothing has needed yet. None is a commitment.

- [ ] **Switcher and Sidebar.** Compare the free [Switcher](https://every-layout.dev/layouts/switcher/) and [Sidebar](https://every-layout.dev/layouts/sidebar/) patterns with the row of columns. Try a two-panel layout, a narrow nested form and a dense row. Record when wrapping alone is enough and when several descendants need to change together.
- [ ] **Intrinsic sizing against a container query.** Use [Repeat, Auto, MinMax](https://web.dev/articles/one-line-layouts) as a reference for the grid. Compare intrinsic sizing with a container query on the same content, including what containment does to a flex item's intrinsic size.
- [ ] **Other units.** Test cap for icons, ch for numeric fields and dynamic or small viewport units when a full-height component exists. Weigh text trimming and content-sized fields as enhancements against the support policy. Check fluid headings at enlarged text sizes before changing the rem scale. Revisit rlh only if the root line height becomes intentional.
- [ ] **Should a gallery balance its rows?** [Kevin Powell's gallery](https://www.youtube.com/watch?v=UYgFF47blb0&t=212s) uses the number of direct children to choose a composition. Try using the count to set a maximum number of columns while auto-fit decides how many fit. The [fill study](../research/layout/fill.md) is the starting point.
  - Compare four photos with four ordinary cards. In a three-engine trial with the default minimum and gap, the gallery kept one column through 471px and fitted two at 472px. At 900px it gave two rows of two 438px cards where the grid gave three plus one. At 968px the grid fitted all four across. Decide whether to lift the two-column limit when a single row fits.
  - Four 14rem tracks plus three 1.5rem gaps need 60.5rem. Compare two pairs with a local 1rem gap that allows four across.
  - Try one through seven items, including six in two rows of three. Hide and restore the first and last cards, include a child that is not a card and nest another grid. Check which children should count. Repeat with custom minimums, relative gaps and larger text before considering an opt-in rule.
  - sibling-count() could do the counting. It counts hidden items and miscounted in Firefox 162, and under the [support policy](implementations.md#browser-support) it can only enhance a layout that already works.

## Still to verify

What the review's evidence does not cover. The [notes](implementations.md#accessibility-review) keep the full list.

- A screen reader, a Windows contrast theme, text-only zoom and Safari's text settings.
- Print outside Chromium's PDF output, and a page region in print.
- Content from a CMS on a page region's lines.
- Minimum browser versions for the core and for everything, which are derived at each release.

## Release preparation

- [ ] **Optional Allo package.** Choose the build, measure the font downloads separately, include the licence and test drawn italics, loading and fallback behaviour. The [font delivery notes](implementations.md#allo-font-delivery) describe the choices.
- [ ] **Distribution and agent skill.** Decide where to publish versioned files and whether to support upgrades. Replace the download placeholder in the [consumer skill](../skill/alma/SKILL.md) and test it in a separate project.
- [ ] **Release checks.** Review the complete guide, compare against Bulma, recheck the [compatibility warnings](implementations.md#browser-support) against the release targets and measure the minified core against the provisional 50 KB budget before compression.
- [ ] **Maintenance.** Revisit the [original maintenance goals](../research/review/exploration.md#maintenance-goals), including repository hosting, a second maintainer, private issue reporting and a provider for automated checks.
