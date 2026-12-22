# A nonmodal popover with explicit controls

22 December 2026 · [Native coverage](native-coverage.md#what-a-popover-needs) · [Disclosure trial](disclosure.md) · [Close button](../../references/implementations.md#close-button) · [Roadmap](../../references/roadmap.md#native-interactions-and-states)

The [native coverage study](native-coverage.md#what-a-popover-needs) found that the popover attribute and explicit show and hide buttons are widely available, while dismissal by tapping outside arrived later on iOS. This study tests the smallest nonmodal panel built that way, with Alma's close button to hide it, and asks whether placing it beside its trigger is worth adding. It records evidence for the owner's decision on first-release behaviour and naming and decides nothing.

It uses alma.css and styleguide.html as they were at 57bc387, in Chromium 160.0.8195.19, Firefox 162.0 and Playwright WebKit 27.2 on macOS, headless, with the locked Playwright 1.66.0-alpha-2026-12-10.

## How to repeat it

From the project root, with the locked dependencies in place:

```sh
node research/interactions/popover.mjs
node research/interactions/popover.mjs --json > /some/dir/popover.json
```

The script reads both files from 57bc387 with git show and checks their SHA-256 digests, fd753bf0…dff95ce for alma.css and 1ffed6ed…3d67ca5 for the guide. It stops with a message if the commit is missing or a digest differs. It serves the pages from memory to an invented origin through Playwright's request interception, so it needs no server, downloads nothing and writes nothing. Firefox gets the same temporary CFFIXED_USER_HOME as the [test fixture](../../tests/fixture.cjs), moved to the Trash afterwards. A run takes about six and a half minutes. Two consecutive runs gave the same results apart from a few scroll positions from ArrowDown in WebKit, noted below.

Two pages are tested.

- **The complete guide in memory.** The English example and a checkbox are inserted after the close button example, with the author CSS below in the head. It runs with the guide's script and without it.
- **The portable copy**, [popover.html](popover.html), with scripting disabled. It holds the English panel, a long German one and an Arabic one written right to left inside an otherwise left-to-right page, a dialog variant used only for the role question, and the same checkbox. Opened directly it uses today's alma.css.

The example uses only Alma's existing classes and one line of author CSS:

```html
<button class="button" type="button" popovertarget="pier-en" popovertargetaction="show">Where is pier 2?</button>
<div class="card card-content pier-help" id="pier-en" popover>
  <button class="delete" type="button" popovertarget="pier-en" popovertargetaction="hide" aria-label="Close"><span aria-hidden="true">×</span></button>
  <p>Pier 2 is past the ticket hall, on the left. Step-free access is through gate B.</p>
</div>
```

```css
/* Keeps the close button at the top of a long panel, first in its tab order. */
.pier-help > .delete { float: inline-end; margin-inline-start: 0.5rem }
```

The bare popover attribute means auto. Both buttons have type="button", so neither submits a form in a browser without popovers.

## Variants

- **plain** removes card and card-content, leaving the browser's own popover style.
- **card** is the markup above. The panel is centred in the window by the browser.
- **bounded** adds a limit so a long panel scrolls inside itself:

```css
.pier-help { max-block-size: 100% }
```

- **anchored** places the panel below its trigger where anchor positioning is supported, after the [Modern Web Guidance dropdown guide](https://github.com/GoogleChrome/modern-web-guidance-src/blob/ec6923b5e7d765b132bf5096f0b0b2361ddaa8d2/guides/ui-atoms/viewport-aware-dropdowns/guide.md). It relies on the implicit anchor that popovertarget creates. Outside @supports nothing changes, so the fallback is the centred panel.

```css
@supports (position-area: block-end) {
  .pier-help:popover-open { inset: auto; margin: 0.25rem 0; position-area: block-end span-inline-end; position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline }
}
```

- **anchored-bounded** adds the limit and asks the browser to choose the side with more room, with position-try-fallbacks: flip-block and position-try-order: most-block-size.
- **autofocus** adds the autofocus attribute to each close button, which the browser focuses when the panel opens. It combines with the others.
- **unsupported** renames the popover attributes. It is only a rough stand-in for a browser without popovers, since the browser still knows the feature: the panel stays in the page and neither button does anything.

Layouts were measured at 320 by 640px with a 200% root and at 1280 by 800px with a 16px root, in light and dark. Forced colours were emulated at 1280px.

## Findings

### Opening, closing and the page behind

These observations describe the short English panel at 1280px in the three engines, in the guide with and without its script and in the portable copy. The guide tested anchoring only with its script enabled. Each keyboard path starts on a fresh page, so one that goes astray cannot change the next.

- **Keyboard.** Enter on the trigger opened the panel with focus left on the trigger. Tabbing from there reached the close button, and Space on it closed the panel and returned focus to the trigger. Escape after opening, from the close button or from outside the panel, closed it, with focus on the trigger or left where it was outside.
- **Leaving by Tab.** Tab past the close button left the panel open and continued in source order after the trigger: to the checkbox in the guide and to the next trigger in the portable copy. A nonmodal panel can therefore stay open while focus works elsewhere on the page.
- **The guide's script.** Moving focus into the panel scrolled the page by 0px, so the script's focus scrolling for the sticky chrome left the top-layer panel alone.
- **Pointer and emulated touch.** A click or a tap on the trigger opened the panel and one on the close button closed it. Chromium and Firefox returned focus to the trigger. WebKit kept focus on the body throughout, as the [disclosure trial](disclosure.md#differences-and-limits) found for a dialog, since it does not focus a button on click.
- **The page behind.** A single click or tap on the visible checkbox closed the panel and ticked the checkbox in all three engines. A click or tap on an empty part of the page closed it. A wheel outside the panel scrolled the page by 200px while the panel stayed open and fixed in the window.

### Where keyboard focus can be seen

The script counts focus as visible when the focused element lies inside the window and inside any panel around it, is the topmost element at its centre and matches :focus-visible. It does not sample the outline itself. The results were the same in all three engines.

- **On opening, focus stays on a trigger the panel may cover.** A centred panel covers whatever lies in the middle of the window. With the trigger near the top of the portable copy at 1280px, it stayed visible. In the guide at 1280px, where the trigger had been scrolled to the middle, and on every panel at 320px with a 200% root, the panel covered the trigger, so focus was on a control no one could see. This happened with and without the guide's script and with and without the size limit.
- **autofocus on the close button fixes opening.** Enter then moved focus to the close button, visible at the top of the panel in every case, short or scrolling, left to right or right to left, at both sizes. On page load no autofocus button took focus, since every panel was hidden, and focus stayed on the body.
- **Tab onward can land under the panel.** From the close button, Tab left the panel for the next control in the page. Where that control lay under the panel it was covered: the next trigger behind the scrolling German panel, after the page scrolled it into view by about 400px, the control after the Arabic panel at 320px, and the checkbox or next trigger below an anchored panel at 1280px. In Firefox the scrolling German panel was a tab stop of its own, visible. Without autofocus Tab reached it before the close button. With autofocus Shift+Tab passed through it on the way back to the trigger.
- **Shift+Tab back to the trigger lands under the panel.** Leaving the panel backwards always reached the trigger, and the panel stayed open over it wherever it had covered the trigger on opening, with or without autofocus.
- **Escape reveals what was covered.** In every covered case, Escape closed the panel and left focus where it was, now visible. Escape after opening returned focus to the trigger, visible, as did Space on the close button.

The panel never traps focus, so a keyboard user can always leave it, but for a moment focus can rest on a control under it. Escape is the only key that helps then, and nothing on screen says so.

### Size and reach without a limit

- **The browser's style.** Every engine gives an open popover a fixed position with all insets 0, automatic margins and a fit-content size, which centres it in the window ([HTML rendering](https://html.spec.whatwg.org/multipage/rendering.html), [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/popover)). At 1280px the English card measured 595 by 102px in the middle of the window, about 180px below a trigger near the top. A long German paragraph stretched it across the whole 1280px width.
- **Narrow windows.** At 320px with a 200% root every panel took the full 320px, touching both edges. The page never scrolled sideways.
- **A long panel cannot be read or closed by pointer.** The German card grew to 1686px in a 640px window, starting 523px above the top. Without Alma's classes it was 1270px, starting 315px above. It had overflow: auto but did not scroll, since its own height followed its content, and scrolling the page does not move a fixed panel. The top half, including the close button, stayed out of reach in all three engines. Clicks and taps could not reach the close button, and a tap in the top corner landed on the panel itself, so it did not dismiss. Tab still reached the hidden close button, and Space or Escape closed the panel.

Where light dismiss is unavailable, as on iOS before 18.3 according to [WebKit bug 267688](https://webkit.org/b/267688), a touch-only reader would have no way to close that panel.

### Size and reach with a limit

- **bounded keeps everything reachable.** The German panel became exactly the window, 320 by 640px, and scrolled 1046px inside itself. The close button stayed visible at the top, and a click or tap closed the panel in all three engines. A wheel over it reached the end. Panels that already fitted were unchanged, at both widths and in the guide.
- **Little background is left to tap.** A full-height panel covers the window apart from its rounded corners, so outside dismissal is barely available there and the close button carries it.
- **Keyboard scrolling reaches the end in every engine.** With focus on the close button and each key pressed on its own after the previous scroll settled, Chromium moved 40px per ArrowDown and reached the end of the 1046px with two presses of PageDown. Firefox moved 114px per ArrowDown and reached the end with one PageDown. WebKit ignored the first ArrowDown, then moved 40px for some presses and nothing for others, varying between runs, and reached the end with two presses of PageDown. An earlier version of this probe sent eight PageDown presses in a burst, and WebKit then stopped at 646 to 648px. That shortfall came from the burst, not from the panel.

### Placement beside the trigger

- **Wide windows.** At 1280px the anchored panel sat 4px below its trigger with their start edges aligned in all three engines. Focus, keyboard, pointer and touch behaved as with the centred panel.
- **Right to left inside a left-to-right page.** The Arabic panel started at its trigger's left edge and ran to the window's right edge, 204 to 218px wide and 174px tall, where the centred one was 581 to 639px by 102px. The logical keywords of position-area follow the writing mode of the containing block, here the root, not the panel's own ([CSS Anchor Positioning](https://drafts.csswg.org/css-anchor-position-1/#position-area)). The self- keywords were not tried.
- **Narrow windows.** At 320px with a 200% root no side had room, and the fallbacks did not rescue the panel. Chromium and WebKit kept the English panel below its trigger, 438px tall from 462px down in a 640px window, so its end was out of view. Firefox moved the English and Arabic panels over their triggers instead. Every engine left part of the German panel outside the window, and in Firefox its close button too. In the guide the anchored panel ran off the bottom in Chromium and WebKit.
- **With the limit and most-block-size the engines disagreed.** WebKit flipped the English and German panels above their triggers, overlapping them by 8px. Chromium kept the English panel below, 186px tall, although the space above was twice that, and placed the German panel 102px tall across the bottom edge with its close button hidden, where a wheel could not reach its end. Firefox kept the English and Arabic panels directly below their triggers and moved the German one over its trigger, inside the window.
- **Covering the page.** An anchored panel lies over what follows its trigger. In the guide, a click aimed at the checkbox below landed on the panel and dismissed nothing.

Anchoring improved only the wide layout, and a fallback is still needed for narrow windows, enlarged text and right-to-left content.

### Appearance

- **The browser's border survives the card.** A popover's default style is a medium solid border in the text colour, 3px in every engine, 0.25em of padding and the system colours Canvas and CanvasText. card and card-content replace the padding, background, text colour and radius, but a card draws its edge with a shadow and sets no border, so the panel kept the 3px border. It does not look like Alma's card.
- **Dark scheme.** Without Alma's classes the panel uses the system's dark Canvas, #121212 in Chromium, #1c1b22 in Firefox and #1e1e1e in WebKit, against Alma's #13161c page. That is 1.03 to 1.09:1, so only the border separates it. The card's dark surface measured 1.17:1 against the page. Text measured at least 15.5:1 in both schemes.
- **Forced colours.** Under emulation Chromium and Firefox kept the 3px border, plus the card's 1px outline, in system colours with text at 21:1. WebKit reported the media query as matching but painted normally, as earlier studies found.

### Names and roles

- **The trigger.** Chromium's own tree exposed the trigger as a button with expanded true while the panel was open. Playwright's snapshot, computed from the DOM, showed no expanded state in any engine. Firefox's and WebKit's platform trees were not inspected.
- **The panel.** In Chromium the div panel was a group with no name. Its contents followed the trigger in all three snapshots: the named close button, then the paragraph. A short note introduced by its trigger reads in order without a name of its own.
- **A dialog element with popover** was a dialog named by its aria-labelledby in all three snapshots. Chromium also reported it as modal, although the page behind stayed operable. That would tell assistive technology something untrue about a nonmodal panel, so a dialog role is not a free improvement.

The guidance on roles in the [dropdown guide](https://github.com/GoogleChrome/modern-web-guidance-src/blob/ec6923b5e7d765b132bf5096f0b0b2361ddaa8d2/guides/ui-atoms/viewport-aware-dropdowns/guide.md) still applies: no menu role and no aria-haspopup without the full keyboard contract. Only a screen reader can settle whether the plain panel needs more.

## Options

1. **A centred panel with explicit controls, bounded to the window, with autofocus on the close button.** The popover attribute, a trigger with popovertargetaction="show", a close button with popovertargetaction="hide" and autofocus, plus max-block-size: 100%. Opening shows focus on the close button, closing returns it to the trigger, everything stays reachable by pointer and keyboard without anchoring or light dismiss, and nothing depends on script. The limit could be author CSS in the guide's example or a zero-specificity rule in Alma's reset. Either way it changes only panels taller than the window. *Recommended, within the limits below.*
   - Focus can still rest under the panel after Shift+Tab to the trigger, or Tab to a control behind it, until Escape closes the panel. The guide would need to say so. Whether that is acceptable against [focus not obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html), which excuses content the user opened and can dismiss without moving focus, is a judgement for the owner, not something this probe settles.
   - On a wide screen the panel appears in the middle of the window, away from its trigger, and the browser's 3px border stays unless something removes it.
   - A screen reader moves to the close button on opening and must find the text after it. That was not tested.
2. **Option 1 with anchoring as an enhancement.** Placement beside the trigger worked at 1280px with a 16px root in all three engines, and kept the trigger visible there. It still covered the controls after the trigger, and at 320px with a 200% root and in right-to-left content it hid or squeezed content, differently in each engine. It would need its own guard, such as a width condition, and more tests. Not tried here.
3. **Require light dismiss.** Then the component depends on the aggregate popover feature, Newly available, as the [native coverage study](native-coverage.md#what-a-popover-needs) explains. This adds nothing that options 1 and 2 need, since the close button is present anyway.
4. **Document the pattern without styling the panel.** The guide shows the markup with card and card-content and the author CSS. Alma ships no rule. The 3px border and the size limit remain each author's choice.

### Without popover support

A browser without the popover attribute shows the panel as an ordinary block in the page, in source order after its trigger, and neither button does anything. In the stand-in, the panel was a static card of 1152 by 72px at 1280px and 294 by 432px at 320px with a 200% root, the page did not scroll sideways, and pressing both buttons changed nothing. The text stays readable, but the trigger and the close button are controls that do nothing, and the page is longer. This simulation used the original markup without autofocus. A visible autofocus button can also take focus on page load. The [December stylesheet audit](../browser-support/release-floors.md) put the Firefox minimum at 121, while [the attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/popover#browser_compatibility) requires Firefox 125. Keep the note readable when always shown and hide controls that cannot act. A real older browser was not tried.

## Naming

Bulma's dropdown is a trigger with a menu of items below it, opened by is-active or hover. The panel tested here is centred without anchoring, holds content rather than a list of actions, and closes by Escape or its own button. Calling it dropdown would promise placement under the trigger that only option 2 gives, and only at wide sizes. The evidence fits a name that does not imply placement, or no class at all if option 4 is chosen. The owner subsequently chose a card with the popover attribute and a gutter around it, without a new class.

## What would change the recommendation

- If the owner treats focus resting under an open panel as a failure, the centred panel needs a size or position that keeps its trigger clear, or a modal dialog instead, and neither was tested here.
- If a screen reader announces the plain panel poorly, test a named role that does not claim modality, such as role="group" with a label, before considering dialog.
- If real iOS Safari 18.3 or later dismisses reliably by tap, outside dismissal becomes a dependable extra, though the close button still serves long panels.
- If a width condition or the self- keywords make anchoring dependable at 320px, 200% text and right to left in all three engines, option 2 becomes worth adding.
- If a gutter matters at narrow widths, test a maximum inline size. Panels touched both edges at 320px.

## Limits of the evidence

- Headless engines on one Mac. Playwright WebKit is not Safari, and touch was emulated. No real iOS or Android device was used.
- No screen reader was used. Only Chromium's accessibility tree was read.
- Forced colours were emulated. WebKit does not paint them.
- Focus visibility is judged at the centre of the focused element only. A control partly covered, or an outline clipped by the panel, would not be detected.
- Keyboard scrolling is animated, so the script presses one key at a time and waits 0.4s after ArrowDown and 0.8s after PageDown. WebKit's ArrowDown steps varied between runs.
- The browser without popovers is simulated by renaming attributes, so its default style for unknown attributes and its button behaviour are assumed, not observed.
- One trigger and one panel at a time. Nested popovers, several open panels and a trigger near the window's edges were not tested.
- The fixture uses Alma's fallback system font because Allo is not linked.
