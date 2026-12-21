# Colour and contrast measurements

The [colour rules](../../references/implementations.md#text-colour-on-custom-backgrounds) choose label tints and fallbacks. The [accessibility study](../accessibility/access.md) compares the original card, field and focus treatments with the proposed remedies.

## Button labels and card contents

The [contrast checks](../../tests/colour.spec.cjs) cover the palette and 232 custom samples per state and scheme. A second sweep uses the same samples as a card's colour and reads the link, the indicator, the field's border and the controls inside, on all three paths. They include the failed clamp() example, five greys around the black-to-white decision and a red close to the full tint threshold. For the sweep, a test-only copy of the CSS substitutes classes for the two pointer pseudo-classes. Browser canvas pixels provide sRGB channels for the ratio calculation. Separate pointer tests use the linked stylesheet unchanged. This is a sample, not proof for every colour.

## Field borders

- 58% measures 5.33:1 against the field's fill on white and 6.15:1 in the dark scheme. It is the first amount at which a default field reaches 3:1 on every colour path: 3.06:1 inside a default card in the dark scheme without contrast-color(). Bulma 1.0.4 draws 1.41:1, so this line is deliberately firmer. The [handoff report](../review/handoff.md#fifth-finding--58-is-the-first-amount-that-marks-a-default-field-on-every-path) compares the amounts.
- A field with a colour of its own can still fall short where its text has little contrast to spare. 36 of 320 sample colours stayed under 3:1.

Run npm test -- colour.spec.cjs from the repository root to repeat the checks. The [handoff checks](../review/handoff.spec.cjs) compare candidate border strengths.
