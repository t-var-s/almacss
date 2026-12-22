# A short state line without a pseudo-element

22 December 2026 · [Roadmap](../../references/roadmap.md#native-interactions-and-states) · [Earlier review](access.md)

The owner chose a short line near the bottom inside a pressed button or a current link styled as a button. This note looks for a way to draw it that keeps every component selector at zero specificity, as [override-zero-specificity](../../references/tests.yaml) and the [overriding rules](../../references/implementations.md#overriding) require. The [earlier comparison](states.md) tested the shape and contrast of the mark.

## The constraint

A pseudo-element is not valid inside :where() ([Selectors 4](https://www.w3.org/TR/selectors-4/#matches)). Because :where() takes a forgiving list, the rule survives but matches nothing. Chromium serialised it as an empty :where(), and Firefox and WebKit generated no content. Placed outside, ::after adds 0,0,1 ([specificity](https://www.w3.org/TR/selectors-4/#specificity-rules)) and fails the guide check, which requires every selectorText in alma.components to start with :where( and end with ). So candidates A and C from the earlier note cannot ship as they are.

All candidates use one state selector. Restricting it to button and a elements leaves submit inputs, spans, plain links, mixed, false and empty values untouched without extra exclusions. In the rules below, STATE stands for the list inside this :where().

```css
:where(button.button[aria-pressed="true" i], a.button[aria-current]:not([aria-current=""], [aria-current="false" i]))
```

## Candidates

**G. A currentColor gradient.** CSS only, on the button itself, inside alma.components.

```css
:where(STATE) {
  background-image: linear-gradient(currentColor, currentColor);
  background-repeat: no-repeat;
  background-size: calc(100% - 1.5em) clamp(2px, 0.125em, 4px);
  background-position: 50% calc(100% - 0.1875em);
}
```

**GF. G with a forced-colours edge.** Forced colours set a non-url background-image to none ([CSS Color Adjustment 1](https://www.w3.org/TR/css-color-adjust-1/#forced-colors-properties)), so this adds a thicker block-end border and takes the difference from the padding.

```css
@media (forced-colors: active) {
  :where(STATE) { border-block-end-width: 3px; padding-block-end: calc(0.5em - 3px) }
}
```

**M. A child element.** The author adds an empty span to the button once, and the script or server only changes the attribute.

```html
<button class="button" aria-pressed="true">Bold<span class="button-mark" aria-hidden="true"></span></button>
```

```css
:where(.button-mark) { display: none }
:where(STATE) { position: relative }
:where(:is(STATE) > .button-mark) {
  display: block; position: absolute; pointer-events: none;
  inset-inline: 0.75em; inset-block-end: 0.1875em;
  border-block-end: clamp(2px, 0.125em, 4px) solid currentColor;
}
```

**L. A span around the label.** Put all content, including an icon, in a single span. The negative margin compensates for the line and its padding.

```html
<button class="button" aria-pressed="true"><span>Bold</span></button>
```

```css
:where(:is(STATE) > span:only-child) {
  --_mark: clamp(2px, 0.125em, 4px);
  border-block-end: var(--_mark) solid currentColor;
  padding-block-end: 0.125em;
  margin-block-end: calc(-0.125em - var(--_mark));
}
```

**P. The same line drawn by ::after**, kept only as a reference for painting.

A scoped forced-color-adjust: none with system colours was also tried. It kept the gradient but repainted the whole control, including link colours in Firefox, and it is inherited by icons with fixed fills. It was dropped.

## Trial

1. Write a page in a scratch folder that links alma.css at 62be197 by file URL and has an empty style element for the candidate, wrapped in @layer alma.components.
2. Add pressed buttons in the default, primary and custom fills of black, white and oklch(0.9 0.18 100), at small and large sizes, with an icon-only SVG, author padding of 10px 24px, a label that wraps in 6rem and a current link. Add the untouched cases above and one pressed button in a vertical-rl container.
3. For each control, screenshot its border box with the candidate and without it, then diff the pixels 2px inside the edge. Report the changed area, its most common colour, the WCAG ratio against the fill beside it and any change in size.
4. Before each candidate, focus the body with tabindex="-1". Tab onto the first pressed button, using Alt+Tab in WebKit, and verify that it is the active element and matches :focus-visible. Without the tabindex, Tab moved on to the next control after the first trial.
5. Run light and dark in Chromium 160, Firefox 162 and WebKit 27.2, and forced colours emulated in Chromium and Firefox.

## Results

- **Ordinary mode.** G, M and P painted the same line in all three engines and both schemes: 39 by 2px on a regular button, 30 by 2px at small and 58 by 3px at large. The mark was the text colour, from 6.65:1 on the primary fill to 21:1 on black. Size changed by 0px for every control. Untouched controls showed no changed pixels.
- **Focus.** M and L kept the line inside the border while the outline stayed outside it in all three engines. All 40 keyboard reruns across G, GF, M and L reached the intended button.
- **Icon-only and wrapping.** The icon button kept a 22 by 2px line below a 16px icon. The wrapped label kept its line below the third line.
- **Label width.** With L, the line measured 33 by 2px for Bold, 16 by 2px for the icon and 64 by 2px for the wrapped label. The buttons kept their dimensions, including with local padding. The line followed the block end in vertical writing. A span around just an icon beside a bare text label also matches :only-child, since text nodes do not count as elements. Only the icon would get the line.
- **Forced colours.** G disappeared in Chromium and Firefox, and its computed background-image was none. GF drew a 3px block-end edge on every state control. Firefox painted that edge at 3.27:1 against ButtonFace in its emulated palette. M, L and P survived at 17.34:1 or more, and at 9.4:1 in LinkText on the current link.
- **Vertical writing.** G is physical, so it drew a 14 by 2px stroke across the bottom of the vertical button. M and P followed the block end and drew a 2 by 51px line beside the text. GF's edge was logical.
- **Local changes.** An unlayered .mine { background: purple } removed G's line, because the shorthand resets background-image. Author padding in an inline style grew GF's control by 2px in forced colours only. M is unaffected by both. An author's own absolutely positioned child is placed against the pressed button under M and P.
- **Zero specificity.** Every rule in G, GF, M and L passed the guide's selector pattern. P failed on its ::after rule.

## Limitations

WebKit does not paint forced colours under emulation, and no Windows contrast theme was used. WebKit's diffs included a few changed text pixels outside the line, so its ratios use the line's colour against the known fill. A zero padding or a tall icon can still overlap the line in every candidate. Screen reader output was not tested. Hover and active states were not measured separately, but the line follows currentColor, whose contrast those states already guarantee.

## Narrowest decision

The owner's short line can be met with zero specificity with either of two markup patterns.

1. **M, one empty child element.** It meets every requirement here, including forced colours and vertical writing, and costs one line of markup in each stateful control plus a new part class whose name is still open.
2. **L, a single span around the content.** It needs no new class. Authors have to keep the whole label together, and a single digit gets a very short line.

The recommendation is M, because accessibility and robustness come first in the [order of judgement](../../references/implementations.md#design-principles). Choose L if authors already wrap every label and want to avoid another public class.
