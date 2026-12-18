# Does an ultrawide page need a maximum?

18 December 2026 · Follow-up to [Who sets the width?](widths.md#1-page-width) · Open for discussion

**No common maximum was necessary to keep these examples usable.** But a layout that knows when to wrap can still grow indefinitely. The useful question is what another 1000 CSS pixels buy the person using it.

Open the [ultrawide comparison](ultrawide.html) from disk. Start at 3440 × 1440, switch from 24 prints to two and then one. In Local layout, compare Auto-fill with Centred. Switch Show to Settings and then All sections. Each frame has the selected CSS viewport before it scales to fit the comparison. The Open sample links instead use the browser's current width.

## What we held constant

The [same page](widths.html) has a catalogue, article and settings form. Every version keeps a 32em reading measure, wrapping actions, a flexible sidebar and a 1.5rem inset on each side at these widths. The grid retains the prototype's 14rem preferred minimum and 1.5rem gap. We varied the following constraints.

- **Fluid** removes the page maximum. The filter sits at the opposite edge from the title. Auto-fit shares spare space between occupied tracks.
- **Shared** changes just the outer maximum to 72rem. This is the middle Bulma reference at 16px, for comparison.
- **Local** leaves the catalogue uncapped, limits the panorama to 72rem and keeps the settings group within 60rem. These last two values reuse the first study's examples. They remain open. Within the catalogue we tried three arrangements.
  - Auto-fill retains empty tracks. Compare the filter at the far edge and beside the heading to isolate the effect of grouping.
  - Centred uses auto-fit with a definite 20rem track maximum and centres the grid tracks and title group. This trial size gives the artwork a width of 320px at the default font.

## First finding · More content and larger content are different outcomes

With 24 prints, the fluid grid fitted 5, 10, 13 and 20 across at 1440, 2560, 3440 and 5120 CSS pixels respectively. The thumbnail widths stayed between 230 and 259px. At 3440px all 24 fitted in two rows, ending 508px from the top of the page. A shared 72rem maximum produced six rows ending at 1446px. Both let the reader compare the prints. The fluid version exposed more of the following section.

Now filter that same fluid grid at 3440px, changing only the number of items.

- 24 results gave 239px thumbnails.
- Six gave 545px prints.
- Two gave 1684px prints.
- One gave a 3392 × 2120px illustration. Its caption ended at 2274px in a 1440px-high viewport. Even at 1440 × 900 the single result ended below the fold.

The browser did exactly what we asked. Once no further items were available to fill tracks, each remaining print grew. A single filtered result effectively became a detail view. That might be a desirable editorial effect for a featured print. A filter in a catalogue usually has a stronger reason to preserve the scale of the results.

**Two local remedies give different experiences.**

- Auto-fill kept every thumbnail at 239px as the result count changed. With two remaining, they occupied the first 502px of a 3392px region. There was a lot of empty space to the right, but the first result stayed where it was.
- Centring bounded tracks held every print at 320px. Two prints started at x = 1388px. With all 24 the first started at x = 184px. Nine fitted across and the third row ended at 866px. This is attractive for a standalone gallery. The first result moves 1204px when filtering, a potential disadvantage for repeated searches.

A definite maximum changes how [Grid counts repetitions](https://www.w3.org/TR/css-grid-2/#auto-repeat). The browser first asks how many 20rem tracks and gaps fit. That explains why the centred trial also fitted fewer tracks in the dense case. It is not a free cap on just the last few results. At 2560 × 1080 it showed 21 complete prints where the ordinary fluid grid showed 24. These findings do not settle the framework's grid minimum.

## Second finding · Distance can grow even when nothing overflows

The title and Favourites button stayed legible, correctly sized and on one line. The empty space between them grew from 1040px at 1440px to 3040px at 3440px and 4720px at 5120px. The shared maximum left 800px. Grouping the filter with the heading left 24px at all three widths and cost no grid tracks. Compare the two Auto-fill settings to see this change on its own.

In Settings the fluid email field was 2985px wide at 3440px. Save started 3009px from the field's start. The shared limit reduced the field to 748px. Limiting only the settings group yielded 556px and left the catalogue alone. The field width is useful for longer addresses up to a point. More room after a short value mostly moves the action away. [GOV.UK's input guidance](https://design-system.service.gov.uk/components/text-input/) is a useful precedent for relating visible input size to the expected answer.

This is a geometry observation. We measured neither eye travel nor task completion. The principle worth testing is to keep controls for one operation together. Opposite edges can still make sense for independent navigation and account controls.

## Third finding · A common edge is a real design choice

The article text stayed 512px wide throughout the 16px trials. Its centred start at 3440px was x = 1464px in every version. The fluid panorama grew to 530px tall, compared with 180px when limited. A wide illustration can be the point of an article. The reading width alone gives no reason to constrain it.

In All sections, the fluid catalogue and settings both started at x = 24px. The shared version aligned catalogue, panorama and settings at x = 1144px. The local version started those regions at 24, 1144 and 1240px respectively. The centre line held throughout. The local design worked for distinct chapters. It would be a poor bargain if these were a toolbar, results and pagination for the same task.

A shared maximum buys a predictable alignment boundary and a fallback for elements that expand without a useful limit. It reduces how many independent choices a page author has to make. Its cost is limiting useful density wherever it applies. [Carbon's layout models](https://carbondesignsystem.com/elements/2x-grid/usage/) make a similar distinction between dense applications and document-oriented pages.

## Recommendation for Alma

Keep the page fluid by default. Keep a centred, limited container available for authors who want to align a set of related regions. The prototype already makes it opt-in. The experiment gives us no reason to replace its 60rem with 72rem across the framework. Treat the current value as provisional. A sensible default for an opt-in container is a separate question from whether a page must use one.

- Let a region keep growing when more space reveals more useful content.
- When growth mostly enlarges the same item, decide whether its scale should change with the task. Test a single result as carefully as a full row.
- When growth separates related controls, group them first.
- When several regions need to start and end together, give that group a shared boundary. Keep room for an independent region to extend beyond it.

**What would change this judgement?** Compare a real page with an aligned masthead, catalogue controls, results and pagination against one with independent boundaries. If people repeatedly lose their place in the latter, favour a common frame for that page type. If authors routinely have to undo the container's limit, revisit whether it needs a built-in number. A geometry comparison alone cannot establish reader preference or a universal width.

## Reproduction and limits

Run npm test -- --config references/plans/widths.config.cjs. The [measurement script](widths.spec.cjs) checks the comparison's screen change, then uses real Playwright viewports for each sample. It logs dimensions without adding release thresholds. The measurements above use Allo Friendly and a 16px root on macOS, rounded to CSS pixels. The catalogue repeats the original seven illustrations in numbered editions to hold aspect ratio and caption length roughly constant.

Chromium, Firefox and WebKit each ran 240 combinations across five arrangements, four viewports, three root settings and four item counts. No document had horizontal scroll overflow. That single check would have missed all the issues above. At 3440px increasing the root to 20 and 32px reduced the full fluid row from 13 to 11 and 6 prints. The shared row retained four as both the cap and preferred minimum grew. Physical screen size, viewing distance, browser zoom, actual font preferences and reader performance remain untested.
