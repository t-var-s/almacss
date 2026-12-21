# Columns as a pattern in the guide

18 December 2026 · [Question six](stacking.md) · Design alternative for discussion

**Keep “Columns” as a place to look up a layout. Try building the examples with the existing grid.** This separates a convention for people and agents from maintaining a second family of classes. The [study](grid-only.html) compares the prototype against three Grid recipes and a Flexbox substitution. No change to the framework is proposed as agreed.

## What someone using Alma would see

The guide would still answer “How do I make columns?” A working example would link to each of these choices.

- For an aligned collection, put the items directly in a grid. Use the existing preferred minimum when appropriate. With five items in a 900px host, the [last two](columns.html) line up with the first two above.
- For a deliberate split, group things that belong together. One grid can divide the space between the destination and a pair of dates. Another can divide the dates. Each field is already a grid item.
- For repeated positions that must stay aligned, use one parent template and place the fields on its tracks. Use [subgrid](subgrid.md) where a group must remain in the markup. Keep these rules in a reusable composition in the project's Alma and its guide, following the [customisation workflow](../../references/specifications.md#building-your-own-alma-with-an-agent).
- Use a cluster for tags and actions whose lines can wrap independently. Use a stack for vertical spacing. A toolbar inside a grid can still be a cluster.

Here is the second example using the [local layout trial](scope.md). The outer size allows room for two 14rem fields and a 1.5rem gap. The inner grid starts from its own defaults. The current prototype would need the inner minimum explicitly reset. These sizes belong to this example.

~~~html
<div class="grid" style="--alma-column-min: 29.5rem">
  <label>Destination<input class="input"></label>
  <div class="grid">
    <label>Outbound<input class="input"></label>
    <label>Return<input class="input"></label>
  </div>
</div>
~~~

There are no column classes or fractional modifiers here. Two items in the outer grid and two in the inner grid give a half and two quarters when they fit. This follows the [CUBE CSS composition principle](https://cube.fyi/composition.html) of deciding how items interact at the group level. It assumes the dates are adjacent in document order. It costs a grouping element and requires knowing how much space the pair should get. A shared design token can link related sizes.

## What happens when a field disappears?

Open the [study](grid-only.html) at 1000px, 100% root. Switch the second trip from Both dates to Return only.

- All five initial versions have a 488px destination and two 232px dates, with 24px gaps. All use the same labels, values and inputs.
- Prototype columns, independently nested grids and the wrapping Flexbox trial let the return field start at 512px and grow to 488px. That is useful for independent forms. A comparison across trips now places a return beneath an outbound date.
- A parent grid with an explicit position for each date and a subgrid per trip keeps the return at 768px, still 232px wide. The position is what preserves the empty slot. Subgrid on its own would still auto-place the first visible item in the first free track.
- The final version gets the same alignment with two independent grids. In the date group, [auto-fill keeps empty tracks](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/repeat). Limit it to two, then place the return in the last track. A single available track also counts as the last one.

~~~css
.dates {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, max(14rem, (100% - var(--alma-space)) / 2)), 1fr));
}
.dates > .inbound { grid-column: -2 / -1 }
~~~

That short rule has assumptions. The gap must match the one in the calculation. Without the two-track limit, an 888px date group in an 1800px form would reserve a third track. Independent groups stay aligned only while their widths, padding and sizing rules agree. Prefer common tracks where that relationship is essential.

At 720px the prototype stacks all three fields. Both grid recipes put the destination over the dates. At 1000px and a 125% root, they again give the dates their own line. At 320px with a 200% root, the visible fields all take the full width in source order. The checks cover geometry and container overflow. They do not measure text visibility inside a scrolling input, browser zoom or real task completion.

## What would we lose?

The [specification](../../references/specifications.md#layout) asks for equal shares, fractions, alignment and stacking with Grid. The [expectations](../../references/tests.yaml) go further. The alternative demonstrates particular layouts. It is not a drop-in replacement.

- **An arbitrary half.** Put a half between two unrelated items. A nested group cannot join those neighbours around it without changing their order. A known four-track template can put the middle item on two tracks. Hiding a neighbour then leaves a hole unless the template adapts. The prototype keeps the half and redistributes the rest, even with live changes. A lone half also keeps its width.
- **A deliberate single row.** A collection of seven daily totals can wrap six plus one. Keeping the week together still needs a rule on the composition, as in the [stacking experiment](stacking.md). Naming an auto-fitting collection “columns” does not change this.
- **A familiar way to ask.** The current class-name expectation explicitly checks columns and column. The specification favours Bulma names for equivalent behaviour. A guide heading preserves discoverability for a reader. It cannot make old markup work. If we keep the equivalent general split behaviour, retaining its familiar names is valuable. If we remove that capability, review the product decision and the affected expectations first.

## Can the parent express a half?

Try the [parent templates](fractions.html) at 1000px, first with a zero gap and then with 1.5rem. All five arrangements start from the same three panels. The [Grid sizing rules](https://www.w3.org/TR/css-grid-1/#fr-unit) distribute leftover space between flexible tracks. [Gaps](https://www.w3.org/TR/css-grid-1/#gutters) matter when comparing rows with different numbers of items.

- **A ratio.** A parent template of 1fr 2fr 1fr gives the article twice the width of each neighbour. At a 24px gap the widths are 238, 476 and 238px. The trial uses minmax(0, …) to allow the tracks to shrink.
- **A half consistent with two equal columns.** The article gets half the width after one gap. That gives 232, 488 and 232px. Four equal tracks with the article spanning the middle two give the same result, including the gap inside that span. A parent-only template can calculate this width directly.

~~~css
.reader {
  --alma-gap: var(--alma-space);
  grid-template-columns: minmax(0, 1fr) calc((100% - var(--alma-gap)) / 2) minmax(0, 1fr);
}
~~~

This is the wide-state rule for a grid with a definite available width. The study stacks by default and opens the templates inside an enclosing container at 62rem. That allows four 14rem slots and three gaps up to 2rem. It is an experimental control, not a recommendation for articles.

**Hide navigation.** A template describes positions. With automatic placement the article moves into the first track and Related takes the wide one. Pinning the article to the middle two of four tracks keeps the article in place and leaves the first track empty. The prototype gives both remaining panels a half. The final parent template matches that by using two equal tracks when navigation is absent or has the hidden attribute. The [selector](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:has) tests markup, not computed visibility.

That last rule is simple because only navigation is optional. Every new combination is another case to consider. Prefer parent templates when the positions are known. A fraction that follows an item among arbitrary siblings still has a reason to exist. An alias for grid-template-columns would inherit the same positional limitations and would need the [local reset](scope.md).

The [parent template checks](grid-only.spec.cjs) exercise 18 combinations per browser with three gaps, visible or hidden navigation, and three host and root-size pairs. Chromium, Firefox and WebKit agreed. The adaptive template matched the prototype in those cases, including full-width stacking at 320px with a 200% root. This does not establish parity for arbitrary changes to the children.

The [responsive tracks study](responsive-tracks.md) tests when an explicit ratio can give way to a stack or intermediate rows.

## Candidate guidance for agents

The [agent guide](../../skill/alma/SKILL.md) currently directs an agent to start with the styleguide. It gives no specific test for choosing the layout mode. A proposed paragraph for that guide follows.

> For columns, start with the Columns example and use CSS Grid. Choose an automatic grid when the number of items per line can change. If a position must survive a missing field, give that field a track and check what happens when its neighbour disappears. Use Flexbox for groups whose lines can distribute space independently, such as tags and actions. Test the narrowest host, a larger text size and an incomplete row. Keep document order.

A class name is a useful cue. Two independent checks tell us what an agent delivered.

1. Inspect computed display on the actual column container, including a nested group responsible for column alignment. Checking an outer wrapper can miss a Flexbox substitution inside it. The nested automatic grids and Flexbox rendered within 1px of one another in every sampled state. Only the Grid version satisfies the specified layout mode.
2. Check the relationship the author requested. Five cards with room for three should keep matching edges across rows. A return-only field should retain its position if the dates are meant for comparison. An independently expandable field should use the spare space. Neither a class name nor computed display proves this.

Run npm run research -- grid-only for the [study checks](grid-only.spec.cjs). Chromium, Firefox and WebKit each exercised twelve width and root combinations with both dates, each date alone and both restored. The trial uses the same content for all five layouts. The Flexbox case is deliberately authored. No agent behaviour was measured.

## Open decision

Keep the Columns chapter and the two checks under either approach. Start with grid examples for collections and known arrangements. Keep the existing split pattern available during review. A new numbered grid or an alias of the automatic grid would add vocabulary without solving the arbitrary-half case.

The deciding example is a row with one fixed fraction anywhere among changing neighbours. If that is a common task to support directly from HTML, keep a small Grid-based columns pattern for it. If actual examples have known groups and fixed positions, favour the recipes. To evaluate discoverability separately, give agents the same tasks with either the recipes or a dedicated class in a separate consumer project. Compare wrong layout modes, lost alignment, invented classes and extra CSS. Do not infer agent reliability from browser results.

Since the fifth implementation step the study and its [fraction examples](fractions.html) load [prototype.css](../review/prototype.css), a copy of the stylesheet at e91e726, because the framework's columns are now a wrapping flex line. The Grid row, the single stacking width and is-multiline that the study measures exist only in that copy.
