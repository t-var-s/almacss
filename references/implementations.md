# Alma implementation notes

## Overriding

All of Alma lives in cascade layers, declared once at the top of the stylesheet in this order:

```css
@layer alma.reset, alma.tokens, alma.base, alma.components, alma.utilities;
```

- Author CSS outside any layer beats every Alma rule, whatever its specificity and wherever it is linked. This is what lets a single class in the author’s stylesheet override a component.
- Component, component part and modifier selectors are wrapped in :where(), so they have zero specificity. Specificity only decides between selectors in the same layer. Authors who layer their CSS should give their own layer higher priority than Alma.
- Alma uses no !important. The one allowed exception keeps ordinarily hidden elements hidden, because component display values would otherwise override the browser’s default. Important declarations in a layer beat unlayered ones, so authors reveal such an element by removing the attribute rather than overriding the rule. The rule leaves hidden="until-found" to the browser.

Colours and other tokens are changed through public custom properties instead, as described under custom property names.

## Spacing and composition

The [composition example](../styleguide.html#composition) combines three independent layout classes. They can share an element with an existing component. The cards in the example are themselves columns.

- A container uses the available inline size up to 60rem and centres itself with automatic inline margins. It adds no padding. Put page gutters on its parent or supply padding on the container.
- A stack uses one Grid track sized with minmax(0, 1fr). It places items in document order and keeps them at the start if extra height is available.
- A cluster uses [wrapping Flexbox](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/flex-wrap) with centred cross-axis alignment. A direct input with the input class starts at 14rem and grows or shrinks to fit. A button uses its natural width. When the pair cannot fit together, the input fills its line and the action moves to the next.

Set --alma-gap to a single nonnegative length on a layout or an enclosing section. It inherits into nested layouts. Override it locally or set it to initial to restore that layout’s default. Stacks, clusters, columns and grids fall back to --alma-space (1.5rem). Button groups retain their 0.75rem default. Only --alma-space controls card padding and ordinary block spacing.

[Margins can add to a Grid or Flexbox gap](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/gap). Stacks, clusters, columns, grids and button groups clear block margins on their direct children. A heading inside a card keeps its usual margin unless that card is itself a layout. Author margins still win through the cascade. The [composition checks](../tests/composition.spec.cjs) measure visible edges, including zero gaps, rather than relying on computed gap alone.

## Column tracks

Each [columns row](../styleguide.html#columns) is a named inline-size container. Its direct children span the full grid by default, stacking in document order. Grid places them side by side only when the row’s content width exceeds max(48em, 48rem). The query uses the larger of the row and root font sizes. With both at 16px, the row stacks through 768px. Increasing either to 20px raises the threshold to 960px. A nested row makes its own decision. Page gutters, sidebars and card padding all reduce the space available to the row. Inline-size containment removes the intrinsic width supplied by the children. A default inline size of 100% gives the row a starting width inside a flex parent, where it can shrink alongside a sibling.

- Plain columns use implicit tracks sized with minmax(auto, 1fr). Each column starts with a zero inline minimum so long text can wrap and equal tracks can fill the row. This works for five or seven columns as easily as three.
- Give one column is-half anywhere in the row. Its minimum and preferred inline size are (100cqi − gap) / 2. The minimum reserves that space before Grid divides the remainder equally among visible neighbours. The preferred size keeps a lone half from stretching. Hiding or removing neighbours needs no sibling count.
- Two visible halves use a two-track grid so further items wrap in document order. The :has() selector only detects this case. It does not calculate widths.
- With is-multiline, four shared tracks take precedence. An is-half item spans two tracks, and an incomplete row leaves its unused tracks empty. This preserves alignment across rows with different content.

Use --alma-gap on the row to set a gap such as 1rem or 1lh independently of padding. Grid and the half calculation share the private --_alma-column-gap property. Its [@property registration](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@property) uses an inherited length so the row resolves the gap once. A child with a different font size or line height inherits that computed length. Both public properties remain untyped so each layout resolves relative lengths in its own context. Changing column-gap alone bypasses the half calculation. See the [unit experiments](plans/layout.md#choosing-units).

## Auto-fitting grid

Use the [grid class](../styleguide.html#grid) for a collection whose column count depends on the space each item needs. Put items directly inside the grid. Use columns for a deliberate split such as a half beside two equal neighbours.

The preferred minimum is 14rem so it scales with the root text size. Set --alma-column-min to a positive length on a grid or an ancestor to suit the content. The [minmax()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/minmax) minimum is capped at 100% so even a narrow sidebar gets one full-width track. A maximum of 1fr distributes spare space evenly.

With a 16px root and the default 1.5rem gap, two 224px tracks fit at 472px, three at 720px and four at 968px. These widths follow from the minimum and gap. The grid needs no breakpoint. In [repeat()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/repeat), auto-fit collapses tracks that are empty across the entire grid. Two cards can therefore fill a wide row. With five cards in three columns, the last two stay aligned with the first two above them. The [grid checks](../tests/grid.spec.cjs) exercise both cases, live resizing and nested content.

## Choosing CSS units

Choose a unit by deciding what should cause the measurement to change. Alma currently uses rem for the shared type and spacing scales, em for control proportions and heading margins, fr for distributing free space and cqi for measuring the row from a child. Keep fine borders, shadows and focus outlines independent of text size.

When revisiting a component, check [MDN’s guide to numeric data types](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Values_and_units/Numeric_data_types) and the [length reference](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length) for alternatives. For example, try lh for spacing tied to a line of text, cap for an icon aligned with capitals and ch for a field sized around digits. Check the effect of changing the root font, local font, line height and available space independently. For font metrics, compare Allo with the fallback font.

## Browser support

Review the relevant MDN feature pages when starting a new exploration and before a release. Check the specific syntax and compatibility data, then verify the behaviour in the styleguide. Record findings that affect a decision alongside the example or implementation notes.

The specification limits the core to features that are Baseline widely available when a version is released. Derive the minimum Chromium, Firefox and Safari versions from that rule at each release and record them alongside the browser tests, rather than fixing them in advance. Any feature outside the rule needs a fallback that keeps the page usable and readable.

Run npm run compatibility after changing alma.css and before a release. The [Stylelint configuration](../stylelint.config.mjs) uses [stylelint-plugin-use-baseline](https://github.com/ryo-manba/stylelint-plugin-use-baseline) at the widely available level. The command checks only the distributed stylesheet. The rule reports warnings so an intentional enhancement can stay while its fallback is reviewed.

For each warning, check the exact syntax on MDN. For an enhancement, test the fallback with the feature disabled and document it here. Review any guard flagged as redundant against the release browser targets before removing it. A clean report covers only the syntax recognised by the pinned plugin. Recheck the plugin’s data when preparing a release.

The first audit with stylelint-plugin-use-baseline 1.5.0 on 17 December 2026 produced two warnings. Keep both visible for release review.

- The plugin flags @property. Treat the typed column gap as an enhancement. The [column checks](../tests/layout.spec.cjs) remove the registration and verify that the default 1.5rem gap still gives the correct split and that narrow rows stack. Custom em and lh gaps can resolve differently on a child with its own typography in those browsers.
- The plugin calls the inner button colour guard unnecessary. In an isolated check it gave that verdict for both ordinary color() and [relative color()](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Colors/Using_relative_colors). Keep the guard until the release targets support the complete expression with relative channels and round(). The [colour checks](../tests/colour.spec.cjs) exercise the black and white fallback with this guard removed from the test stylesheet.

States use color-mix() and light-dark(). Separate @supports checks guard contrast-color() and relative colours with round(). Running current browser builds exercises all three CSS paths but does not establish a minimum supported browser version.

## Custom property names

The [styleguide reference](../styleguide.html#properties) lists the public --alma- properties. Internal properties start with --_. Each component resets --_variant to its surface colour, then a modifier such as is-primary supplies a variant. A local or inherited --alma-color wins over the variant. Setting --alma-color directly in modifiers would mask the value inherited from a section.

The optional --alma-color-text takes precedence over automatic text selection. Both local properties are deliberately unset by default. Keep the token list in the guide in sync with the stylesheet.

## Text colour on custom backgrounds

The button palette covers Primary, Info, Success, Warning and Danger. Primary uses azure blue, oklch(68% 0.17 248), and renders as #259DFB with #011021 text at rest in sRGB. Info uses a lighter cyan. Ordinary hyperlinks use --alma-focus independently of the button palette.

A button or input mixes its local colour with 6% black on hover and 12% while active in the light scheme. The dark scheme mixes toward white instead. The mix uses OKLab. This direction avoids making already dark surfaces disappear against a dark page. A global rule requiring every interaction to darken would reject the intended dark scheme.

- Button labels take a tint from their actual background in each state. Where contrast allows, the tint is 25% of the background mixed with 75% black in OKLab. This is equivalent to multiplying each linear sRGB channel by 0.25 cubed, or 1/64.
- To keep custom colours readable, the relative colour expression uses the background’s relative luminance Y. Below 0.179 the label is white. From 0.179 through 0.182 it is black. Above 0.182 the multiplier rises from zero to 1/64 at Y = 0.1898125. Applying the full tint immediately at the black-to-white crossover would drop below 4.5:1.
- Where relative colour calculations are unavailable, contrast-color() chooses black or white. Inputs and cards use that choice directly.
- Without contrast-color(), the fallback mixes 20% white into the background in linear sRGB. The resulting luminance is at least 0.20, enough for the full button tint and plain black input and card text. This lightens surfaces even in dark mode. These calculations assume opaque sRGB colours. Translucent backgrounds, compositing over images and wide-gamut inputs remain outside the evidence.
- Authors overriding the text colour own the contrast of that pairing. The first example with forced white text on purple fell to 3.54:1 in the fallback. The guide now uses dark purple on lavender, which passes both paths.

The [contrast checks](../tests/colour.spec.cjs) cover the palette and 232 custom samples per state and scheme. They include the failed clamp() example, five greys around the black-to-white decision and a red close to the full tint threshold. For the sweep, a test-only copy of the CSS substitutes classes for the two pointer pseudo-classes. Browser canvas pixels provide sRGB channels for the ratio calculation. Separate pointer tests use the linked stylesheet unchanged. This is a sample, not proof for every colour.

## Allo font delivery

The core stylesheet names Allo at the head of the sans-serif stack and loads no font files. A separate optional stylesheet contains the @font-face rules and ships with Allo’s WOFF2 files, copyright notices and SIL Open Font License.

- Choose between the full variable font, the smaller Friendly build with roundness fixed at 50, and a subset. Measure each download separately from the CSS size budget.
- Map Allo’s drawn obliques to font-style: italic so browsers do not synthesise a slant, and check this in all three engines.
- Set font-display so text stays readable while the font loads, and tune the fallback stack so the swap shifts the layout as little as possible.

## Cross-browser normalisation

The reset includes the box model, body margin and selected form rules from [modern-normalize](https://github.com/sindresorhus/modern-normalize), with its MIT notice and an [upstream record](../UPSTREAMS.yaml). Alma supplies the font stack and line height.

All three engines gave the unclassed text input a 16px font and 24px line height on the test machine. Native padding was 1px by 2px in Chromium and Firefox and 4px by 8px in WebKit. Their borders also differed. Test the properties Alma sets on plain elements. Reserve strict control geometry for the input and button classes. Revisit individual normalisation rules when the guide covers more native controls.

## Styleguide tooling

[styleguide.html](../styleguide.html) and [alma.css](../alma.css) form the portable prototype. Open the HTML directly or copy both files together. There are no other required assets. The examples are ordinary HTML inside preview containers. The guide’s inline script displays their markup, handles copying, tracks navigation and changes the scheme, example colour, layout gap or column minimum. The width slider resizes only the grid preview frame so its pixel measurement stays out of the copied HTML. The stylesheet and examples render with scripting disabled.

A browser test holds the preview content widths fixed, disables the guide’s inline styles and checks that typography, colours, box model and display stay the same inside each example. A layout needed by an example belongs in the copied markup. For example, the buttons class supplies Flexbox wrapping and gaps.

### Iterating in the browser

Start a framework change by writing the example HTML in styleguide.html. Open the complete guide in Playwright and inspect it with the current alma.css. Any of Chromium, Firefox or WebKit can be the working browser. Keep that page open while refining the CSS. Playwright is a development tool and adds no dependency to the shipped files.

Keep the full source text in the Playwright process, starting from the file on disk. Pass each revision to the same page. This example replaces only the Alma link on the first call and reuses its position on subsequent calls.

```js
async function previewCSS(page, source) {
  await page.evaluate(css => {
    let style = document.querySelector('style[data-alma-preview]')
    if (!style) {
      const link = document.querySelector('link[rel="stylesheet"][href="alma.css"]')
      if (!link) throw new Error('Cannot locate the Alma stylesheet')
      style = document.createElement('style')
      style.dataset.almaPreview = ''
      link.replaceWith(style)
    }
    style.textContent = css
  }, source)
}
```

Editing the original source preserves comments, layer declarations and rule order. An extra unlayered rule could win in the preview and lose once placed in Alma’s component layer. Inspect the rendered examples, computed styles and dimensions as needed. Exercise relevant interaction states, both schemes and affected layouts. The current guide and stylesheet share a directory, so relative URLs resolve from the same location.

Save the exact source string that produced the chosen result. Reload the guide from disk with no injection, restore the same viewport, scheme and interaction state, and compare with the preview. Then check the saved files in the other two engines. In this repository, npm test exercises all three. Rerun the affected checks after any fixes. The author reviews the complete saved guide before a consumer project uses the change on the page that prompted it.

## Visual comparison

[The comparison page](../comparison.html) is for Alma developers. Run npm run compare to rebuild its snapshot from the current stylesheet and styleguide. The [setup](../tests/comparison-setup.cjs) verifies and caches Bulma 1.0.4, Allo Friendly and their licences in dist. A clean checkout needs the first run. The portable styleguide has no dependency on this page or its data.

Two isolated frames render the same examples with the same font. The examples omit the local card and column overrides to show each framework’s defaults. The width control can render 390px or 900px viewports, scaled down to fit. The button state control replays each framework’s hover and active selectors in place. Button transitions are disabled so that the displayed sRGB values and ratios refer to the final state. The geometry test still uses the original stylesheets.

Tinted darks displays Alma’s source colours. Black or white previews the former label treatment, and the primary checkbox temporarily substitutes Bulma’s turquoise. These controls affect only the comparison page.

## Agent skill

The [specification](specifications.md#building-your-own-alma-with-an-agent) calls for an agent skill in the open Agent Skills format. It lives at skill/alma/SKILL.md.

- The skill contains only instructions. It explains how to get the stylesheet and styleguide of a pinned Alma version and copy them into the author’s project. Alma’s source stays at the repository root as the one editable copy, and nothing is copied into the skill at release time.
- The project records the Alma version it was copied from in alma/VERSION. To bring in a later release, the agent can fetch both that version and the new one, apply the differences to the author’s Alma and show the result in the styleguide for review. Whether Alma promises this kind of update is still open.
- The download location depends on where Alma is published, which is still open. Until then, the skill leaves that step as a placeholder and asks the author for the files.
- In this repository, the skill stays outside .agents/skills, so agents developing Alma never load it as their own instructions. The README tells them that skill/ is source shipped to Alma’s users.
- SKILL.md starts with a role check. If the working directory is the Alma repository itself, the agent stops following the skill and works from the README instead.
- Test the skill by installing it in a separate project outside this repository, where none of Alma’s development context applies.

## Local testing and continuous integration

Playwright Test runs the [browser suite](../tests) against the file on disk. The first run used Chromium 160.0.8195.19, Firefox 162.0 and WebKit 27.2 on macOS. The [lockfile](../package-lock.json) pins the Playwright build available with those browsers. Use the same version locally or through the managed CLI. The framework has no runtime dependency on the runner.

- Run npm test on each change. Keep checks for overrides, colour scope, text contrast in all three paths, keyboard operation, control sizing, column widths and alignment, source portability and guide isolation. Check that equal columns fill the row. Equality alone would pass a row of five tiny tracks with most of the container empty.
- Run npm run compare for release work and geometry changes. The [comparison test](../tests/geometry.spec.cjs) uses the same pinned Bulma 1.0.4 and Allo Friendly as the visual comparison. It reuses the guide’s button, input and two rows of cards. Compare visible card edges, spacing and control dimensions within 1px. Bulma uses padded column wrappers and negative margins where Alma uses Grid gaps. Requiring identical wrapper padding would reject the same visible result. All three engines passed this comparison.
- Review the full guide for visual quality. Check minimum browser versions, stylesheet size and optional font delivery before release. Validate the agent skill separately in a consumer project. These are separate from routine component checks.

Continuous integration can run these same scripts when a provider is chosen.

## Firefox startup on macOS

On 17 December 2026, Playwright CLI 0.1.26 launched Chromium and WebKit on macOS 27.2.1, but its managed Firefox 162 build exited with “Could not find profile folder.” Supplying an explicit Firefox profile directory still failed. Pointing CFFIXED_USER_HOME at a fresh temporary directory for the Firefox CLI invocation allowed Firefox to launch and run a CSS Grid check. See [Playwright issue 42768](https://github.com/microsoft/playwright/issues/42768) for a related macOS report.

The pinned build reproduced the failure. The [fixture](../tests/fixture.cjs) applies this workaround only to Firefox on macOS.

1. Create a fresh temporary directory for the test run.
2. Pass its path as CFFIXED_USER_HOME in the Firefox launch environment, preserving other inherited variables. Leave the parent process, global CLI configuration and other browsers unchanged.
3. Validate the directory and move it to Trash after Firefox exits, including when tests fail. macOS protects some subdirectories against direct removal.

Recheck the default launch after Playwright upgrades. Remove the workaround once Firefox starts and runs the checks without it on affected Macs.
