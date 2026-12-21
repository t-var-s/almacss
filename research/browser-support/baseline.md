# Would Baseline Newly available simplify Alma?

18 December 2026 · [Column stacking](../layout/stacking.md) · [Design principle agreed](../../references/implementations.md#design-principles)

The [specification](../../references/specifications.md#accessibility-and-appearance) checks Baseline Widely available at release for core features. It already allows enhancements with a readable, usable fallback. The policy is unchanged. This study asks which features are worth making essential.

## What changes for users?

[Baseline Newly available](https://web.dev/baseline) means support across the current Baseline browser set. Widely available adds 30 months for those releases to reach users. A switch would let core behaviour depend on a feature as soon as the last browser ships it. It would also make the minimum supported versions depend more closely on the dates of individual Alma releases.

For example, [sibling-count()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/sibling-count) became Newly available on [18 August 2026](https://webstatus.dev/features/sibling-count). The feature landed in Chrome and Edge 138, Safari 26.2 and Firefox 154. [Firefox ESR 153](https://firefox-admin-docs.mozilla.org/release-notes/version/firefox-153/) predates it. [Typed arithmetic became Newly available in October](https://web.dev/blog/web-platform-10-2026), with [Firefox 158](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/158). These are concrete examples of users a newer core could leave behind. We have no audience measurements for Alma.

## Does sibling-count() solve the gallery?

In the [span study](../layout/spans.html) use a 968px host and two cards. The final example reports the count on the feature. [CSS tree-counting functions](https://drafts.csswg.org/css-values-5/#tree-counting) describe element siblings, including the element itself. CSS hiding does not remove a sibling.

- With five of seven cards hidden, the first card counts seven. Removing those five from the DOM changes it to two. Restoring them hidden returns the count to seven.
- Calling the function on the parent grid gives one in this example. The grid is the only element in its wrapper.
- A feature spanning two tracks and a neighbour spanning one request three tracks in both states. Counting elements cannot supply that total. The function can still help if equal items are present in the DOM exactly when they participate in a layout.

## A more useful capability for the same problem

[Typed arithmetic](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Values_and_units/Using_typed_arithmetic) lets a child divide the available length plus a gap by the preferred track width plus a gap. Round down, then constrain the requested span between one and that capacity. The [study](../layout/spans.html) uses rem values, an inline-size container on the grid and 100cqi on direct children. The parent still uses ordinary auto-fit. It can collapse unused tracks without counting visible cards or reserving them through a full-width subgrid wrapper.

At 968px the direct version gave 637px and 307px, with the same result after hiding or removing cards. Disabling the enhancement in memory yielded two 472px cards. Both arrangements filled the row. This fallback loses the emphasis of the feature, so an essential distinction must also be evident in the content. The new method addresses bounded spans. A shared axis across nested groups still calls for subgrid, and an incomplete final line is [a separate question](../layout/fill.md).

The experiment also reveals a cost to duplicating Grid's sizing arithmetic.

- At 912px with 18rem tracks and 1.5rem gaps, three tracks fit exactly. Chromium and WebKit initially floored a computed value just below three to two. Rounding the available length to 0.001px first corrected this case.
- With that correction, all three engines matched the expected geometry in 216 standard cases each. Near fractional boundaries, a separate sweep of 225 deliberately difficult samples per engine produced 57 feature-width differences from the bounded subgrid in Chromium, 57 in WebKit and 21 in Firefox. In one Firefox sample the integer scroll measurements differed by 1px. The [rounding follow-up](../layout/rounding.md) measured about 0.017px of actual scroll and found the same effect with native Grid. These are boundary probes, not estimates of prevalence.
- This calculation assumes a definite grid width, a positive minimum and gap lengths that resolve the same way for parent and child. An em-based minimum can resolve differently if a card changes its own font. Inline-size containment can also change the grid's contribution to its parent.

Run npm run research -- baseline.spec.cjs for the [observations](baseline.spec.cjs). The experiment used Chromium 160, Firefox 162 and Playwright WebKit 27.2. Removing the enhancement simulates fallback styling. It does not test older browser binaries. The stress sweep records disagreements separately from the checked geometry.

## Agreed direction

Keep the common reading, navigation, form and reflow behaviour usable at Widely available. Design enhancements with Newly available features from the start. In this example the fallback is the existing automatic grid. Promoting the newer CSS to a requirement would save little. Do not ship the arithmetic trial unchanged while it can disagree with Grid at a boundary.

Reconsider a newer floor if Alma explicitly targets current evergreen browsers, or if several important components require substantial fallback implementations that are harder to maintain or less accessible. If adopted, record the actual browser minimums per release and assess support for managed browsers and embedded web views.

Running the pinned Stylelint rule in memory at both levels dropped the @property warning at Newly available. The colour guard warning remained. The plugin did not flag sibling-count() or typed division in an isolated declaration sample even at Widely available. Continue verifying exact syntax and behaviour directly, as the [implementation notes](../../references/implementations.md#browser-support) already advise.
