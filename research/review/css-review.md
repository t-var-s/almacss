# December 2026 CSS review

Closed on 21 December 2026. All seven implementation steps are complete. The [implementation notes](../../references/implementations.md#design-principles) explain the nine agreed principles and [tests.yaml](../../references/tests.yaml) records the expectations. The [roadmap](../../references/roadmap.md) carries the work left open.

## Record

The full text of the plan as it stood when the last step finished is in the repository's history at ee3f031. Each study's report keeps its own findings and the decisions taken from it.

- **The review.** The prototype was reviewed at c9ec0d9. Ten questions about who controls the available space and which defaults have a reason to exist became the [nine principles](../../references/implementations.md#design-principles). The [width](../layout/widths.md), [ultrawide](../layout/ultrawide.md), [stacking](../layout/stacking.md), [minimum](../layout/minimum.md), [multiline](../layout/multiline.md), [spacing](../layout/spacing.md), [control](../controls/controls.md), [card](../layout/card.md) and [scope](../layout/scope.md) studies answered them.
- **Round A, page composition.** Agreed on 18 December 2026 from the [page study](../layout/page.md). An opt-in page region with one inset, a shared limit and named lines, and an opt-in text group. Now in the notes under [page region](../../references/implementations.md#page-region).
- **Round B, ordinary columns.** Agreed on 18 December 2026 from the [dashboard](../layout/dashboard.md) and the [everyday rows](../layout/rows.md). A row that wraps one item at a time, built as a flex line, with Bulma's size names. The specification's layout section was reworded to match. Now under [columns](../../references/implementations.md#columns).
- **Round C, accessibility and robustness.** Agreed on 20 December 2026 from the [accessibility study](../accessibility/access.md). Remedies for colour inside cards, the field's boundary, long words and ordinary elements, with a list of accepted risks. Now under [accessibility review](../../references/implementations.md#accessibility-review).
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

## Scope of the Bulma comparison

On 21 December 2026 the owner limited the coverage comparison to Bulma's elements folder. The [element mapping](../../references/implementations.md#element-coverage) tracks that scope. The specification separately asks for interactions without JavaScript.

For context, this was the inventory outside the elements folder at the close of the review. Of its [form controls](https://github.com/jgthms/bulma/tree/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/form) Alma had input, and only normalised textarea and select. Checkbox, radio, file and the field and label helpers were missing. Of its [components](https://github.com/jgthms/bulma/tree/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/components) Alma had card. Breadcrumb, dropdown, menu, message, modal, navbar, pagination, panel and tabs were missing. Of its [layouts](https://github.com/jgthms/bulma/tree/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/layout) Alma had container, and the page region did section's job. Hero, footer, level and media were missing. Columns and grid were covered.
