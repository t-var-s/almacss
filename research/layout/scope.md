# Which layout preferences should inherit?

18 December 2026 · [Card study](card.html) · [Principle agreed](../../references/implementations.md#design-principles), implementation open

**Give each layout its own gap and each grid its own preferred track minimum.** A parent can still change a card by giving it less space. Holding that space constant should let us move the card between collections without also changing how its contents are arranged.

The [specification](../../references/specifications.md) requires section colours to reach components and local overrides to be easy. It makes no corresponding promise about gap or track size. Those are [prototype decisions](../../references/implementations.md#spacing-and-composition) from the composition and grid work. The weekend example deliberately lets one control coordinate several layouts. The [nested card](card.md) exposes the cost when the layouts serve different purposes.

## Same width, different parents

In the [experiment](card.html) choose Grid, a 1224px host and a 16px root. Each card gets 600px after the outer gap. Use Layout settings to compare policies. If the browser is narrower than the requested host, check the actual slot width in the readout.

- Change Host gap from Default to 1.5rem. Both produce the same 24px between cards. With inheritance this visually redundant declaration doubles the space between buttons from 12 to 24px. The default comes from a fallback, whereas the explicit value travels into the button group.
- Compare a 1200px host with zero gap and a 1248px host with 3rem. Both still give each card 600px. With inheritance, the outer grid's 36rem minimum stacks the image and text. The gap reaches the card, text stack and buttons. Card height changes from 563 to 707px.
- Reset only the inner minimum. The image and text now fit alongside each other, but the gap still travels. Card height changes from 240 to 328px. With a zero outer gap even the action buttons touch.
- Choose Local and leave Inner minimum on Follow policy. Both outer gaps produce a 280px-tall card with 24px between image and text, 24px between text blocks and 12px between buttons. The outer grid still uses its own 36rem minimum. Changing the actual slot width can still stack the card.

This isolates inheritance from the normal effect of a larger gap reducing available space. It also shows why resetting only on card boundaries would be incomplete. A stack inside the card and its button group are independent layouts too.

## What authors give up

A setting on a section, wrapper or root would no longer configure all the layouts below it. A setting on the layout itself still works, including zero gaps, relative lengths and declarations in an unlayered author class. An author can target several layouts with a selector, or use one inherited design value in each of the layouts that should share it.

In the guide the stack, columns and cluster currently all get 8px from a 0.5rem setting on the stack. The local trial leaves the stack at 8px and the other two at 24px. An author class on the stack restores the original arrangement with one rule.

~~~css
.weekend > :is(.columns, .cluster) {
  --alma-gap: inherit;
}
~~~

This opts those two children into the parent's explicit value. If there is no explicit value, each keeps its own fallback. Relative units such as em in an unregistered custom property can resolve differently at different font sizes. When the layouts are separated by other layouts or wrappers, a named shared value or a class applied directly to each intended layout is clearer.

At 900px the guide grid with a zero gap on its wrapper goes from four tracks to three. Moving zero to the grid restores four. The [composition](../../tests/composition.spec.cjs) and [grid](../../tests/grid.spec.cjs) checks and the layout-gap and grid-fit expectations would need review if adopted. Update the gap slider example, copied markup, property reference and implementation notes together. A future regression check should vary the outer settings at a fixed child width, then vary the width separately.

## Consistency without automatic propagation

Alma can provide consistent defaults without an author setting anything. In the trial, each layout independently takes its usual gap from --alma-space, except button groups, which have a smaller default. The same kind of element behaves predictably wherever it appears. A design can use related but different amounts of space for different roles.

For a one-off relationship, a selector can set --alma-gap directly on two layouts. When a relationship needs a name or will vary by section, give it a shared variable. In a catalogue stack containing a heading and a grid, we tried this author CSS.

~~~css
.catalogue {
  --catalogue-gap: 2rem;
}

.catalogue,
.catalogue > .grid {
  --alma-gap: var(--catalogue-gap);
}
~~~

The value is available throughout the catalogue. Only the stack and its direct grid opt in. Changing --catalogue-gap to 1rem moved both gaps from 32 to 16px in all three engines. The card retained 24px between image and text, 24px between text blocks, 12px between buttons and 24px padding. The space available to each card can still change as the grid redistributes its width.

Share a value when the measurements should change together. Two measurements that happen to match today can use the same starting value without making every local override affect both. This example needs no additional public Alma property.

## What still travels

- Keep inherited colour and typography. They express context, including the specification's section-level colour promise.
- For this trial keep --alma-space as the shared spacing scale. A section-wide change to 2rem still gives 32px card padding and 32px default layout gaps, while an explicit 8px stack gap stays at 8px. This is a separate choice about how much the scale should control. Local gap preferences do not isolate a component from changes to the scale.
- Keep the private computed column gap available to the half that uses it. In a 900px row with a 32px gap the half measured 434px. A 1lh gap on a 16px row resolved to 24px and the half stayed 438px despite its own 24px type. The child needs this information to participate in the parent's layout.

## Implementation choices

The [trial CSS](scope.css) resets the two public properties only on the layouts that consume them. The data attribute is a study switch. The candidate rules without the switch would live in the existing component layer.

~~~css
:where(.grid) { --alma-column-min: initial }
:where(.grid, .stack, .columns, .cluster, .buttons) { --alma-gap: initial }
~~~

For these unregistered properties [initial activates the existing var() fallback](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/var). This preserves the distinct button-group default without duplicating values. Ordinary descendants can still read the properties. Each new Alma layout starts fresh. This is a behaviour of Alma layouts, not a change to the browser's inheritance model.

[Registering non-inheriting properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@property) would also block transmission through ordinary descendants. A universal syntax registration could omit an initial value. A typed length registration requires an independent initial value and cannot simply take the existing rem defaults. Relying on registration alone would restore inheritance wherever registration is absent. The local resets need no new support assumption.

[Native gap](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/gap) is already local. It works for ordinary grids and wrapping groups. In the 900px row, using only gap of 32px produced a 438px half because the existing calculation still subtracted 24px. Keep the public gap setting while that coupling exists. Reconsider the alias if a later column design can use native gap throughout.

## Evidence and limits

Run npm run research -- scope for the [in-memory guide and card comparisons](scope.spec.cjs). All three engines agreed with Allo cached on macOS. The guide experiment applies the trial to the loaded page and tests an author rule before the linked stylesheet. No production file or established expectation has changed by this study.

Since the fourth implementation step the study loads [prototype.css](../review/prototype.css), a copy of the stylesheet at e91e726, because the framework has adopted the local resets. The inherited settings it compares against exist only in that copy.

I would revisit the default for gaps if common compositions repeatedly need authors to list every nested layout just to preserve a shared rhythm. The strongest case for a local minimum is that the outer grid sizes cards and the inner grid sizes their contents. Even if authors prefer broader spacing control, those two requests are independent.
