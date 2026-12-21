# What should a deliberate row promise?

18 December 2026 · [Round B of the CSS review](../review/css-review.md#record) · Direction agreed

**A deliberate row can promise three things. Its items share one line or one stack. A sized item keeps its share while neighbours come and go. The row stacks when its items would get too narrow.** Today's columns keep the first two. The third needs a width the row can work out for itself, and that decides which CSS can build it.

Open the [dashboard](dashboard.html) from disk. At a 700px host, change Stack when. Then set Panels to Add Studio visits at 1016px. Open [the comparison](dashboard-compare.html) to see three stacking rules at one width.

## What we held constant

One studio dashboard sits inside the [page region agreed in Round A](page.md). It has three rows. Four weekly totals share a row equally. Three panels give the middle one half the row. A form puts a delivery address at half width between a recipient and a postcode. Source order, wording, type and component rules never change. The agreed control and local-layout rules apply throughout.

Four builds make those rows from the same markup.

- **Prototype columns.** Today's columns, column and is-half, unchanged. The row is a size container. A half measures the row with container units.
- **Tracks on the parent.** Plain Grid with a template on the row and a wrapper to measure it, as in the [earlier recipes](grid-only.md#can-the-parent-express-a-half).
- **One flex line.** A wrapping Flexbox row whose items all change their basis at the same width, after [Every Layout's Switcher](https://every-layout.dev/layouts/switcher/). The [specification](../../references/specifications.md#layout) asks for Grid, so this build is outside it.
- **Automatic grid, kept together.** The existing auto-fitting grid with a track minimum that jumps to 100% below a chosen width. No item can ask for a size.

Four rules decide when a row stacks. Narrower than 48rem, as today. A width the row names. Any item below 14rem. Any item below a minimum the row sets.

## First finding · Open, three builds are the same row

Above their thresholds, prototype columns, parent tracks and the flex line placed every item within 0.6px of each other in 280 combinations per engine. Those cover the half first, in the middle, last or absent, five sets of panels, three, four or five totals, three gaps and two root sizes. The half always measured half the row after one gap. It met the edges of the four totals above it whenever its neighbours left it on a quarter line.

- **Hide and restore.** Hiding Low stock, then Awaiting dispatch, restoring both and adding a fourth panel gave identical widths in all three at every step. The half stayed 684px in a 1392px row and the neighbours shared the rest. A half on its own stayed a half.
- **The automatic grid** matched the equal totals exactly. It lost the half in all 88 rows that had one with two or more neighbours. It has no way for an item to state a share.
- **Parent tracks** follow the half by counting visible neighbours on each side with four [:has()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:has) rules. With three items before the half, the half's width landed on the third item. Every extra neighbour is another rule.

So the promise that separates a dedicated split from the automatic grid is the sized item. Equal rows need no column sizes at all.

## Second finding · One width cannot decide for a page

We opened every row regardless of width and found where words stop breaking in the middle. These are row widths at a 16px root.

- Four totals need 592px. Five need 744px and three need 442px.
- Three panels need 648px in English and 776px in Portuguese. Two need about 320px. Four need 992px in English and 1168px in Portuguese.
- The three fields need 361px in English and 442px in Portuguese, judged by their labels alone.

Today's 48rem is 768px. On this one page it is 176px late for the totals, about right for three panels, and 224 to 400px early for four. Between 769px and those widths the neighbours were 108px wide and their buttons split words.

## Third finding · A minimum per item follows the neighbours. A width does not

We swept each rule from 320 to 2200px in eleven situations and added up two kinds of mistake. A row is strained when it is open and breaks words. It is wasted when it is stacked although its words would fit. Totals are pixels of row width across all eleven, sampled every 8px. All three engines agreed on every strained total.

- **Panels, 48rem.** 608px strained and 1328px wasted.
- **Panels, the row names 48.5rem.** 592px strained and 1384px wasted. Naming a better width for three panels did nothing when a fourth arrived or one left.
- **Panels, every item needs 14rem.** None strained and 2504px wasted. The row counts its visible items, so it opened at 478px with two, 968px with three and 1464px with four.
- **Panels, the row sets 11rem.** None strained and 712px wasted.
- **Totals.** 48rem wasted 2112px. A minimum of 8.5rem set on the row wasted 312px. Neither strained.
- **Fields.** 48rem wasted 4320px. A minimum of 7rem wasted 1448px. Neither strained.

A default of 14rem never broke a word and stacked more often than today. Short totals and fields want less. One number of 11rem would also have avoided every broken word on this page, by inference from the rows that used it or less.

**Judgement, not measurement.** A broken word is a proxy. Whether a 176px panel is comfortable was not tested with readers. Labels on one line would need 1024 to 1960px, which the agreed control rule makes unnecessary.

## Fourth finding · Only some CSS can take that setting

The rule is a calculation. With k unsized items beside a share s, every item has its minimum once the row reaches k × (minimum + gap) / (1 − s) − gap. The row counts visible items with [:nth-child() of a selector](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:nth-child), one short rule per count.

~~~css
.row:has(> :nth-child(3 of :not([hidden]))) { --n: 3 }
.row { --stack: calc(var(--unsized) * (var(--min) + var(--gap)) / var(--rest) - var(--gap)) }

.row { display: flex; flex-wrap: wrap; gap: var(--gap) }
.row > * { flex: 1 1 clamp(0px, (var(--stack) - 100%) * 999, 100%) }
.row > .sized { flex: 0 0 clamp((100% + var(--gap)) * var(--share) - var(--gap), (var(--stack) - 100%) * 999, 100%) }
~~~

- **A flex line** reads the width as a property in [flex-basis](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/flex-basis). Percentages there already mean the row, so the share needs no container units and the row needs no containment.
- **The automatic grid** reads it in its track minimum. It works for equal rows only.
- **Grid columns** stack with a [container query](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@container). In Chromium 160 and WebKit 27.2 a size query ignores a custom property. Firefox 162 reads it from the container. That is not Baseline. Until it is, each count needs its own literal width. The study writes those rules for 14rem and a 1.5rem gap, for two to eight equal items and a half beside one to four. They matched the flex line at every sampled width. They take 22 query blocks and about 9.4KB before minifying. A row with another minimum or gap needs another set.
- **Parent tracks** need the author's own query and wrapper for each row.

## Fifth finding · Two failures belong to the mechanism

- **Asking for more than a row.** Two halves and one more item ran 56px past the edge of a Grid row at the default gap. Two two-thirds ran 392px past it. A wrapping flex line started a new line and nothing overflowed. The prototype handles two halves with a special rule. Any other sum above one has none.
- **A box sized by its content.** A dialog, a popover or a floated box takes its width from what it holds. A row of prototype columns alone in one measured 0px in all three engines, with its labels and fields 24 to 56px outside it. [Inline-size containment](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/container-type) hides the row's content from the box that is measuring it. The parent recipe's wrapper failed the same way. The flex line measured 681 to 1013px and the automatic grid 205 to 472px, with nothing outside.

Two things were equal. Shares other than a half need one formula, (row + gap) × share − gap. It gave exact thirds, quarters, two-thirds and three-quarters in both mechanisms across 968 combinations per engine, including fractional row widths that might have broken a line through rounding. A gap in em or lh needs the framework's registered length in both, or a half with larger text comes out 4 to 6px short.

## Sixth finding · The minimum and the page limit have to be chosen together

Inside Round A's provisional 60rem limit a row is at most 960px. Four items of 14rem with three gaps need 60.5rem. With that default none of the three rows opened at any viewport. Inside 72rem they opened from a 1016px viewport. This is the same half rem that [strands the fourth grid track](page.md#evidence-against-the-decision). A minimum of 11rem needs 48.5rem for four shares, close to today's threshold.

Enlarging the root moved every rule in proportion. A 14rem rule opened at 968, 1212 and 1936px for 100%, 125% and 200%. Enlarging the text of one row moved only the prototype's own condition, which compares em with rem. Tab order followed the source in open and stacked rows in all four builds, and every focus indicator showed in full.

## Seventh finding · Items can wrap one at a time instead

The [follow-up on everyday rows](rows.md) found that an author's wrapping flex line did as well as the class. So we gave the class that behaviour and ran it on this dashboard. Each unsized item starts at the row's minimum and takes any spare width. A sized item starts at its share. When an item does not fit it moves to the next line on its own. There is no counting and no formula.

~~~css
.row { display: flex; flex-wrap: wrap; gap: var(--gap) }
.row > * { flex: 9999 1 min(100%, var(--min)) }
.row > .sized { flex: 1 1 max((100% + var(--gap)) * var(--share) - var(--gap), min(100%, var(--min))) }
~~~

We swept both from 320 to 2200px in the same eleven situations, with a 14rem minimum and with each row's own. All three engines agreed on every total.

- **Where everything fits on one line, they are the same row.** The widths matched and the half stayed within 0.1px of its share.
- **Neither broke a word.** Strained widths were zero for both, at both minimums.
- **Where one stacks, the other regroups.** With each row's own minimum the totals were fully stacked across 3944px when kept together and 168px when wrapping. The panels went from 4728px to 960px and the fields from 2872px to 24px. On average the rows were 13 to 27% shorter.
- **The cost is uneven lines.** The wrapping totals were uneven across 3776px, the panels across 3768px and the fields across 2848px. Most of that left one item alone on the last line: 2048, 2952 and 2848px. Four totals went through three and one, then two and two. Five went through four and one, three and two, then two, two and one. Three panels put a neighbour beside the half and the other neighbour below at full width.
- **A sized item behaves differently at the edges.** Alone, it fills its line where the other keeps its share. Beside nothing unsized it grows, so two quarters became two halves. It is never narrower than the minimum.

The wrapping version is eight short rules and about 0.7KB with five named sizes. The version that stays together was 21 rules and about 1.9KB, counts to eight and knows one sized item. Hiding and restoring panels, shares that ask for too much, a content-sized box, a page region from 320 to 1920px and keyboard order all passed.

**Judgement, not measurement.** One total alone at full width under three is the cost in one picture. So is a third panel wider than the half it sits beneath. Whether that is worse than four stacked cards is a matter of taste and was not tested with readers.

## Recommendation

Revised after the two follow-ups, when the narrow rule changed, and then agreed.


- **Keep a dedicated split, for the one job the grid cannot do.** Its items stay together. A sized item keeps its share among changing neighbours. Hidden items give up their space. It stacks in source order. Keep Bulma's names, columns and column.
- **Let items wrap one at a time.** Each item has a minimum the row can set, using the grid's preferred minimum as the setting. Drop the fixed 48. This is the browser's own line breaking, which the [agreed principles](../../references/implementations.md#design-principles) prefer to arithmetic. It never broke a word here, stacked far less and is about a third of the size. Keeping a row together becomes a recipe for the rows that need it.
- **Build it as one flex line.** Wrapping one at a time only exists there. It also wraps where a Grid row overflows and keeps its width in a content-sized box. Grid stays for collections, page lines and anything that must share tracks across rows. Bulma's own columns are Flexbox, so the names keep their meaning.
- **Express every share with one formula.** Which named sizes to ship is a separate, smaller choice.
- **Keep parent tracks as a recipe** for known positions and for rows that must align with a subgrid. Leave is-multiline retired.

## Evidence against the recommendation

- **The specification says columns use Grid.** Its stated reason is alignment across rows. With is-multiline retired a plain row has one line, and the half still met the totals' edges in every case here. A flex line cannot hand tracks to a subgrid inside a column. Changing that sentence is the owner's decision.
- **Grid can get most of the way.** Literal rules per count gave the same stacking for one fixed minimum. A project that never changes it and never puts a row in a dialog would not see the difference. Once a query can read a property in every engine, Grid columns could take the setting too. The overflow and the content-sized box would remain.
- **Wrapping leaves orphans.** A weekday strip can lose its meaning when Sunday drops to a line of its own, as the [stacking study](stacking.md) warned. Bulma's columns stack all at once, so wrapping is the less familiar behaviour. A lone half that fills its line contradicts today's expectation.
- **Staying together has its own limits.** Its counting stops at eight, its formula knows one sized item, and its default matters more. 14rem wasted about 1.7 times the width that 48rem did across this page.
- **The right default minimum is unknown** under either rule.
- **This is one dashboard.** Broken words are a proxy for strain. Right-to-left text, vertical writing, print and forced colours are untested.

## Decisions

Agreed on 18 December 2026 and recorded in the [review plan](../review/css-review.md#record).

1. **The split.** Alma keeps a small dedicated row for sized items among changing neighbours.
2. **The narrow rule.** Items wrap one at a time above a minimum the row can set. The fixed 48rem goes. Stacking all at once was the alternative.
3. **The mechanism.** The row is a flex line. The specification's Layout section was changed to match, with its owner's approval.
4. **The sizes.** Bulma's names for a half, thirds and quarters through one formula. Fifths and twelfths are left out.

The [follow-up on everyday rows](rows.md) tested the first choice where positions are known. It found a class is a convenience there.

Left for the handoff. The default minimum, chosen together with the page limit. A content-sized column like Bulma's is-narrow. A recipe for a row that must never split. Whether a sized item alone should fill its line.

## Expectations this would affect

No expectation or framework file changed. Review these in [tests.yaml](../../references/tests.yaml) at the handoff.

- columns-grid asserts a computed display of grid. A flex line would replace it with a check on the relationship: equal shares, the stated share, and stacking together.
- columns-stack-narrow asserts the 48 threshold and that every column takes the full width below it. An item minimum replaces the threshold. A wrapping row replaces the second part too.
- columns-sized-fraction and columns-unsized-equal hold in every build while the items fit on one line. The first would extend to other shares. It expects a half to stay a half when alone, which a wrapping row does not do.
- columns-two-halves expects a third item to take one of two tracks on the next row. On a flex line an unsized third item fills that line.
- columns-gap-length holds if the flex line uses the same registered gap.
- columns-multiline goes with the retired modifier. bulma-class-names holds.
- The [implementation notes](../../references/implementations.md#columns) on containment and the 100% starting width would no longer apply to a flex line.

## Reproduce and limits

~~~sh
npm run research -- dashboard.spec.cjs
~~~

The [checks](dashboard.spec.cjs) ran eleven tests in each of Chromium, Firefox and WebKit and all 33 passed. They assert what every build must keep. A row that promises to stay together is all open or all stacked at every sampled width. A wrapping row leaves no line with unused space. Items stay in source order. Nothing scrolls sideways inside a page region at 320 to 1920px, in two languages and at a 200% root, with and without an app sidebar. Known failures are asserted as failures: the automatic grid losing the half, the parent recipe past two neighbours, a Grid row asked for more than its width, and containment in a content-sized box.

Values are rounded CSS pixels with Allo and a 16px root unless stated. The root size is set in CSS, which is not the same as a browser font preference or zoom. The stacking totals depend on this page's wording and on an 8px sampling step. They compare rules with each other and do not predict another page.

Since the fifth implementation step the study loads [prototype.css](../review/prototype.css), a copy of the stylesheet at e91e726, because the framework's columns are now a wrapping flex line. The Grid row, the single stacking width and is-multiline that the study measures exist only in that copy.
