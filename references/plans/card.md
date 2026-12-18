# What can one card decide?

18 December 2026 · Follow-up to the [ultrawide study](ultrawide.md) · For discussion

Open the [card study](card.html). Try 519 and 520 in the host field, then try the 16rem sidebar in the same browser. On a sufficiently wide screen, select Grid with a 1224px host and switch Inner minimum. The dashed outline marks the actual host, which cannot exceed the available space. The card's readout includes its padding.

## Does container still earn its name?

The prototype gives container three declarations. It requests 100% of the available inline size, limits that to 60rem and shares the remaining space between automatic inline margins. Remove the maximum and a normal block already fills the same space. At a 3440px viewport the study allowed 3376px. With the maximum removed the card measured 3376px both with and without the class. Explicit sizing and auto margins can still matter in Flexbox and Grid. An author can also supply a smaller maximum, leaving room to centre the box.

It supplies neither gutters nor a [CSS size query container](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/container-type). Adding containment would change intrinsic sizing, as the [earlier flex experiment](layout.md#sidebar-and-nested-form) showed.

**Recommendation.** Keep container meaningful as an opt-in centred limit. Omit it when the parent already allocates the right width. If Alma leaves every maximum to the author, reconsider the class itself. This experiment uses the existing 60rem as a control.

## The card as a composition

The layout in the first mode needs only prototype classes and ordinary markup. The illustration has a width of 100% and a viewBox. JavaScript controls the experiment, duplicates a card in the collection and operates the sample actions. CSS determines placement.

~~~html
<article class="card card-content grid container">
  <div><!-- Illustration --></div>
  <div class="stack">
    <h2>First light</h2>
    <p>…</p>
    <div class="buttons">
      <button class="button is-primary">Save</button>
      <button class="button">Details</button>
    </div>
  </div>
</article>
~~~

Card supplies the surface, card-content the padding, grid the relationship between the two parts, stack the reading order and buttons the wrapping action group. The optional container bounds the whole composition. No viewport breakpoint, card-specific query or second version of the markup was required.

- With a 16px root, the 256px sidebar left 208px inside the card and the parts stacked. At 519px the image still sat above the text. At 520px the two parts each received 224px. The required space was two 14rem tracks, one 1.5rem gap and two 1.5rem insets. At 20 and 32px roots the split moved to 650 and 1040px.
- In the 3376px host with the current container, the card stopped at 960px and its text track at 444px. Without it each track reached 1652px. A parent that limits the slot would do the same job. A card for a chart or a wide table might need the extra width.
- Visually the two halves were closest in height near 720px with this description. At 520px the image left empty space below it, and at 960px the text did. The switch tells us when the tracks fit, not which composition looks best. Open Details to change that balance without resizing anything.

## Where the promise breaks down

The [layout preference trial](scope.md) compares inherited settings with local defaults and explicit sharing at a constant card width.

**Nesting.** Two cards at 1224px with a 24px gap each received 600px. The outer grid asked for a 36rem preferred minimum per card. The inner grid inherited that same request for its image and text. It stacked and measured 635px tall. Setting --alma-column-min to initial on the inner grid restored the 14rem fallback, placed the parts together and reduced height to 280px. Neither the viewport nor the card width changed.

The [existing inheritance policy](../implementations.md#auto-fitting-grid) makes it convenient to set up related grids from a section. A collection of cards and the contents of a card have different sizing needs. Compare an explicit local reset with making this preference local by default. Keep inheritance if authors often coordinate nested grids and can clearly identify the boundary. Prefer local scope if unrelated inner layouts routinely need defensive resets. This is a question about ownership, independent of which minimum to choose.

**Contents.** Select the Portuguese label. At 519px the 227px button fitted. At 520px it exceeded its new track by 3px. At 240px it exceeded the available 192px by 35px. A wrapping group can move a button to another line, but cannot split its label. The optional button experiment kept the label inside the card in the sampled cases. At 240px with a 32px root it produced a 368px-tall button. Fitting the box alone is a poor criterion for success.

**Height.** A 600px-wide card in a 240px-high slot needed 280px, then 376px after opening Details. Let ordinary cards grow in the block direction. Where height is truly constrained, the enclosing design must offer a way to reach all content, such as a scrolling panel or a summary leading to the full record. Silently clipping details or scaling down text would undermine the task.

**Working principle.** The parent allocates space and aligns siblings. The card arranges its parts in that space. Each part remains responsible for its own content. This applies [CUBE CSS composition](https://cube.fyi/composition.html) at two scales. Reach for a local query when several parts need a coordinated change, such as moving the actions across both tracks. Avoid making assumptions about an image, narrative or actions in the generic card surface.

## Reproduce

Run npm test -- --config references/plans/widths.config.cjs -g "print card" for the [observations](widths.spec.cjs). Chromium, Firefox and WebKit agreed on the splits, nested widths and height example with cached Allo Friendly. Values are rounded CSS pixels. The study also varies the CSS root size. This is evidence for one illustration, short prose and two actions. It establishes no general lower width, fixed height guarantee or release threshold.
