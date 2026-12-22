# Layout exploration

Updated 18 December 2026 · Prototype for review

Open the [layout study](layout.html) from disk. On a wide screen, enter 720 in the width field and switch between Basic and Custom. Then try the sidebar at 960 and 1080. The browser stays the same width throughout. Each example reports its first row of item widths, excluding gaps, and flags horizontal overflow.

Both versions use the [prototype stylesheet](../review/prototype.css), a copy of alma.css at e91e726. The framework's columns became a wrapping flex line in the [fifth implementation step](../../references/implementations.md#columns), so this page is a record of the row it studied. Basic uses multiline columns for the cards and leaves out authored tracks and spans. Custom uses the grid class for the collection and native Grid declarations for bespoke proportions and spans. The gap control works in both versions. View HTML shows the selected version. Only the controls, measurements and source views need JavaScript. Without it, the page shows the Custom examples at the stage's full width with notes that describe them, and the toolbar, the scheme switch and the instructions to use them stay hidden.

## Adopted and remaining work

The main styleguide now covers [container-aware columns and is-half](../../styleguide.html#columns), [container, stack, cluster and --alma-gap](../../styleguide.html#composition) and the [auto-fitting grid](../../styleguide.html#grid). Keep using native Grid declarations for bespoke proportions and spans until repeated examples justify more names.

## What the examples established

### [Cards that fit](layout.html#collection)

Before adoption, four tracks squeezed into a 360px container in a 1440px viewport. Each card got 72px after gaps and the detail buttons extended 73–74px past the container. Both versions now stack at 360px. At 720px, the grid fits three cards where ordinary columns still stack.

The grid uses auto-fit and a minimum of 14rem, capped at the available width. With a 16px root and 24px gaps it gains columns at 472, 720 and 968px. At 960px five cards form rows of three and two. The last two stay aligned. With only two cards in the whole collection, auto-fit gives each 468px. An auto-fill trial left an unused third slot and gave each card only 304px. Set --alma-column-min to adjust the minimum for different content.

Before the composition change, two identical cards placed directly in columns differed in visible height by 24px. The first retained its ordinary bottom margin. Both versions now clear direct children’s block margins and let gap supply the spacing. A gap of 8px leaves card padding at 24px.

### [Proportions](layout.html#split) and [dense rows](layout.html#dense)

A fixed twelve-track grid makes halves, thirds and quarters convenient, but five and seven equal items cannot divide twelve tracks evenly. At 960px with a 24px gap, giving each item the largest equal whole span that fits used 796px and 550px respectively. Implicit tracks filled the row in both cases.

For a known split, set grid-template-columns on the parent. At the same width, 1fr 2fr gives 312px and 624px. Using 1fr 3fr gives 234px and 702px. These ratios divide the space left after gaps. A trial --alma-tracks alias gave the same result and needed a reset to prevent it leaking into nested rows. The native property already stays local.

For one half among arbitrary neighbours, the row provides an inline-size container. Give the half a minimum and preferred width of (100cqi − gap) / 2. Use minmax(auto, 1fr) for implicit tracks and a zero minimum on the other items. The minimum reserves the half, and its preferred width keeps a lone half from stretching. The remaining items share the rest. The gap used in this calculation must match the layout gap. Overriding column-gap alone would break that agreement.

With the original sibling-counting rules removed in memory, Chromium, Firefox and WebKit each passed 135 combinations at 960px. The trial covered one to twelve children, no half or a half at the beginning, middle or end, and gaps of 8, 24 and 32px. The two-half policy still uses a separate selector.

Correct arithmetic can still make a poor layout. At 769px with 32px gaps, a half takes 368.5px and eleven neighbours get roughly 4.4px each. Leave this failure visible. For dense content, use the collection grid or choose fewer columns. A universal breakpoint cannot guarantee readable cells for every combination.

### [Sidebar and nested form](layout.html#settings)

At 960px the sidebar takes 240px and the panel takes 696px. The fields have 654px after the panel border and padding, so they stack. At 1080px the fields get 774px and sit side by side at 375px each. An outer viewport query cannot distinguish those two cases.

A named container on each row lets the query place its direct children across the full grid at or below max(48em, 48rem). The sidebar track is capped so it also fits inside a narrow stacked layout. A fixed track wider than its container can still overflow when children span the full grid.

With 16px text on the root and row, the guide stacks columns through 768px. At a 1100px viewport its sample row was about 710px wide and stacked. At 1200px the row had about 779px and spread out. A bare auto-sized row inside a 900px flex parent collapsed to zero during adoption. Giving the row a default inline size of 100% restored the available width and let it shrink beside a fixed sidebar.

### [Search](layout.html#search)

Use wrapping Flexbox for a field with an action. At 360px the trial input takes about 252px, the button its natural 84px and the gap 24px. A longer label moves the button to a new line and the input fills the first line. This needs one flexible item and one content-sized item. The same arrangement now handles the trip note in the [composition example](../../styleguide.html#composition).

### [Shared tracks](layout.html#rows) and [two halves](layout.html#halves)

Preserve the empty slot on the last row of a multiline grid. Stretching its last item would lose alignment with the row above. The half remains a two-track span in this mode.

At 960px the original single row gave two halves about 370px each when followed by an extra item. Both versions now keep two 468px halves and put the extra item in the first slot of a second row. An automatic item between the halves also occupies a slot in source order.

### [A composed page](layout.html#page)

A centred container capped at 60rem, a vertical stack and a four-track row are enough for the weekend itinerary. The lead card uses grid-row to span both right-hand cards. At narrow widths all three read in source order. The stack removes the heading's usual bottom margin so the selected gap appears once. Both versions now centre and stack the page. Custom adds the authored two-row span.

## Choosing units

On 17 December 2026 we tried alternative [container queries](https://drafts.csswg.org/css-conditional-5/#container-size-queries) in memory on a 900px styleguide row. Chromium, Firefox and WebKit agreed.

- With a 16px root and 16px row, the original 769px threshold and all three relative alternatives kept the columns side by side.
- With a 16px root and 20px row, a threshold above 48em stacked the columns. Above 48rem they stayed side by side. Reversing the font sizes reversed those outcomes.
- With the adopted condition, inline-size > max(48em, 48rem), the 900px row stacked whenever either font was 20px. This accommodates local text and root-sized controls. An intentionally compact row still respects the root font size.

The default 1.5rem gap stayed consistent when the row used 16px text and its half used 24px text. Before registration, changing --alma-space to 1lh exposed a difference. At a line height of 1.5, Grid used a 24px gap while the half subtracted 36px. The resulting half measured 432px instead of 438px. The same issue occurred with 1.5em. A gap of 1rlh stayed consistent within each browser, but the root uses normal line height and the measured gap varied from 18px to 19.2px.

Registering the private gap as an inherited length with [@property](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@property) restored the expected 438px in all three engines. The child inherited the [computed length](https://www.w3.org/TR/css-properties-values-api-1/#substitution) from the row. Alma registers the private column gap and leaves --alma-gap and --alma-space untyped. The default rem gap still works without registration.

## Validation

Run npm run research -- layout.spec.cjs for the [study checks](layout.spec.cjs). They moved from the established suite to the exploratory one in the fifth implementation step and describe the prototype's columns. They run in Chromium, Firefox and WebKit. The [column checks](../../tests/layout.spec.cjs) cover the framework's own row in the main guide. The [grid checks](../../tests/grid.spec.cjs) cover the track thresholds and sparse collections there. The twelve-track and auto-fill comparisons were temporary Playwright trials.

When promoting a behaviour, move its useful checks to the main styleguide and record the agreement in the implementation notes and tests.yaml. Keep checks for actual edges, available width, independent nested reflow, gaps versus padding, live hiding and source order. Avoid pinning selector counts, exact button text widths or a screenshot of every possible width. The dense row is a visual warning, not a layout to preserve.
