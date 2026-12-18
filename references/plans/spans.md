# What does a request for two tracks mean?

[Column stacking](stacking.md) · [Responsive tracks](responsive-tracks.md) · For discussion

**The collection chooses the preferred width of one track. An item requests a number of those tracks. The browser limits that request to the number that fit.** This is a proposal for a collection with featured items. The [specification](../specifications.md#layout) also calls for fractional columns. A request for two tracks cannot guarantee a half.

## A possible convention

~~~html
<div class="grid" style="--alma-column-min: 14rem">
  <div class="tracks">
    <article style="--alma-span: 2">Lisbon by tram</article>
    <article>Sintra</article>
    <article>Cascais</article>
    <article>Évora</article>
    <article>Porto</article>
  </div>
</div>
~~~

The inner group can contain multiple rows. In the [study](spans.html) it spans the parent grid and shares its columns. The tracks class and span property are trial names. The minimum uses the existing grid property, shown explicitly here even though 14rem is the current default.

~~~css
:where(.grid > .tracks) {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  row-gap: inherit;
}

:where(.tracks > *) {
  --alma-span: initial;
  grid-column: span var(--alma-span, 1);
  min-inline-size: 0;
  overflow-wrap: anywhere;
  margin-block: 0;
}
~~~

This sketch uses the parent's row gap when the group shares its rhythm. The study sets both gaps from a shared length. Column alignment comes from subgrid. Keep the span local to the item, including when a featured panel contains its own grid. The request is a positive integer. An author writing a reusable rule could use [grid-column: span 2](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/grid-column) directly on a featured item. A public property earns its place only if changing emphasis from HTML without adding a rule is common enough.

These tracks are flexible with an author-chosen preferred minimum. They do not measure each card's content to choose that minimum. The [Every Layout Grid](https://every-layout.dev/layouts/grid/) describes the underlying idea of letting available space determine the track count. This experiment adds an item preference.

## Same request, different proportions

Try five cards with Lisbon first and a span of two. At a 16px root, the preferred minimum is 224px and the gap is 24px.

- At 320px there is one track. The feature occupies it and the cards stack.
- At 472px there are two tracks. The feature fills a row above two pairs.
- At 720px there are three tracks. The feature gets 472px and sits beside one ordinary card.
- At 968px there are four tracks. The feature still gets 472px and sits beside two ordinary cards.
- At 1216px there are five tracks. The same 472px feature occupies two fifths of the grid in track terms.

The feature can even get narrower as the host grows. At 719px it spans both tracks and gets 719px. One pixel later it gets 472px. Test the actual content at that transition. Use a component that can reflow inside the space it receives.

## Why the wrapper matters

The same request directly on an automatically repeating grid can create implicit columns. At 320px, the two-track feature appeared to fit. Following cards were squeezed into columns of 224px and 72px. A document overflow check alone would miss this failure.

A [subgrid cannot create implicit columns on its shared axis](https://www.w3.org/TR/css-grid-2/#subgrids). A three-track span in a two-track grid occupies two tracks. When two tracks exist and the feature is second, it moves intact to the next row. It does not shrink into the last available slot. The preceding row can have a hole. Keep source order and avoid dense packing for interactive content.

The third trial uses direct children and gates spans of two and three with container queries at 29.5rem and 45rem. That works with the initial minimum and gap and lets empty tracks collapse. Increase the minimum to 18rem. At 472px the first query now opens too early, leaving a card about 86px wide. Each permitted span and change to the sizing assumptions requires coordination. The subgrid needs no matching queries.

## What happens when items disappear?

Set the host to 968px and show one card. The feature keeps two tracks and measures 472px in the subgrid. It fills 968px in the direct auto-fit grid. The [auto-fit rule](https://www.w3.org/TR/css-grid-2/#auto-repeat) treats every track spanned by the group as occupied. This preserves a common structure even where the cards themselves leave unused space. At 1800px with five cards the group holds seven tracks. Direct auto-fit collapses the unused seventh track and shares the space among six.

Keep direct auto-fit for ordinary collections. Try bounded spans for editorial grids or dashboards where emphasis and consistent positions matter more than filling every row. If a lone card must expand, or each feature must remain exactly half, choose a different arrangement. A width limit or a track ceiling can be a local decision for a sparse composition. None is assumed here.

## Evidence and decision

Run npm test -- --config references/plans/widths.config.cjs spans.spec.cjs to repeat the [measurements](spans.spec.cjs). Chromium, Firefox and WebKit agreed on the distribution of cards in the subgrid across 160 sampled states each. The checks cover two- and three-track requests, first and second position, hiding and restoring cards, 14rem and 18rem minima, different gaps, root text up to 200% and hosts up to 2200px. They check card geometry, source order and horizontal overflow. Short titles cannot establish that the same minima suit long actions, images or translated copy.

The main decision is what to do with unused space. The subgrid pays for predictable spans with a grouping element and reserved tracks. Before making a general promise, try real collections that are frequently filtered to one or two results. If those should fill the whole row, keep the pattern opt-in and reconsider whether it needs any new public syntax.

The [follow-up on filling unused space](fill.md) compares a cap on the whole collection with widening a specific final pair.
