# What should 2.5em promise?

Question 10 of the [CSS review](../review/css-review.md) · Direction agreed

**Give buttons and single-line inputs a common 2.5em minimum. Let the group wrap before the label wraps. Let each control grow to fit its own text.** Centre controls of unequal heights on the same line. Reserve the decision to keep a multiline action beside its field for the composition that needs it.

## What we are trying to preserve

The [specification](../../references/specifications.md#what-alma-should-feel-like) calls for Bulma’s familiar control proportions, a comfortable pairing of field and button, and usable controls as typography changes. The [prototype](../review/prototype.css) has set both heights to 2.5em and kept button text on one line since 2e84852. The [cluster expectation](../../references/tests.yaml) already gives a field the whole first line when the action cannot fit beside it.

Bulma 1.0.4 sets a [shared height of 2.5em](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/utilities/controls.scss#L11-L15). Its [button](https://github.com/jgthms/bulma/blob/c5cd04baf0258cfcc77b4e8610488a0d439effa2/sass/elements/button.scss#L197-L220) overrides this with automatic height but retains nowrap. One 1.5em line plus 0.5em above and below, including the borders, already produces 2.5em. A single screenshot cannot tell us whether the height is fixed, automatic or a minimum.

## Two kinds of wrapping

Open the [study](controls.html) with the Portuguese action and a 16px root. Keep the 14rem input preference and 1.5rem gap constant. The same native text field and button are used throughout. Each example contains its own horizontal overflow for inspection.

- **480px.** The 227px button fits beside a 229px field. Both are 40px tall. At 475px the pair still fits. At 474px the action moves below.
- **448px.** The field fills the first line and the complete button label fits on the second. The group is 104px tall including its gap. The button is still 40px tall. No multiline alignment decision arises.
- **200px.** A button on its own line still needs 27px more width than is available. Just enabling wrapping places two lines of text in a 40px button and text extends outside its box. With automatic height the button grows to 64px. The field stays at 40px.

[Flexbox collects items into lines](https://www.w3.org/TR/css-flexbox-1/#algo-line-break) using their hypothetical sizes before distributing free space. A natural-width action and a flexible field can therefore move apart without squeezing the label into a narrow remainder. A maximum of 100% then lets the action wrap when the entire line is too narrow. [Overflow wrapping](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow-wrap) also gives an unbroken label somewhere to break. This preserves the [earlier cluster behaviour](../layout/layout.md#search) without a viewport breakpoint.

## When a multiline action really does sit beside a field

At 448px, cap the action at 12em in this composition. A 192px button now fits beside a 232px field, reducing the group from 104px to 64px. The trade-off is a narrower editing area and a label on two lines. At 480px the same cap still wraps a label that could already fit on one line. There is little reason for Alma to impose it everywhere.

- **Centre.** A 40px field sits 12px below the top of a 64px button. Both centres coincide. This preserves the cluster’s existing alignment and the familiar shape of a single-line input.
- **Start or first baseline.** The top edges coincide at the default sizes here. Baseline alignment follows the first line as typography changes. At line height 1.2 the field starts about 2.4px above the button. Start alignment keeps edges together. Both can help with a row containing longer explanatory content.
- **Stretch.** Both controls become 64px tall. This can suit a visually joined pair. In a separated cluster the input takes on extra height while still accepting just one line. A second button would stretch too.

For a one-off pairing, use an author rule on the action and choose alignment on the group. [CUBE CSS composition](https://cube.fyi/composition.html) gives that decision to the layout. A height rule on every input cannot determine whether two particular controls should look joined.

## Is a minimum necessary?

Automatic sizing alone preserved the familiar height in the normal 16px example. At line height 1.2 the natural button shrank to about 35.2px and the field measured about 35.2px in Chromium and 36px in Firefox and WebKit. A 2.5em minimum kept the pair at 40px in all three engines. With line height 2 both grew to 48px. A minimum preserves the ordinary design even when a tighter line height would shrink it, at the cost of requiring an explicit override for denser controls.

The following trial assumes the prototype’s fixed height and nowrap rules are removed. It retains the existing padding and borders.

~~~css
:where(.button, .input) {
  min-block-size: 2.5em;
}

:where(.button) {
  max-inline-size: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
}
~~~

The [study](controls.html) explicitly resets height to auto because it loads the prototype. It uses native button elements. A single-line input still scrolls its value internally as needed. This evidence does not establish equivalent wrapping for submit inputs, icons or complex button contents.

## Accessibility and limits

At 200px and a 200% root, the Portuguese action grew to three lines and 176px. With the [text spacing override](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html) it reached four lines and 224px. The complete label stayed inside the button. Such a tall action occupies substantial space. Give it more room or revise its wording where possible, keeping the action clear as [GOV.UK recommends](https://design-system.service.gov.uk/components/button/). Truncation or a line clamp risks hiding the words that distinguish actions.

The [checks](controls.spec.cjs) cover 360 combinations per engine across Chromium, Firefox and WebKit. They vary group width, input versus button group, control size, font, root size, leading and reader spacing. They include short, translated, long and unbroken labels. The minimum-height trial kept the measured label fragments inside the buttons and the controls inside the group. Keyboard checks edit the field, move focus to the wrapped button, verify room for the visible outline and activate it with Space. These are geometry and interaction checks. They do not establish complete [page reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) or legibility in every writing system.

At a 16px root the four ordinary input and button sizes retained 30, 40, 50 and 60px heights. The minimum-height trial matched the widths, heights and top and left padding of the eight reference controls in Bulma 1.0.4 within 1px. The 15 control examples from the guide’s Buttons and Inputs sections also matched their prototype measurements within 1px when rendered individually in a wide fixture. The comparison uses the local copies of Bulma and Allo from the project's comparison workflow.

Run npm run research -- controls.spec.cjs to reproduce. The prototype, guide and established expectations were unchanged by this study.

Since the third implementation step the study loads [prototype.css](../review/prototype.css), a copy of the stylesheet at e91e726, because the framework has adopted the minimum and the wrapping label. The fixed height and the single line that the study compares against exist only in that copy.

## What would change the decision?

Prefer padding alone if real compact designs need line-height changes to shrink the controls and the small native differences remain acceptable. Consider a separate joined layout if repeated search or checkout forms benefit from keeping a taller action beside its field across languages and enlarged text. Keep a general cluster free to move the action down unless the loss of vertical space consistently matters more than the editing width it preserves.
