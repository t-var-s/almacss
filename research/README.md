# Alma research

These reports preserve what was tried and measured. Some describe an earlier prototype. For current behaviour see the [implementation notes](../references/implementations.md). For unresolved questions see the [roadmap](../references/roadmap.md).

Open the HTML studies from disk. Run npm run compare once to cache the reference files, then npm run research to repeat the exploratory checks. The [development guide](../references/development.md#studies) explains which pages use the live framework and which use snapshots.

## Design history

- [Initial exploration](review/exploration.md) records the starting assumptions, upstream comparisons and candidate expectations.
- [December 2026 CSS review](review/css-review.md) connects the review rounds and the seven implementation commits to their evidence.
- [Design handoff](review/handoff.md) records proposed values and names. Compare the [original prototype](review/prototype.css) and the [candidate stylesheet](review/handoff.css), or open the [interactive comparison](review/handoff-compare.html).

## Release preparation

- [Element inventory](review/element-inventory.md) maps the 13 entries in Bulma’s elements folder and measures the spacing of static tags.
- [Distribution and the consumer skill](review/distribution.md) describes the files to copy and a trial in a separate project.

## Layout

Start with the [eight interactive layouts](layout/layout.html) and their [findings](layout/layout.md). The [page study](layout/page.md), [dashboard](layout/dashboard.md) and [everyday rows](layout/rows.md) explain the shift to shared page lines and wrapping flex rows.

- **Page and component width.** [Who sets the width?](layout/widths.md) · [Ultrawide pages](layout/ultrawide.md) · [What a card can decide](layout/card.md)
- **Spacing and inheritance.** [Independent spacing](layout/spacing.md) · [Local layout settings](layout/scope.md)
- **Columns.** [Column semantics](layout/columns.md) · [Stacking](layout/stacking.md) · [Multiline rows](layout/multiline.md) · [Grid recipes](layout/grid-only.md)
- **Track sizing.** [Minimum widths](layout/minimum.md) · [Responsive tracks](layout/responsive-tracks.md) · [Fractional rounding](layout/rounding.md)
- [Masonry and reading order](layout/masonry.md) compares the grid, CSS columns and grid lanes for dated announcements and illustrated cards. It measures the order of the links and how far the page scrolls as focus moves.
- **Sharing tracks.** [Subgrid](layout/subgrid.md) · [Spans](layout/spans.md) · [Filling unused space](layout/fill.md)

## Typography, colour and controls

- [Reading measure](typography/measure.md) compares line lengths across fonts and records the effect on the guide.
- [Optional Allo package](typography/allo-package.md) compares the full variable font, Friendly, two, four or nine drawn obliques and subsets, and checks which oblique each weight and real markup request, loading and failure in the three engines.
- [Lists, quotations and figures](typography/ordinary.md) compares the browser's defaults, Bulma's content rules and a minimal candidate, and measures how far list markers reach.
- [Contrast measurements](colour/contrast.md) cover custom colours, card contents and field borders.
- [Control sizing](controls/controls.md) compares fixed heights, minimums and natural sizing.
- [Tables](table/table.md) measures the scrolling region, cell padding, focus indicators at its edge and buttons squeezed by a cell or an automatic grid track.
- [Table appearance](table/appearance.md) compares rules and a grid, compact and full-width tables, caption and cell alignment, and stripes and hover against text contrast on the page and coloured cards. The [implementation notes](../references/implementations.md#tables) record what the owner adopted from both table studies.

## Accessibility, interactions and browser support

- [Accessibility review](accessibility/access.md) covers focus, reflow, colour, text settings, writing modes and print. Open the [comparison](accessibility/access-compare.html) to inspect the proposed remedies.
- [Pressed and current states](accessibility/states.md) compares marks on buttons and links. [The short line](accessibility/state-line.md) tests markup, keyboard focus and forced colours at zero specificity.
- [Native coverage](interactions/native-coverage.md) maps each interaction to the features it needs and distinguishes the popover attributes from the wider API.
- [Disclosure trial](interactions/disclosure.md) records which native interactions worked with scripting disabled.
- [Accordion layouts](interactions/accordion.md) compares ordinary details, a stack and a group with room around each summary. It checks focus and the effect of copying a shared name.
- [Popovers with explicit controls](interactions/popover.md) compares centred and anchored panels, focus on opening and dismissal, and scrolling a long note. The [example](interactions/popover.html) uses the current stylesheet when opened directly. The study pins both the guide and stylesheet.
- [Modal dialogs](interactions/modal.md) checks native commands, close controls, fallback semantics and whether focus returns to a visible trigger after scrolling.
- [Carousels of linked cards](interactions/carousel.md) compares a grid with horizontal scrolling, snapping and fragment links. It checks where keyboard focus lands after scrolling stops and how much of each card stays in view.
- [Native progress and loading indicators](interactions/progress.md) compares width, colour and motion in three engines. The [fixture](interactions/progress.html) shows the current framework, and the script uses the historical stylesheet.
- [Release minimums](browser-support/release-floors.md) checks the original stylesheet and compatibility warnings. The [release update](browser-support/release-floors-delta.md) adds the new controls, native HTML dependencies, author CSS and optional Allo.
- [Browser support study](browser-support/baseline.md) tests newer CSS against the layouts that would use it.
