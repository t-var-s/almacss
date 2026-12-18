# Alma CSS review and work plan

18 December 2026 · Reviewed at c9ec0d9

Start by describing what Alma should do when content, typography or available space changes. The [specification](../specifications.md) sets the goals. The current CSS and [tests](../tests.yaml) record how the prototype behaves. The trials below ran in memory and leave the design decisions open.

## Design review before implementation

Consider three pages side by side in the discussion. An article needs comfortable lines of text. A settings form may need room for labels and controls beside a sidebar. A gallery may benefit from using all the available width. Which constraints should all three share, and which belong to the content or its author?

### Who controls the available space?

- [ ] **Page width.** What should stop a page growing? Should centring content imply a maximum width? Why should the article, form and gallery share a 60rem limit, if they should share one at all?
- [ ] **Reading width.** Which blocks need a comfortable line length? Should prose establish its own measure while a figure, table or form on the same page can extend further?
- [ ] **Collection width.** If the items remain usable, should a collection keep adding tracks as space grows? When should item count or a preferred composition take precedence?
- [ ] **Component width.** What is the first thing that becomes hard to use as space shrinks? When can the browser wrap items naturally, and when must several parts change together in response to their own available space?
- [ ] **Gutters.** Who owns the space at the edges of the viewport? How should a nested section preserve alignment without adding the same inset twice? How can one region span the full width?

The 60rem cap first appeared in the experimental [weekend itinerary](layout.html#page) in commit bd49e77. Commit 81f97aa made it a framework default and a test expectation. At a 16px root it equals 960px, the first of [Bulma’s three desktop widths](https://bulma.io/documentation/layout/container/). Bulma chose widths divisible by 12 and 16. The history gives no reason for making that first width a universal limit in Alma.

### Which defaults have a reason to exist?

- [ ] **Column stacking.** Why should two, three and seven columns all switch at max(48em, 48rem)? What must fit inside the narrowest track after gaps and padding, especially beside a half column? Consider the choice of threshold separately from how it responds to font size.
- [ ] **Grid minimum.** What content made 14rem a useful minimum? Would a photo, a card with a translated action and a field beside a button lead us to the same value independently?
- [ ] **Multiline columns.** Which layouts require four shared tracks? What alignment should survive across rows, and when should the number of tracks be free to change?
- [ ] **Spacing.** Should card padding, layout gaps and the rhythm between paragraphs all start at 1.5rem? If an author changes one, which others should follow? Consider the difference between sharing an initial value and sharing a custom property.
- [ ] **Control height.** Is 2.5em a minimum, a preferred single-line proportion or a fixed constraint? What should stay aligned when a button wraps beside a single-line input?

### How to decide

For each question, describe the desired behaviour in plain language, give an example where it helps and a counterexample where it gets in the way. Decide whether it belongs in Alma’s defaults, an optional pattern or the author’s page. Record any unresolved trade-off before choosing a number, unit or selector.

The existing material is enough for this discussion. [Every Layout’s Axioms](https://every-layout.dev/rudiments/axioms/) uses reading width to explore the scope of a design rule. [CUBE CSS on composition](https://cube.fyi/composition.html) examines what a layout should control about its children. [GOV.UK’s layout guidance](https://design-system.service.gov.uk/styles/layout/) offers a concrete example of when content warrants a wider page. Return to these sources if a specific question remains open.

The numbered sections below collect evidence and candidate experiments. Revisit each proposal in light of the design review.

## 1. Let controls grow with their content

The [control rules](../../alma.css) set a height of 2.5em and prevent button labels from wrapping. The cluster can move a button onto a new line, but the label can still be wider than that line.

In a 240px cluster, “Save changes and continue” fitted at a 16px root. At 20px the cluster needed 286–287px, at 24px it needed 339px and at 32px it needed 451–452px. A trial with automatic button height, a minimum block size of 2.5em, a maximum inline size of 100%, normal white space and overflow-wrap anywhere kept the cluster within 240px. All existing [button examples](../../styleguide.html#buttons) retained their dimensions at the default font size.

- [ ] Add narrow examples with a short action, a long translation and an unbroken label. Try both a cluster and a button group. Keep the text input single-line.
- [ ] Test the trial rules in all three engines. Let the action move to its own line before wrapping the label. Check keyboard focus, text spacing and whether very tall buttons still look acceptable.
- [ ] Check the existing 30, 40, 50 and 60px single-line heights at a 16px root and compare the ordinary controls with Bulma. Exercise larger fonts independently of viewport width.

## 2. Give prose a comfortable line length

Alma sets body text to 1rem with a line height of 1.5. Paragraphs fill their containing block. The [container](../../styleguide.html#composition) centres a layout up to 60rem wide. A standalone paragraph can be wider still. The guide limits notes to 72ch and the [layout study](layout.html) limits its section descriptions to 76ch.

Aim for about 66 characters per full line of sustained English prose, including spaces, following the [US Web Design System](https://designsystem.digital.gov/components/typography/). Short labels, narrow cards and the last line of a paragraph have different constraints. [WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html) is an AAA criterion about providing a way to limit lines to 80 characters or glyphs, or 40 for CJK. It allows other defaults.

### Measurements

At a 1440px viewport and 16px root, render the nine ordinary paragraphs of at least 250 characters from the [specification](../specifications.md) after replacing Markdown links with their labels. Exclude headings and lists. Group characters by rendered line using DOM ranges, trim outside whitespace and omit each paragraph’s last line from averages. Repeat with Allo Friendly and macOS system-ui in Chromium, Firefox and WebKit.

- At 60rem, full lines averaged 126–129 characters across the six runs. The longest reached 137.
- At 32em, the averages were 65.6 with Allo and 66.6 with system-ui. The longest line had 74 characters.
- At 52ch, averages ranged from 65.1 to 68. The longest line also had 74 characters. A [ch measures the advance of the zero glyph](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length#ch), which is wider than many letters and spaces in these fonts.
- In the actual guide, the 14 notes at 72ch averaged 87–95 characters on non-final lines. The longest line including final lines reached 100. Trying 32em with 1rem text brought those averages to 59–66 and the longest line to 72.

These are sample measurements. Wording, typeface, script and wrapping all affect the result.

- [ ] Start with max-inline-size of 32em on guide notes. Compare 52ch and 32em on a long-form example with headings, paragraphs, lists, links and inline code. Check how the text reads before and after the font loads.
- [ ] Try an opt-in prose wrapper alongside a wider grid or form. A global paragraph cap would also constrain paragraphs used to group full-width inputs in the [guide](../../styleguide.html#inputs).
- [ ] Check narrow screens, enlarged text, another language and unbroken URLs. Test that prose shrinks to fit and wide siblings retain their space. Avoid exact line-break assertions tied to a single font or platform.

## 3. Make the guide respond to its readers

With Firefox’s default font set to 32px, Alma’s ordinary button text grew to 32px. Desktop navigation and descriptions stayed at 15px and source text at 13px. At a 1030px viewport the native name input had a 704px preview. Increasing the viewport to 1031px activated the two-pane example layout, leaving a 352px preview with 130px of overflow.

- [ ] Move guide typography and shared spacing to rem. Use em for details that should follow local text. Check the sticky header, navigation, scroll offsets, copy controls, source listings and property reference together.
- [ ] Give the [plain text input](../../styleguide.html#html) a maximum inline size of 100% in the example or in a carefully scoped base rule. Keep the copied markup faithful and preserve native behaviour. Avoid a guide-only rule that changes controls inside previews.
- [ ] Let each chapter’s available inline size decide when the example and source fit side by side. Start with one track and trial two above 44rem. Preserve deliberately wide examples, move divider and corner changes with the layout and handle the introductory illustration separately. Remove the duplicated details and summary rules at 1030px.
- [ ] Repeat the trial at 320, 390, 800, 801, 1030, 1031, 1280 and 1440px with 16, 20 and 32px roots. Combining the input cap and chapter query removed the measured page and input-preview overflow in these cases. Also check actual browser font preferences, [text enlargement](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) and [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).

## 4. Check contrast inside themed components

Inserting an ordinary link in the [lavender Lisbon card](../../styleguide.html#cards) gave the card text 15.81:1 contrast in both schemes. The link and its outline had 4.83:1 in light mode and 1.31:1 in dark mode. Both use the page’s focus colour while the card keeps its pale background. The light input border measured 1.93:1 against white.

- [ ] Add a card with an inline link and a focusable control. Try light and dark surfaces in both schemes, including the colour fallbacks. Compare an underlined link inheriting the card’s text colour with a separate local link colour.
- [ ] Test focus indicators against the surrounding surface. Check 4.5:1 for ordinary text and 3:1 for the focus indicator. Assess the input boundary wherever it identifies the field, following [non-text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).
- [ ] Exercise forced colours and keyboard navigation. Extend the [colour checks](../../tests/colour.spec.cjs) beyond button labels and the [guide checks](../../tests/guide.spec.cjs) beyond the presence of a solid outline.

## 5. Retain the useful exceptions

### Absolute lengths

The [framework](../../alma.css) contains eleven pixel lengths across seven lines. Keep them for now.

- The 3px focus outline and 3px offset give a consistent visible edge and separation.
- A 1px control border and three matching subtractions in the padding preserve the intended em-based insets. Change these together.
- The input’s 1px offset and 2px blur, the button’s 1px offset and 3px blur and the card’s 1px edge stay fine as text grows. The larger card shadow already scales in em.

The guide, comparison page and layout study contained 119, 108 and 124 explicit absolute lengths respectively. Keep pixel measurements for experimental widths, reported dimensions and comparison tolerances. Review text and spacing first. The number of pixel values is an inventory, not a quality target.

### Responsive decisions

Alma has no media queries. Flexbox wraps controls, Grid fits collections and a named container query handles deliberate column arrangements. The current condition inline-size > max(48em, 48rem) accounts for both row text and root-sized controls. The [layout study findings](layout.md#choosing-units) explain that choice and how cqi measures the row from a half column. Whether 48 is the right multiplier across layouts remains open. The two colour guards are feature queries.

- [ ] Review the guide’s 800px and 540px page changes after moving example layout out of the 1030px query. Try font-relative thresholds where text determines fit. [Media query units](https://www.w3.org/TR/mediaqueries-4/#units) use initial values, so changing the author’s root rule alone cannot test a browser font preference.
- [ ] Resize the whole guide across the navigation change, as in [Powell’s sidebar example](https://www.youtube.com/watch?v=FNxoKhpEegA&t=1176s). At 800, 801 and 812px the full-width grid measured 682, 462 and 472px, going from two columns to one and back to two. Trying 52em for the navigation kept two columns either side of the change in all three engines at default size. Recheck the range with larger text and revised gutters before choosing a threshold.
- [ ] Review the [comparison page](../../comparison.html) at 860px and 540px and its frame readouts at 520px, 356px and 220px. Preserve exact 390px and 900px test viewports. Review the [study](layout.html) toolbar and page at 820px and 480px.
- [ ] Keep viewport queries for page-wide composition when needed. Use media queries for environmental preferences when there is a behaviour to adapt. The core already follows colour schemes through color-scheme and light-dark() and has no motion to suppress.

## 6. Explore before adding more API

- [ ] Compare the free [Switcher](https://every-layout.dev/layouts/switcher/) and [Sidebar](https://every-layout.dev/layouts/sidebar/) patterns with the existing study. Try a two-panel layout, a narrow nested form and a dense row. Record when wrapping alone suffices and when several descendants need to change together. Keep the known case where eleven neighbours beside a half get about 4.4px each visible in the study.
- [ ] Use [Repeat, Auto, MinMax](https://web.dev/articles/one-line-layouts) as a reference for the existing grid. Prioritise examples that compare intrinsic sizing with a container query on the same content, including the effect of containment on a flex item’s intrinsic size.
- [ ] Try logical sizes on controls and cards with actual vertical writing and right-to-left examples. Keep rem for the shared type and spacing scales, em for local proportions and lh for gaps tied to a line. Revisit rlh only if the root line height becomes intentional.
- [ ] Test cap for icons, ch for numeric fields and dynamic or small viewport units when a full-height component exists. Evaluate text trimming and content-sized fields as enhancements against the release support policy. Check fluid headings at enlarged text sizes before changing the current rem scale.

### Should a gallery balance its rows?

[Kevin Powell’s gallery](https://www.youtube.com/watch?v=UYgFF47blb0&t=212s) uses the number of direct children to choose a composition. For Alma, try using the count to set a maximum number of columns while auto-fit decides how many fit. Keep the general grid and half-column sizing unchanged during the study.

- [ ] Compare four photos with four ordinary cards in the [layout study](layout.html#collection). In a three-engine trial with the default minimum and gap, the gallery kept one column through 471px and fitted two at 472px. At 900px it gave two rows of two 438px cards where the grid gave three plus one. At 968px the grid fitted all four across. Decide whether to lift the two-column limit when a single row fits.
- [ ] Repeat inside the 60rem container. [Start with the minimum card width](https://www.youtube.com/watch?v=FNxoKhpEegA&t=1204s) and include gaps. Four 14rem tracks plus three 1.5rem gaps need 60.5rem. Compare two pairs with a local 1rem gap that allows four across. Check the effect on nested layouts before changing any defaults.
- [ ] Try one through seven items, including six in two rows of three. Hide and restore the first and last cards, include a non-card child and nest another grid. Check which children should count and whether the inner grid keeps its own minimum. Repeat with custom minima, relative gaps and larger text before considering an opt-in gallery rule.

## Finishing each change

Start with the complete [styleguide](../../styleguide.html). Add the smallest example that exposes the issue, then exercise the proposed change in Chromium, Firefox and WebKit. Run npm test and npm run compatibility for stylesheet changes, plus npm run compare for geometry changes. The review baseline was 117 passing tests and two existing compatibility warnings concerning @property and the inner relative-colour guard.

Move adopted decisions into [implementation notes](../implementations.md) and verifiable expectations into [tests.yaml](../tests.yaml). Keep experiments and unresolved choices here.
