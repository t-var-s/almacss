# Alma design exploration

Updated 2026-12-16. These notes collect design decisions, proposals and questions for the specification. The browser support estimates date from mid-2026 and need checking before we set a support policy.

## Why Alma starts from scratch

[Bulma](https://github.com/jgthms/bulma) inspires Alma’s proportions, spacing and approach to classes. Alma will implement its own styles in plain CSS. It has no dependency on Bulma and includes no Bulma source files.

Bulma’s Sass loops generate many combinations of colours, helpers and breakpoints. At the [revision we examined](https://github.com/jgthms/bulma/tree/c5cd04baf0258cfcc77b4e8610488a0d439effa2), the compiled CSS contained 1,608 distinct Bulma custom properties and 1,725 !important declarations. The minified stylesheet was 678 KB before compression. These measurements motivated Alma’s smaller set of tokens and emphasis on easy overrides.

The [upstream record](../../UPSTREAMS.yaml) pins the revision used for research. The proposed visual tests use the published 1.0.4 release as a stable reference.

## Objectives

1. **Classes that improve default elements and give way easily.** A class makes an element look good, and any later CSS from the user overrides it without a fight.
2. **Grid where it fits.** Use `display: grid` for two-dimensional and track-based layouts, and keep flex for rows of items that wrap.
3. **Plain CSS.** Adopt native features as standards replace what used to need a compiler. No build step is needed to use Alma or to customise it.
4. **Small surface area.** Keep the number of classes and tokens manageable by deriving component states in CSS.

## Decided

- Alma is an independent project released under the [MIT licence](../../LICENSE).
- Alma keeps Bulma’s control height, padding, corner radii, type scale and spacing.
- Allo leads Alma’s sans-serif stack. Code uses a separate monospace stack.
- **Columns use CSS Grid.** The columns container uses display: grid so items can share tracks across rows. The number of tracks and the sizing of columns without an explicit span still need testing.
- **The palette moves to OKLCH.** Keep Bulma’s hues as a starting point and adjust lightness and chroma for consistency.

## What makes Bulma look like Bulma

The measurements below come from Bulma’s initial variables and control styles at the revision recorded above.

| Aspect | Bulma value |
|---|---|
| Grey tint | Hue 221 and saturation 14% in HSL, at lightness 4% up to 100% |
| Font stack | Inter, SF Pro, Segoe UI, Roboto, Oxygen, Ubuntu, Helvetica Neue, Helvetica, Arial, sans-serif. Bulma names Inter but never loads it, so most visitors see their system UI font. |
| Code font stack | Inconsolata, Hack, SF Mono, Roboto Mono, Source Code Pro, Ubuntu Mono, monospace |
| Size scale | 3, 2.5, 2, 1.5, 1.25, 1 and 0.75rem |
| Weights | 300 to 800 |
| Control height | 2.5em |
| Control padding | 0.5em vertical and 0.75em horizontal, each minus the border width |
| Radius | small 0.25rem, normal 0.375rem, medium 0.5em, large 0.75rem, rounded 9999px |
| Space between blocks | 1.5rem |

### Bulma's palette converted to OKLCH

These are starting points for Alma’s palette. To reproduce them, convert each HSL colour to sRGB, linearise the channels, then convert through OKLab to OKLCH. Round lightness to one decimal percentage point, chroma to three decimals and hue to the nearest degree.

| Bulma colour | HSL | OKLCH |
|---|---|---|
| grey-darker | `221 14% 21%` | `32.0% 0.019 266` |
| grey | `221 14% 48%` | `55.9% 0.039 266` |
| grey-light | `221 14% 71%` | `76.0% 0.022 266` |
| white-ter | `221 14% 96%` | `96.8% 0.003 266` |
| primary (turquoise) | `171 100% 41%` | `77.0% 0.143 177` |
| link (blue) | `233 100% 63%` | `55.5% 0.245 270` |
| info (cyan) | `198 100% 70%` | `81.5% 0.118 229` |
| success (green) | `153 53% 53%` | `74.4% 0.140 160` |
| warning (yellow) | `42 100% 53%` | `82.6% 0.169 80` |
| danger (red) | `348 100% 70%` | `71.1% 0.187 11` |
| orange | `14 100% 53%` | `66.3% 0.227 35` |
| purple | `271 100% 71%` | `67.8% 0.215 305` |

Bulma's accent colours range from 55% to 83% in perceived lightness. That is why Bulma needed a luminance function to decide, colour by colour, whether text on it should be dark or white.

The plan is to keep the hues (177, 270, 229, 160, 80, 11, and 266 for the greys) and bring lightness and chroma into a consistent range. "Lighter" and "darker" then look equally strong for every colour.

## Typeface

[Allo](https://allo.joshpuckett.me) by Josh Puckett is Alma’s preferred sans-serif typeface. The [upstream record](../../UPSTREAMS.yaml) pins [version 1.2.5](https://github.com/joshpuckett/allo/releases/tag/v1.2.5) for design comparisons. No font files are bundled yet.

Why it fits:
- Allo is built from Inter 4.x, Bulma's first choice. Every glyph is redrawn and spacing, kerning and features are reworked, so it reads as a relative of Bulma's type rather than a different family.
- Allo is available under the [SIL Open Font License 1.1](https://github.com/joshpuckett/allo/blob/v1.2.5/OFL.txt). Include its copyright notices and licence with any font files Alma distributes.
- It is a variable font with weight 100 to 900, covering Bulma's 300 to 800, plus an optical size axis (opsz 9 to 32, applied automatically) and a roundness axis (ROND 0 to 100, default 50).
- WOFF2 files are in the repository and on npm as allo-font. A "Friendly" WOFF2 fixes roundness at 50 and is about half the size.
- It has tabular figures, fractions, superscripts and subscripts, case-sensitive forms and stylistic sets.

What it costs or leaves open:
- Naming Allo in the stack uses it where available. To reach visitors without it installed, Alma or the site author can serve WOFF2 files with @font-face. Measure the font download separately from the CSS size budget.
- Allo's reworked spacing means text widths and line metrics will not match Inter exactly. That is fine for E6 as long as Alma and Bulma are compared using the same font.
- There is no true italic. Each weight has a drawn oblique instead. Alma's @font-face rules must map it to font-style: italic, or browsers will synthesise a slant for em and i.
- There is no monospace companion. The code stack stays separate, probably close to Bulma's.
- Coverage is about 70 languages in Latin and Cyrillic. Greek and other scripts are not listed, so the fallbacks below Allo still matter.

## How overriding works

Moved to the [implementation notes](../../references/implementations.md#overriding) on 2026-12-17, with the [hidden] exception settled.

## Grid and Flexbox

Grid is settled for columns. The twelve-track example and other layout choices below are proposals.

| Pattern | Layout |
|---|---|
| Columns | Grid: `repeat(12, 1fr)` with `grid-column: span var(--span)` |
| Media object | Grid: `auto 1fr auto` |
| Level (items spread across a row) | Grid |
| Card groups | Grid, with `subgrid` so headers and footers line up |
| Form label and control | Grid |
| Hero | Grid |
| Button groups, tags, breadcrumbs, navbar | Flex with `gap` (one-dimensional, wrapping) |

## Native replacements for Sass and JavaScript

| What Bulma uses | Native replacement | Status |
|---|---|---|
| Sass variables, nesting | Custom properties, native nesting | Safe |
| `darken`, `lighten`, `findColorInvert` | Relative colour syntax in OKLCH, `color-mix()` | Safe |
| Dark-theme files | `color-scheme`, `light-dark()` | Safe |
| Responsive `is-*-tablet` variants | Container queries, `:has()` | Safe |
| Typed tokens | `@property` | Safe |
| Dropdown and modal toggling, which needs JavaScript today | `popover`, `<dialog>`, `<details>` | Safe |
| Component scoping | `@scope` | Newly available |
| Dropdown positioning | Anchor positioning | Newly available, use as an enhancement only |
| Automatic text contrast | `contrast-color()` | Enhancement only |
| Mixins and functions | CSS `@function`, `if()` | Enhancement only (Chromium only) |
| Shared breakpoints | `@custom-media` | Not ready |

`@custom-media` is the one real gap. Breakpoints cannot be shared without repeating them or adding a build step, but container queries remove most of the need for them.

Policy: the source is plain CSS that works with no build step. A build may concatenate and minify, nothing more. Users customise by overriding tokens in their own CSS.

## Colour model

Each component works out its own shades from one local colour:

```css
@layer alma.components {
  :where(.button) {
    --_c: var(--color, var(--scheme-main));
    background: var(--_c);
    color: oklch(from var(--_c) clamp(0.2, (0.7 - l) * 1000, 1) 0.02 h);
    &:where(:hover)  { background: oklch(from var(--_c) calc(l - 0.05) c h); }
    &:where(:active) { background: oklch(from var(--_c) calc(l - 0.10) c h); }
  }
  :where(.is-danger)  { --color: var(--danger); }
  :where(.is-primary) { --color: var(--primary); }
}
```

- **Modifiers set one variable.** An `is-*` class only sets `--color`. That replaces Bulma's loops, which repeat every component once per colour. A user's custom colour then works on every component with one declaration.
- **Do not derive shades on `:root`.** If `--primary-hover` is worked out once on `:root`, overriding `--primary` further down the page leaves the hover colour unchanged. Working shades out inside each component avoids that.
- **Text contrast remains open.** The experimental clamp() above can produce almost identical foreground and background colours. For a background of oklch(0.6993 0.02 266), the text lightness is 0.7 with the same chroma and hue. Test contrast at rest, on hover and while active before adopting a foreground strategy.
- **Gamut.** Colours converted from sRGB stay in sRGB. Any higher-chroma values for wide-gamut screens go behind `@media (color-gamut: p3)`.
- **Dark mode.** Use `light-dark()` and flip lightness.

## Simplification targets

- Drop the helper explosion: spacing × side × breakpoint, and colour × shade.
- Replace Bulma's 1,608 compiled variables with a few dozen meaningful tokens plus a few per component.
- Bundle size in the tens of KB, against Bulma's 678 KB minified.
- Reuse Bulma’s class names only where Alma has an equivalent component (resolved, see open questions).

## Candidate expectations for tests.yaml

These candidates can move into tests.yaml once the specification defines the expected behaviour. On 2026-12-17, every candidate except E8 moved into [tests.yaml](../../references/tests.yaml), with E12 becoming a rule that applies to every expectation. E8 waits for a decision on how hover and active shades behave in the dark scheme.

- **E1** No `!important` in Alma's source, except where explicitly allowed.
- **E2** Every Alma rule sits inside an `alma.*` layer.
- **E3** A single-class user rule outside any layer overrides any Alma component property.
- **E4** Every component selector has zero specificity, through `:where()`.
- **E5** Alma works with no build step. Linking the source CSS directly gives the same result as the bundle.
- **E6** Geometry matches Bulma 1.0.4. With the same HTML fixtures, button, input, card and columns match Bulma's sizes, padding and type metrics within a small tolerance, measured with `getBoundingClientRect` and computed styles. Both sides render with the same pinned font. Colour and typeface are excluded.
- **E7** Every colour paired with its derived text colour meets WCAG AA contrast (4.5:1).
- **E8** For every colour, hover is darker than rest and active is darker than hover, in OKLCH lightness.
- **E9** Setting `--color` on an element changes every derived shade inside it.
- **E10** Light and dark schemes both pass E7.
- **E11** Animations and transitions stop under `prefers-reduced-motion: reduce`.
- **E12** Visual checks pass in Chromium, Firefox and WebKit.
- **E13** The columns container has a computed display value of grid. In a fixture with multiple rows, items assigned to the same tracks line up across rows.

## Maintenance goals

- Give more than one maintainer access to review changes and publish releases.
- Document a private way to report security issues in SECURITY.md.
- Run Stylelint and the three browser checks locally. Revisit [continuous integration](../../references/development.md#local-testing-and-continuous-integration) once the checks are useful on every change.
- Keep generated build output out of version control.

## Related projects

- [Bulma](https://github.com/jgthms/bulma) inspired the visual design and class vocabulary.
- Pico CSS shares the aim of minimal markup and no build step. A detailed comparison remains open.

## Open questions

1. **Where the repository lives**, and who the second maintainer is.

Resolved on 2026-12-17 and recorded in the [specification](../../references/specifications.md), with technical follow-ups in the [implementation notes](../../references/implementations.md):

- **Class compatibility with Bulma.** Reuse Bulma's class names where Alma has an equivalent component that behaves the same way. No drop-in promise and no helper classes.
- **Column sizing.** Unsized columns share their row equally and sized columns take a fraction, as in Bulma. The track count and the tension with cross-row alignment are left to the prototype.
- **Browser support policy.** The core uses only Baseline widely available features at each release. Newer features are enhancements.
- **Variable prefix.** `--alma-*` for public, documented tokens and `--_*` for private ones.
- **Custom colours.** Runtime derivation by default, with one optional public property to set the text colour.
- **Font delivery.** Ship Allo as an opt-in. Font files, licence and a separate @font-face stylesheet, with the core naming Allo only.

## Unverified until code runs

- A reliable text contrast strategy and support for relative colour syntax across three engines.
- Whether geometry can match Bulma once columns move to grid.
- Whether mapping Allo's oblique to font-style: italic works the same in all three engines, and how much the font download costs on first load.
- Final bundle size.
