# What does Alma mean by columns?

18 December 2026 · [Column stacking](stacking.md) · For discussion

The useful question is what should happen when another item arrives. A row of three equal boxes tells us very little about the layout.

## One row, three promises

In the [comparison](columns.html), set a 900px host, a 100% root and three places. All three examples give each item 284px with 24px gaps. Add two more places.

- **Each line distributes its own space.** Wrapping Flexbox with a 14rem basis and growth gives three items of 284px, then two of 438px. Think of two search controls that can use the space. With ordinary tags, keep their natural size instead. [MDN on wrapping](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Wrapping_items) explains why alignment with the preceding line is incidental. [Every Layout's Cluster](https://every-layout.dev/layouts/cluster/) is a useful example of letting items wrap at their own widths.
- **Each row uses the same tracks.** Alma's grid with a 14rem preferred minimum gives five items of 284px, with the final slot empty. That makes it easier to follow a column of results. An input next to a short button would waste space if both had to be equally wide.
- **These items belong in one row.** Alma's plain columns give five equal shares of 160.8px. A working week may benefit from keeping all five days together. At 720px the prototype stacks every day while the other examples still fit three across. At 769px the five shares shrink to 134.6px each. The [longer actions](stacking.md) show why a single switch cannot guarantee usable columns.

Both Alma arrangements use CSS Grid. The prototype's columns take no preferred item width. The 14rem value in the other two examples makes their wrapping comparable. At 900px with a 125% root, both still fit three across while the prototype columns stack. At 320px with a 200% root, all three stack. Chromium, Firefox and WebKit agreed in six cases each with short labels. Run npm run research -- columns.spec.cjs to repeat the [measurements](columns.spec.cjs).

## What the convention buys

[Bulma's columns](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/grid/columns.scss#L836-L858) use Flexbox. A column in that vocabulary is an item. In CSS Grid a column is a track between two lines. A panel can occupy several tracks. In Flexbox, flex-direction column sets the direction of the main axis, usually running down the page. These are three different meanings.

Alma's [specification](../../references/specifications.md#layout) explicitly chooses Grid for columns and Flexbox for groups that wrap independently. It requires equal shares, fractions, alignment on common tracks and stacking in source order. The [current expectations](../../references/tests.yaml) also cover familiar names, arbitrary neighbours of a half, two halves, four multiline tracks and a particular threshold. We can question the last details without losing the design goals.

A ready-made structure earns its place when it removes a recurring decision or calculation. Give one panel half the row, then hide one of its two neighbours. Plain Alma columns keep the half and give the remaining neighbour the other half. A four-track layout with spans of two, one and one leaves a quarter vacant. That is helpful if a later row must still line up with that quarter. A single default cannot serve both intentions.

For a known form, the author already knows which fields need a common edge and when they cease to fit. A framework wrapper around repeat() and span still leaves those decisions to the author. A real preset would have to define the tracks at each size, which items span them, how incomplete rows behave, and which alignment points survive stacking. The [subgrid comparison](subgrid.md#what-should-be-predictable) shows one way to express that directly. Use native Grid in a documented example first.

The [grid-only experiment](grid-only.md) explores keeping a Columns chapter for people and agents while using grid recipes in place of a dedicated column system.

## Recommendation

Teach layouts by what stays together, in the spirit of [CUBE CSS composition](https://cube.fyi/composition.html). Start from ordinary flow. Choose a cluster for independent wrapping, a grid for an aligned collection, and columns for a deliberate equal or fractional split that stacks as a group. Keep the familiar names for that last job while the specification calls for Bulma-equivalent behaviour. Leave bespoke track plans to native Grid. This gives no reason to add another generic structured grid or to require a column wrapper around every grid item.

Reconsider a preset if several real compositions repeat the same placements and narrow behaviour, including hidden items and larger text. Reconsider the separate columns pattern if the only examples left after separating collections are fixed splits better expressed directly on the parent. Changing that promise or dropping familiar names would need a review of the specification and expectations. Neither is decided here.

Since the fifth implementation step the study loads [prototype.css](../review/prototype.css), a copy of the stylesheet at e91e726, because the framework's columns are now a wrapping flex line. The Grid row, the single stacking width and is-multiline that the study measures exist only in that copy.
