# Can a carousel of linked cards work without script and without a new class?

22 December 2026 · Alma at 2b21f87 · [Native coverage](native-coverage.md) · [Table scrolling](../table/table.md) · [Study script](carousel.cjs)

**Revised the same day. Only one version held up under settled keyboard checks: one card per view. A labelled region with tabindex="0" shows each card at 100% of its width, with mandatory start snapping, align-items: start, space below, a 32em limit and a visible sentence before it giving the count and how to move. In Chromium 160, Firefox 162 and Playwright WebKit 27.2, with page scripting disabled, it was checked in the complete guide and on a copied page at five widths, in German and right to left. After every Tab and Shift+Tab had settled, each link and its whole indicator were in view, apart from one German heading under Firefox's known guide issue. The focused card was never cut sideways and no card needed sideways movement of its own. On the focused text-only region, each arrow press moved one card until it reached the end. The multi-card version of the first study did not hold. Under mandatory snapping a focused card was left 45 to 130px outside the region at 790 and 1280px in all three engines, and Porto's indicator was 52px outside after Shift+Tab in Chromium. Fragment links did not repair either problem. The single card costs the overview: one of six cards shows at every width, against all six in two rows at 1280px in the grid. Its only cue that more exist is the sentence, and with a tall card the region keeps the tallest card's height under every card. A short wheel or swipe in Chromium returns to the first card, and a long one passes cards in Chromium and WebKit even with scroll-snap-stop. Tab kept each focused card in view horizontally, at the cost of the grid’s overview. Treat it as an optional recipe at most, and keep the grid as Alma's collection.**

The first version of this report, kept below with corrected figures, recommended the multi-card region as a recipe. The [review](#what-the-review-found) withdrew that recommendation.

## What the review found

A reviewer repeated the 1280px copy in Chromium with mandatory snapping. After Shift+Tab, Porto was still 52px out of view 390ms later, with only its last letter showing, and the same happened with centre alignment. Moving a fragment's target to the card's link still left 70px of the card out of view. With 24rem cards, focus was hidden entirely in Firefox and WebKit. The first report measured each focus 150 to 250ms after the key and counted only the indicator. The [revision](#a-single-card-per-view) waits until the page and region stop moving, measures the focused card as well as its link, and counts the guide's second sticky strip. The first report missed that strip, which ends at 203px at 320px with a 200% root, not 125px.

## What was compared

The script reads styleguide.html and alma.css from git at 2b21f87 and serves them through Playwright routes. Every case uses a fresh context with scripting disabled and reduced motion requested, unless stated. A chapter before CSS properties holds the example in the guide's example markup, so the guide's sticky bar and its scroll padding apply. The same HTML also goes alone on a page that links only Alma, with class="page" on the body, a heading and filler text above and below. Both have a link before and after the example to start and end keyboard walks.

Six cards follow the guide's grid example: Lisbon, Porto, Funchal, Évora, Faro and Coimbra, each an article with class="card card-content", a local colour, an h4 and a sentence. In the linked version the h4 holds a link to another page. The text-only version has no link. Translated versions use Portuguese, German with the heading Sehenswürdigkeitenbesichtigung, and Arabic right to left. The tall version adds eight sentences to the first card. A one-card version keeps only Lisbon.

- **grid.** The cards directly inside Alma's grid.
- **region.** The cards directly inside a labelled region, with this author CSS. 6px of padding and matching scroll padding leave room for a focus indicator at both ends. The gap and card width are Alma's grid values.

```html
<div class="trips" role="region" aria-label="Day trips" tabindex="0">
  <article class="card card-content" id="a-lisbon"><h4><a href="lisbon.html">Lisbon</a></h4><p>Take the ferry across the Tagus.</p></article>
  …
</div>
```

```css
.trips { display: grid; grid-auto-flow: column; grid-auto-columns: min(85%, 14rem); gap: var(--alma-space); overflow-x: auto; padding: 6px; scroll-padding-inline: 6px }
.trips > * { margin: 0; scroll-snap-align: start }
.trips { scroll-snap-type: x proximity }
```

- **Snapping.** None, x proximity and x mandatory, all with start alignment.
- **peek.** grid-auto-columns: min(14rem, 100% - 2 * var(--alma-space)), 65 bytes, so the card leaves at least the gap's width of the next one in a narrow region.
- **Fragment links.** A paragraph before the region with an ordinary link to each card's id, "Jump to Lisbon, Porto, …". No :target styling.
- **Without tabindex.** The same region with role and label but no tabindex.

Cases ran at 320px with a 200% root and at 1280px. On macOS Playwright's WebKit follows the system setting that skips links on Tab, so walks in WebKit used Option+Tab and plain Tab was recorded separately. The last two full runs gave identical keyboard, fragment, layout and sweep figures. WebKit's arrow positions without snapping differed by 1px and Chromium's synthetic swipe ended within 6px.

## How focus and position were measured

- **Indicator.** Alma's focus indicator reaches 6px beyond an element. The script reports how much of that box falls outside every clipping ancestor, the window and any sticky or fixed element wider than half the window in its top third. In the guide that is the bar and, at 320px, the chapter strip below it. The revision reports the sideways and vertical parts separately and the share of the element on screen.
- **Region position.** The absolute scrollLeft, so right to left reads the same as left to right.
- **Peek.** At the start of the region, the visible width of the first card that is not fully visible.

## Layout and reading

- **No sideways page scroll.** Nothing scrolled the page sideways in any engine, language or width. That alone says nothing about reflow inside the region. The revision measures whether the focused card fits there.
- **Card spacing and edges.** Cards were 224px wide with 24px gaps at the default size, the grid's own gap. At 320px with a 200% root the region was 248px wide in the guide and 294px on the copy, cards 200.9 and 240px, gaps 48px. The first card starts 6px in from the text edge, the padding that keeps the indicator, so it sits out of line with the paragraph above. Scrolled to its end, the last card kept 5.1 to 6.4px before the region's edge in both directions.
- **The next card.** At 1280px in the guide, three cards showed whole and 42% of Évora. On the copy four and 69% of Faro. At 320px with a 200% root no part of the second card showed, in any language, because 85% of the region plus a 48px gap is wider than the region.
- **Widths with no cue.** A sweep of the copied page from 320 to 1600px in 20px steps found the next card showing less than 16px, or not at all, at 520 to 560, 780 to 800 and 1020 to 1060px with a 16px root, and at 320 to 420, 1040 to 1100 and 1540 to 1600px with a 32px root. All three engines gave the same widths. A fixed card width lands on the region's edge somewhere, and only arithmetic on the region's width could avoid it.
- **peek.** At 320px with a 200% root the second card showed 38% in the guide and 29% on the copy. The cards narrowed to 140.4 and 186.4px, against 248.4 and 294.4px in the grid, and the guide's region grew from 823 to 1,582px tall. The wider widths with no cue were unchanged.
- **Height.** Every card in the row stretches to the tallest. At 320px with a 200% root the region was 823px tall in English, 938px in German, 679px in Portuguese and 583px in Arabic, against a 640px window, so its scrollbar and the bottom of its indicator are out of view while its top is read. The shortest card's content filled 30% of its height. With the tall card the region was 2,734px tall on the copy and the other cards' content filled 10%. The grid stacked the six cards to 2,266px, or 3,994px with the tall card.
- **One card.** The region showed a 224px card in an 844px region at 1280px and did not scroll, but kept its tab stop. The grid gives a lone card the whole row.
- **Name.** Playwright's accessibility snapshot named the region "Day trips" in all three engines.

## Keyboard order

Walks went forward from the link before the example to the link after it, and back.

- **Order.** Every engine visited the region, then Lisbon to Coimbra, then the link after, and the reverse exactly. Each link in a hidden card scrolled the region far enough to show it. Snapping made no difference to the stops or the positions.
- **Indicator.** On the copied page no link's indicator was cut by the region going forward. Going back at 1280px, Shift+Tab to Porto in Chromium left 52px of its indicator outside the region, where Firefox scrolled to the start and WebKit to Porto. In the guide at 320px Firefox cut 49.9 to 107.5px from the links going forward, the guide's own Firefox issue already listed under [Owed to the guide](../../references/roadmap.md#owed-to-the-guide). The region's own indicator was cut by 461 to 704px in the guide and by up to 416px on the copy in Firefox, because the region is taller than the room below the sticky chrome. These steps were read 150ms after each key. The [settled walks](#a-single-card-per-view) also measure the focused card.
- **Plain Tab in WebKit.** It reached the region, never a link inside it. Without tabindex it reached nothing in the carousel.
- **Without tabindex.** With links, Chromium and WebKit went straight to the first link and Firefox still stopped on the region. With text only, Chromium and Firefox made the region a tab stop and WebKit skipped it, leaving no way to scroll it by keyboard. tabindex="0" gives the same order in all three at the cost of one extra stop before the links.

## Arrow keys and snapping

Each case focused the text-only region on the copied page at 320px with a 200% root, a 1,398px range, and pressed the arrow towards the end four times and back four times, reading 600ms after each.

- **None and proximity.** Chromium and WebKit moved 40px a press and Firefox 93px, though WebKit ignored the first press without snapping, so crossing six cards takes 15 to 35 presses. On the way back proximity jumped to the start from 80px in Chromium and from 120px in WebKit, and in Firefox adjusted the third press to the second card at 288px.
- **Mandatory.** Every press moved one card, 288px, in all three engines, forward and back, in both directions.
- **From a focused link.** The arrows scrolled the region the same way and left focus on Lisbon's link, with 112px of its indicator outside the region in Chromium, and 72 to 112px in WebKit, after four presses, and the link wholly hidden in Firefox and under mandatory snapping. Unlike the [table study's](../table/table.md#focus-indicators-at-the-regions-edge) manual trial, mandatory snapping never stopped the arrows scrolling back.
- **Home and End** scroll the page vertically, not the region, except in WebKit right to left, where Home reached the 1,398px limit and End came within 5 to 6px of it on repeated runs.
- **Motion.** The recipe sets no scroll-behavior. Chromium and WebKit animated keyboard scrolling with reduced motion requested, and positions were the same with no preference.

## Pointer and touch

A 100px horizontal wheel over the region moved it 100px with no snapping or proximity in all three engines. With mandatory snapping Firefox and WebKit moved to the next card at 288px and Chromium returned to 0. A synthetic 100px touch swipe in Chromium, the only engine with a gesture API, ended at 96 to 102px, or 0 with mandatory snapping. Tapping a fragment link brought the card fully into view in all three engines.

## Fragment links and Back

Each case focused the link to Faro by keyboard and pressed Enter, then Tab, then went back in history.

- **Arrival.** The address ended #a-faro and the page scrolled the card below the sticky chrome in the guide, 272px from the top with the bar and strip ending at 203px at 320px, and 108px against 77px at 1280px. The region scrolled to show the card in every case but one. On the copy at 1280px, Chromium with proximity or mandatory snapping left the region at 0 and 70px of Faro outside it. Without snapping Chromium scrolled just enough, and Firefox and WebKit scrolled to the end of the range with or without snapping.
- **Focus.** Activating the link left document.activeElement on the body in all three engines, as the [HTML standard](https://html.spec.whatwg.org/multipage/browsing-the-web.html#scroll-to-the-fragment-identifier) does not focus a target that is not focusable.
- **Next Tab.** Chromium and WebKit went to Faro's own link, the [sequential focus navigation starting point](https://html.spec.whatwg.org/multipage/interaction.html#sequential-focus-navigation-starting-point). Firefox went to Coimbra's, skipping the target's link, in every layout including the grid. In the text-only region all three went to the link after the example, leaving the region.
- **Back.** The address lost its fragment and the page returned to the link list. The region stayed where the fragment, or the next Tab, had put it in all three engines, and focus stayed on the element Tab had reached.
- **The grid.** Fragment links behave the same, minus the sideways scroll. They mainly shorten a long stack.
- **Two copies.** With unique ids the second list scrolled the second region. With the ids copied unchanged, the second list's link scrolled the page 968px up to the first carousel and left the second untouched. Nothing warns the author, as with the [accordion's shared name](accordion.md).

## Colour, forced colours and direction

- **Indicator colour.** The region's indicator is Alma's solid 3px outline, 6.41:1 against the guide's preview in light and 10.41:1 in dark. In emulated forced colours it stayed solid and the card regained Alma's 1px outline in Chromium and Firefox. WebKit does not paint forced colours under emulation.
- **Below the region.** The region is a div with no block margin, so the paragraph after it started at its bottom edge, with 0px between them in every case, and the 6px indicator crossed that paragraph's first line in the forced colours screenshots. The grid has the same 0px. A block-end margin on the region would clear it. This was not tried.
- **Right to left.** The region started at the right with the first card 6px from its edge, the arrow keys reversed, and the last card kept the same room at the left.

## The first recommendation, withdrawn

The first report proposed publishing this multi-card region as a recipe with x mandatory. The settled walks below show focused cards cut sideways in all three engines, so it is withdrawn. Its alternatives and counterevidence still apply.

- **The strongest alternative is the grid itself.** It needs no CSS, no tab stop and no ids, every card is in view in order and the reader scrolls one way. Its cost is length: at 320px with a 200% root six short cards took 2,266px where the region took 631px.
- **Proximity snapping** behaved like no snapping for keyboard and wheel input, and still triggered Chromium's fragment clipping. No snapping avoids that clipping and gives 40px arrow steps.
- **Fragment links** are the only script-free cue that lists every card at every width, and the one pointer and keyboard route to a card without scrolling through the others. Their costs are the clipped card in Chromium under snapping, the Firefox focus skip, the unchanged region after Back and ids that must be unique.
- **Counterevidence.** At 320px with a 200% root the default recipe hid the next card completely, a 16px root left 8 widths with almost no cue, and the region was taller than the window. A carousel there is a hidden list. The peek width fixes the narrowest case but halves the text width and doubles the height.
- **Not tried.** Generated scroll buttons and markers, autoplay and any tab or carousel semantics from [the ARIA pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/), which need script. A visible scrollbar, align-items: start against the stretched rows, a block-end margin, and arithmetic with container units and round() to always show part of a card.
- **What would change the recommendation.** If Chromium snaps to a fragment's target, fragment links become safe with snapping. If generated scroll markers become widely available, they replace the link list. If the owner wants the next card always visible, the recipe needs layout arithmetic Alma otherwise avoids, or a deferral.

## A single card per view

### The candidate

A visible sentence before the region gives the count and how to move. The region keeps its role, label and tabindex. No fragment ids are needed. Each card fills the region, with mandatory start snapping, so a snapped position shows the width of one card. align-items: start lets a short card keep its own height. The padding below holds the card's shadow and the margin clears the region's own indicator from the paragraph after it. The 32em limit matches Alma's prose measure, so a wide page keeps a readable line. It is 324 bytes compacted.

```html
<p>6 day trips, one at a time. Scroll the list sideways, or focus it and use the arrow keys.</p>
<div class="trip-carousel" role="region" aria-label="Day trips" tabindex="0">
  <article class="card card-content"><h4><a href="lisbon.html">Lisbon</a></h4><p>Take the ferry across the Tagus.</p></article>
  …
</div>
```

```css
.trip-carousel { display: grid; grid-auto-flow: column; grid-auto-columns: 100%; align-items: start; gap: var(--alma-space); overflow-x: auto; scroll-snap-type: x mandatory; padding: 6px 6px var(--alma-space); scroll-padding-inline: 6px; max-inline-size: 32em; margin-block-end: var(--alma-space) }
.trip-carousel > * { margin: 0; scroll-snap-align: start }
```

### Settled keyboard walks

Each walk started on the link before the example and pressed Tab, Option+Tab in WebKit, until the link after it, then Shift with the same key back to the start. After each press the script read the page's and every region's scroll position every 60ms until two further readings matched, which generally took about 190ms a press, then measured the focused element and the card around it. Twelve configurations ran for each layout: the guide at 320px with a 200% root, 790 and 1280px, the copy at 320px with a 200% root, 540, 790, 1040 and 1280px, and German and Arabic in the guide at 320px and on the copy at 790px. 540, 790 and 1040px are widths where the multi-card region shows little or none of a partial card. Two runs gave identical positions in every engine.

- **Order.** Both layouts gave the region, the six links and the link after in every case and engine, and the exact reverse.
- **Single card.** Every link and its whole indicator were on screen after settling in 71 of the 72 walks, counting each direction. The exception was Firefox in the guide at 320px in German, where Coimbra's link, a heading broken over several lines, kept 94px of its indicator under the window's edge, the guide's known Firefox issue. The focused card was never cut sideways in any case, and no card had content wider than itself.
- **Multi-card with mandatory snapping.** In all three engines, Tab left Funchal and Faro 45px outside the region in the guide at 790px, and Évora 130px outside in the guide at 1280px. On the copy at 1280px Faro was 70px outside. Shift+Tab left Évora's indicator 27px outside at 790px in all three. Chromium also left Porto's indicator 52px outside at 1280px on the copy, with 19% of the link on screen. In German at 320px in the guide, the long Coimbra heading kept 65 to 156px of its indicator below the window in all three engines, and Firefox's guide issue cut up to 453px. The multi-card walks were clean on the copy at 320, 540, 790 and 1040px, in English and Arabic.
- **Vertical space.** In the English guide at 320px with a 200% root the sticky strip left 437px of the window. In the single-card layout, Funchal and Évora were taller than that. The other four cards would fit, but the browser could leave part of the card below the window while its link was fully visible. WebKit showed the full 322px of Porto and Faro on Tab. The multi-card layout stretched all cards to the height of the tallest. The region itself, 673px tall in the single-card layout there, was likewise taller than that room, so its own indicator was cut 47 to 392px vertically. It was never cut sideways. Vertical scrolling of the page still reaches all of it.

### Arrow keys

The text-only region was focused on the copy and the arrow towards the end pressed six times, then back six times, at 320px with a 200% root, at 790px and right to left at 320px. In the single-card layout the first five presses each moved one card, about 330px or 524px. The sixth stayed at the end. In all three engines, in both directions, one card’s full width was visible and the rest were hidden after each press. The multi-card region under mandatory snapping also moved one card a press at 320px, but at 790px three cards show at once and the third press reaches the end of the range.

### Wheel and swipe

A horizontal wheel of 100px and 600px over the region on the copy, read after the page settled. Chromium also had a synthetic touch swipe of the same length, which gave the same result as its wheel each time.

- **Short, 100px.** Firefox and WebKit moved to the second card in both layouts. Chromium returned to the first, at both widths.
- **Long, 600px.** At 320px with a 200% root all three engines snapped to the third card, passing the second. At 1280px Chromium and Firefox stopped at the second card and WebKit at the third.
- **scroll-snap-stop: always.** Adding it to the cards, 41 bytes, made Firefox stop at the second card at 320px and after a 1,500px wheel at 1280px. Chromium and WebKit still passed cards, reaching the fourth after 1,500px. Mandatory snapping without it gave the same keyboard results.

### Layout

- **Width.** At 320px with a 200% root the region was 248px wide in the guide and 294px on the copy, as wide as the grid's single column, with 4.4 and 5.8em of text on each line inside the card's padding. From 790px it stopped at 512px, leaving 28.3em of text. Without the limit, at 1280px the card was 1,140px wide with 68.3em of text.
- **Spacing.** The sentence above and the paragraph below sat 24px from the region at the default size and 48px at 320px with a 200% root, Alma's space, so the region's indicator clears both. The card sits 6px inside the text edge.
- **Height and tall cards.** Six short cards took a 143px region at 1280px and 472 to 673px at 320px with a 200% root. With the tall first card the region on the copy stayed 2,152px tall at 320px and 527px at 1280px for every card, so a 322px or 113px card leaves 1,830 or 414px of empty space below it. align-items: start keeps each card at its own height but cannot shrink the row. German at 320px gave a 702px region.
- **Overview.** The region shows one of six cards at every width. At 1280px the copy's grid showed all six in 298 to 322px, four on the first row and two on the second. At 320px with a 200% root the grid's six cards took 2,266px, or 3,994px with the tall card, against the single card's 472 or 2,152px region.
- **Cue.** The sentence is the only sign that more cards exist, and it does not say which card is showing. Saying "2 of 6" would need the count in each card's own text, since nothing in CSS can track the scroll position here without newer scroll-driven features.

### Fragment links as a comparison

Fragment links are not needed with one card per view, since Tab, the arrows and a gesture each reach every card. Measured with the multi-card region, they still show every card's name at once, the overview this layout gives up. Their costs stand as reported above: a target card left 70px out of view in Chromium under snapping, the body taking focus, Firefox's next Tab skipping the target's link, Back leaving the region moved, and ids that must differ between copies.

## Recommendation and alternatives

Do not publish the multi-card region. If the owner wants a carousel in the first release, publish the single card per view as a recipe in the Grid chapter, with its sentence, its author CSS and no new class. It uses widely available features only, so it needs no mark. Otherwise defer the carousel and keep the grid as Alma's answer for collections of linked cards.

- **Why the single card.** Only this layout kept the full width of every focused card in view across 72 forward and reverse walks in three engines. Nine arrow sequences on a focused region with text-only cards also showed the full width of one card after each press. These sequences do not establish what happens when an arrow is pressed on a link inside the region. Snapping to a card the size of the region leaves the browser no position that half shows one.
- **The strongest alternative is the grid.** It shows every card, needs no CSS, no tab stop, no instruction and no ids, and lets the reader scan and compare. For linked cards that a reader chooses between, that overview matters more than saving height.
- **Counterevidence.** The single card hides five of six cards behind a sentence, keeps the tallest card's height under every card, and responds differently to the same wheel or swipe in each engine. A short gesture in Chromium does nothing, and a long one can pass a card in Chromium and WebKit. At 320px with doubled text the tallest cards in either layout need more than the space below the guide’s navigation.
- **Not tried.** Generated scroll buttons and markers, autoplay and ARIA carousel semantics, which need script or newer features. Scroll-driven animations or :target-current for a "2 of 6" cue. A visible scrollbar. Card heights matched by other means.
- **What would change the recommendation.** Widely available scroll markers would give the overview back inside the region. If Chromium and WebKit honour scroll-snap-stop for wheel and touch, long gestures stop passing cards. If the owner considers the sentence enough of a cue and the overview loss acceptable for a featured strip, the recipe can ship.
- **The smallest decision for the owner.** Whether a one-card-at-a-time carousel, with five cards out of view and only a sentence to say so, is worth a recipe beside the grid in the first release, or whether the carousel is deferred.

## Limits of the evidence

- No screen reader was used. The region's name comes from Playwright's accessibility snapshot.
- Touch was a synthetic swipe in Chromium only, and taps in all three. Wheel input was synthetic. No real device, momentum scrolling or iOS Safari was tested.
- Scrollbars were overlay, so whether a visible scrollbar cues the next card was not measured.
- WebKit did not paint forced colours, and no Windows contrast theme was used.
- The sweep used the copied page with a 640px window. Text length, the gap and the 14rem width all move the widths with no cue.
- The settled walks covered five widths and three languages, not a sweep. Settling waits for three equal readings 60ms apart, so a scroll that pauses longer and resumes would be missed.
- The single-card sentence was not tied to the region by aria-describedby, so a screen reader landing on the region may not hear it. This was not checked.

## Repeat the study

The script needs Playwright at the version in package-lock.json and access to commit 2b21f87. It starts no server, changes no tracked file and refuses a directory inside the repository. It writes measurements.json and illustrative screenshots into a new directory whose parent exists, and refuses one inside the repository after resolving links, or one that already exists. CAROUSEL_ENGINES limits the run to a comma-separated list of engines and CAROUSEL_PARTS to study, the first report's cases, or revision, the single card and settled walks. A full run took about 15 minutes. The revision alone took 6.5 minutes.

```sh
run_tmp="$(mktemp -d "${TMPDIR%/}/agent-carousel.XXXXXX")"
touch "$run_tmp/.agent-task-temp"
node research/interactions/carousel.cjs "$run_tmp/carousel"
```

To view a case by hand, copy the output of the trips function in the script into a page that links alma.css, with the author CSS in a style element. Pass layout: 'single' for the single card.
