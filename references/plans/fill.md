# Filling unused space in a subgrid

[Span requests](spans.md) · For discussion

**Keep the subgrid. Decide whether the empty space belongs to the whole collection or just its final row.** The [comparison](fill.html) uses the same cards in document order. Start at 968px with a two-track feature. Try zero, one and four ordinary cards, then change the preferred minimum to 18rem.

## When the whole collection fits in less space

The [auto-fit rule](https://www.w3.org/TR/css-grid-2/#auto-repeat) only collapses a track if no in-flow grid item occupies or spans it. The subgrid wrapper spans the whole parent. From the parent's point of view every track is occupied even when there is only one card.

A lone card can use every track with one rule. If filtering removes the other cards from the document, :only-child is enough. If filtering uses hidden, select the only remaining card among the unhidden children.

~~~css
.tracks > :nth-child(1 of :not([hidden])):nth-last-child(1 of :not([hidden])) {
  grid-column: 1 / -1;
}
~~~

For several cards, limit the number of tracks to the sum of the visible requests. A two-track feature plus one ordinary card needs at most three tracks. Raise the preferred minimum just enough to prevent a fourth. The browser can still create fewer, and the [subgrid still constrains oversized spans](https://www.w3.org/TR/css-grid-2/#subgrids).

~~~css
.gallery {
  --slots: 3;
  --space: 1.5rem;
  --alma-gap: var(--space);
  --alma-column-min: max(14rem, (100% + var(--space)) / var(--slots) - var(--space));
}
~~~

At 968px the original subgrid gives those cards 472 and 224px. The capped version gives them roughly 637 and 307px. A lone two-track feature grows to 968px. At 320px the cards still stack in source order. The cap changes no placements if the requests already exceed the available tracks.

The number three comes from this content. A template can supply a known total. The CSS-only trial handles one optional lead and up to four ordinary cards with :has() and [filtered sibling selectors](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:nth-child). It updates when the hidden attribute changes. This counts matching elements, without access to computed visibility or the sum of arbitrary custom properties on descendants. Multiple independent groups sharing one parent would need to agree on a common capacity. Avoid generating an expanding collection of counting selectors in Alma.

## When only the final row is short

Four tracks can already be in use above two cards on the last row. Changing the grid affects both rows. Two experiments keep the shared track boundaries and use no dense placement.

- **Change the final spans.** At 968px with the default gap and minimum, the first row is a double and two singles. Two more singles can span two tracks each, growing from 224 to 472px. This preserves the first row, but gives both cards the same width as the feature. Our example assumes four tracks using a container query. Increase the minimum to 18rem or the gap to 2rem and only three tracks fit. The same rule creates an extra row. A query must stay coordinated with the actual sizing rules.
- **Change the whole composition.** A double followed by four singles needs six slots. Cap this gallery at three tracks. The first row contains the feature and one single. The next contains three singles. Two tracks and one track also divide these requests without holes in this order. This stays full across all tested sizes and gap changes. It keeps two rows even where six tracks would fit. The lead must come first. A different sequence can leave holes even if the total divides evenly. [Kevin Powell's gallery example](https://www.youtube.com/watch?v=UYgFF47blb0&t=60s) also uses item count to influence the composition.

On three equal shared tracks, two final cards cannot both span one and a half tracks. Choices include unequal spans, a finer parent grid, an independent layout for an explicit group, or leaving an open slot. An independent group can align with the outside edges while introducing a new interior boundary. The [specification](../specifications.md#layout) calls for alignment where tracks are shared. It does not require filling every incomplete line.

## Recommendation and checks

Support reclaiming unused space across the whole collection when the composition knows its requests. For an arbitrary collection, start with the simpler lone-card rule if that growth suits the content. Preserve shared alignment on incomplete rows by default. Choose a balanced arrangement locally for a gallery that benefits from it. Avoid changing the relative emphasis of search results just because they came last. Reconsider a general cap if arbitrary spans and live filtering can be handled without a second source of sizing data or count-specific selectors.

Run npm test -- --config references/plans/widths.config.cjs fill.spec.cjs for the [measurements](fill.spec.cjs). Chromium, Firefox and WebKit each passed 612 sampled states for the whole-collection cap, including hidden and restored items, two- and three-track features, different minima, gaps and root text sizes. The checks include source order, overflow, the expected width of each item, and full rows in the special five-card arrangement. The fixed query's failure under changed assumptions is intentionally visible. These study rules do not change the framework.

The [browser policy study](baseline.md) checks sibling-count() against hidden cards and tests direct spans with typed arithmetic.
