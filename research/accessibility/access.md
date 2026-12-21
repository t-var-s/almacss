# Where does Alma lose a reader?

18 December 2026 · [Round C of the CSS review](../review/css-review.md#record) · Decisions agreed on 20 December 2026

**The patterns agreed in Rounds A and B held under every condition we could create. The failures are in the prototype's colours and in what it does with ordinary HTML.** A link or a focus indicator on a coloured card can drop to 1.3:1. Without contrast-color() that happens on every card in the dark scheme. A field on a white page is marked by a border at 1.93:1. A long word, an image or an enlarged text field scrolls a phone sideways.

Open the [study](access.html) from disk. Each frame is one isolated case with a remedy applied to the same content. The [side-by-side view](access-compare.html) puts the options for the five visual choices next to each other. Change Scheme to dark, then Colour path to the one without contrast-color(). Open a frame on its own to resize it or to use the keyboard.

## What we tested, and what we could not

The [checks](access.spec.cjs) ran 19 tests in each of Chromium 160, Firefox 162 and WebKit 27.2. 50 passed and 7 were skipped because that engine could not establish the result. Known failures are asserted as failures.

- **Tested directly.** Contrast of text, links, indicators and boundaries, computed and then confirmed on painted pixels. Keyboard order and how much of each indicator shows. Sideways scrolling and text outside its box at 320 and 390px. Right-to-left and vertical writing. The reader's own [text spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html). The accessibility tree. A PDF from Chromium.
- **A real font preference, in two engines.** Firefox ran with the default and minimum font size its settings page writes. Chromium ran with the engine setting that preference feeds. Playwright's WebKit has neither, so nothing here speaks for Safari's own text settings.
- **Zoom is modelled.** A 1280px window at 200% and 400% was run as a 640 and a 320px viewport at two and four device pixels per CSS pixel. That is what full-page zoom does to layout. It is not the browser's zoom control, and text-only zoom was not tested.
- **Forced colours are emulated.** Chromium and Firefox repaint the page under emulation. WebKit reports the media feature and paints the author's colours anyway, so it establishes nothing. No Windows contrast theme was used.
- **No screen reader was run.** The accessibility tree is what a screen reader is given. What it says, and in what order a reader hears it, is untested.
- **Print is one engine.** Only Chromium writes a PDF through Playwright. Emulating print media on screen disagreed with the real PDF, so the screen emulation is not used as evidence.

## First finding · A coloured surface keeps the page's link and focus colours

A link and the focus indicator both use the page's focus colour. A card paints its own background. When the two disagree, nothing adjusts.

- **A pale card in the dark scheme.** On the guide's lavender card the text measured 15.81:1. A link and the indicator around it measured 1.31:1. Pixels sampled from a screenshot matched the computed colours in all three engines, so this is what is painted.
- **A dark card in the light scheme.** 1.84:1 on navy. On mid grey, 1.43:1 in light and 2.57:1 in dark.
- **Without contrast-color() every card fails in the dark scheme.** That path lightens each surface so black text fits. A default card becomes mid grey. Its text is 5.31:1. Its link and indicator are 2.27:1. The [support policy](../browser-support/baseline.md) calls this path the essential one, because contrast-color() is newer than Widely available.
- **Across a sample.** We used the 320 colours of the established contrast checks as a card's colour. The card's own text never fell below 4.5:1. The link did on 301 of them in light and 244 in dark, and on all 320 in the dark scheme without contrast-color(). The indicator fell below 3:1 on 243, 198 and 320.

[Contrast for text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) asks 4.5:1 of the link. [Non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) asks 3:1 of the indicator. The specification promises a readable text colour on any background. A link is text.

Three remedies ran on the same six surfaces, two schemes and three colour paths.

- **Every card hands its text colour to what is inside it.** Links and indicators in a card take the card's text colour. Two declarations. No sample failed, with a worst case of 4.61:1. A link in a default card stops being blue and is told apart by its underline alone.
- **Only a coloured card does.** The same, applied when the card has a colour of its own, and always where contrast-color() is missing. No sample failed. A default card keeps the page's link colour. The CSS is one step cleverer, since it has to tell whether a colour was set.
- **A halo in the page colour.** Fill the 3px gap between a control and its indicator with the page colour. The indicator then always has a neighbour it was chosen against. With today's focus colour, 47 light samples still left both the ring and the halo under 3:1. With a light-scheme focus colour at 9.73:1 against white, none did, as [technique C40](https://www.w3.org/WAI/WCAG22/Techniques/css/C40) predicts. It does nothing for link text. It also replaces a button's own shadow while focused.

The first two fix the surfaces Alma colours. Only the halo reaches a background Alma cannot see, such as an author's dark masthead. For that case one author declaration also works: color-scheme set to dark on the band flipped the link from 2.49:1 to 9.2:1 and the field boundary from 1.93:1 to 3.08:1. Inherited text needs its colour restated on the band, or it stays dark at 1.03:1.

## Second finding · A coloured card colours its own controls

The card's colour is an inherited property, so every button and field inside takes it. On each of the four coloured cards the primary button's fill measured 1:1 against the card and its border is transparent. Only its label and a faint shadow remain. A plain button and a field keep a border, at 1.45:1 on lavender in light.

Letting the card keep its colour to itself restored the primary fill to 2.17:1 on lavender and 4.1:1 on navy. A section that paints nothing still passes its colour on, as the guide's example does.

**The cost.** In the dark scheme a pale card then holds the page's dark controls. They are legible, at 11.7:1 against lavender, and heavy. An author who wanted lavender buttons on a lavender card has to say so on the buttons.

## Third finding · A border is all that marks a field

In the light scheme a field is white on a white page. Its border measured 1.93:1, which is under the 3:1 that [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) asks when a border is the only way to find a control. The dark scheme passes at 3.59:1 on the page. Without contrast-color() a field inside a default card in the dark scheme measured 1.27:1 against it.

- **A darker token.** 3.64:1 on white. 2.74:1 on lavender and 1.23:1 on grey, because one fixed colour cannot follow a surface.
- **From the field's own text colour.** The hover rule already mixes the text colour into the border. At 46% the resting border measured 3.45:1 on white, 3.27:1 on lavender and 4.38:1 in the dark scheme. It fell short where the text itself has little room: 2.32:1 on mid grey, and 177 of 320 samples. At 62% only 23 samples fell short, with a worst case of 2.73:1, and none did without contrast-color(). At 62% the border on white is close to 6:1, which is a much firmer line than Bulma draws.
- **Buttons.** A plain button on white has the same 1.93:1 border. Its label identifies it, so the criterion does not require more. The same rule gave it 2.81:1.

**Judgement, not measurement.** How dark a field's edge may get before it stops looking like Bulma is a matter of taste. The value belongs to the handoff. The choice here is the mechanism.

## Fourth finding · A long word needs a rule on all text

The prototype breaks a long word in headings, cards and the direct children of its layouts. Everywhere else it does not. At 320px one unbroken key ran 127px past the viewport in a paragraph and 167px in a list and in a definition. At a 200% root those became 488 and 528px. Firefox breaks a URL at its slashes. Chromium and WebKit let it run 69px past.

Round A put the rule on the text group and left its scope to this round. Four versions ran on the same page.

- **The text group alone, as agreed.** The group was safe. A paragraph beside it in the same page region still ran 140px past the edge, and a list 180px. Being inside page lines does not help, because the track cannot grow and the word does not shrink.
- **break-word on all text.** Every paragraph, list, definition and link fitted, at 320 and 390px and at both root sizes. No ordinary word was split. A table still ran 85px past, and an author's flex row 190px, because [break-word leaves an element's smallest width alone](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow-wrap).
- **anywhere on all text.** Nothing scrolled. The table paid for it: Edition, Paper, Cotton and Crossing were each split across lines as their columns shrank to between 33 and 52px, and Status in the flex row too.

## Fifth finding · Ordinary HTML is not yet safe on a phone

Alma's first promise is that ordinary HTML works with only the stylesheet linked. Four things in that page failed with no class in sight.

- **An image.** A 640px image scrolled a 320px page 320px sideways in all three engines. The reset has no rule for media.
- **A text field.** At a 200% root a plain field measured 343px in Chromium, 418px in Firefox and 444px in WebKit, and ran 23 to 124px past a 320px viewport. This is the same overflow the guide shows. Capping it at the width of its container removed it.
- **A select and a textarea.** The reset gives the page's font to buttons and inputs only. With body text at 32px a select stayed at 13.3px in Chromium and Firefox and 11px in WebKit. A textarea did the same. [modern-normalize](https://github.com/sindresorhus/modern-normalize) covers all five controls in one rule and Alma copied two.
- **The edge.** [Round A's finding](../layout/page.md#fourth-finding--alma-already-decides-the-page-edge) reproduced. Text starts at 0 and the first link's indicator loses its 6px on that side. The other three sides show, so [Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) is degraded and not failed. Placing the same content in a page region moved the text to 12.8px and showed the whole indicator.

We also tried the one automatic remedy: an inset on the body unless the page contains a page region. It fixed the indicator. It also moved a full-width band 12.8px in from both edges, which is the cost Round A turned down.

## Sixth finding · Forced colours remove a card's edge

Under emulation in Chromium and Firefox, buttons, fields and disabled controls each kept a visible boundary. The primary button's transparent border became visible, which is why it is worth having. The focus indicator showed. A card had no edge at all, in either scheme, because its edge is a shadow and [forced colours remove shadows](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/forced-colors).

- **An outline inside that media query** restored the edge and changes no geometry.
- **A transparent border on every card** also restored it, and adds 1px to each side of every card in ordinary use.

A second loss is not Alma's yet and soon will be. Alma has no pressed or current style, so each page drew its own with a shadow. Photographed in both states, the Round A page's pressed filter and its current page number were pixel for pixel the same as their neighbours under forced colours. The guide's scheme switch was the same in Chromium and kept a visible face in Firefox.

## Seventh finding · The agreed patterns held

- **A real font preference is what the earlier rounds measured.** With a default of 20 and 32px, every box of the page, dashboard and row studies and of the patterns page landed within 1px of where a root size set in CSS puts it, at 320, 1031 and 1440px, in Firefox and Chromium. Nothing scrolled sideways. The one difference is a media query in em, which followed the preference and ignored the root rule. Alma has no media queries.
- **Zoom.** All four pages reflowed at the modelled 200% and 400% with no sideways scrolling in three engines.
- **Text spacing.** With the reader's spacing imposed, no label left its control and nothing scrolled, on the patterns at 320 and 1100px and on the prototype's own components.
- **A minimum font size of 24px** clipped no label in Firefox or Chromium, even at the prototype's fixed heights.
- **Right-to-left.** With the direction flipped and the same text, every measured edge was the same distance from the inline start and end, to the pixel, at five widths and two root sizes. In Arabic at 320px nothing scrolled, no label was clipped, 13 keyboard stops followed the source and every indicator showed in full. The three study pages did not scroll sideways at any of five widths.
- **Uneven wrapping.** The dashboard's wrapping rows were swept from 320 to 1600px with three and four panels and the half in each position, in both directions. Lines were uneven in 52 to 65 samples of each sweep. No item ever sat before its predecessor. A keyboard walk through one uneven arrangement followed the source in both directions.
- **Vertical writing.** Page lines kept one inset and a figure reached both ends. The agreed control rules held every label. The prototype's fixed height held none: fields were 40px long whatever their item, and four labels left their buttons. One physical width remains on the field, and Firefox ran it 65px past a short item. Logical sizes settled it in all three engines.
- **The accessibility tree** of the patterns page was identical with and without the layout rules, in all three engines.

So nothing here asks to reopen a decision of Round A or Round B.

## Eighth finding · The guide

- **Reflow with a 32px preference reproduced.** Example text followed the reader at 32px. Navigation stayed at 15px, notes at 15px and source at 13px. At 1031px the plain field left its preview by 130px in Firefox and 22px in Chromium. At 320px the page scrolled 149 and 41px.
- **Capping the plain field removed every measured overflow** at eight widths in both engines. Letting each chapter decide when the source sits beside the example did not, on its own, at 320px. The cap is the remedy from the fifth finding, so the guide needs no rule of its own for this.
- **Zoom and text spacing** caused no sideways scrolling in the guide.
- **Contrast.** No text in the guide measured under 4.5:1 in either scheme.
- **The keyboard.** Order followed the source through 57 to 59 stops. In the sidebar, all nine links lose both sides of their indicator to the navigation's own scrolling box. At 375px four links were focused while partly outside the scrolling strip, by up to 112px.

## Ninth finding · Print

- A page that follows the system printed in the light scheme with every word, whatever the system preference.
- A page that sets the dark scheme itself, as the guide's switch does, printed text at 2.85:1 on white paper.
- With backgrounds left out, as browsers print by default, white text on a navy button printed as mid grey at about 2.3:1 and the primary button lost its colour.
- A row of cards was cut in two by the sheet boundary. One rule that keeps a card or a control whole moved the row to the next sheet.
- The wrapping row, the grid and the page lines laid out for the paper's width with nothing cut off at the side.

## What was decided

Agreed on 20 December 2026. The [plan](../review/css-review.md#record) holds the record.

**Before implementation.** These change what a class promises or what an expectation says.

1. **Links and indicators on a coloured card.** Hand on the card's text colour. Decided: only where the card has a colour of its own, and always without contrast-color(). The simpler version, on every card, costs the blue link in a default card. The halo was not adopted.
2. **Whether a card keeps its colour to itself.** Decided: yes. Otherwise a primary button in a coloured card has no fill and no border.
3. **Where a field's boundary comes from.** Decided: from its own text colour, for fields only, with the amount settled at the handoff. A fixed token cannot follow a coloured surface.
4. **Long words.** Decided: break-word on all text. The text group then needs no rule of its own.
5. **Ordinary elements.** Decided: cap images, video and form fields at the width of their container, and give select and textarea the page's font. These belong in the reset and base, where ordinary HTML is promised.

**During implementation.** Mechanical once the first group is settled.

- A card edge in forced colours, through the media query.
- Logical sizes on the field and the card.
- One print rule that keeps a card and a control whole.
- The guide: its own typography in rem, room for the indicator in its navigation, a pressed state that survives forced colours, and a first example inside a page region.
- A pressed and a current state in Alma's own vocabulary, before the first component that needs one. An outline or a border survives forced colours. A shadow does not.

**Accept and record.**

- A page with no page region starts at the edge and loses one side of an indicator there. The edge stays opt-in, as Round A decided. The guide's first example, the README's first snippet and the agent skill should each show the region.
- A table or an author's flex row can still be pushed wide by one long word. The guide should show a scrolling wrapper for tables.
- An indicator on a background Alma cannot see. The guide should show color-scheme on a dark band. The halo would remove this risk and was not adopted.
- Any clipping ancestor cuts a 6px indicator. The guide's navigation is the example.
- A field's boundary on a mid-tone surface can stay under 3:1, depending on the amount chosen.
- A plain button's border stays under 3:1 on white if only fields change. Its label identifies it.
- Print with a dark scheme the page chose itself, and role colours without backgrounds. Firefox and Safari print output is untested.
- Forced colours were emulated in two engines. Screen readers, Windows contrast themes, real zoom, text-only zoom and Safari's text settings are untested.
- A figure sized by the page's inline size grows very large in vertical writing. That stays with the author.

## What this changes in earlier recommendations

- **Round A's text group.** It was described as breaking long words. The rule should sit on all text instead. Round A deferred exactly this choice, so nothing is reopened.
- **The guide's reflow.** The [plan](../review/css-review.md#record) proposed a field cap in the example or a scoped base rule, with a chapter query. The cap alone removed the overflow, and it belongs in the framework's base because ordinary pages fail the same way. The chapter query remains a layout improvement, not an accessibility fix.
- **The contrast note.** The [plan](../../references/implementations.md#inside-a-card) recorded the lavender card. The wider failure is every card in the dark scheme without contrast-color(), and the primary button inside any coloured card.
- **The root size as a stand-in.** Rounds A and B flagged it as a limit. It matched a real preference exactly on those pages, so their findings stand.
- **The control rules.** Confirmed, and now needed for a second reason: vertical writing.

## Evidence against the recommendations

- **Against handing on the text colour.** A link in a coloured card is black or white and depends on its underline. An author who removes underlines removes the only cue, which [Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) does not allow. A tinted link that keeps some blue was not tried.
- **Against a card keeping its colour.** The colour-local-scope expectation says a section's colour reaches the buttons inside it. A card would be the one scope that does not pass it on. That is a rule to teach.
- **Against a border from the text colour.** It moves the look away from Bulma's pale border, by a little at 46% and a lot at 62%. It only guarantees 3:1 where the text has contrast to spare.
- **Against break-word on all text.** It leaves the table and the flex row. An author may read the rule as a promise that nothing overflows.
- **Against capping fields.** A field in a flex row with no minimum of zero can still be held wide by its neighbours. The cap handles the container, not the row.
- **Against relying on the guide for the edge.** Only a default reaches the author who reads nothing.
- **This is one colour sample and a handful of pages.** The sample uses flat sRGB colours. Translucent surfaces, images behind text and wide-gamut colours are outside it.

## Expectations this would affect

No expectation or framework file changed. Review these in [tests.yaml](../../references/tests.yaml) at the handoff.

- contrast-built-in and contrast-custom cover button labels. They would extend to a link, an indicator and a field boundary on a card, on all three colour paths.
- colour-local-scope would say whether a card passes its colour on.
- focus-visible has a 3:1 threshold against adjacent colours. It would name the surfaces: the page, a default card and a coloured card, in both schemes.
- normalisation-consistent names buttons and inputs. It would add select and textarea, and the cap on fields and media.
- A new expectation for long words: no sideways scrolling from text in normal flow at 320px.
- A new expectation for forced colours: every component keeps a visible boundary and a visible indicator.
- keyboard-operation would add right-to-left and an unevenly wrapped row.
- The [implementation notes](../../references/implementations.md#text-colour-on-custom-backgrounds) describe the path without contrast-color() as lightening surfaces. They would add what that does to links.

## Reproduce and limits

~~~sh
npm run research -- access.spec.cjs
~~~

Ratios are WCAG 2 contrast ratios from colours the browser resolved through a canvas, rounded to two places. A screenshot confirmed the indicator, its gap and the card for three cases per engine. Lengths are rounded CSS pixels with Allo and a 16px root unless stated. The engines agreed on every count except one sample of 320 at a rounding boundary.

The two older colour paths are restated in the study so a reader can switch them. The checks confirm they paint what the stylesheet paints with the newer rules removed. Running current browsers this way exercises the older CSS. It does not test an older browser.

Since the first implementation step the study pages load [prototype.css](../review/prototype.css), a copy of the stylesheet at e91e726, because the framework has adopted the remedies for long words and ordinary elements. The check on the guide's reflow opens the live guide and now asserts that the overflow is gone.

The remedies are unlayered rules in a study page. Inside Alma's layers the same declarations meet different competition, most plainly a halo against a component's own shadow. Each needs checking again where it finally lives.
