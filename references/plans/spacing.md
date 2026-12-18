# Which spaces should change together?

Question 9 of the [CSS review](css-review.md) · Independent defaults agreed

**Keep the familiar 1.5rem between ordinary cards and inside their edges. Try 1em between consecutive paragraphs in normal flow. Let an explicit layout set the distance between its direct children.** Authors can explicitly link the spaces they want to change together.

## What we inherited

The [specification](../specifications.md#what-alma-should-feel-like) asks for Bulma’s familiar proportions and coherent spacing. Alma’s first prototype in 2e84852 used --alma-space for paragraph margins, block spacing, card padding and the gap between columns. Commit 81f97aa added --alma-gap for changing layout spacing independently. The [scope study](scope.md) then made the gap local to each layout. Even in that trial changing --alma-space on a section still changes all three measurements.

Bulma 1.0.4 distinguishes the roles. Its [card padding](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/components/card.scss#L24) and [block spacing](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/utilities/initial-variables.scss#L59) each start at 1.5rem. Two adjacent [column insets](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/grid/columns.scss#L8-L23) of 0.75rem give the same visible distance. Inside [content](https://bulma.io/documentation/elements/content/) the [paragraph spacing](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements/content.scss#L11-L12) starts at 1em. Applying that to ordinary adjacent paragraphs in Alma would be our choice. Bulma scopes it to a class.

## Same cards, one change at a time

Open the [study](spacing.html) at 680px with two cards and a 16px root. It loads the prototype and the [local gap trial](scope.css). Each example uses the same content and 14rem grid preference. The text area is measured between the padding edges. Paragraph spacing is the distance between paragraph boxes, excluding the leading within each line.

- **Default.** Two 328px cards, 24px apart, give the text 280px after padding. The paragraphs sit 24px apart.
- **Reduce the grid gap to 16px.** Each card gains 4px of text width. Padding and paragraph spacing stay at 24px.
- **Reduce card padding to 16px.** Each card gains 16px of text width. Its outer width and the distance between paragraphs stay the same.
- **Reduce paragraph spacing to 1em.** The first card gets 8px shorter. Line breaks, horizontal space and card padding stay the same.
- **Change --alma-space to 1rem on the collection.** All three spaces become 16px. The first card gains 20px of text width and loses 24px of height. That is useful for a deliberate compact theme. A stack inside the card also tightens, even after resetting its local gap.

Now put three cards in 712px. Reducing the gap from 24px to 16px lets Grid fit three cards instead of two. The first text area shrinks from 296px to about 179px. In Chromium the first card grows from 178px to 226px tall while the entire collection shrinks from 380px to 226px. Reducing only the padding retains two cards across with 312px for text. For an author trying to prevent a label wrapping, changing the wrong space can have the opposite effect. Check density [where the next track fits](minimum.md).

## What should prose follow?

Compare the two paragraphs in a card with the longer reading samples below. [CSS length units](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length) let authors choose what causes a space to change.

- **1.5rem** gives a stable 24px with a 16px root. Grid lines can line up across components with different type sizes. The space feels relatively generous in small captions and tighter in large print.
- **1em** gives 16px with ordinary body text and 20px with 125% local text. The smaller default makes paragraphs feel more closely related than adjacent cards. In the 680px reading sample, the two breaks together save 16px at the default size. This is my preference for a continuous passage.
- **1lh** gives 24px at the default size and leading. At 20px with a 1.8 line height it gives 36px. It preserves one blank line as the reader adjusts leading. That can suit separate notes. It also adds distance when there is already more space within each paragraph.

Increasing the root to 125% scales all three when body text follows the root. Increasing only the local text or its line height exposes the differences. No measurement here establishes which version people read more easily.

## Who owns the space?

[Every Layout’s Stack](https://every-layout.dev/layouts/stack/) treats spacing as a relationship between siblings. [CUBE CSS](https://cube.fyi/composition.html) lets the composition set a local rhythm. Switch the text layout to Stack. All three paragraph variants then use a single 24px gap at the default size. Their ordinary margins yield to the parent. Wrap the passage as one child of a larger stack when the paragraphs need a different rhythm from the surrounding blocks.

The experiment restricts the 1em and 1lh rules to paragraphs followed immediately by another paragraph, outside the stack. It leaves headings and transitions to controls alone. This is a way to isolate the question. A final rule would also need cases with lists, figures, mixed paragraph sizes, hidden siblings and other layout parents. The [composition check](../../tests/composition.spec.cjs) currently expects 24px for two paragraphs inside a wrapper. That expectation would need review if we choose 1em.

**Reader overrides must still work.** Reader spacing simulates [WCAG 1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html) with 1.5 line height, 0.12em letter spacing, 0.16em word spacing and 2em after paragraphs. Those are override conditions, not prescribed defaults. At a 16px root the two ordinary paragraphs have 32px between them. In a default stack the reader’s margin adds to the 24px gap, giving 56px. Keep the override effective even when the result is generous. At 320px with a 200% root, all examples reflowed without measured horizontal overflow. This is a geometry check, not an accessibility audit.

## Recommendation and alternatives

Keep the 1.5rem starting proportion for ordinary layout gaps and card padding. Keep the smaller 0.75rem button gap and local heading spacing. Use the existing local gap setting for a layout and native padding for a card. Give continuous prose its own type-relative rhythm. There is no need to publish a property for each distance.

We chose independent defaults for layout gaps, card padding and paragraph spacing. Ordinary gaps and card padding can both start at 1.5rem. The exact prose unit and any public scale remain open. A single scale like [Carbon’s spacing scale](https://carbondesignsystem.com/elements/spacing/overview/) can supply consistent steps without making one override change every use of a step. An author who wants a tighter collection and tighter cards can name the connection directly.

~~~css
.catalogue {
  --catalogue-space: 1rem;
  --alma-gap: var(--catalogue-space);
}
.catalogue > .card-content {
  padding: var(--catalogue-space);
}
~~~

The alternative is to keep --alma-space as a broad density control for blocks, gaps and padding, with paragraph spacing decided separately. Authors still have independent overrides. Prefer this if real theme changes usually adjust those roles together and listing the participating components becomes repetitive. Revisit 1em if longer articles or larger text benefit from a full blank line, or if visual comparisons favour preserving the existing default. The [property reference](../../styleguide.html#properties), implementation notes and checks still describe the prototype.

## Reproduce

Run npm test -- --config references/plans/widths.config.cjs spacing.spec.cjs. The [checks](spacing.spec.cjs) exercise 70 combinations per engine across Chromium, Firefox and WebKit, comparing six card arrangements and three passages. They measure actual edges and check horizontal overflow, including enlarged text, nested stacks and simulated reader overrides.
