# Who decides how many tracks fit?

[Browser policy](baseline.md) · [Column stacking](stacking.md) · Findings for discussion

**Let Grid determine how many tracks fit.** A second calculation on the card can disagree with the parent at the exact moment that matters. With too small a span the feature loses emphasis. With too large a span Grid can create an extra column, squeezing neighbouring cards without any horizontal scrollbar.

The [interactive study](rounding.html) holds the content and available space constant across six arrangements. Use a window wider than the requested host. The summary shows the rendered width including any CSS zoom. Offsets in fractions of a pixel are intentional. The first example shares the native parent tracks through [subgrid](https://www.w3.org/TR/css-grid-2/#subgrids). Five direct-placement variants use typed arithmetic. Switch examples to reproduce these cases.

## Three different effects

1. **Rounding down a result very close to an integer.** At 912px, three 288px tracks and two 24px gaps fit exactly. In Chromium and WebKit the raw calculation returned a span of two. In Chromium the quotient differed from three by about 4.44 × 10⁻¹⁶. The feature got 600px instead of 912px. Rounding the available width to 0.001px first fixed this example.
2. **Different precision for layout and arithmetic.** With 224px tracks and 20.8px gaps, the theoretical boundary is 713.6px. Chromium laid out the host at 713.59375px. Native Grid fitted three tracks. Even the corrected calculation requested two, making the feature about 469px wide. [CSS leaves numerical precision to implementations](https://www.w3.org/TR/css-values-4/#numeric-types). A browser can resolve the gap and minimum to layout units before sizing tracks. A calculation on a different element need not use the same intermediate values.
3. **Rounding in the measuring tool.** At an 18.3px root, 14rem minimum, 1.5rem gap and 823.48px requested host, Firefox reported a 1px difference between scrollWidth and clientWidth. The right edge extended about 0.0167 CSS pixels beyond the container. Setting scrollLeft to 10 only moved it about 0.0167px. The native control had the same result. [CSSOM View](https://drafts.csswg.org/cssom-view/#extensions-to-the-element-interface) exposes integer scrollWidth and clientWidth alongside fractional geometry and scroll positions. Compare all three before claiming one full pixel of visible overflow.

## What changed when we tried fixes?

The [measurements](rounding.spec.cjs) compare each calculated span with an empty auto-fit grid using the same minimum and gap. Even collapsed empty tracks appear in the [resolved track list](https://www.w3.org/TR/css-grid-2/#resolved-track-list), so this gives us the explicit count before a card can add an implicit column. A separate control retains the original author lengths. That distinction matters when a workaround moves the threshold.

In the original 225 cases per engine, all differences in calculated span were underestimates.

- Raw calculation missed 60 in Chromium and WebKit, 27 in Firefox. Rounding available width to 0.001px reduced these to 57 and 21 respectively.
- Reserving 1px before dividing missed 165 in Chromium and WebKit, 154 in Firefox. This delays expansion even at a familiar exact fit.
- Rounding both minimum and gap to whole or quarter CSS pixels initially produced zero mismatches against each variant's own Grid. Whole pixels changed the number of available tracks in 57 cases in Chromium and WebKit and 68 in Firefox. Moving the threshold had moved it away from many test cases.
- Sampling around the rounded thresholds exposed misses again. Across 540 cases per engine, whole pixels missed two in Chromium and WebKit and ten in Firefox. Quarter pixels missed three in Chromium and WebKit and eight in Firefox.

These counts describe deliberately concentrated probes, not a frequency on real sites. The suite also sampled CSS zoom at 1.1 and 1.25, both near the original boundaries and near the rounded ones. In total it ran 2,385 cases per engine, including repeated boundaries. CSS zoom tests scaling an element and is distinct from browser zoom, text-only zoom and changing the root font.

## The more consequential failure

At 1.1 CSS zoom in Playwright WebKit 27.2, a 599.98px host rendered at about 660px. The grid fitted one 288px-minimum track with a 24px gap between tracks. A diagnostic expression dividing 100cqi by 1px reported about 660 in WebKit versus about 600 in Chromium and Firefox. The two-track calculation in WebKit created another column. The featured card still filled the host, but the narrowest ordinary card measured only 89.625px after scaling, against roughly 660px with the subgrid. Reserving 1px could not compensate for this difference in scale.

In Firefox 162, a 765px host at 1.25 CSS zoom with a 17px root fitted two native tracks. The calculation requested three and the narrowest card measured 83.2px after scaling. These observations identify failure cases in the tested builds. They do not establish which browser behaviour is required by the specification. Checking only overflow or the feature's own width would miss both cases.

## Recommendation

Keep the native automatic grid as the usable fallback. Where a bounded span matters, prefer the [subgrid arrangement](spans.md), accepting that the full-width wrapper reserves tracks. Where sparse collections should expand, start with plain auto-fit or a [known composition](fill.md). Keep the direct arithmetic approach experimental. A feature query confirms syntax support and cannot detect a miscount at a particular width.

Reconsider direct placement if browsers expose the actual available track count to items or a bounded span, or if a simpler implementation agrees with native Grid through these probes. A useful regression check should verify every card's minimum usable width, source order and actual extent, including after font or zoom changes. An enhancement may change emphasis. It must leave the other cards usable.

Run npm test -- --config references/plans/widths.config.cjs rounding.spec.cjs to reproduce the measurements. The checks verify the native control's outer extent and the narrow fallback after disabling the enhanced rules in memory. The arithmetic comparisons are observations, including the failures above. They are intentionally separate from the established expectations.
