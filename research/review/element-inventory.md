# Which of Bulma's elements does Alma still lack?

22 December 2026 · Source inventory and tag trial · [Element coverage](../../references/implementations.md#element-coverage) · [Agreed scope](css-review.md#scope-of-the-bulma-comparison)

This compares Alma at 76629e2 with the [pinned Bulma sources](../../UPSTREAMS.yaml). Only the table decisions were settled for the missing elements at that point. The priorities below are recommendations.

## Source scope

- The [elements index](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements/_index.scss) matches all 13 entries in [element-coverage](../../references/tests.yaml). None of the [13 commits since 1.0.4](https://github.com/jgthms/bulma/compare/1.0.4...c5cd04baf0258cfcc77b4e8610488a0d439effa2) changes that folder. Columns, typography helpers and two shared utilities changed. Comparing the sources alone cannot establish identical compiled CSS.
- Loader defines its spinner directly. Button’s is-loading uses a separate loader mixin through %loader. The delete class and modal close button share a mixin. Notification, tag and message position or resize a delete inside them.
- No Sass rule responds to prefers-reduced-motion or forced-colors. Loader and indeterminate progress animate unconditionally.

## Mapping

- **Equivalent ordinary HTML.**
  - Block. Paragraphs, pre, cards and columns use --alma-space before a following sibling. A stack spaces other groups.
  - Title. Headings are styled without a class. A subtitle can be a p in an [hgroup](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/hgroup). Bulma's is-1 to is-7 sizes apart from the heading level and is-spaced have no equivalent.
  - Content. Plain HTML and prose cover it, with the recorded differences. Ordered-list classes match the type attribute, which the [ordinary HTML study](../typography/ordinary.md) found left alone. Content sizes have no equivalent, because Alma's headings and spacing are in rem and ignore a font size on the prose group.
- **Supported API.** Button's class, sizes and five roles. The owner selected table and table-container with is-bordered, is-narrow and is-fullwidth, including single-line actions in scrolling tables.
- **Partly covered.** Image. The reset keeps an image inside its container, and width and height attributes give it a preferred size and its own proportions. They do not give Bulma's ratio wrapper, which forces a ratio on a box and stretches an image or has-ratio child to fill it, or is-rounded.
- **Missing.** Tag, delete, progress and notification. Box, loader and icon are candidates to omit or defer.

## Start with static tags

Bulma's [tag](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements/tag.scss) is a 2em, 0.75rem nowrap label with roles, light versions, sizes, is-rounded and is-delete. Its tags group wraps with a 0.5rem gap. The specification names tags under layout.

- **Smallest direction.** A static span with class tag. Give it a minimum height, the button radius and the existing colour rules for --alma-color and the five roles.
- **Owner decision, 22 December 2026.** Use tag for a static label and tags for its wrapping group with a local 0.5rem gap. This follows the buttons precedent. A cluster with --alma-gap set to 0.5rem gave identical positions and sizes in all 120 layouts. The dedicated class saves authors that setting.
- **Trial.** Place five labels in the guide, using widths of 208, 248, 296, 320 and 384px, 16 and 32px roots and English, Portuguese, German and Arabic text. Compare the default cluster with the compact group and the configured cluster in Chromium, Firefox and WebKit. Neither compact group overflowed. Both used fewer lines than the default cluster in 33 layouts.
- **Pitfalls.**
  - Nowrap or a fixed height make long labels, enlarged text and text spacing overflow or clip.
  - 12px text needs 4.5:1 for every role and custom colour, scheme and colour path.
  - Give each tag meaningful text ([use of colour](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)).
  - Test whether a transparent border preserves the shape when forced colours replace the fill.
  - A static tag should not look pressable. Link and button tags are a later, optional decision.
- **Candidate tests.** Contrast across the colour samples. Wrapping in 13rem with an unbroken word inside. No clipping at a doubled root or with text spacing. A boundary in forced colours. Right to left. A local group gap. Bulma's 24px height at a 16px root.

## Demonstrate delete with a dialog

Delete comes from the [delete mixin](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/utilities/mixins.scss#L49). It draws a 20px disc in 50% black with a white cross painted as background on two pseudo-elements, and has three sizes. It sets outline: none. On hover and focus only the disc's alpha changes, from 0.5 to 0.4. Bulma's [documentation](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/docs/documentation/elements/delete.html) shows it without an accessible name.

- **Smallest direction.** Use a named button with class delete and Alma's focus-visible outline. Put the 20px disc inside a 24px button. [Target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) also allows a spacing exception. Measure the hit area, including its corners.
- **Example.** Close an open dialog using a form with method="dialog".
- **Pitfalls.**
  - In forced colours a cross painted as background can take the forced background colour. Verify in emulation, and prefer strokes that take the text colour.
  - 50% black against a dark page or a coloured container can fall under 3:1 for [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).
  - A clipping ancestor cuts the focus indicator. This is already an accepted risk.
- **Candidate tests.** An accessible name on each example. A measured hit box of 24px, or the spacing exception. A visible cross in forced colours. 3:1 for glyph and disc on the page and on default and coloured cards, in both schemes. A whole focus indicator. The dialog closes without script.

## Investigate native progress

Bulma's [progress](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements/progress.scss) sets appearance: none, 1rem high and rounded. It colours the track and value through vendor pseudo-elements, adds roles and three heights, and animates a gradient when indeterminate.

- **Ordinary HTML already works.** A labelled [progress element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/progress) is indeterminate without a value. Its progressbar role and aria-busy serve different purposes.
- **Investigate first.** Start with the native appearance and add [accent-color](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/accent-color) as a progressive enhancement. The pinned compatibility check flags the property as outside Baseline widely available. Verify the native fallback.
- **Vendor selectors are a support-policy question.** ::-webkit-progress-value, ::-webkit-progress-bar and ::-moz-progress-bar are not standard, and that plugin's data does not cover them, so a clean compatibility check proves nothing. Check the [support policy](../../references/implementations.md#browser-support) before removing the native appearance.
- **Pitfalls.**
  - :where(.progress)::-webkit-progress-value is not zero specificity. The pseudo-element adds a type component, although Alma's layer still yields to unlayered author rules.
  - One unknown pseudo-element drops a whole selector list.
  - The value needs 3:1 against the track.
  - Forced colours can erase both fills.
  - An animation would be Alma's first motion and needs the reduced-motion expectation verified. A static indeterminate look must differ from 0%.
  - Do not style meter as progress.
- **Candidate tests.** Proportional fills at 30% and 70% in both directions. Indeterminate differs from 0%. The value is visible in forced colours. Nothing animates under reduced motion. Examples are labelled. The page stays acceptable without the enhancement.

## Defer notification

Bulma's [notification](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements/notification.scss) is a padded block with roles, light and dark versions, links in currentColor and a delete placed absolutely at the top inline end.

- **After delete.** A coloured card with card-content already supplies padding, derived text, link and focus colours and a forced-colours outline. Either add a small class reusing it with room for a delete, or record the equivalence.
- **Pitfalls.**
  - An absolutely placed delete can cover long, enlarged or right-to-left text.
  - A role colour alone does not say what kind of message it is.
  - Adding live-region roles to static examples should not be assumed to help ([status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)).
- **Dismissal.** The [disclosure trial](../interactions/disclosure.md) and the roadmap's native interaction tests are where any no-script dismissal gets checked. The styleguide should not promise dismissal before those tests.

## Omit or defer, with a recorded reason

- **Box, recommend omitting.** Bulma's [box](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements/box.scss) is a padded, shadowed block. Alma's card with card-content is the same thing with different padding, so an alias would add a second name.
- **Loader, recommend omitting. Defer is-loading.** Bulma's [loader](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements/loader.scss) is an undocumented spinner with no semantics and endless rotation. A labelled indeterminate progress element covers the need. A loading button needs a decision about its label, its state and motion, alongside the other button variants.
- **Icon, recommend deferring until a component needs one.** Bulma's [icon](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements/icon.scss) is a 1.5rem box for icon fonts, with icon-text beside it. An inline SVG with width and height attributes is the ordinary equivalent. The reset does not size SVG. The guide's own unlayered .icon rule would override an Alma .icon inside examples.
- **Image ratios, recommend deferring.** [aspect-ratio](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/aspect-ratio) with object-fit in author CSS covers a ratio box today. Revisit when the guide embeds a video or map.
- **Optional variants** of title, content, tag, progress, notification and button wait for a use case.
