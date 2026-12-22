# Which native interactions can Alma promise, and in what order?

22 December 2026 · [Disclosure trial](disclosure.md) · [Support policy](../../references/implementations.md#browser-support) · [interactions-without-script](../../references/tests.yaml)

The [specification](../../references/specifications.md#interactions-without-javascript) names six interactions. This map separates release decisions from trials. Pinned engines show what works today. Baseline sets the support policy.

Support data comes from [web-features 3.51.0](https://unpkg.com/web-features@3.51.0/data.json), tagged at commit [975f1b5](https://github.com/web-platform-dx/web-features/tree/975f1b58c18121726925b6fd9a7f8fa8cd0cd1dd) on 17 December 2026, and [browser compat data at 8fa7da9](https://github.com/mdn/browser-compat-data/tree/8fa7da97587c1a9a784323fdc9867c59b9a39dce). Projected Widely available dates add 30 months to Newly available. Data corrections can change them.

## The exact features

- **details** has been Widely available since 15 July 2022. **details name** became [Newly available on 3 September 2024](https://webstatus.dev/features/details-name) with Firefox 130, projected Widely on 3 March 2027.
- **dialog** has been [Widely available since 14 September 2024](https://webstatus.dev/features/dialog). Its keys in web-features do not include form method="dialog", and compat data has no dialog entry under form method. Support for the method is assumed to arrive with the element and is not checked separately.
- **Invoker commands** became [Newly available on 12 December 2025](https://webstatus.dev/features/invoker-commands) with Safari 26.2, projected Widely on 12 June 2028. Every command key has that date. Compat data tracks request-close separately and has no entries for show-modal or close.
- **dialog closedby** became Newly available on 14 December 2026 with Safari 27.3. **Anchor positioning** became [Newly available on 8 December 2026](https://webstatus.dev/features/anchor-positioning).
- **Scroll snap** has been Widely available since 15 July 2022. **[Scroll buttons](https://webstatus.dev/features/scroll-buttons)** and **[scroll markers](https://webstatus.dev/features/scroll-markers)** are in Chrome and Edge 135 only, and [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/::scroll-marker) marks markers experimental.
- **[Grid lanes](https://webstatus.dev/features/grid-lanes)**, the masonry layout, is in Safari 27.2 only. The [editor's draft of 19 December 2026](https://drafts.csswg.org/css-grid-3/) uses display: grid-lanes with grid-template-columns or grid-template-rows and fit-tolerance. The earlier masonry keyword on grid templates is not this syntax.

## What a popover needs

The aggregate popover feature has been Newly available since 27 January 2025. The [feature definition](https://github.com/web-platform-dx/web-features/blob/975f1b58c18121726925b6fd9a7f8fa8cd0cd1dd/features/popover.yml) computes its status only from api.HTMLElement.popover and togglePopover's boolean return. A comment records the change on 18 September 2024 from low to false because Safari on iOS could not dismiss popovers by touch. Compat data marks Safari on iOS 17 to 18.2 as partial for that script property, with the note that a tap outside does not dismiss the popover ([WebKit bug 267688](https://webkit.org/b/267688)). It records full support from 18.3.

The [popover attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/popover), button popovertarget and popovertargetaction, :popover-open and ::backdrop on a popover have been Widely available since 16 October 2026 in the same data. The [script property](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/popover) shares the aggregate's later date.

The [HTML standard](https://html.spec.whatwg.org/multipage/popover.html) distinguishes automatic and manual popovers. Prefer an automatic one with explicit show and hide buttons. This leaves Escape and keyboard focus return available without relying on tapping outside. A manual one gives up both. Below the attribute's floor the panel stays readable in the page and the trigger does nothing. Without anchor positioning the default panel is centred.

Decide whether Alma can count explicit controls as core and treat outside taps as an enhancement. If outside dismissal is required, use the aggregate and mark the component as Newly available.

## Suggested order

1. **Close button.** Bulma's delete on a native button with an accessible name. The dialog or popover supplies the action. A class alone cannot dismiss anything.
2. **Accordion.** Core with details and summary. Without name, several items can stay open. Avoid headings inside summary. Check the expanded state with a screen reader.
3. **Popover.** Explicit controls, subject to the decision above.
4. **Modal.** A dialog opened without script needs command="show-modal". Mark the example as requiring invoker commands. Test its announced name and that the background is unreachable.
5. **Carousel.** Try a labelled keyboard-focusable scroll-snap region and ordinary links. Leave scroll buttons and markers experimental.
6. **Masonry.** Keep the auto-fitting grid as the working layout. Trial grid lanes only as an enhancement when a use case appears.

## Where a fallback changes semantics or behaviour

- **A command button in a form.** The [HTML standard](https://html.spec.whatwg.org/multipage/form-elements.html#attr-button-command) stops a button without a type from submitting once it has command or commandfor. Below the invoker floor the same markup is a submit button. type="button" prevents this.
- **A close button in a form with method="dialog" below the dialog floor.** The [invalid value default for method is GET](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#attr-fs-method), so a submission can put named fields in the URL.
- **A dialog with popover.** This reaches older browsers than commands do, but gives a non-modal panel with light dismiss and no inert background. It cannot substitute for a modal.
- **Carousel links instead of markers.** Links use Enter, can add history entries and can scroll the page. They do not provide the tab semantics of a marker group.
- **Multi-column instead of grid lanes.** Items keep source order but flow down each column, so someone scanning rows reads 1, then the top of the next column, not 2. Grid lanes places each item in the lane with the most room, and the draft warns that this can backtrack against source order. The auto-fitting grid keeps both orders in rows.

## Closing a modal

- **A labelled delete in a form with method="dialog".** Within the dialog floor it closes any dialog, including one opened by script, and returns the button's value. The [submission algorithm](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#form-submission-algorithm) validates constraints first, so a form with required fields needs formnovalidate. A form without an ancestor dialog does nothing. Below the floor it risks a GET submission as above.
- **commandfor with command="close".** Needs no form and no validation. The [dialog command steps](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element) use the button's optional value. Its support floor matches show-modal. Always give the command button type="button".

Prefer command="close" in a command-opened example. Use the form when native validation matters or the same dialog must close in browsers without commands. Test Escape in either case.

## Checks without scripting

On 22 December 2026 a follow-up to the [disclosure trial](disclosure.md) used Alma at 76629e2 in a 320px window with page scripting disabled in Chromium 160, Firefox 162 and Playwright WebKit 27.2. Repeat each case on a page linking only Alma.

- Give two details the same name. Open the first summary with Enter and the second with Space. Only the second stayed open.
- Open a popover from a type="button" trigger with popovertargetaction="show". Tab to a hide button inside. For an automatic popover both Space on that button and Escape returned keyboard focus to the trigger. For a manual popover Escape left it open and Space closed it with focus on the document body. The next Tab reached the following control in both cases. Emulated taps opened and closed both. After tapping the automatic panel's hide button WebKit left focus on the body.
- Open a labelled dialog by keyboard with show-modal. Inside a form with method="dialog", leave a required input empty and press Enter on an autofocus Cancel button with formnovalidate and value="cancel". All three returned cancel and restored trigger focus.
- CSS.supports accepted scroll snap in all three engines, scroll buttons and markers only in Chromium and grid lanes only in WebKit. Syntax support alone does not establish keyboard behaviour or reading order.

Repeat in the complete guide with and without each enhancement. Check real touch, screen readers, forced colours and reduced motion. The earlier wheel trial prevented background scrolling only in Chromium. Verify that scrolling never hides the modal or moves focus behind it. Derive browser minimums again at release.
