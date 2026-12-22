# Lists, quotations and figures

Study of the [stylesheet at fb39752](ordinary-base.css) before the decision on ordinary HTML. The guide trials open the complete guide at the same revision, read from git by [a shared helper](ordinary-guide.cjs) with that stylesheet in its link's place, so the HTML chapter's Editions example keeps its original inline scrolling region.

**Decision, 22 December 2026.** The owner chose the Alma candidate's rhythm, edges and thin rule only inside a prose group, with inside markers and 1.25em for a nested list. This differs from the options recommended below, which applied the rhythm to plain HTML and kept outside markers with a bounded gutter. The [text group notes](../../references/implementations.md#text-group) describe what shipped. The measurements below are unchanged and still load the stylesheet at fb39752.

The prototype left these elements to the browser. This study compares the browser's defaults, a treatment based on [Bulma's content rules](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements/content.scss) and a candidate using Alma's paragraph spacing. A separate trial varies the list indent. Every candidate is added to Alma's base layer in memory. None requires a new class, custom property or script.

## Rhythm and edges

The Alma candidate gives lists, quotations and figures a paragraph's one-directional margin, --alma-space after each unless it is last, and removes the inline margins of quotations and figures. A quotation gets a 2px rule in the text colour and 1em of padding on its start edge. The passage was measured at 1280px with a 16px root in English and at 320px with a 32px root in Arabic, in a bare body, a page region, a prose group and a stack.

- **The browser.** On a region's lines a figure starts 40px in and its picture is 80px narrower than the text. A quotation attributed in a figure starts 80px in. A list sits 40px below a paragraph and 16px above the next, because a region's children do not collapse margins. In a prose group the same list is 24 and 16px away.
- **Bulma.** The figure and the quotation start 32px in. Its figure rule centres a quotation and its attribution. Its list indent is a margin, so an author's 3em of padding starts the items 5em in.
- **The Alma candidate.** In every context the figure, its picture, its caption, the quotation's rule and the attribution start on the shared line, the picture takes the text's width, and lists, quotations and figures sit 24px from their neighbours, 48px with the 32px root. The quotation starts 1em plus the rule in from the attribution, 18px at the default size and 34px with doubled text. An author's unlayered padding replaces the default list indent.
- **Only in a prose group.** Scoped to the prose class, the candidate leaves a figure 40px in and an attributed quotation 80px in on a region's lines, which is the case the roadmap describes.

**Marking the quotation.** A rule in the text colour has the text's contrast, 15.2 to 15.5:1 on the page and 12.3:1 on the trial’s lavender card, in both schemes. The earlier rule in 25% of the text colour measured 1.65 to 2.07:1. A 5px rule using Alma's border colour on the Bulma-style panel measured 1.5 to 1.93:1 in the light scheme, and its grey panel left the card's text at 1.01:1 in the dark scheme. Under emulated forced colours in Chromium and Firefox both rules stay, in the system's text colour.

## How far a marker reaches

The ink of an outside marker was read from screenshots with the items' text transparent, since a marker cut off at the window's edge does not make the page scroll. Each measured item is scrolled to the middle of the window and the check fails if it is not there. A second screenshot translates the body by whole pixels to bring the entire marker into view without changing layout. Fractional translations changed the rasterised edge by up to a pixel in Chromium, even with 7px to spare. Right to left, that second screenshot shrinks the page instead, which is accurate to about 2px.

Across the three engines, system-ui and Allo, 16 and 32px text, and both directions, a bullet and a single digit each reached up to 1.14em before the item’s start. Two digits reached 1.77em, three digits 2.39em, four digits 2.92em, aa 1.63em and XXXVIII 3.94em.

The space needed depends on the characters in the marker. The browser's 40px is 2.5em at a 16px root and 1.25em at 32px.

## The gutter in a narrow nested list

The list starts at 98 and nests three levels. Room is the width left at levels one, two and three. Cut is what the window cut off the hundredth marker. Hang is how far that marker reaches past its own list into the inset or a card's padding. The two bounded gutters use either min(4ch, 25%) or min(2.5em, 25%) for a numbered list. Both use min(1.25em, 25%) for bullets.

**In the guide.** In the HTML chapter's first example, in a card inside its page region, at 320px with a 32px root, the card leaves 173px. All three engines agreed on the remaining text widths.

- **Browser.** 133, 93 and 53px. Directly in the page region, the marker for 100 crosses the example’s frame by 15.8px.
- **2em with 1.25em nested.** 109, 69 and 29px. 2em alone leaves 0px at level three.
- **--alma-space.** 125, 77 and 29px. The marker for 100 crosses the frame by 7.8px.
- **Both bounded gutters.** 130, 97 and 73px. In the card the marker for 100 hangs 25.5px into the 48px padding and stays 22.5px inside the card. Directly in the region it hangs 1.5px past the text edge. A level-three marker hangs 4px into its parent item's empty column.
- **Inside markers.** 173, 133 and 93px, with wrapped lines under the marker.

At 1280px no marker crossed the frame or the card. min(2.5em, 25%) is then the browser's 40px.

**On a plain page**, the 320px trial used a 32px root, English and Arabic, system-ui and Allo.

- **At a bare edge.** The marker for 100 was cut by 28 to 32px with the browser's 40px, 20 to 25px with --alma-space, 4 to 8px with 2em and the tapered pair, and not at all with either bounded gutter or inside markers. A bounded gutter there is 75 to 80px against 67 to 73px of ink.
- **In a page region.** The region's 12.8px inset caught the overhang with both 2em and the tapered pair. The browser's 40px still lost 17 to 20px and --alma-space 7 to 12px. The bounded gutters left 124px at level three, against 150px tapered and 174px for the browser, and their 25% exceeded the ink.
- **In a card.** Nothing was cut. The bounded gutters left 84px at level three, the browser 78px, the tapered pair and --alma-space 54px and 2em 6px. With either bounded indent, the marker for 100 hung 18 to 23px into the 48px padding.

At 1280px with a 16px root both bounded gutters cut nothing at a bare edge, with 2 to 4px to spare. In Allo 4ch is 39px, so that margin depends on the font. 2em and the tapered pair cut 4 to 5px there.

**What the bounded gutter does not guarantee.** At the widest measured reach of 2.39em, a 25% indent needs a list about 9.6em wide to contain three digits. Only the cases above were measured. Four digits reach 2.92em, past 2.5em, and Roman numerals further, so a list with another start can hang or be cut where these did not.

## Numbering

Rendered markers were compared as pixels with the browser's for type a from 3, type I at 38, reversed, start 98 with a value of 7, and three nested bulleted lists. An unlayered rule gave every candidate the same gutter there, because Firefox rasterises a fractional gutter's marker as differently as two neighbouring numbers. Every candidate matched, and 3 and 2, 2 and 1, 7 and 8, and c and d were told apart. A list-style-type of decimal in Alma's layer without Bulma's :not([type]) guard changed the a and I markers in all three engines.

## What moves

- **The guide.** Of its two full figures, the first is in a region that is also a stack and already has no margins. The second, in the recipe for a picture with a height limit, loses 16px above and below, and its preview gets 32px shorter. With doubled text the difference grows to 64px.
- **Live studies.** The Alma candidate with the bounded gutter moved no element in the page, everyday rows or minimum studies. The last used its 24 offline photograph placeholders. Bulma's 0.25em between items moved 12 elements in the page study and 36 in the rows, which would need pinning.

## Options for the owner

1. **Rhythm and edges on plain HTML.** The Alma candidate's margins, with or without the quotation's rule. The alternatives are the browser's margins, which depend on the parent, or a scope limited to prose, which leaves the roadmap's case.
2. **The quotation's mark.** The thin rule in the text colour, nothing beyond the indent, or an attribution that lines up with the quoted text.
3. **The list gutter.** The browser's 40px, 2em, 2em with 1.25em nested, min(2.5em, 25%) and min(1.25em, 25%), or min(4ch, 25%) for numbered lists. Both capped indents kept three digits visible at a bare edge and left the most room of the outside markers at level three in the two narrow cards. The 2.5em version matches the browser’s 40px at the default size on a wide page and is independent of the width of the font’s digits.

**Strongest counterexample to the bounded pair.** Its gutter shrinks with the container even when the number grows. A long or late-starting list in a narrow column sitting at a bare edge would be cut, and in a card its three digits already use half of the padding.

**What would change the choice.** Markers that must never pass the text line point to inside markers. A sample of published content with frequent long numbers would make the loss of hanging alignment easier to justify.

## Still uncertain

- No screen reader, Windows contrast theme, vertical writing or print.
- Description lists, spacing between items, nested quotations and figures with is-wide were not measured.
- Bounded gutters were measured only at the widths above, in a bare body, a page region and a card.

## Reproduce

Run npm run compare once, then npm run research -- ordinary.spec.cjs from a clone with full history, since the guide is read at fb39752 and checked against its blob. The [checks](ordinary.spec.cjs) log one JSON line per observation. Set ALMA_ORDINARY_SHOTS to a directory outside the repository to save screenshots of the guide trial, and pass --output to keep Playwright's files there.

See [list-style-position](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/list-style-position), [::marker](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/::marker), [blockquote](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/blockquote) and its [attribution](https://html.spec.whatwg.org/multipage/grouping-content.html#the-blockquote-element), [figure](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/figure) and the [ch unit](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length#ch).
