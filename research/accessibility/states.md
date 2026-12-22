# Pressed and current states

22 December 2026 · [Roadmap](../../references/roadmap.md#native-interactions-and-states) · [Earlier review](access.md)

**Owner decision, 22 December 2026.** Use the short line inside a pressed button or a current link styled as a button. Leave plain links, static tags, mixed states and submit inputs unchanged. The line reflects a state the author supplies. It must remain distinct from keyboard focus.

## Existing examples

- **The guide's scheme control.** Three icon buttons, one pressed at a time, scripted. A fill and a shadow mark the pressed one, plus a 2px ButtonText border in forced colours.
- **The guide's navigation.** The script sets aria-current="location" on one chapter link. Only its weight survives forced colours.
- **The comparison page.** A one-at-a-time aria-pressed group whose Pressed option replays Alma's momentary :active, so both meanings of pressed sit side by side.
- **The [card study](../layout/card.html).** A primary .button with aria-pressed toggles Save, and its script relabels it Saved, against the guidance below.
- **The Round A page.** Filters are .button elements with aria-pressed, and pagination puts aria-current="page" on a button. [The accessibility review](access.md#sixth-finding--forced-colours-remove-a-cards-edge) observed that their inset shadows vanished under forced colours.
- **Tags.** The owner approved static tag and tags only, so tags take neither state.

## Meanings to keep apart

- **Momentary :active** lasts while the element is being activated ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:active)). Alma mixes 12% of light-dark(black, white) into the fill, darkening it in the light scheme and lightening it in the dark one. Bulma’s is-active shares Bulma’s :active declarations ([button.scss](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements/button.scss)).
- **aria-pressed** with true, false or mixed denotes a toggle button. Absent means an ordinary button ([WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/#aria-pressed)). The APG asks that a toggle's label not change with its state ([button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/)).
- **aria-current** marks one item in a set. An empty value takes the default, false, and an unknown value is to be treated as true ([WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/#aria-current)). What each screen reader actually announces was not tested.
- **A selected tab** uses aria-selected.
- **A native checkbox or radio** has :checked and works without script.

## Who supplies the state

The author does, and CSS only reflects it. aria-current="page" can be written into static HTML. aria-pressed needs a script, or a server rendering the page after a form submission. A native button already fires its click on Space and Enter, and the author's handler flips the attribute. On a static page aria-pressed="false" offers a toggle that does nothing, so any static example should explain where the working behaviour comes from.

## Contrast and forced colours

WCAG 1.4.11 asks for 3:1 against adjacent colours for the visual information that indicates a state, such as selected, and says a component must not lose contrast with its adjacent colours. Passing examples include an inner white border on a blue component and a toggle knob measured against the component's own fill ([Understanding Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)). Forced colours override border and outline colours and drop box-shadow ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/forced-colors)), so a fill change or a shadow cannot carry the state.

## Candidates

**A. An interior line.** An empty, absolutely positioned ::after draws a 2px solid currentColor line inset from the border, with the button's own fill on both sides of it.

```css
:where(.button[aria-pressed="true" i], .button[aria-current]:not([aria-current=""], [aria-current="false" i])) { position: relative }
:where(.button[aria-pressed="true" i], .button[aria-current]:not([aria-current=""], [aria-current="false" i]))::after {
  content: ""; position: absolute; inset: 0.1875em; pointer-events: none;
  border: 2px solid currentColor; border-radius: max(0px, var(--alma-radius) - 0.1875em);
}
```

- The fill surrounds the mark, so the line should match the contrast of the text.
- Relative positioning can move absolutely positioned children. An author's ::after would share the rule.
- At is-small the inset and line use 4.25px of the 5px padding. With zero padding the line may overlap an icon.

**B. A compensated edge border.** Set a 2px currentColor border and reduce padding by 1px. This needs no pseudo-element, but forced colours leave only the difference in width and an author's padding cancels the compensation.

**C. A short line.** Keep A's empty pseudo-element but draw just its bottom edge. Try inset-inline of 0.75em, inset-block-end of 0.18em and a bottom border of clamp(2px, 0.18em, 4px) solid currentColor. This leaves the outline for focus and keeps the mark below an icon. It shares A's positioning and pseudo-element limitations.

All three sit inside alma.components. The [i flag](https://www.w3.org/TR/selectors-4/#attribute-case) makes the attribute values match without regard to ASCII case. Keep mixed and plain links outside the trial. A selector ending in ::after has the specificity of that pseudo-element even when its host is inside :where(). One unlayered class targeting the same pseudo-element can override it.

## Browser comparison

The trial used a local page linking only Alma, with candidate rules in the same layer. Place an ordinary button beside a pressed button, a current link styled as a button, a pressed submit input and a pressed icon button. Repeat at small, regular and large sizes, with black and white fills, custom padding of 10px 24px, and disabled buttons. Compare with the candidate removed and Tab onto a pressed button. The trial used the stylesheet at 62be197 with the table draft.

- Chromium 160, Firefox 162 and Playwright WebKit 27.2 kept the same button dimensions with A and C in light and dark schemes. Both lines were visible inside the separate focus outline. Neither appeared on the submit input, even though the computed style reported content.
- With B, the white edge on black disappeared into a white page and the control looked smaller. In all three engines the custom padding also made it grow by 2px in width and height.
- In Chromium and Firefox forced colours, both interior marks survived and remained distinct from the focus outline. WebKit does not paint forced colours in emulation.

The short line can resemble a link underline. During implementation check wrapped labels, text spacing, local overrides, contrast across all three colour paths, hover and active states, toggling by keyboard, icon-only labels, unusual attribute values and real assistive technology. Leave historical examples unchanged.
