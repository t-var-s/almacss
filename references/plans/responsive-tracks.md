# Can explicit tracks reflow on their own?

18 December 2026 · [Parent-defined fractions](grid-only.md#can-the-parent-express-a-half) · For discussion

**An explicit ratio states how to divide space. It gives the browser no reason to abandon that ratio.** A preferred width gives the browser a reason to wrap. We can combine the two for a known composition, but the result depends on which relationships must survive.

Open the [study](responsive-tracks.html) in a window wider than the requested host. Compare 600, 720, 944, 968 and 1000px. At 600px move the article from Middle to First. This changes document order for all six examples. It models a different composition without visually reordering the same content.

## What the browser can decide

- **Explicit fractions.** At 320px with 24px gaps, three tracks with weights 1, 2 and 1 still divide the space into 68, 136 and 68px. Zero minima let tracks shrink. Wrapping a word into fragments does little for readability. Hard minima alone make the row overflow.
- **Auto-fit the whole pattern.** Give the three tracks minima of 14em, 28em and 14em, then repeat the group with auto-fit. [Grid repeats the complete list at least once](https://www.w3.org/TR/css-grid-2/#auto-repeat). At 720px with 16px text it still needs 944px and overflows by 224px. This failure scrolls inside its example. A bare 1fr 2fr 1fr is also invalid as the repeated list in auto-fit because the browser needs a definite bound to count repetitions.
- **Automatic equal tracks.** Alma's grid can fit three 224px panels at 720px. This works for interchangeable results. It loses the article's emphasis.
- **Independent flex lines.** The same starting widths and growth factors of 1, 2 and 1 allow a 232px navigation panel and a 464px article on the first line at 720px. Related fills 720px below. This is viable for independent groups. It provides no shared tracks across lines and [Alma requires Grid for columns](../specifications.md#layout).

## Preserve the exact ratio when it fits

[Container size queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries) let a composition respond to its own host. Start stacked and open all three tracks together, in the spirit of [Every Layout's Switcher](https://every-layout.dev/layouts/switcher/). The host can be an existing enclosing section. A size query cannot restyle the queried container itself.

~~~css
.frame { container: frame / inline-size }
.reader { display: grid; gap: 1.5rem; grid-template-columns: minmax(0, 1fr) }

@container frame (inline-size >= calc(4 * 14em + 2 * 1.5rem)) {
  .reader { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr) }
}
~~~

The three trial widths use four shares and two gaps. At 16px the row opens at 944px, with a 224px side panel on each side and a 448px article. At 20px local text and a 16px root the switch moves to 1168px. At a 20px root with matching local text it moves to 1180px. A different article requiring 32em would push each share to at least 16em to keep the ratio. The [content-first question](https://www.youtube.com/watch?v=FNxoKhpEegA&t=1204s) is what each part actually needs, including its padding.

That query encodes the assumed gap. Keep the condition fixed and change the gap to 2rem at a 16px root. At 944px the outer tracks now get 220px each. The actual target moves to 960px. With an 8px gap the composition could open at 912px. The trial deliberately exposes this mismatch. Likewise, longer copy alone never changes the switch. Neither the query nor the track minimum measures comfort or legibility.

## Allow a wide item to wrap with its neighbours

There is a query-free option for a particular kind of split. Let the browser count equal tracks, with a ceiling of four. Put the items in a subgrid across all of them. The article spans two. The [subgrid has no implicit columns](https://www.w3.org/TR/css-grid-2/#subgrids), so the article's span is clamped when just one track fits. A normal grid with an unconditional two-track span can create an unwanted extra column.

~~~css
.slots {
  --space: 1.5rem;
  --cap: calc((100% - 3 * var(--space)) / 4);
  display: grid;
  gap: var(--space);
  grid-template-columns: repeat(auto-fill, minmax(min(100%, max(14em, var(--cap))), 1fr));
}
.slots > .row {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  row-gap: var(--space);
}
.row > article { grid-column: span 2 }
~~~

This version responds directly to the chosen minimum and gap. At the default settings the following arrangements emerge.

- At 320px all three items stack at full width, including with a 200% root.
- At 600px two tracks fit. With the article first it gets a full row over two 288px neighbours. With the article in the middle, each neighbour has a separate half-empty row. Avoid dense packing that could break reading order.
- At 720px three tracks fit. The article and one neighbour share the first row. The last neighbour gets only 224px below. The third track can make the composition worse.
- At 968px all four tracks fit. The article spans 472px between two 224px panels. That is [a half across shared tracks](fractions.html), a different proportion from a literal 1fr 2fr 1fr. The cap keeps four tracks even at 2200px.

If the actual requirement is a lead followed by a pair that should always stay together when possible, [two nested automatic grids](grid-only.md) express it more directly. They avoid the unwanted three-track state. They depend on that grouping being meaningful.

The [span study](spans.md) tests what happens when an item can request two or three tracks, including shrinking and filtering the collection.

## Recommendation

Keep the automatic grid for collections. Teach explicit ratios as a composition with its own narrow arrangement and an enclosing size query where needed. Offer the subgrid technique as an experiment for collections that welcome intermediate arrangements. Avoid promising that an arbitrary --alma-tracks list can infer a safe stacking point from ratios, lengths and intrinsic keywords. The three panels of a dashboard and three short statistics may share identical ratios and need very different widths.

Reconsider a built-in split if real examples repeat both the same sizing needs and the same intermediate behaviour with optional items, local gap changes and larger text. The question for discussion is whether a deliberate split should stay together until it stacks, or whether the author wants the browser to form additional rows.

Run npm test -- --config references/plans/widths.config.cjs responsive-tracks for the [measurements](responsive-tracks.spec.cjs). Chromium, Firefox and WebKit agreed on the row counts and distribution of items in 72 cases each. The study changes host width inside a fixed viewport, source order, text, gap and root size. The controls and readouts use JavaScript. Reflow is CSS alone. Geometry does not establish reading comfort or full browser zoom accessibility.
