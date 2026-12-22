# Alma roadmap

The [December CSS review](../research/review/css-review.md) is complete. The specification owner decides the scope of the first release. When a change lands, record the decision in the [implementation notes](implementations.md), update the [expectations](tests.yaml) and remove the item here.

- [Framework decisions](#open-decisions) cover elements, interactions and defaults.
- [Guide follow-ups](#owed-to-the-guide) are for a separate thread.
- [Optional experiments](#open-experiments) collect questions worth testing when a use case arises.
- [Verification](#still-to-verify) and [release preparation](#release-preparation) cover the gaps between the prototype and a release.

## First release priorities

1. Finish the agreed prose and table behaviour. Keep the examples copyable and verify them on a page using only Alma.
2. Prepare [optional Allo delivery and the consumer skill](#release-preparation). Test a local copy in a separate project while publication and upgrade policy are open.
3. Account for the remaining [elements](#element-coverage), starting with tags. Establish [pressed and current states](#native-interactions-and-states) with a real control. Start native interactions with the support already measured in the disclosure study.
4. Verify the proposed release contents, accessibility, browser floors, size and licences. Record remaining owner decisions before distribution.

These are priorities for investigation and implementation. They do not commit every experiment or interaction to the first release.

## Open decisions

### Element coverage

- [ ] **Coverage close to Bulma's.** The [agreed scope](../research/review/css-review.md#scope-of-the-bulma-comparison) is Bulma's elements folder. The [notes](implementations.md#element-coverage) hold the mapping and [element-coverage](tests.yaml) the expectation. Each missing element needs a place in a step, or a recorded reason to leave it out.
  - **Missing.** box, delete, icon, loader, notification, progress, table and tag. The specification already names tags under [layout](specifications.md#layout). It asks for close buttons under interactions too, so delete serves both scopes.
  - **Partly covered.** image. The reset keeps an image inside its container. Bulma's fixed sizes and ratios have no equivalent.
  - **Lists, quotations and figures.** Alma styles headings, paragraph spacing, links and code on plain HTML and has no rule for these three. A figure or a quotation on a page's content lines keeps the browser's 40px inline margins and starts that far in from the shared edge. Neither has a rhythm of its own in a prose group. Decide the three together.
  - **To watch.** The [size budget](tests.yaml) is 50KB minified and the stylesheet is about 6KB today. The specification leaves out Bulma's helper classes and asks Alma not to generate every combination of colour, spacing and breakpoint.
- [ ] **Table.** Add a table and a table-container. Decide [which of Bulma's modifiers to support](../research/table/appearance.md) (is-bordered, is-striped, is-narrow, is-hoverable and is-fullwidth). Test borders and stripes on the surfaces in the [accessibility study](../research/accessibility/access.md).
  - Replace the inline overflow style in the [guide](../styleguide.html#html) with table-container and update the [notes](implementations.md#long-words). Keep the region's label and tabindex in the HTML.
  - Decide how to handle a [button squeezed by a table cell or an automatic grid track](../research/table/table.md#squeezed-buttons). In a 220px table, [Save draft wrapped to four lines](implementations.md#controls) at 54 to 64px wide.

### Native interactions and states

- [ ] **Interactions without JavaScript.** The [specification](specifications.md#interactions-without-javascript) names accordions, modals, close buttons, popovers, carousels and masonries and leaves the list open. The [notes](implementations.md#interactions-without-javascript) map each to its native element and sort it by the [support policy](implementations.md#browser-support). [interactions-without-script](tests.yaml) holds the expectation. Nothing is built.
  - **Tested in isolation.** The [disclosure trial](../research/interactions/disclosure.md) covered a modal, popovers and an accordion without Alma. Repeat it in the styleguide with scripting disabled. Check focus, scrolling, touch and assistive technology.
  - **Not tried.** A carousel and a masonry layout. For each, find what all three engines support before choosing a mechanism.
  - **To decide when scheduling.** Names where Bulma has none, for the accordion, the carousel and the masonry layout. Whether the modal and the popover take Bulma's modal and dropdown names when their markup and behaviour differ.
- [ ] **A pressed and a current state.** Alma has no vocabulary for either. The accessibility review asked for one before the first component that needs it. An outline or a border survives forced colours and a shadow does not. The guide's scheme control now takes a border there, and its navigation still marks the current chapter by weight alone.

### Layout and colour defaults

- [ ] **A public spacing scale.** The three roles of spacing have independent defaults and one shared token, --alma-space. Whether Alma publishes steps of a scale is undecided. The [spacing study](../research/layout/spacing.md#recommendation-and-alternatives) has the alternatives.
- [ ] **When several parts of a component change together.** Decide whether to prefer natural wrapping and reserve local size queries for coordinated changes. Exact transitions belong to the example until a need recurs. The [card study](../research/layout/card.md) is the starting point.
- [ ] **A tinted link on a coloured card.** A link there takes the card's text colour, so only its underline sets it apart. A link that keeps some of the page's link colour was not tried.
- [ ] **The grid's minimum.** 14rem is a provisional starting point, kept because nothing measured argued for another value. The row's 12rem and the page's 72rem were chosen against it.

## Owed to the guide

Resume this list in a separate guide thread. Start from the current main branch and read [the guide notes](implementations.md#the-guides-own-chrome) and [chrome checks](../tests/chrome.spec.cjs). Reproduce on the complete guide before changing it. Keep the existing checks for keyboard access, translated controls and reading position. Move an issue back into release work if it affects a copied example, blocks access to a feature or exposes a framework defect.

### Examples and documentation

- [ ] **A mark for an element outside the core.** A way to say that an element needs a feature that is only newly available, and to name it. Nothing needs the mark today. Design it with the first element that does, and keep it out of the copied HTML.

### Guide layout and navigation

- [ ] **Keyboard focus without scripting.** The [field checks](implementations.md#the-guides-own-chrome) cover empty fields and editing. Returning to a filled textarea can still clip the box around the visible caret. Check both directions around the navigation change. Firefox can leave buttons, the disclosure summary and the Editions region partly hidden even when they fit. In WebKit, Tab cut four buttons by up to 16px at 816 by 390px with doubled text. Increasing bottom scroll padding to min(6em, 30vh) took clipped stops in reverse from one to 18 there. A region taller than the available space needs its start in view.
- [ ] **The intro's title beside the chapter headings.** With a 200% root and the sidebar, at 817px, the title fits on one line beside the illustration at 45.6px, below the 60px chapter headings. Also replace the intro heading with “Guia de estilos” or “Gestaltungsrichtlinien” at 320px and check the text against the illustration, even when the page itself does not overflow. Compare a separate row for the illustration with keeping the English title on one line.
- [ ] **A current chapter that survives forced colours.** The navigation's current link differs only by weight there. After the framework state is settled, try it on the chapter links. Verify the current link remains distinct from keyboard focus in forced colours.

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
- Print outside Chromium's PDF output, and page regions across sheet breaks. The [masthead recipe](implementations.md#a-band-with-its-own-scheme) was checked on one sheet in Chromium.
- Content from a CMS on a page region's lines.
- Minimum browser versions for the core and for everything, which are derived at each release.

## Release preparation

- [ ] **Optional Allo package.** Choose the build, measure the font downloads separately, include the licence and test drawn italics, loading and fallback behaviour. The [font delivery notes](implementations.md#allo-font-delivery) describe the choices.
- [ ] **Distribution and agent skill.** Decide where to publish versioned files and whether to support upgrades. Replace the download placeholder in the [consumer skill](../skill/alma/SKILL.md) and test it in a separate project.
- [ ] **Release checks.** Review the complete guide, compare against Bulma, recheck the [compatibility warnings](implementations.md#browser-support) against the release targets and measure the minified core against the provisional 50 KB budget before compression.
- [ ] **Maintenance.** Revisit the [original maintenance goals](../research/review/exploration.md#maintenance-goals), including repository hosting, a second maintainer, private issue reporting and a provider for automated checks.
