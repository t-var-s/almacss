# What changed in the browser minimums after 8b7d45c?

22 December 2026 · alma.css, styleguide.html and allo at c7e856e · [December audit](release-floors.md) · [Support policy](../../references/implementations.md#browser-support) · [Native coverage](../interactions/native-coverage.md)

The [December audit](release-floors.md) derived minimum versions for alma.css at 8b7d45c. Since then Alma gained tags, the close button, the pressed and current line, progress, the accordion, popover cards, the dismissal, modal and popover recipes and the optional Allo package. The last framework change is 2b21f87, and c7e856e only corrects notes. This note checks those changes against the same data, reuses the historical audit unchanged and changes nothing in the framework.

Support data is [web-features 3.51.0](https://unpkg.com/web-features@3.51.0/data.json), SHA-256 a9a628dadd5a907cbe2265e5563b0ce56b8825254a642c76d93c6d0da634b620, read per compat key. Its versions come from [browser compat data at 8fa7da9](https://github.com/mdn/browser-compat-data/tree/8fa7da97587c1a9a784323fdc9867c59b9a39dce). Every version here is an estimate from that data. No browser at these versions has run Alma.

## Required minimums

- **Core: Chrome and Edge 123, Firefox 125, Safari and Safari on iOS 17.5.** The core of alma.css without its enhancements, plus the core examples. Firefox 125 comes from the stylesheet's :where(.card:popover-open) and the example's popover attribute, popovertarget and popovertargetaction. Each key is Widely available since 16 October 2026 in the per-key data, as the [native coverage map](../interactions/native-coverage.md#what-a-popover-needs) records, with versions from [compat data](https://github.com/mdn/browser-compat-data/blob/8fa7da97587c1a9a784323fdc9867c59b9a39dce/html/global_attributes.json). The December core was Firefox 121.
- **Everything: Chrome and Edge 147, Firefox 146, Safari and Safari on iOS 26.2.** This adds every enhancement and the command modal. contrast-color() still sets Chrome, Edge and Firefox. The invoker command keys need Chrome 135, Firefox 144 and Safari 26.2, so only Safari rises from 26.

Edge matches Chrome in both.

## Detail

- **Core without the popover rule: Firefox 121,** otherwise as above. Every other change since 8b7d45c uses Widely available keys below these versions. The highest are color-mix() at Chrome 111, Firefox 113 and Safari 16.2, already in the core. Inside :where(), a selector with :popover-open is expected to be dropped where the pseudo-class is unknown, leaving other cards alone. Firefox 121 to 124 have not been tested.
- **Readable core: Firefox 120.** It lacks :has(), so the prose spacing misses 1em, as before, and the pressed and current line now stays hidden too. A pressed and an unpressed button then look alike.
- **Every enhancement, stylesheet only: Chrome and Edge 147, Firefox 146, Safari 26.** The modal adds HTML and its own author CSS, but no framework CSS.
- **Command modal alone: Chrome and Edge 135, Firefox 144, Safari 26.2.** Newly available since 12 December 2025, projected Widely on 12 June 2028.
- **clamp() is now core.** The December audit counts it as an enhancement because only the guarded colour rule used it. The state line uses it unguarded. Widely available since 28 January 2023, so nothing moves.

## Optional

- **Tapping outside a popover: Safari on iOS 18.3,** with the core otherwise unchanged. Only api.HTMLElement.popover reflects it, and the explicit show and hide buttons do not depend on it. Newly available since 27 January 2025, projected Widely on 27 July 2027. data.json has no partial flags. [Compat data](https://github.com/mdn/browser-compat-data/blob/8fa7da97587c1a9a784323fdc9867c59b9a39dce/api/HTMLElement.json#L2633-L2644) marks Safari on iOS 17 to 18.2 partial because a tap outside does not dismiss the popover.
- **Allo: Chrome 62, Edge 79, Firefox 62, Safari 11.1, Safari on iOS 11.3.** Edge differs from Chrome here, because the data starts font-display at Edge 79. Without Allo the core font stack applies.
- **details name: Chrome 120, Firefox 130, Safari 17.2.** Suggested in prose only, Newly available, reported without an estimate.

## Examples and the guide

- **Close button recipe.** A dialog open in the flow and a form with method="dialog". dialog needs Firefox 98 and Safari 15.4. Compat data has no key for the dialog method, so it is assumed with the element, as in the native coverage map.
- **Popover recipe.** float: inline-end and @supports not selector() are below the core. Below Firefox 125 its @supports rule is meant to hide both buttons so the note reads inline. The implementation notes found that in a simulation only. Without the author CSS, those versions would show two buttons that do nothing.
- **Modal recipe.** :modal, showModal and html:has() for the page lock are all below the core. The guide marks the recipe as outside the core.
- **Progress, status and accordion.** progress with max and value and independent details are Widely available from early versions. role="status" is ARIA and has no compat key.
- **The guide.** Its CSS only renamed a class, so the December guide estimate stands. Its script now calls closest(':is(:modal, :popover-open)'). :is() takes a forgiving list from Firefox 82, so Firefox 121 to 124 may drop the unknown pseudo-class rather than throw. That is untested, and the script as a whole is unaudited.

## The three warnings

npm run compatibility with stylelint-plugin-use-baseline 1.5.0 still reports @property at lines 36 and 43 and calls the inner guard at line 136 unnecessary. The new rules add none, and the recipe CSS and allo.css give none at either level. At the newly level only the guard remains, because @property is Newly available.

The December audit explains the guard. The plugin reads color() as the color function, Widely available, and has no contrast-color entry. The complete expression needs relative colour, which is Newly available, so the plugin's reason does not apply. The guard sits inside the contrast-color() query, where every browser in this data already supports the full expression. It excludes none of them and still protects an engine that implements contrast-color() without the full expression.

The plugin flagged :open and overflow-block in a sample file. It does not read HTML, so popover, command and commandfor are checked only by the data audit.

## Limits

- Unkeyed: the dialog method, the show-modal value, the weight range in Allo's @font-face and every ARIA attribute.
- Untested: every version named here. The checks in the December audit remain, together with Firefox 121 to 124 and Safari on iOS 17.5 to 18.2 for the popover card and Safari 26.2 for the modal.

## Reproduce

```sh
data=path/to/web-features-3.51.0.json
run_tmp="$(mktemp -d "${TMPDIR%/}/agent-floors-controls.XXXXXX")"
touch "$run_tmp/.agent-task-temp"
shasum -a 256 "$data"
node research/browser-support/release-floors-delta.mjs "$data"
node research/browser-support/release-floors-delta-controls.mjs "$data" "$run_tmp/controls"
npm run compatibility
```

[release-floors-delta.mjs](release-floors-delta.mjs) reads alma.css, styleguide.html and allo/allo.css from Git at c7e856e and maps each change to exact compat keys, their expected feature and a role. It passes the same data path to the unchanged [release-floors.mjs](release-floors.mjs) for the floors at 8b7d45c, with a 30 second limit. It exits 1 and prints no estimate when:

- the SHA-256 differs, unless --unpinned is given, which marks every estimate as not citable
- the historical audit fails, times out or lacks a floor
- a required key is absent, listed twice or owned by another feature
- a core or example key is not Widely available, or a modal key not at least Newly available
- a required version is missing or ranged
- a source anchor is missing at c7e856e, or one marked new is already present at 8b7d45c

The same problems in an optional key mark only that estimate unavailable and keep every required result. Missing evidence never lowers an estimate.

[release-floors-delta-controls.mjs](release-floors-delta-controls.mjs) takes a new output directory. It refuses a relative path, a missing parent, an existing path and any parent that resolves inside the checkout. It writes one data.json there, rewritten for each control and left for the caller, and removes nothing. Each run has a 60 second limit.

- 9 required failures must exit 1 with the intended reason and no estimates: the checksum, an absent, duplicated, misowned or ranged popover attribute, :popover-open as Newly available, command not Baseline, commandfor without Safari on iOS and light-dark() absent from the historical audit.
- 13 cases must exit 0 with only the expected lines changed. The pristine data and an absent details name change nothing, and outside tap at iOS 27 changes only the tap lines. Six outside-tap cases and four Allo cases mark only their own lines unavailable with the intended reason.

Anchor and timeout controls were run by hand on temporary copies of the script and each exited 1 with the matching reason.
