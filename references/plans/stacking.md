# When should columns stack?

18 December 2026 · [Question six](css-review.md#which-defaults-have-a-reason-to-exist) · For discussion

Open the [column study](stacking.html). All three versions use the same content, host width, typography and gaps. Try Seven equal with Daily totals at 720px, then Trip cards at 769px. For Half + two try Longer actions, then switch between the wrapping trial and the prototype buttons.

**The first decision is which items must stay together.** A weekday strip can lose its meaning if Sunday drops onto a line of its own. Seven independent trip cards can use several rows. A lead panel with two supporting panels can give up its half-width position before the supporting pair needs to separate.

## Where the rule came from

[Bulma's columns](https://bulma.io/documentation/columns/responsiveness/) open at tablet size. Alma's first prototype in 2e84852 used a 769px viewport threshold. The [layout study](layout.md#choosing-units) moved the measurement to the actual row and checked the effect of both local and root text. The current condition is inline-size > max(48em, 48rem). Its starting point at 16px is still the old tablet boundary.

The [specification](../specifications.md#layout) calls for Grid, equal unsized columns, fractions, alignment across shared tracks and narrow stacking in document order. It leaves the transition width and intermediate arrangements open. The [existing checks](../tests.yaml) for columns-stack-narrow, columns-unsized-equal and columns-sized-fraction verify an implementation choice. The dense row in the earlier study already showed that correct fractions can leave almost no room for content.

## Three behaviours

1. **Prototype columns.** Measure the row. Keep every item full-width until a single font-relative threshold is crossed, then divide the available space among the visible children. This handles a changing number of neighbours. It has no information about what each contains.
2. **Switch together.** Use a [container query](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@container) for the complete, known arrangement. When all the tracks fit, open the row. Otherwise stack in source order. [Every Layout's Switcher](https://every-layout.dev/layouts/switcher/) explains when skipping intermediate states is valuable. Here Grid preserves Alma's deliberate proportions. The trial uses a wrapper and explicit tracks, so hiding an item can leave an empty slot.
3. **Fit in stages.** For equal independent items use the existing auto-fitting grid. For the half and two neighbours, group the neighbours in a second grid. Give the outer grid enough room per track for that whole pair, including its gap. The inner grid decides independently whether it has space for two. The lead item can then occupy a full row while the other two remain adjacent. This grouping assumes the lead comes first. It cannot safely reinterpret an arbitrary half in the middle of a row.

The second and third versions use the same content assumptions. The study generates a literal CSS query for each selected arrangement and gap, equivalent to one an author could write for that example. CSS controls reflow as the host resizes. This does not establish a generic pure-CSS way to infer an arbitrary row's content needs or count. The nested alternative uses existing grids with local preferences and one shared gap, following the [agreed design principle](css-review.md#agreed-design-principles).

## What fits

At 16px root and row text with 24px gaps, we tried these starting points. They are design judgements to challenge by changing the content. They do not set the framework's grid minimum.

- **Two short form fields.** Allow 12rem per field, including the control's own padding. At 600px the prototype stacks them. The other versions fit two 288px fields, reducing the group from 152 to 64px high. If the answers are long addresses, a stacked form could be preferable at that same width.
- **Seven daily totals.** Allow 3.5em for short labels and numbers plus 1.5rem of combined padding. Seven 80px cells and six gaps need 704px. At 720px they fit in one 73px-high strip. The prototype was 658px tall. At 600px auto-fit gave six plus one, a poor way to present a single week. Longer weekday names or a different number format would change the allowance.
- **Seven trip cards.** Allow 11em for text, at least 11rem for the control area and 3rem combined padding. That gives 224px per card at the starting size. At 769px the prototype allocated about 89px to each, leaving 41px inside the padding. Even with wrapping enabled, “Save trip” broke into individual letters. Switching together stacked all seven until 1712px. Auto-fit gave three, three and one, with 192px inside each card. These are good candidates for a collection.
- **Three trip cards.** The same arithmetic yields 720px for three equal tracks. At 769px the short action fitted. The Portuguese action measured about 227px against a 192px interior. The trial allowed 15rem for that action plus the 3rem padding, giving a 912px row. This is a conservative allowance for keeping it on one line. Wrapping can be acceptable sooner.

[Powell's content-first approach](https://www.youtube.com/watch?v=FNxoKhpEegA&t=1204s) starts from an item. For equal tracks include all gaps in the row width. For proportions the narrowest track can matter more than the number of items.

### One half beside two neighbours

With equal gaps, think of four equal tracks and let the lead span two of them and the intervening gap. For a required neighbour width m and gap g, each neighbour receives (row width − 3g) / 4. A complete split therefore needs 4m + 3g if the lead can also fit in 2m + g.

For the short card trial, m is 224px and g is 24px.

- Below 472px the staged version stacks all three.
- From 472px through 967px it gives the lead a full row and puts both neighbours below. At 769px they each get 372.5px.
- At 968px it gives the lead 472px and each neighbour 224px. All three versions agree. An 8px gap moves that transition to 920px. A 32px gap moves it to 992px.

This is also a counterexample to treating a requested width as a hard usability limit. At 960px the prototype gives the neighbours 222px each, only 2px short. Its short labels still fit, while the conservative all-at-once rule stacks three large panels. With the longer action at 769px the prototype leaves 126px inside each neighbour. The wrapping trial takes three lines there. A full-width lead and a pair below keeps the actions on one line at the cost of more vertical space.

If the lead contains a large form, its own requirement might dominate. Allow twice the larger of the lead's required width and the pair's combined width, then add the outer gap. Content alone cannot tell us whether the lead and pair belong in the same row.

### What changes the result

- **Typography.** With 20px row text and a 16px root, the short-card trial allocated 220px for text plus 48px padding. Three cards fitted at 852px. With both at 20px the padding and gaps grew as well, giving 900px. The prototype opened above 960px in both cases. Continue measuring locally and account for the typography of the actual parts. A single multiplier on the larger font can overestimate the need.
- **Changing item count.** Hide the last of three equal cards at 900px. The prototype and auto-fit give two 438px cards. The explicit three-track trial leaves two 284px cards and a hole. At 900px with a half and one remaining neighbour, the nested version still reserves room for the original pair and stacks. Neither alternative can replace ordinary columns unchanged.
- **Nesting.** The host control resizes a row in a fixed browser. A 720px row receives the same treatment whether its parent is a sidebar arrangement or an otherwise empty page. The internal pair measures its actual allocated width. No viewport breakpoint has to predict the space taken by a sibling.

The [comparison of Flexbox, grids and columns](columns.md) asks which behaviour deserves a framework class. See also the [subgrid study](subgrid.md). Two half-width panels can occupy the same space and offer different tracks to their children. This matters when those children need to align with content outside the panel.

## Recommendation and open decision

Keep measuring the available row and preserve document order. Avoid replacing 48 with another universal constant or inferring the switch from child count alone. Tell authors when to choose each behaviour.

- For items that must read as one row or one stack, use deliberate columns. Let the composition define what must fit. Explore a local threshold for this behaviour before adding public syntax. Treat 48 as a provisional fallback in the prototype. It is unsafe to promise that every arbitrary row becomes usable above it.
- For independent items, prefer the existing grid. For meaningful subgroups, compose grids or rows so each group can change independently. Explicit grouping keeps the relationship visible in the markup, consistent with [CUBE CSS composition](https://cube.fyi/composition.html).
- Avoid silently inferring a hierarchy from is-half. The half might be in the middle, or its neighbours might be unrelated. Where the intended behaviour is ambiguous, ask what should remain adjacent.

**For discussion.** Should plain columns promise to switch together, leaving intermediate states to explicit grouping and grids? Or should Alma choose an intermediate arrangement for ordinary columns too? I favour the first. I would reconsider if several real pages call for the same intermediate behaviour with arbitrary child order, live hiding and shared alignment. If deliberate rows rarely need a different threshold after we separate out collections, a documented author recipe may be sufficient.

## Reproduce

Run npm test -- --config references/plans/widths.config.cjs stacking for the [observations](stacking.spec.cjs). The [study](stacking.html) links the prototype and the [local scope trial](scope.css). All three arrangements use the same button mode. The opening mode allows multiline labels to isolate layout problems. Select Prototype to see the current unwrapped controls.

Chromium, Firefox and WebKit agreed on the arrangements and rounded track widths in 78 cases each on macOS with Allo Friendly. At a 320px viewport, 200% root, 2rem gap and wrapping enabled, all three arrangements stacked without document overflow for the sampled fields, longer actions and totals. This measures geometry, not reader preference, browser zoom or keyboard usability. The trial values are deliberately absent from the established expectations.

Since the fifth implementation step the study loads [prototype.css](prototype.css), a copy of the stylesheet at e91e726, because the framework's columns are now a wrapping flex line. The Grid row, the single stacking width and is-multiline that the study measures exist only in that copy.
