# One task, three constraints

18 December 2026 · [Round A of the CSS review](css-review.md#round-a--page-composition) · Direction agreed

**The page limit only matters on wide screens. The edge inset and the reading measure matter everywhere, and they are the two the prototype leaves undone.** A limit has a real cost and a real benefit, so the page should stay fluid until an author opts in. An inset and a measure had no measured cost on this page when each is applied once, by the part of the page that understands it.

Open the [page](page.html) from disk. Change Boundary, then Results from 24 to 1. Open [the comparison](page-compare.html) to see the three boundaries at one screen size. Each frame works as a page, so press Dawn light, Signed and Framed, then remove them again.

## What we held constant

One visitor task runs from top to bottom. A masthead, two paragraphs and a list, a wide figure, a search field with three filters and a sort order, a grid of prints and pagination. Source order, wording, type and component rules never change. Only the rules in sections 4 to 6 of the page's stylesheet differ between alternatives.

The page applies the agreed principles the prototype has yet to adopt. Layout gaps and the track minimum are local. Buttons have a 2.5em minimum height and wrap their labels. The grid keeps its 14rem preferred minimum and 1.5rem gap. Prose uses 1em between paragraphs, which is still a proposal.

Four boundaries share those conditions.

- **Fluid.** Nothing stops a region growing.
- **Shared.** Every region stops at one centred limit. 72rem is the trial and 60rem the reference.
- **Local, related regions together.** The introduction keeps the limit. The masthead, filters, results and pagination are fluid.
- **Local, each region alone.** The filters stop at 60rem and the pagination centres at its own width. This is the counterexample.

## First finding · Below the limit, every answer is the same page

At 320 and 390px all four boundaries gave the same geometry in all three engines. With the 72rem limit the fluid and shared pages are identical up to 1200px, the limit plus two 24px insets. Their first difference is a fifth track at 1264px, which the fluid page gains and the shared page never does.

A phone reader gets the inset and the measure. Only someone with a wide window meets the limit. That ordering matters more than the number.

## Second finding · A limit buys one edge and pays in rows

With 24 results and a 16px root, the same grid gave these arrangements.

- At 1440px the fluid page fitted five 259px cards across in five rows. Pagination started 1821px below the filters. The 72rem limit gave four 270px cards in six rows and 2201px. The 60rem reference gave three 304px cards in eight rows and 3065px. An 84rem limit matched the fluid page at five across.
- At 3440px the fluid page fitted 13 across in two rows, with pagination 823px below the filters. The shared page was unchanged from 1440px.
- The shared page had one start edge for the brand, heading, text, caption, filters, first card and pagination. So did the fluid page while its text stayed start aligned. Centring the text block alone moved it 1440px from everything else at 3440px.
- Related regions together gave two starts, 120px apart at 1440px and 1120px apart at 3440px. Each region alone gave four. The task heading and filters started at 1240px, the first result at 24px and the pagination at 1470px.

Growth is not free on the fluid page. The brand and Sign in were 3173px apart at 3440px, against 933px inside the limit. A figure reaching both edges was 225px tall at 1440px and 538px at 3440px. That is more than a third of the screen before the task begins. Inside the boundary it stayed 180px. Controls set to spread put the sort 3195px from the start of the search field. Grouped, they stayed 834px apart in every alternative.

**Judgement, not measurement.** Two rows of thirteen scan faster than six rows of four if the reader is comparing prints. Text and a task that begin 1120px apart are harder to follow than text above a task. Neither claim was tested with readers.

## Third finding · No boundary protects a single result

Filter the same page down to one print. With the ordinary auto-fit grid the card was 1392px wide and 1024px tall on the fluid page at 1440px. The 72rem limit gave 1152 by 874px and the 60rem reference 960 by 754px. All three pushed the pagination below a 900px fold. At 3440px the fluid card reached 3392 by 2274px.

Auto-fill held the card at 259 to 270px under both boundaries. The page limit reduces the problem without solving it. This confirms the [agreed principle](css-review.md#agreed-design-principles) that the collection decides its own scale, and the [earlier advice](ultrawide.md#first-finding--more-content-and-larger-content-are-different-outcomes) to prefer auto-fill where filtering should keep results the same size.

## Fourth finding · Alma already decides the page edge

The reset removes the browser's 8px body margin and nothing replaces it. A heading and a paragraph with only the stylesheet linked started at x = 0 in all three engines. The first link's focus indicator needs 6px, a 3px outline and a 3px offset. All 6px were off the page. With no stylesheet the same text started at 8px.

On the study page at 320px with no inset, 7 of 19 keyboard stops lost part of their indicator. With an inset of min(4%, 1.5rem) every stop showed in full at 320, 390, 1440 and 3440px, including at a 200% root in Portuguese. That inset is 12.8px at 320px and reaches 24px at 600px.

- **How much.** At 320px with a 200% root, a fixed 1.5rem took 48px from each side. It left 224px and about 14 characters a line. The capped percentage left 294px and about 20.
- **How often.** Repeating the inset on a nested region cost the second track at 520px, where 478px became 440px. It cost the fourth at 1016px, where 968px became 920px. With the fixed inset at 320px and 200% it left 128px.

The indicator is cut short, not missing, so this degrades [Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) without removing it. It is still Alma's own focus style failing on Alma's own default. Leaving the edge entirely to authors sits badly with the first priority of this review.

## Fifth finding · Four ways to build it, one geometry

The study builds the same inset, limit and full-width figure four ways on identical markup. Wrappers a build does not need are removed from layout with [display: contents](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/display#contents). Three of them placed every measured edge within 0.5px of each other in 216 combinations per engine.

~~~html
<!-- Band and container. Nine wrapper elements on this page. -->
<div class="band"><div class="container"><p>…</p></div></div>
<figure>…</figure>
<div class="band"><div class="container"><form>…</form></div></div>

<!-- Self-inset container. Five. -->
<div class="container"><p>…</p></div>
<figure>…</figure>
<div class="container"><form>…</form></div>

<!-- Page lines. None. -->
<main class="page">
  <p>…</p>
  <figure class="full">…</figure>
  <form>…</form>
</main>
~~~

- **Band and container.** This is [Bulma's section and container](https://bulma.io/documentation/layout/section/) with a continuous inset. A band pads and today's container limits. It needs no arithmetic and leaves its children alone. A figure reaches the edge only by closing one band and opening another. Nothing stops each container choosing a different limit.
- **Self-inset container.** One class sets its width to the smaller of the limit and the space left by two insets. Nested inside itself it repeats the inset, with the costs above. A rule for nested containers fixed that case. It cannot know about a parent that already pads, such as a card.
- **Page lines.** The region is a grid with named lines for full, wide and content, as in [Layout Breakouts](https://ryanmulligan.dev/blog/layout-breakouts/) and the [full-bleed layout](https://www.joshwcomeau.com/css/full-bleed/). Grid supplies the inset as two tracks. Children sit between the content lines unless they ask for more. A figure spans full and passes the lines to its caption with [subgrid](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Subgrid). A nested region using subgrid matched a single inset exactly.
- **Padded page.** The page pads itself and bands undo it with negative margins. With a fixed inset this matched. With a percentage inset the breakout missed each edge by 1px at 320px and 3.3px at 1024px with a 200% root, because the two percentages resolve against different widths. Undoing it with viewport units inside an app with a 16rem sidebar ran 128px past each side of the page and added 128px of sideways scrolling.

~~~css
.page {
  display: grid;
  grid-template-columns:
    [full-start] var(--edge) [wide-start] minmax(0, 1fr)
    [content-start] minmax(0, var(--limit)) [content-end]
    minmax(0, 1fr) [wide-end] var(--edge) [full-end];
}
.page > * { grid-column: content }
~~~

The names are the study's. Page lines make the boundary a small vocabulary. Fluid, shared and local pages differ only in which children say wide. Every region shares the same lines, so content on a page built this way starts at one of two edges. The arrangement with four cannot be written without overriding a child's width.

**The cost.** Children become grid items. Floats stop working on them. A child with [automatic inline margins shrinks to its content](https://www.w3.org/TR/css-grid-2/#auto-margins) unless it has a width. The study's heading collapsed to its text until it was given one. Alma's container already sets 100%. Margins no longer collapse. With Alma's one-directional block margins every block still landed in the same place.

## Sixth finding · A text group works where a rule on paragraphs does not

At 1440px inside the 72rem limit, the opening paragraph was measured three ways. Averages exclude each final line.

- **A group at 32em.** 68 characters a line in English and 64 in Portuguese, with a longest line of 72. The block was 512px in Allo, system-ui and Georgia in all three engines. The heading, paragraphs, list and code share one right edge.
- **Unrestricted.** 155 characters a line, 128 at 60rem and 189 on the fluid page. At 3440px the whole 351-character paragraph was one line.
- **Every paragraph at 32em.** The paragraph matched the group. The list item beside it ran to 151 characters. The rule also caught the footer address and the pagination status, which are paragraphs without being prose. The [width study](widths.md#2-reading-width) saw the same rule narrow two inputs.

52ch gave 510px in Allo, 524px in system-ui in Chromium and Firefox and 508px in WebKit. At a 200% root the 32em block grew to 1024px and held 71 to 75 characters. On a phone the measure is inactive and the inset decides. Lines averaged 37 characters at 320px and 46 at 390px.

One failure is independent of all three constraints. The prototype has no rule for a long unbroken word in an ordinary paragraph. The archive key caused 177 to 192px of sideways scrolling at 320px and 110 to 124px at 390px. With [overflow-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow-wrap) set to break-word on the text group it caused none. Whether that rule belongs to the group or to all text is a question for Round C.

## Transitions

Fifteen sweeps per engine covered 300 to 3600px for three boundaries, two languages, two root sizes and a filter bar without its sort. Each one located every change of track count or arrangement to the pixel and measured both sides.

- Tracks appeared at 514, 768, 1016 and 1264px and then every 248px, identically in all three engines. Just after each one the cards were 224px wide. The Portuguese action wrapped to two lines inside its button and nothing was clipped.
- The filter bar changed four times in English, at 348, 573, 731 and 951px, and in Portuguese at 372, 736, 824 and 1112px. Removing the sort removed two of those changes. The masthead and pagination settled by 621px in English and 808px in Portuguese. These points varied by up to 19px between engines.
- The results never lost width as the page grew, in any boundary. No sweep found sideways overflow or content out of source order. This is the [continuous inset](widths.md#1-page-width) doing its job. The stepped padding measured earlier lost a track at 1024px.
- At a 200% root the same sequence happened at roughly twice the width. At 1440px the page showed two 648px cards.

## Division of responsibilities

- **Page edge**
  - Framework default. Keep the document fluid and the reset as it is. Add no padding to body.
  - Opt-in pattern, in the framework. One inset per region, applied by the region. Start from the smaller of a percentage and 1.5rem. Expose the amount as a setting.
  - Author. Which regions are page regions. How far a figure reaches, and how tall it may grow.
- **Shared boundary**
  - Framework default. None. A page without the pattern is fluid.
  - Opt-in pattern, in the framework. One centred limit with an overridable default, shared by every region that opts in.
  - Author. Whether the page has a limit at all, its value for their content, and which regions extend past it.
- **Reading measure**
  - Framework default. None on elements.
  - Opt-in pattern, in the framework. A text group with a font-relative maximum, start aligned, that breaks long words.
  - Author. Which blocks are prose, whether the group is centred, and the value for their typeface and script.
- **Left with the collection and the composition, as already agreed.** Whether filtered results keep their scale. Whether related controls are grouped or spread.

For the shape of the pattern we chose page lines over a band beside the container. They give the same geometry with less markup, need no arithmetic and keep edges shared by construction. Composability ranks above a small API in this review. The container stays as the centred limit for use inside other layouts. This is the bigger commitment of the two, so the untested cases below come first at implementation.

## Evidence against the decision

- **Against leaving body alone.** Ordinary HTML with only the stylesheet fails at the edge, measured above. Only a default can fix a page whose author adds nothing. If unclassed pages must look finished, the inset has to live on body and every band has to undo it.
- **Against page lines.** They change how children lay out, and content with floats needs a wrapper first. Bulma users know section and container. The study covers one page. It has no content from a CMS, no sticky regions, no print styles and no vertical writing.
- **Against one inset value.** A capped percentage is 12.8px at 320px. That clears the focus indicator. It may be tight for text against a curved or notched screen edge, which was not tested.
- **Against a text group in the framework.** It is two declarations. Alma has no other typography class, and Bulma's content class does a different job, so the name is new.
- **Against changing the limit now.** 60rem leaves the fourth default track half a rem short. It also gave three 304px cards whose Portuguese action stayed on one line. At 72rem the same label wrapped.

## Decisions

Agreed on 18 December 2026 and recorded in the [review plan](css-review.md#round-a--page-composition).

1. **The edge.** Alma keeps content off the edge only in regions that opt in. Body stays unpadded.
2. **The shape.** The opt-in pattern is page lines. A band beside today's container was the alternative.
3. **The limit.** It is opt-in and overridable. 60rem stays provisional until the handoff.
4. **The measure.** The text group is a class in the framework with a setting.

An eighth principle records the direction. Give each region one inset. Let regions share their edges. Let content choose how far it extends.

The seven earlier principles survived. Two were pressed hardest. A page limit could not stand in for a collection's own decision about scale. Grid tracks replaced the only arithmetic the self-inset container needed.

## Expectations this would affect

No expectation or framework file changed. Review these in [tests.yaml](../tests.yaml) at the handoff.

- container-width says the container adds no padding and stops at 60rem. It still holds under either shape, since neither puts the inset in the container. It needs review only if the default limit changes.
- focus-visible and keyboard-operation should gain a case at the page edge.
- grid-fit and grid-empty-tracks are unaffected. A filtered collection that keeps its scale would be a new example.
- The composition check for 24px between paragraphs depends on the [1em proposal](spacing.md), which the text group makes visible.

## Reproduce and limits

~~~sh
npm test -- --config references/plans/widths.config.cjs page.spec.cjs
~~~

The [checks](page.spec.cjs) ran eight tests in each of Chromium, Firefox and WebKit and all 24 passed. They assert what every alternative must keep. No sideways scrolling, source order matching position, whole button labels and a complete focus indicator, at 320, 390, 1440 and 3440px, in two languages, two root sizes and three typefaces. They walk the page with the Tab key and remove a filter from the keyboard. Dimensions are logged as observations. Two cases are expected failures and are asserted as such: the page with no inset, and ordinary HTML with only the stylesheet.

The engines agreed on every track count and on edges within 0.1px. Values are rounded CSS pixels with Allo and a 16px root unless stated. The project's Baseline check reported no warnings at Widely available on the candidate rules, including subgrid and named lines.

These are geometry and keyboard checks on one page. The root size is set in CSS, which is not the same as a browser font preference or zoom. Reading comfort, orientation on a wide screen, physical screen size, screen readers, forced colours and right-to-left text are untested. The illustrations repeat seven drawings to hold aspect ratio constant.
