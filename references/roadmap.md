# Alma roadmap

The [December CSS review](../research/review/css-review.md) is complete. The specification owner decides the scope of the first release. When a change lands, record the decision in the [implementation notes](implementations.md), update the [expectations](tests.yaml) and remove the item here.

- [Framework decisions](#open-decisions) cover interactions, defaults and what the guide's own chrome should take from Alma.
- [Guide follow-ups](#owed-to-the-guide) are for a separate thread.
- [Optional experiments](#open-experiments) collect questions worth testing when a use case arises.
- [Verification](#still-to-verify) and [release preparation](#release-preparation) cover the gaps between the prototype and a release.

## First release priorities

The first release is ready when an agent holding only the shipped files and the skill can build an internal tool in a separate project, without page CSS for anything common. On 29 December 2026 the owner brought form controls into the first release and chose a menu component for navigation. No project is waiting for it, so each part can take the study it needs.

Two trial screens in plain Alma guide the list: an orders screen with a navigation, filters, a table and an edit form, and a desktop dashboard of many teams with a filter, rows with a status and a table of fields. Neither is a brief. A need becomes part of Alma when two unrelated uses share it, such as the guide and one screen. Otherwise it stays in the author's stylesheet.

1. **[Secondary text and opposite ends](#before-the-handover).** The guide and the dashboard both need a quieter text colour. The guide and both screens need two groups at opposite ends of a row. A simple dashboard lacks these first.
2. **[The menu](#before-the-handover)**, with icons in buttons. The guide's sidebar uses it first.
3. **[Form controls](#form-controls).** Start with a select and the label, help and error of a field, then the rest.
4. **[Settle what the guide's chrome shows](#what-the-guides-chrome-teaches).** Rebuild the parts an ordinary site would also need and record why the rest stays guide-only.
5. **[Skill installation](#release-preparation).** Tell an author where to put the skill, and teach it each new control as it lands.
6. **[The handover run](#release-preparation).** Build two different screens in disposable projects from an unversioned candidate. Return what fails to this list.
7. **[Tag and publish](#release-preparation)** once the run needs no framework fix.

Spacing steps, a tinted link on a coloured card, the grid's minimum, the open experiments and continuous integration do not block the handover.

## Open decisions

### Element coverage

The [implementation notes](implementations.md#element-coverage) account for all 13 entries in the [Bulma inventory](../research/review/element-inventory.md). Recheck [element-coverage](tests.yaml) when the upstream reference changes.

### Form controls

In scope for the first release. Each control needs an example in the guide, then its expectations, its checks and a line in the skill.

- [ ] **Select.** With the input class a select loses its arrow in all three engines and looks like a text field. Without the class it keeps the arrow and the browser's own size. Decide whether input covers a select or Bulma's select wrapper returns.
- [ ] **Textarea, date and file fields.** The input class works on a textarea, but the guide shows only a plain one. Beside a 40px text field, a date field measured 42px in Chromium, 44px in WebKit and 40px in Firefox. A file field measured 41, 40 and 42px and keeps the browser's own button.
- [ ] **Label, help and error.** Nothing shows how a label, a field, its help and its error sit together. A field with aria-invalid looks the same as a valid one. Tie the look to that attribute rather than a class, and keep a cue in words and in forced colours.
- [ ] **Fields in a table.** At 390px three fields in one row shrank to between 29 and 48px in all three engines and hid their values, although the region could scroll. A field's width of 100% asks the cell for nothing. At 900px they fitted. Decide on a minimum for a field inside a table-container.
- [ ] **Checkboxes, radios and fieldsets.** They keep the browser's size and colour, 12 to 14px at a 16px root. Decide on an accent-color default together with the [colour and range inputs](#before-the-handover), and show a group with its legend.

### Native interactions and states

- [ ] **Verify native interactions.** Check [the first release’s interactions](implementations.md#interactions-without-javascript) against [interactions-without-script](tests.yaml) with scripting disabled.
  - **Popover.** Check [the popover card](../styleguide.html#popover-card) with a screen reader and try outside taps on iOS.
  - **Modal.** Check [the marked recipe](../styleguide.html#modal-command) with a screen reader, classic scrollbars and mobile touch scrolling.
  - **Focus after a dismissal.** A dialog shown by its open attribute has no earlier focus to return to. After the guide's dialog closed, focus settled on the body in all three engines, after about 20ms on the hidden button in WebKit, and the next Tab continued from the dialog's place. The command dialog returns keyboard focus to its opener. Check what a screen reader announces in both cases.

### Layout and colour defaults

- [ ] **A public spacing scale.** The three roles of spacing have independent defaults and one shared token, --alma-space. Whether Alma publishes steps of a scale is undecided. The [spacing study](../research/layout/spacing.md#recommendation-and-alternatives) has the alternatives.
- [ ] **When several parts of a component change together.** Decide whether to prefer natural wrapping and reserve local size queries for coordinated changes. Exact transitions belong to the example until a need recurs. The [card study](../research/layout/card.md) is the starting point.
- [ ] **A tinted link on a coloured card.** A link there takes the card's text colour, so only its underline sets it apart. A link that keeps some of the page's link colour was not tried.
- [ ] **Headings in a dense interface.** The first two levels measure 48 and 40px at a 16px root, which dominated both trial screens. An author can restyle them or lower the root. At a 13px root the dashboard fitted in all three engines, but a tag and a small button fell to 9.75px text. Decide whether to publish sizes for headings or show a recipe.
- [ ] **The grid's minimum.** 14rem is a provisional starting point, kept because nothing measured argued for another value. The row's 12rem and the page's 72rem were chosen against it.

### What the guide's chrome teaches

The guide's first style element holds about 240 lines for its bar, navigation, intro, example frames, reference and controls, outside Alma's layers. The [guide notes](implementations.md#the-guides-own-chrome) describe them. Sort every rule there into one of three places, so the guide also teaches where each kind of styling belongs:

- **Framework.** The rule becomes an Alma class or default, and the guide uses it as an author would.
- **Recipe.** The rule is author CSS shown in a chapter, and the guide applies it through a data-recipe style element like the examples.
- **Guide-only.** Documentation tooling that stays in the first style element with a one-line reason.

The examples and the chrome have different jobs. The examples show the whole framework, and every class in alma.css already appears in at least one. The chrome shows Alma at work on a real page, yet today it uses only the page region, a full child, a stack and prose. Use a class there when an ordinary site would need the same part. Do not add a card, a table or an accordion to the chrome just to display it.

The first style element should shrink to what no site would need. A short note on how the guide is built, perhaps in the Reference part, lists each part of the chrome and where it went.

#### Before the handover

These cover parts an internal tool also needs.

- [ ] **A colour for secondary text.** The guide mutes its notes, labels and descriptions, a dashboard mutes details, counts and ages, and Bulma has a weak text colour. Alma has none. Decide on a public property and whether anything uses it by default. It needs 4.5:1 on the page and the surface in both schemes, and an answer for a coloured card.
- [ ] **Two groups at opposite ends.** A cluster packs its items at the start. The guide's bar, a page title beside its main action and a dashboard row with its status all want the last group at the end. Compare a cluster modifier with a recipe, including what happens when the row wraps.
- [ ] **A menu with a current page.** The owner chose a component under Bulma's name menu. The guide's sidebar is one already: group labels and links marked with aria-current. Design it together with [the current chapter in forced colours](#guide-layout-and-navigation), which already proposes the [state line](implementations.md#pressed-and-current). The strip it becomes in a narrow window stays the guide's layout.
- [ ] **Icons in buttons.** The [element inventory](../research/review/element-inventory.md#omit-or-defer-with-a-recorded-reason) deferred icon until a component needs one. The guide now needs icons in the scheme switch, the copy button, the navigation and the View CSS link. Decide whether Alma sizes an SVG inside a button without a class or leaves icon sizing to the author. Either way the guide's unlayered .icon rule goes, since it would override an Alma .icon inside examples.
- [ ] **Native colour and range inputs.** Alma styles text fields only. Try an accent-color default tied to Alma's colours, with no class, against the guide's sliders and colour picker. The label, control and output in a row can be a cluster.
- [ ] **What stays guide-only.** Record the reason for each rule left behind: the source listing and copying, which need the script; the scroll padding and focus room, which exist for this page's sticky parts; and the intro's arrangement and the small uppercase labels, which are this page's design rather than a pattern to publish.
- [ ] **A sidebar layout.** The guide's shell is the use case the [Switcher and Sidebar experiment](#open-experiments) was waiting for. The navigation and the layout change together at 51em, which [several parts changing together](#layout-and-colour-defaults) suggests leaving to a recipe rather than a class.

#### After the handover

- [ ] **Description lists.** The [ordinary elements study](../research/typography/ordinary.md#still-uncertain) did not measure them. Decide how a dl renders in prose. The property reference's two columns, with each name above its description when narrow, can then be a recipe on top.
- [ ] **The guide's palette as overrides.** The guide's paper, ink and line largely repeat --alma-page, --alma-text and --alma-border. Decide whether wash and tint are needed beyond the guide. If the guide overrides Alma's colours instead of keeping its own, each preview must reset them as it already resets the page inset and limit.
- [ ] **A sticky bar.** The bar is a full child of the page region with the brand and actions at opposite ends. Rebuild it as a band holding a cluster and keep the sticky position in a recipe beside the [dark masthead](../styleguide.html#page-dark-band). It depends on [two groups at opposite ends](#before-the-handover).
- [ ] **The example frame.** Try a card as the frame around each preview and its source. The source listing, its label and its copy button stay guide-only because they need the guide's script.

## Owed to the guide

Resume this list in a separate guide thread. Start from the current main branch and read [the guide notes](implementations.md#the-guides-own-chrome) and [chrome checks](../tests/chrome.spec.cjs). Reproduce on the complete guide before changing it. Keep the existing checks for keyboard access, translated controls and reading position. Move an issue back into release work if it affects a copied example, blocks access to a feature or exposes a framework defect.

### Guide layout and navigation

- [ ] **Keyboard focus without scripting.** The [field checks](implementations.md#the-guides-own-chrome) cover empty fields and editing. Returning to a filled textarea can still clip the box around the visible caret. Check both directions around the navigation change. Firefox can leave buttons, the disclosure summary and the Editions region partly hidden even when they fit. In WebKit, Tab cut four buttons by up to 16px at 816 by 390px with doubled text. Increasing bottom scroll padding to min(6em, 30vh) took clipped stops in reverse from one to 18 there. A region taller than the available space needs its start in view.
- [ ] **The intro's title beside the chapter headings.** With a 200% root and the sidebar, at 817px, the title fits on one line beside the illustration at 45.6px, below the 60px chapter headings. Also replace the intro heading with “Guia de estilos” or “Gestaltungsrichtlinien” at 320px and check the text against the illustration, even when the page itself does not overflow. Compare a separate row for the illustration with keeping the English title on one line.
- [ ] **A current chapter that survives forced colours.** The navigation's current link differs only by weight there. Try a cue based on the [state line](implementations.md#pressed-and-current) without styling the chapter links as buttons. Verify the current link remains distinct from keyboard focus in forced colours.

### Rebuilding the chrome

Rebuild each part once [what the chrome teaches](#what-the-guides-chrome-teaches) decides its place. Keep the reading position, keyboard order and translated controls the chrome checks cover.

- [ ] **The scheme switch as a button group.** Rebuild it with buttons, button, button-mark and aria-pressed, with the pill shape as a local --alma-radius override. It shows the skill's custom properties first on the guide itself. Start here, alongside the icon decision.
- [ ] **The rest of the chrome.** Move the bar, navigation, shell, frames, reference and controls to the classes and recipes chosen for them, and add the note on how the guide is built.

## Open experiments

Candidate experiments from the review that nothing has needed yet. None is a commitment.

- [ ] **Switcher and Sidebar.** Compare the free [Switcher](https://every-layout.dev/layouts/switcher/) and [Sidebar](https://every-layout.dev/layouts/sidebar/) patterns with the row of columns. Try a two-panel layout, a narrow nested form and a dense row. The guide's shell is now a [use case](#what-the-guides-chrome-teaches). Record when wrapping alone is enough and when several descendants need to change together.
- [ ] **Intrinsic sizing against a container query.** Use [Repeat, Auto, MinMax](https://web.dev/articles/one-line-layouts) as a reference for the grid. Compare intrinsic sizing with a container query on the same content, including what containment does to a flex item's intrinsic size.
- [ ] **Other units.** Test cap for icons, ch for numeric fields and dynamic or small viewport units when a full-height component exists. Weigh text trimming and content-sized fields as enhancements against the support policy. Check fluid headings at enlarged text sizes before changing the rem scale. Revisit rlh only if the root line height becomes intentional.
- [ ] **Should a gallery balance its rows?** [Kevin Powell's gallery](https://www.youtube.com/watch?v=UYgFF47blb0&t=212s) uses the number of direct children to choose a composition. Try using the count to set a maximum number of columns while auto-fit decides how many fit. The [fill study](../research/layout/fill.md) is the starting point.
  - Compare four photos with four ordinary cards. In a three-engine trial with the default minimum and gap, the gallery kept one column through 471px and fitted two at 472px. At 900px it gave two rows of two 438px cards where the grid gave three plus one. At 968px the grid fitted all four across. Decide whether to lift the two-column limit when a single row fits.
  - Four 14rem tracks plus three 1.5rem gaps need 60.5rem. Compare two pairs with a local 1rem gap that allows four across.
  - Try one through seven items, including six in two rows of three. Hide and restore the first and last cards, include a child that is not a card and nest another grid. Check which children should count. Repeat with custom minimums, relative gaps and larger text before considering an opt-in rule.
  - sibling-count() could do the counting. It counts hidden items and miscounted in Firefox 162, and under the [support policy](implementations.md#browser-support) it can only enhance a layout that already works.
- [ ] **A fallback matched to Allo.** When Allo arrives, a 24px line set in San Francisco on macOS grows by 0.9%. Try size-adjust and metric overrides on a local fallback face in the optional stylesheet, measure the swap on other systems' fallbacks and weigh the gain against a longer stylesheet. The [font delivery notes](implementations.md#allo-font-delivery) have the measurement.

## Still to verify

These limit what a public release can claim. They do not block an internal handover to people on current browsers. What the review's evidence does not cover. The [notes](implementations.md#accessibility-review) keep the full list.

- A screen reader, a Windows contrast theme, text-only zoom and Safari's text settings.
- Print outside Chromium's PDF output, and page regions across sheet breaks. The [masthead recipe](implementations.md#a-band-with-its-own-scheme) was checked on one sheet in Chromium.
- Content from a CMS on a page region's lines.
- Verify the [estimated minimums](../research/browser-support/release-floors-delta.md) on the oldest browsers in each set, including iOS Safari. Check popover dismissal with explicit controls, command dialogs and both colour paths. Repeat the estimate if the candidate changes any dependencies.

## Release preparation

- [ ] **Release links.** The [two ZIPs](implementations.md#release-files) can be [built and verified locally](development.md#preparing-release-candidates). Add the [repository](https://github.com/t-var-s/almacss) and asset links to the README, the skill and the archives’ source records as the release steps describe. Repeat the offline extraction check on the tagged candidate. Upgrades remain manual.
- [ ] **Skill installation.** Claude Code and Codex both [found the skill](implementations.md#skill-discovery) once it was in their project folders, but neither the README nor the skill says where to put it. Name .claude/skills/alma for Claude Code and .agents/skills/alma for Codex. A strict content security policy, such as style-src with only self, blocks the style attributes that Alma's examples use to set custom properties. A class in the author's stylesheet and setProperty from a script still work, so say that too. The skill also says Alma has no published location, which the release steps replace.
- [ ] **The handover run.** [Build a candidate](development.md#preparing-release-candidates) from a commit, which needs no tag or publication. In two disposable projects, ask an agent for a dashboard with a filter and rows that need attention, and for a longer form with errors and a confirmation. Record every rule of page CSS it writes and every change it proposes to Alma. Pass when the page CSS covers only what belongs to that site.
- [ ] **Release checks.** Review the complete guide, compare against Bulma, recheck the [compatibility warnings](implementations.md#browser-support) against the release targets and measure the minified core against the provisional 50 KB budget before compression. With popover cards the compact stylesheet measured 13,201 bytes including both licence notices.
- [ ] **Automated checks.** Choose a provider for continuous integration once the checks are useful on every change. The [repository notes](implementations.md#repository-and-contributions) record the other [maintenance goals](../research/review/exploration.md#maintenance-goals): one maintainer, issues only and private security reports.
