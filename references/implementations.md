# Alma implementation notes

## Overriding

All of Alma lives in cascade layers, declared once at the top of the stylesheet in this order:

```css
@layer alma.reset, alma.tokens, alma.base, alma.components, alma.utilities;
```

- Author CSS outside any layer beats every Alma rule, whatever its specificity and wherever it is linked. This is what lets a single class in the author’s stylesheet override a component.
- Component, component part and modifier selectors are wrapped in :where(), so they have zero specificity. A single class still wins when authors put their own CSS in a layer, or import Alma into a layer of theirs, where specificity decides again.
- Alma uses no !important. The one allowed exception keeps elements with the hidden attribute hidden, because component display values would otherwise override the browser’s default. Important declarations in a layer beat unlayered ones, so authors reveal such an element by removing the attribute rather than overriding the rule.

Colours and other tokens are changed through public custom properties instead, as described under custom property names.

## Column tracks

The [specification](specifications.md) asks for two things that pull in different directions. Unsized columns should share their row equally, as in Bulma, and items on the same tracks should line up across rows. A fixed track grid such as repeat(12, 1fr) with grid-column: span var(--span) keeps rows aligned, but it cannot split a row equally among an unknown number of unsized columns. Doing that would need counting selectors (for example :has() quantity queries on the number of children) or tracks generated per row, which gives up cross-row alignment.

The first version of the styleguide settles how many tracks the grid uses and how unsized columns are sized on it. Its multi-row column example should cover rows of only unsized columns, rows that mix sized and unsized columns, and rows that wrap. If both goals cannot hold together, bring the trade-off back to the specification.

## Browser support

The specification limits the core to features that are Baseline widely available when a version is released. Derive the minimum Chromium, Firefox and Safari versions from that rule at each release and record them alongside the browser tests, rather than fixing them in advance. Any feature outside the rule needs a fallback that keeps the page usable and readable.

Relative colour syntax needs checking before the first release, because every derived hover and active shade depends on it. It became Baseline newly available in late 2024, so it may not be widely available until around early 2027. @scope, anchor positioning, contrast-color(), @function and if() remain enhancements.

## Custom property names

Public custom properties use the --alma- prefix and are documented. Internal properties use the --_ prefix, for example --_c for the colour a component works from, and carry no stability promise. The colour model sketch in the [exploration notes](plans/exploration.md) still uses unprefixed names such as --color and --primary, which become --alma-color and --alma-primary. The full list of public tokens is still to be drawn up, aiming for a few dozen plus a few per component.

## Text colour on custom backgrounds

Each component derives its text colour from the same local colour as its background, and an optional public property overrides it. Its name is still to be chosen, following the --alma- convention. The result must reach 4.5:1 at rest, on hover and while active, because hover and active darken the background.

The derivation is not proven yet. The clamp() threshold in the exploration notes produces almost identical text and background colours around 0.7 lightness. contrast-color() would solve this but can only be an enhancement under the browser support rule. Prototype a derivation that works in all three engines and test it on the built-in palette and on a spread of custom colours before relying on it.

## Allo font delivery

The core stylesheet names Allo at the head of the sans-serif stack and loads no font files. A separate optional stylesheet contains the @font-face rules and ships with Allo’s WOFF2 files, copyright notices and SIL Open Font License.

- Choose between the full variable font, the smaller Friendly build with roundness fixed at 50, and a subset. Measure each download separately from the CSS size budget.
- Map Allo’s drawn obliques to font-style: italic so browsers do not synthesise a slant, and check this in all three engines.
- Set font-display so text stays readable while the font loads, and tune the fallback stack so the swap shifts the layout as little as possible.

## Cross-browser normalisation

Alma normalises browser differences itself, so authors still link a single stylesheet. Rather than depending on a separate normaliser, copy [modern-normalize](https://github.com/sindresorhus/modern-normalize) into the alma.reset layer. It targets only current Chromium, Firefox and WebKit, which fits the browser support rule, and documents each fix with the browser bug behind it. The [upstream record](../UPSTREAMS.yaml) pins the examined commit. normalize.css targets long-gone browsers, and sanitize.css adds opinions of its own, so neither fits as well.

- Keep the MIT licence notice with the copied rules and list them under imported in the upstream record.
- Drop rules that Alma’s base layer replaces anyway, such as the html font stack, which gives way to Allo and Alma’s code stack, and line-height: 1.15, which gives way to Alma’s own line height.
- Use the styleguide’s section of unclassed elements in all three browsers to check each remaining rule. Drop a rule if removing it changes nothing.
- Compare upstream changes by hand when updating and bring over only what still applies.

## Styleguide tooling

The styleguide can be plain HTML files or the output of a static site generator such as Astro. Either way, the published pages must link Alma’s source stylesheet unchanged and keep the styleguide’s own layout styles from affecting Alma’s components.

- Plain HTML shows the no-build approach directly and needs no dependencies. However, each example’s markup has to be written twice, once to render and once to display, unless a small script displays it. Navigation is repeated by hand once there are several pages.
- A generator can render each example and its displayed markup from one source, and share navigation across pages. It adds a build step and dependencies to the documentation, though not to Alma itself.

The agent skill settles most of this. Authors’ agents copy the styleguide into their projects and edit it directly, so its source must be standalone HTML that can be changed without a generator. The styleguide is therefore plain HTML, and the browser tests use those files directly. A generator remains possible for other documentation later, as long as the styleguide itself stays plain.

## Agent skill

The [specification](specifications.md#building-your-own-alma-with-an-agent) calls for an agent skill in the open Agent Skills format. It lives at skill/alma/SKILL.md.

- The skill contains only instructions. It explains how to get the stylesheet and styleguide of a pinned Alma version and copy them into the author’s project. Alma’s source stays at the repository root as the one editable copy, and nothing is copied into the skill at release time.
- The project records the Alma version it was copied from in alma/VERSION. To bring in a later release, the agent can fetch both that version and the new one, apply the differences to the author’s Alma and show the result in the styleguide for review. Whether Alma promises this kind of update is still open.
- The download location depends on where Alma is published, which is still open. Until then, the skill leaves that step as a placeholder and asks the author for the files.
- In this repository, the skill stays outside .agents/skills, so agents developing Alma never load it as their own instructions. The README tells them that skill/ is source shipped to Alma’s users.
- SKILL.md starts with a role check. If the working directory is the Alma repository itself, the agent stops following the skill and works from the README instead.
- Test the skill by installing it in a separate project outside this repository, where none of Alma’s development context applies.

## Local testing and continuous integration

The [specification](specifications.md) calls for checks in Chromium, Firefox and WebKit. When the first CSS fixtures are ready, use Playwright Test to run the same checks in all three browsers. Pin the test dependency in the project lockfile and use its matching browser builds. The global Playwright CLI remains optional for interactive inspection.

Keep linting and browser tests in project scripts that contributors can run locally. Revisit continuous integration once those checks are useful on every change. Any future CI service should run the same scripts. No provider has been chosen.

## Firefox startup on macOS

On 17 December 2026, Playwright CLI 0.1.26 launched Chromium and WebKit on macOS 27.2.1, but its managed Firefox 162 build exited with “Could not find profile folder.” Supplying an explicit Firefox profile directory still failed. Pointing CFFIXED_USER_HOME at a fresh temporary directory for the Firefox CLI invocation allowed Firefox to launch and run a CSS Grid check. See [Playwright issue 42768](https://github.com/microsoft/playwright/issues/42768) for a related macOS report.

When adding Playwright Test, first try the project’s pinned Firefox build with its default settings. If the same failure occurs on macOS, apply the workaround only to Alma’s Firefox launches.

1. Create a fresh temporary directory for the test run.
2. Pass its path as CFFIXED_USER_HOME in the Firefox launch environment, preserving other inherited variables. Leave the parent process, global CLI configuration and other browsers unchanged.
3. Clean up the temporary directory after Firefox exits, including when tests fail.

Recheck the default launch after Playwright upgrades. Remove the workaround once Firefox starts and runs the checks without it on affected Macs.
