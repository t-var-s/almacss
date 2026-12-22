# Can a modal open and close without script, and what happens where commands are missing?

22 December 2026, revised the same day · Alma at be03672 · [Native coverage](native-coverage.md) · [Disclosure trial](disclosure.md) · [Study script](modal.cjs)

**A dialog opened by a type="button" with command="show-modal" and closed by Alma's delete in a form with method="dialog" worked the same in Chromium 160, Firefox 162 and Playwright WebKit 27.2 with page scripting disabled, in the complete guide and on a copied page. It is named by its heading, takes focus on the close button, keeps programmatic focus and pointer presses off the page, closes with Escape, Enter, Space, a click or a tap and returns keyboard focus to its trigger. Where commands are missing the same markup leaves a trigger that does nothing and 0 of the dialog's 177 characters on screen. No CSS can detect the missing feature, so a modal cannot hide its own dead trigger. Adding popovertarget to the trigger avoids the dead trigger and the lost content at the widely available floor, but the fallback is a non-modal panel that the form's close button cannot close. A card on a dialog loses the browser's centring and side inset. Two author rules restore them, with no new class. Scroll containment is not enough. After End twice in a tall modal, Escape returned focus to a trigger about 10,600 to 39,500px above the window in Firefox at both widths and in WebKit at 1280px, where the dialog fits and End scrolls the page. One author rule that hides the root's overflow while this dialog is modal kept the trigger in view in all three engines. Chromium's accessibility tree calls the popover fallback modal while the page behind it stays operable.**

## How it was compared

The script reads styleguide.html and alma.css from git at be03672 and serves them through Playwright routes, changed only in memory. A new chapter before Tags holds the example in the guide's example and preview markup, and the author CSS goes into the guide's head. The same HTML then goes alone onto a page that links only Alma, with class="page" on its body and 30 filler paragraphs so the page can scroll. Scripting is disabled in every context, so neither the guide's script nor any other runs. Each case uses a fresh browser context with reduced motion requested.

The task is a short, non-destructive notice. A paragraph about bicycles on the ferry ends with a Bicycle rules button. The dialog follows it, labelled by its h4 "Bicycles on board", with the close button and two paragraphs, the second ending in a timetable link. A paragraph with a background link follows the dialog. The tall version adds eight paragraphs and a second link at the end. Translated versions use a Portuguese title, the German title Fahrradmitnahmebestimmungen with Fahrradabstellplätze in the text, and an Arabic title and text set right to left.

```html
<p>Bicycles are welcome on most crossings.
  <button class="button" type="button" command="show-modal" commandfor="bike">Bicycle rules</button></p>
<dialog id="bike" class="bike-rules card card-content" aria-labelledby="bike-title">
  <h4 id="bike-title">Bicycles on board</h4>
  <form method="dialog">
    <button class="delete" aria-label="Close" value="close"><span aria-hidden="true">×</span></button>
  </form>
  <p>Folding bicycles travel at any time.</p>
  <p>Other bicycles travel outside 7:00 to 9:30 and 17:00 to 19:30 … See the <a href="#…">timetable</a>.</p>
</dialog>
```

Four styles share that markup.

- **ua.** No class on the dialog. Only the guide's [dismissal recipe](../../styleguide.html#button-delete) layout, a grid while open with the heading beside the close button and the text below, 241 bytes compacted.
- **card.** The same layout with class="card card-content" on the dialog.
- **cardAuthor.** The card with two more author rules, 199 bytes compacted. The 40rem limit is the width of [Bulma's modal content](https://github.com/jgthms/bulma/blob/1.0.4/sass/components/modal.scss), which keeps 1.25rem at each side on narrow screens and needs a script to add is-active.
- **cardFloat.** The card and the same two rules, but the close button comes before the heading in the source and floats to the inline end instead of using a grid, 154 bytes compacted for the layout. Nothing sets display on the dialog.

```css
.bike-rules { margin: auto; max-inline-size: min(40rem, 100% - 2rem); max-block-size: calc(100% - 2rem); border: 0; overscroll-behavior: contain }
.bike-rules::backdrop { overflow: hidden; overscroll-behavior: contain }
```

A revision adds three rule sets. pageLock is html:has(dialog.bike-rules:modal) { overflow: hidden }, 50 bytes compacted, added to cardAuthor as cardLock and with html { scrollbar-gutter: stable } as cardLockGutter. compact replaces the two cardAuthor rules with a smaller inset and padding, 116 bytes compacted, and compactLock adds pageLock to it.

```css
.bike-rules { margin: auto; max-inline-size: min(40rem, 92%); max-block-size: 92%; padding: 1em; border: 1px solid currentColor }
html:has(dialog.bike-rules:modal) { overflow: hidden }
```

Cases ran at 320px with a 200% root and 1280px, in light and dark, in Chromium and Firefox with emulated forced colours and with emulated touch. On macOS Playwright's WebKit follows the system setting that skips links and buttons on Tab, so walks in WebKit used Option+Tab and plain Tab was recorded separately.

## What held in every engine

- **Opening.** Enter on the trigger opened the dialog as modal without changing the address or the window's scroll. The first focusable element took focus. With the close button straight after the heading, that was the close button, with a visible indicator. Playwright's accessibility snapshot named the dialog "Bicycles on board".
- **Initial focus depends on order.** With the close button after the text, as in the guide's dismissal example, show-modal focused the timetable link instead. In the tall version it scrolled the dialog 807 to 810px and hid the heading. autofocus on the close button, or the close button before the text, kept the dialog at the top with the heading in view.
- **Background.** Programmatic focus on the background link was refused. A hit test at the link's position outside the dialog returned the dialog, and a click there left the dialog open and the address unchanged. Focus moved to the dialog element itself.
- **Tab stays inside.** Option+Tab in WebKit and Tab elsewhere went from the close button to the link, then out of the document to the browser, then back into the dialog. Firefox and WebKit also stopped on the dialog element once per cycle, Chromium only at 320px where the dialog scrolls. No walk reached the page behind. Plain Tab in WebKit reached only the dialog element and the browser, never the close button or the link. Escape still closes it.
- **Closing.** Escape, Enter and Space on the close button closed it and returned focus to the trigger. The form set returnValue to close and Escape left it empty. The address and scroll position never changed.
- **Pointer and touch.** A click or a tap on the trigger opened the dialog with the close button focused. A press outside did not close it, since a modal opened this way has no light dismiss. After a click or tap on the close button, Chromium and Firefox focused the trigger. WebKit does not focus a button on click, so it had no trigger to return to. Focus stayed on the closed dialog or the hidden close button and reached the body within 100ms.
- **Long and translated text.** Nothing scrolled sideways in any style. The close button stayed at the inline end, on the left in Arabic, and no line of the heading ran under it. At 1280px every heading took one line.

## Where the styles differ

- **A card drops the browser's centring.** Alma gives a card that is not the last child a 1.5rem block-end margin, and the layered author rule beats the browser's margin: auto. At 1280px the short card dialog sat 609 to 610px below the top of the window and 24px above the bottom. At 320px with a 200% root it was 22px from the top and 48px from the bottom. A dialog that is the last child of its parent keeps its centring, so the result depends on the author's markup.
- **A card drops the side inset.** The card's max-inline-size of 100% replaces the browser's calc(100% - 6px - 2em). At 320px the card dialog ran from edge to edge, with no backdrop visible at the sides. The UA dialog left 35px each side and cardAuthor 32px.
- **The browser's border stays.** The UA rule draws a 3px solid border in the text colour, and the card keeps it beside its own shadow. cardAuthor removes it. In forced colours the card's existing 1px outline then draws the edge in Chromium and Firefox, and the keyboard indicator stayed a solid 3px outline.
- **Focus is never clipped.** The modal scrolls and clips at its padding box. Alma's indicator reaches 6px beyond the close button, and the smallest room left was 10px in the UA dialog at 1280px, 18px in the card styles there and 26 to 42px at 320px with a 200% root.
- **Tall content scrolls inside.** Every modal style kept within the window and scrolled. Option+Tab or Tab to the last link scrolled the dialog so the link and its indicator stood 143 to 146px clear of the bottom. At 320px with a 200% root even the short dialog scrolled, by 274px as a card and 594px in cardAuthor.
- **Narrow text.** At 320px with a 200% root, a 32px root in 160 CSS pixels of text, cardAuthor and cardFloat left 160px for text. Bicycles broke inside the word in the heading in most engines, and reservation and passengers in the text. The UA dialog broke only Bicycles. The edge-to-edge card left 224px and broke only the German compounds. The Portuguese heading took 8 lines beside the button in ua and cardAuthor, 5 to 6 with the float, and 5 in the card.
- **Colour.** The UA dialog uses Canvas and CanvasText, so its dark background differs by engine, rgb(18, 18, 18) in Chromium. Its text measured 18.73, 16.54 and 16.67:1 in dark in Chromium, Firefox and WebKit. A card uses Alma's surface and contrast-color(), 21:1 in light and 15.54:1 in dark in all three. The link and the focus indicator measured 6.41:1 in light and 8.93:1 in dark on the card. The browser's backdrop is 10% black, so the page behind barely dims.

## Scrolling behind the modal

The page is inert, but scrolling still chains to it. Each case started from the dialog's top on a fresh page.

- **Keys.** ArrowDown scrolled the dialog by 40px a press in Chromium, 114px in Firefox and 27px in WebKit. Once the dialog had reached its end, End scrolled the guide behind it by about 40,000px, to its end, as a card in all three engines. With overscroll-behavior: contain, Chromium never moved the page. Firefox still moved it in the short and tall dialog and WebKit in the short one.
- **Synthetic wheel.** A 400px wheel over the backdrop scrolled the page 400px for the card in all three engines. With the containment rules Chromium held the page still, and Firefox and WebKit still scrolled it. Wheeling over a dialog that had reached its end moved the page 2,000 to 6,000px for the card, and with containment only in Firefox. Firefox scrolled the page instead of the dialog under the wheel in every case.

With pageLock, no key and no wheel moved the page in any engine, for the card and for compact, short or tall. The dialog still scrolled by keys and by the wheel, and Tab still brought its last link into view. compact alone has no containment, so End moved the page in all three engines.

[overscroll-behavior](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overscroll-behavior) is not Baseline in the data bundled with stylelint-plugin-use-baseline 1.5.0, and the [Modern Web Guidance dialog guide](https://github.com/GoogleChrome/modern-web-guidance-src/blob/ec6923b5e7d765b132bf5096f0b0b2361ddaa8d2/guides/ui-components/dialog/guide.md) treats it as an enhancement. The guide also advises against overflow: hidden on html or body to lock the page.

## Focus after Escape once the page has moved

Each case opened the tall dialog in the complete guide by keyboard, pressed End twice with 600ms after each, then Escape. It was repeated three times per engine, style and width with identical results.

- **Trigger focus is not visible focus.** In every case the trigger had focus and matched :focus-visible after Escape. Without pageLock, the page had stayed where End left it. With cardAuthor the trigger's top sat 39,543px above the window at 320px with a 200% root and 10,583px above it at 1280px in Firefox, and 10,584px above it at 1280px in WebKit. A hit test at its position could not reach it, and no indicator was on screen. No engine scrolled the returned focus into view.
- **Where it happened.** cardAuthor lost the trigger in Firefox at both widths and in WebKit at 1280px, but never in Chromium. compact lost it in Chromium as well. At 1280px the tall dialog fits without scrolling, so End goes straight to the page. At 320px it scrolls, and WebKit then kept the page still.
- **Recovery.** The next Tab, Option+Tab in WebKit, moved focus to the background link after the example and scrolled it into view, within 160px of where the page had been before the modal opened.
- **With pageLock.** cardLock, cardLockGutter and compactLock kept the page at the scroll position it had before opening, through End and after Escape. The trigger was 400px from the top of the window at 320px and 426px at 1280px. The hit test reached it, so the indicator was on screen.

## Locking the page while the modal is open

pageLock applies only while a dialog of this example's class is modal. It uses :has() and :modal, which the data bundled with stylelint-plugin-use-baseline 1.5.0 counts as Baseline since 2023 and 2022, so no newer feature than the command itself.

- **Scroll restoration.** The page's scroll position was the same before opening, while open and after Escape in every repeat, so hiding the overflow neither reset nor moved it.
- **Width and reflow.** Headless Playwright on this Mac draws overlay scrollbars, so the root's client width stayed 320 or 1280px with and without the lock, and the chapter's left edge did not move. Forcing classic scrollbars through browser flags or preferences did not change that. Where scrollbars take room, as on Windows or with them always shown on macOS, hiding the root's overflow removes the scrollbar and widens the page while the modal is open. html { scrollbar-gutter: stable } reserves that room, but it is Newly available since 2024 in the same data and changes the page even with no dialog open. With overlay scrollbars it measured the same as cardLock.
- **Risks.** The [Modern Web Guidance dialog guide](https://github.com/GoogleChrome/modern-web-guidance-src/blob/ec6923b5e7d765b132bf5096f0b0b2361ddaa8d2/guides/ui-components/dialog/guide.md) advises against overflow: hidden on html for this reason. A page that scrolls inside its own container instead of the root is not locked by it. Touch scrolling on iOS was not tested. The rule names one class, so it belongs in the example's recipe, not in Alma's stylesheet.
- **Alternatives without script.** overscroll-behavior alone failed as above. A tall dialog that always overflows keeps End inside it only by accident of its content, as WebKit at 320px showed. No other CSS-only alternative was found that keeps the returned focus visible.

## A compact size

compact uses the card for its surface but replaces the inset, padding and border. Results were the same in all three engines.

- **Narrow text.** At 320px with a 200% root the dialog was 294.4px wide, 12.8px from each side and 25.6px from the top and bottom, leaving 228px for text against 160px in cardAuthor. Bicycles, reservation, passengers and the Portuguese and Arabic words no longer broke inside themselves. Only the German compounds did. The English heading took 2 lines instead of 3 and the Portuguese one 5 instead of 8. The short dialog scrolled by 219px instead of 594px.
- **Wide.** At 1280px both were 640px wide, with 606px for text in compact and 592px in cardAuthor.
- **Focus room.** The close button's indicator had 26px of room at 320px and 10px at 1280px, against 42 and 18px. Nothing was clipped. The last link in the tall dialog stood 79 to 80px clear of its bottom.
- **Edge.** The 1px border in the text colour replaces cardAuthor's border: 0, so the edge shows without relying on the shadow and in forced colours.
- **Scrolling.** compact has no overscroll-behavior, so it needs pageLock as much as cardAuthor does.

## Without invoker commands

[Invoker commands](https://webstatus.dev/features/invoker-commands) are Newly available since 12 December 2025, projected Widely available on 12 June 2028. The script simulates a browser without them by removing every command and commandfor attribute. All three engines gave the same results in every case below.

- **Dead trigger and lost content.** The type="button" trigger did nothing. Focus stayed on it, the address did not change and the dialog rendered 0 of its 177 characters, or 0 of 564 in the tall version. Nothing tells the reader why.
- **Accidental submission.** With the trigger inside a booking form and no type, removing the commands turned it into a submit button. Enter went to book.html?date=2026-12-24. With type="button" nothing was submitted. With commands present and no type, the button inside the form neither submitted nor opened the dialog. A type="submit" button with commandfor submitted instead of opening. type="button" is required in every case.
- **No CSS switch.** Support for an HTML attribute cannot be queried from CSS, so a stylesheet cannot hide the trigger or reveal the content where commands are missing. A neighbouring CSS feature with a similar release date would be a guess that fails in any browser that ships them apart.

### A popover fallback

A [popover](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/popover) attribute on the dialog and popovertarget on the trigger, kept beside command and commandfor, avoid the dead trigger. The popover attribute and popovertarget are Widely available since 16 October 2026 in the data the [native coverage study](native-coverage.md#what-a-popover-needs) cites.

```html
<button class="button" type="button" popovertarget="bike" command="show-modal" commandfor="bike">Bicycle rules</button>
<dialog id="bike" popover class="bike-rules card card-content" aria-labelledby="bike-title">…</dialog>
```

- **With commands.** commandfor took precedence in all three engines. The dialog opened as a modal, not as a popover, and behaved like the command-only dialog in every check above. The [declarative control guide](https://github.com/GoogleChrome/modern-web-guidance-src/blob/ec6923b5e7d765b132bf5096f0b0b2361ddaa8d2/guides/ui-behaviors/declarative-dialog-popover-control/guide.md) warns against combining popovertarget and commandfor on one button, for a toggle command. Here the commands differ, and no engine opened the dialog twice.
- **Without commands.** The same click opened a non-modal popover with the close button focused. The text was on screen and Escape closed it with focus back on the trigger. A press outside closed a short panel and left focus on the body.
- **The form's close button is dead in the fallback.** A popover is not an open dialog, so method="dialog" did nothing, and adding popovertarget to the form's submit button changed nothing either. A close button outside any form with type="button", command="close", commandfor, popovertarget and popovertargetaction="hide" closed both the modal and the popover and returned focus to the trigger. It sets no returnValue.
- **Not modal.** In the fallback the background link took programmatic focus, and Tab went from the dialog's last link to the background link after it. The panel stays open while focus is behind it.
- **Lost content again without sizing.** The popover's UA style has no maximum height. In the UA style the tall panel was centred 774px above and below the window and could not scroll, so its top and bottom were unreachable. The cardAuthor rules kept it inside the window, scrolling by 3,218px.
- **A popover trigger in a form.** With type="button" it opened the panel and submitted nothing.

Below the popover floor this markup is dead again, so it moves the floor rather than removing it.

### What Chromium's accessibility tree reports

The script read Chromium's full accessibility tree through the DevTools protocol, matching nodes to the dialog and the background link by their DOM node. Firefox and WebKit offer no equivalent through Playwright, so only page behaviour was recorded there.

- **Modal opened by command.** With or without the popover attribute, in the UA and cardAuthor styles, the tree had a dialog "Bicycles on board" with modal true and no background link. The page matched: :modal applied and the background link refused focus.
- **Popover fallback.** In all six simulations without commands, the three close controls in both styles, the tree again reported the dialog as modal. It also kept the background link, and the page agreed with the link rather than the dialog. :modal did not apply, :popover-open did, and the link took focus in all three engines. A screen reader in Chromium may therefore announce a modal while the page behind it can be read and used.

### The same task without a dialog

- **A details element.** Enter opened it, the next Tab reached the timetable link and Space closed it, with the address unchanged. This is core, and the [accordion study](accordion.md) covers the markup.
- **A link to a section on the page.** Enter moved the window to the section, with the address ending #bike-section and the section's top in view. Focus stayed on the body, as a followed fragment does not focus its target.

Both keep the content in the page for every browser and reader. Neither interrupts.

## Recommendation and alternatives

Keep the modal outside the core, as the [support policy](../../references/implementations.md#browser-support) already places it, and command-only. Its example would use a type="button" with command="show-modal", the dialog named by its heading, the delete in a form with method="dialog" straight after the heading, and the card with the compact size and pageLock listed beside it as a recipe, 166 bytes compacted beside the 241 bytes of layout. Mark the example as requiring invoker commands. Say in its note that without them the button does nothing and the content stays hidden, and point to a details element or a link when the content must stay reachable. These rules justify no new class yet. They repair what a card does to a dialog and keep the page still, and pageLock has to name the dialog it waits for.

- **The strongest alternative** is cardAuthor's containment without pageLock, which follows the Modern Web Guidance advice. Its counterexample is Escape after End, which left keyboard focus on a trigger far above the window in Firefox and in WebKit at 1280px.
- **The popover fallback** keeps the trigger working where popover works, but its delete in a form does nothing, it is not modal and Chromium's tree reports it as modal. Without a screen reader check that counts against it more than the dead trigger does.
- **A new modal class** would hold the compact size and, with a fixed selector, the lock. It would earn its place if authors kept putting card on dialogs or if Alma styled ::backdrop. It would not remove the reflow risk of hiding the root's overflow.
- **What would change the recommendation.** If Firefox and WebKit stop chaining keyboard scrolling under overscroll-behavior, the lock is no longer needed. If testing with classic scrollbars shows an unacceptable shift, scrollbar-gutter or accepting the focus loss are the remaining choices. If the owner accepts a non-modal panel as the core form of a modal and a screen reader handles Chromium's report acceptably, the popover fallback can make it core. If commands become Widely available, the fallback question disappears.
- **The smallest decision for the owner.** Whether the modal recipe may hide the root's overflow while the dialog is open, against the Modern Web Guidance advice, to keep keyboard focus visible after Escape.

## Limits of the evidence

- No screen reader was used. The dialog's name comes from Playwright's accessibility snapshot, which also listed the inert page. Chromium's own tree was read for the fallback, but Firefox's and WebKit's were not.
- Scrollbars were overlay in every engine, so the reflow from hiding the root's overflow was not measured.
- Older browsers were simulated by removing attributes in current engines. A real browser without commands may differ in details such as the popover's focus. Safari, real touch devices, a Windows contrast theme and the Android back gesture were not tested. WebKit does not paint forced colours under emulation.
- Wheel input was synthetic and Playwright's Firefox scrolled the page instead of the dialog under it. Keyboard scroll distances depend on the engine's smooth scrolling, read 700ms after each key.
- Broken words were counted from line boxes in the system font. Allo, hyphenation and other content may break differently.
- closedby, request-close and dialog animation were not tested.

## Repeat the study

The script needs Playwright at the version in package-lock.json and access to commit be03672. It starts no server and changes no tracked file. Firefox uses the same profile workaround as [the test fixture](../../tests/fixture.cjs). It prints JSON and writes screenshots only when given a new directory. MODAL_ENGINES limits the run to a comma-separated list of engines, and MODAL_PARTS to study or revision. The revision cases alone take about 4.5 minutes.

```sh
run_tmp="$(mktemp -d "${TMPDIR%/}/agent-modal.XXXXXX")"
touch "$run_tmp/.agent-task-temp"
node research/interactions/modal.cjs "$run_tmp/screens" > "$run_tmp/result.json"
```

To view a case by hand, copy the output of the dialogExample function in the script into a page that links alma.css, with the author CSS for its style in a style element. To simulate a browser without commands, delete the command and commandfor attributes.
