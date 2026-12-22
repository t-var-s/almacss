# What is the smallest accordion Alma can release?

22 December 2026 · Alma at e606a2a · [Native coverage](native-coverage.md) · [Disclosure trial](disclosure.md) · [Study script](accordion.cjs)

**Adjacent details elements already work as an accordion with no new CSS. With page scripting disabled in Chromium 160, Firefox 162 and Playwright WebKit 27.2, the markers, Enter, Space, Tab order, links and emulated taps behaved the same with and without Alma's classes. A small opt-in group fixes two things the plain markup gets wrong in Alma. Each row becomes 2.5em tall instead of one line, and Alma's focus indicator no longer covers the line below the summary. The group adds five rules with zero specificity, 350 bytes with whitespace compacted. Leave out the name attribute by default. A name shared by copies of a group closes items in the other copy. Within one group, it moved the summary just opened 336px up the window.**

## How it was compared

The script reads styleguide.html and alma.css from git at e606a2a. It changes them only in memory and serves them through Playwright routes, so later edits to either file do not change the baseline. One new chapter after Cards holds the example in the guide's usual example and preview markup. The same HTML then goes alone onto a page that links only Alma and has class="page" on its body.

The example came first. A section labelled by its heading, "Before you board", holds four details. The questions are in English, Portuguese, German with Fahrradabstellplätze and Arabic set right to left. The first answer links to a paragraph inside the closed third item. The third item has two paragraphs, one with the long word Fahrradmitnahmebestimmungen and a link. There are no headings inside summary, following the [Modern Web Guidance accordion](https://github.com/GoogleChrome/modern-web-guidance-src/blob/ec6923b5e7d765b132bf5096f0b0b2361ddaa8d2/guides/ui-components/accordion/guide.md).

Four options share that content and Alma's variables.

- **plain.** The section with no class, so the details simply follow each other.
- **stack.** class="stack" on the section, the existing layout with its 1.5rem gap.
- **group.** A placeholder class, accordion, on the section, with the candidate rules below added to alma.components. The name is not a proposal.
- **both.** class="stack accordion", to test composition on one element.

```css
:where(.accordion > details) { border-block-start: 1px solid var(--alma-border) }
:where(.accordion > details:last-of-type) { border-block-end: 1px solid var(--alma-border) }
:where(.accordion > details > summary) { padding-block: 0.5em; cursor: pointer }
:where(.accordion > details[open]) { padding-block-end: 1em }
:where(.accordion > details[open] > summary) { margin-block-end: 0.5em }
```

The rules keep the native marker and the summary's display. They add no generated content, vendor selector, transition or public property. Cases ran at 320px with a 200% root and at 1280px, in light and dark, with reduced motion and, in Chromium and Firefox, emulated forced colours. WebKit does not paint forced colours under emulation.

## What held in every option and engine

- **Markers.** Every summary computed display: list-item with disclosure-closed, and the marker sat at the inline start in both directions. In the Arabic item it pointed left from the right edge. At a 32px root the text started 33 to 34px after the summary's edge in Chromium and WebKit and 28px after it in Firefox.
- **Keyboard.** On the copied page, Tab reached the first summary and Enter opened it. In Chromium and Firefox the next Tab reached the answer's link and then the second summary. Space opened that item and the window did not scroll. Shift-Tab went back through the link and the first summary to the body. On macOS, ordinary Tab in Playwright’s WebKit skipped the link, so Space opened the third item. Option+Tab reached the link, and Option+Shift+Tab returned to the first summary.
- **Taps.** With touch emulation a tap opened the first item. A tap on its link updated the address and opened the closed third item around the target in all three engines. Without a name the first item stayed open.
- **Narrow and translated.** At 320px with a 200% root nothing scrolled sideways, in the guide or on the copied page. In the guide's narrower preview the German summary took four lines in Firefox and five in Chromium and WebKit. Fahrradabstellplätze is wider than that line, so it broke inside itself in every option.
- **Motion.** With reduced motion requested, the summary’s transition duration was 0s in all four options. The open item had the same height immediately and after 350ms.
- **The guide's own disclosure.** Its summary under Heading scale computed the same padding, cursor, border and display with the baseline and the candidate stylesheet. The candidate rules match only direct children of the opt-in class.

## Where the options differ

- **Row height.** At the default root a closed summary in plain or stack is 24px, exactly the [minimum target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html). A smaller root takes it below. The group's rows are 40px, 2.5em like a button. On the copied page at 320px with a 200% root the four rows measured 96, 240, 144 and 96px without the group and 32px more each with it. In every option the whole row is the target, because a summary fills its line.
- **Focus indicator.** Alma's indicator is 3px wide and 3px outside the element, so it reaches 6px beyond the summary. In plain it covered the top 6px of the next summary's line at 1280px and at 320px. When an item is open, it covered the top 6px of the answer's first line in plain and stack. With the group it ended 3px short of the next summary's text at 1280px and 11px short at 320px with a 200% root. The margin of 0.5em under an open summary left 2px before the answer at the default root. Without that fifth rule the indicator covered the answer's first 6px. With a root below 12px, 0.5em is less than the indicator's reach. In forced colours Chromium and Firefox drew a solid indicator in a system colour, and the group's rules still showed.
- **Height of the group.** At 1280px, with all four items closed, the group was 137px in plain, 221px in stack, 206px with the group's rules and 290px for both classes on one element. In the guide at 320px with a 200% root these were 907, 1075, 1040 and 1208px in Chromium and WebKit and 48px less in Firefox.
- **Composition with a stack.** On one element the stack's 1.5rem gap opens a space under each rule, so the rule no longer separates two rows. Placing the group inside a stack, as one of its items, avoids this. That arrangement was not measured.
- **Rules.** The 1px rules use --alma-border, 1.93:1 against the page in light and 3.59:1 in dark. They separate the rows but do not identify them. The marker and the text do that, at 15.5:1 in light and 15.2:1 in dark.

## Independent items or a shared name

Each case put two copies of the group on one 320px page with a 200% root. Each copy had its own ids, as two copies of the same example on one page would need anyway. All three engines agreed.

- **No name.** Opening the first item in one copy and the second in the other left both open. Following the first answer's link opened the third item and kept the first one open.
- **One name for both copies.** Opening an item in the second copy closed the open item in the first copy. This is the accidental closure from copying a named example twice.
- **A name per copy.** The copies stayed independent, and each copy was exclusive.
- **Focus.** After a link inside the first copy had focus, a pointer press on a summary in the second copy moved focus to that summary in every engine, even when the press closed the link's item. The next Tab continued from that summary. Focus never stayed inside a closed item.
- **A link to a closed item.** With a name, following the first answer's link opened the third item and closed the first, which held the link just used. Focus moved to the body and the target paragraph was in view.
- **Shift.** With a name and the first item open, the second summary was scrolled into view and pressed. Opening it closed the first item, and the summary moved up 336px in the window. It went from about 368 to 32px below the window's top in Chromium and WebKit, and from 184px below the top to 152px above it in Firefox. No engine changed the scroll position. The Modern Web Guidance accordion advises against exclusive accordions for this reason, among others.

[details name](https://webstatus.dev/features/details-name) is newly available and projected widely available on 3 March 2027. Without it the items work independently, as in the first case. The [HTML standard](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-details-element) groups details by name across the whole document, so a unique name is the author's responsibility.

## Recommendation and alternatives

The smallest credible accordion is the opt-in group, with no name in its example. It keeps the native element, marker and behaviour, and changes only the two measured problems. The element counts as core because [details](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/details) is widely available and the group's CSS uses nothing newer. Document the name attribute as an optional addition with a name unique to each group, and describe the shift and the cross-copy closure. Put the group inside a stack rather than on the same element.

- **The strongest alternative** is plain details in a stack with no new CSS and only documentation. It adds nothing to the stylesheet and no class to name. It already keeps a closed summary's indicator clear of the next item. The counterexample is an open item, where the indicator covers the top of the answer's first line. Its rows are also as small as the target guidance allows.
- **What would change the recommendation.** If the owner accepts the indicator over the answer, or prefers to change the focus indicator for every element, the stack alone is enough. If a real screen reader shows a problem with summaries in a labelled section, the markup changes before any CSS.
- **The smallest decision for the owner.** Whether Alma adds a class for the group, and its name. Bulma has no accordion, so the name is Alma's to choose, as the [roadmap](../../references/roadmap.md#native-interactions-and-states) notes.

## Limits of the evidence

- No screen reader was used, so the announced expanded state and the section's name were not checked. Real touch devices, Safari, a Windows contrast theme and older browsers were not tested. Playwright's WebKit is ahead of shipped Safari in some features.
- Taps and forced colours were emulated. Focus geometry was computed from the outline's width and offset. The 320px light screenshots show the indicator on the first summary and the forced colour ones show it at 1280px. The dark ones are taken after a pointer press and show none.
- Hover was not styled or measured. Hyphenation for the German word was not tried.
- Only one set of content was measured. Longer answers would make the shift with a shared name larger.

## Repeat the study

The script needs Playwright at the version in package-lock.json and access to commit e606a2a. It starts no server and changes no tracked file. The Firefox profile workaround is the one in [the test fixture](../../tests/fixture.cjs). It prints JSON, and writes screenshots of the guide’s example only when given a new directory. Filenames include engine-option-320-light, -1280-dark, with the first two items open, and -1280-forced-focus.

```sh
shots="$(mktemp -d "${TMPDIR%/}/agent-accordion.XXXXXX")"
touch "$shots/.agent-task-temp"
node research/interactions/accordion.cjs "$shots/screens" > "$shots/result.json"
```

To view an option by hand, copy the group function's output from the script into a page that links alma.css. For the group and both options, add the candidate rules in a layer named alma.components after the stylesheet.
