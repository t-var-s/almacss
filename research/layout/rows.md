# Do everyday rows need a columns class?

18 December 2026 · Follow-up to [Round B](dashboard.md) · Direction agreed

**No, not to work. A careful author can build both everyday rows without one. A class buys exact shares, rows that stay together and nothing to write.** The dashboard tested the hard case, a half among changing neighbours. This follow-up tests the ordinary one, where the positions are known.

Open the [study](rows.html) from disk. Change Rows built with, then hide the sidebar and a field. At a 640px host compare what each build does with three fields.

## What we held constant

One order page sits inside the [page region agreed in Round A](page.md). It has two rows. An order summary sits beside a customer panel. A delivery address sits between a recipient and a postcode. The customer panel can be hidden, the postcode can go and a company field can arrive. Wording, type and component rules never change.

Four builds make those rows from the same markup.

- **A row class and a size class.** The [flex line recommended in Round B](dashboard.md#recommendation), with Bulma's size names. The customer panel is a third and the address is a half. The author writes no CSS.
- **Grid tracks the author writes.** A template on each row, a container query for when it opens and a wrapper to measure it. A second block adds what is needed once an item can be hidden.
- **A wrapping flex line the author writes.** Each item states a starting width and how eagerly it grows, after [Every Layout's Sidebar](https://every-layout.dev/layouts/sidebar/). No query and no wrapper.
- **Today's grid class only.** No author CSS. Every item gets the same width.

## First finding · What the author writes

The checks read these counts back from the stylesheets.

- **Row class.** Nothing. One declaration if a row wants a different minimum.
- **Grid class only.** Nothing.
- **Grid tracks.** Five rules, eight declarations, two queries, seven numbers to choose and one wrapper element per row. Handling hidden and added items took three more rules and another query.
- **Wrapping flex line.** Six rules, eleven declarations and four numbers to choose.

The candidate behind the row class is 21 rules and about 1.9KB before minifying. Authors pay for the other two on every project. Alma would pay for the class once.

## Second finding · Hiding and adding items

At a 1152px row, with everything shown, all four builds filled both rows. Then the customer panel was hidden, the postcode removed and a company field added.

- **Row class.** The order summary took the whole row. Two fields became two halves. Four fields stacked at the default minimum and shared the row at 8rem. Nothing was left unused.
- **Wrapping flex line.** Every item regrouped and filled its line in each case, with no extra rule.
- **Grid tracks, first draft.** The summary kept its two thirds beside a 400px hole. Two fields left 300px unused. The fourth field dropped to a line of its own beside 876px of nothing. The three added rules fixed all three.
- **Grid class only.** No holes at this width, and no proportions either. The summary and the customer panel were equal halves.

One behaviour of the class needs teaching. A sized item keeps its share even when alone. Sizing the summary at two thirds left a third empty once the panel was hidden. Sizing the panel at a third let the summary take what was left. Size the part that should not grow.

## Third finding · From a phone to a wide page

Seven situations were swept from 320 to 1600px. A row is strained when it is open and breaks a word. It is uneven when some items share a line and others do not. All three engines agreed on these totals.

- **The summary and the customer panel.** The row class opened at a 720px row with a 224px panel, 16px before the email address fitted. It was strained across 68px in total. Grid tracks gave the panel 232px and the flex line 256px, and neither strained. The grid class opened at 475px and strained across 172 to 180px.
- **The three fields.** The row class never strained and was never uneven. By default it opened at 968px, against 672px for the tracks and 688px for the flex line. With an 8rem minimum it opened at 584px. A half beside three fields never opened inside the 72rem page at the default.
- **Grid tracks, first draft.** Uneven across 1768px and leaving space unused across 3536px, all from the hidden and added fields. With the three rules, none.
- **Wrapping flex line.** Never strained and nothing unused. Uneven across 1696px. Three fields became two above one from 504 to 688px, with the postcode alone on a full line. Four went through one, one and two, then two and two, then three and one.
- **Grid class only.** Uneven across 1820px with holes up to 659px.

**Judgement, not measurement.** A wide postcode field alone on a line looks odd and harms nothing. Whether a form reads better stacked or regrouped was not tested with readers.

## Fourth finding · Text, translation and placement

At a 200% root and in Portuguese every build broke the same number of words, seven to nine, all at phone widths where every row was already stacked. Every length in the three recipes was in rem, so each followed the text. Nothing scrolled sideways in any build at 320, 390, 768, 1100 or 1440px, with or without an app sidebar.

Alone in a box sized by its content, each row with grid tracks measured 0px. The wrapper that lets the tracks measure their row hides the row from the box. The row class and the flex line measured 670 to 681px. Tab order followed the source in all four builds.

## Would sibling functions or a hiding class help?

The row class counts its visible items with one selector rule per count. [sibling-count()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/sibling-count) could replace those rules and lift their limit of eight. We tried four rows of four items: all shown, one hidden with the attribute, one hidden with a class, and one removed from the document.

- **The function counts elements, hidden or not.** It returned four for the row with a hidden item, whether the item used the hidden attribute or a class that sets display to none. Only removing the item gave three. The [browser policy study](../browser-support/baseline.md#does-sibling-count-solve-the-gallery) found the same.
- **A class for hiding changes nothing.** The selector rules returned three for the attribute, the class and the removed item alike. A second way to hide would only be a second name to exclude.
- **The function is not safe to rely on yet.** It became Newly available in August 2026, so under the [agreed policy](../../references/implementations.md#design-principles) it could only be an enhancement over the rules. In Firefox 162 a row of three reported four whenever a row of four came before it on the page with the same rule. Alone, and after items were added or removed live, it counted correctly.
- **Neither touches the holes.** Those came from tracks that name positions. Counting does not move a track.

The function would help a project that always removes items from the document and never hides them. Then one declaration replaces the counting rules. The rules handle that case too.

## What this means

- **The capability is not the argument.** The author's flex line matched the class on robustness. It handled hidden items, larger text and a content-sized box with no failure.
- **The risk is which recipe gets written.** Grid tracks with a query is the familiar one. Its first draft left holes in three cases out of three and its wrapper fails in a dialog. Which recipe authors and agents reach for was not measured.
- **The class has costs of its own.** Its default minimum opened fields 280 to 296px later than the recipes and opened the customer panel 16px early. It needs one setting where an author's recipe needs four numbers.
- **What only the class gives** is an exact half or third that lines up with other rows, items that are all open or all stacked, and no CSS to write.

## Options

1. **Keep a small class.** About 1.9KB. It keeps Bulma's proportions and names, which the [specification](../../references/specifications.md#what-alma-should-feel-like) asks for. Its default minimum still needs choosing.
2. **Ship no class and teach the flex line.** The Columns chapter in the guide shows the two recipes. Alma gets smaller and loses exact shares. A project that wants a class adds one to its own Alma, as the [specification](../../references/specifications.md#building-your-own-alma-with-an-agent) already describes.
3. **Let the class wrap item by item.** The class does what the flex line does. It needs no counting rules and no formula. It gives up rows that stay together, which the [stacking study](stacking.md#recommendation-and-open-decision) proposed and nobody has decided.

I lean towards the first, on the ambition of Bulma's familiarity and the third priority of this review. The evidence does not force it. The second is defensible and smaller. The third deserved a look before the narrow rule in Round B was settled, because its recipe performed as well as the class here with far less CSS. The [dashboard study](dashboard.md#seventh-finding--items-can-wrap-one-at-a-time-instead) has since tested it.

**Decided.** Alma keeps a small class and lets its items wrap one at a time, combining the first and third options. The [decisions](dashboard.md#decisions) are recorded with Round B.

## Reproduce and limits

~~~sh
npm run research -- rows.spec.cjs
~~~

The [checks](rows.spec.cjs) ran seven tests in each of Chromium, Firefox and WebKit and all 21 passed. They assert that no build scrolls sideways or reorders its items, that the row class is never uneven and never leaves space unused, that a first draft of fixed tracks does leave holes, and that the wrapper measures 0px in a content-sized box.

The recipes are mine. Another author would choose other numbers and might do better or worse. This is one page with one sized item per row. Counts of rules say nothing about how hard each was to get right. Reading comfort, right-to-left text and what authors or agents actually write are untested.
