# Developing Alma

Start with [finishing a change](#finishing-a-change) for the workflow, [studies](#studies) to reproduce an experiment or [reviewing a design](#reviewing-a-design) to investigate a new question.

## Choosing release work

Follow the [first release priorities](roadmap.md#first-release-priorities). Keep the [styleguide-first workflow](#finishing-a-change) for every framework change. Check that the copied example works outside the guide. Fix regressions, framework accessibility problems and anything that prevents an author from reaching or using the example as part of the change.

If an issue is confined to the guide's own presentation or controls and can wait, record it under [Owed to the guide](roadmap.md#owed-to-the-guide) for a separate thread. Include the steps to reproduce it, the affected browsers and settings, what should happen and any attempted fix that regressed another case. Continue the release work.

## Local testing and continuous integration

Playwright Test runs the [browser suite](../tests) against the file on disk. The first run used Chromium 160.0.8195.19, Firefox 162.0 and WebKit 27.2 on macOS. The [lockfile](../package-lock.json) pins the Playwright build available with those browsers. Use the same version locally or through the managed CLI. The framework has no runtime dependency on the runner.

- Run npm test on each change. Keep checks for overrides, colour scope, text contrast in all three paths, keyboard operation, control sizing and wrapping labels, plain elements and long words in a narrow container, column widths and alignment, source portability and guide isolation. Check that equal columns fill the row. Equality alone would pass a row of five tiny tracks with most of the container empty.
- Run npm run compare for release work and geometry changes. The [comparison test](../tests/geometry.spec.cjs) uses the same pinned Bulma 1.0.4 and Allo Friendly as the visual comparison. It reuses the guide’s button, input and two rows of cards. Compare visible card edges, spacing and control dimensions within 1px. Bulma uses padded column wrappers and negative margins where Alma uses Grid gaps. Requiring identical wrapper padding would reject the same visible result. All three engines passed this comparison.
- Review the full guide for visual quality. Check minimum browser versions, stylesheet size and optional font delivery before release. Validate the agent skill separately in a consumer project. These are separate from routine component checks.

Continuous integration can run these same scripts when a provider is chosen.

On 22 December 2026 the suite had 510 checks across the three engines. 500 passed and 10 were skipped. WebKit has no font size setting to drive and does not paint forced colours under emulation, and only Chromium can change the font preference of an open page. The Baseline check reported the three warnings described under [browser support](implementations.md#browser-support).

## Preparing release candidates

The [release tool](../tools/release.py) builds the two ZIPs for a versioned release from one commit, the core framework and the optional Allo package. It reads every file from git at that commit, so uncommitted edits and file timestamps never reach the archives. It uses only the Python 3 standard library, and nothing in an author's setup depends on it. It never tags, publishes or extracts anything.

Pass a revision and a directory that does not exist yet. Build the candidate in a fresh temporary directory, then verify it against the same revision.

```sh
out="$(mktemp -d "${TMPDIR%/}/alma-release.XXXXXX")/candidate"
python3 -B tools/release.py build HEAD "$out"
python3 -B tools/release.py verify HEAD "$out"
```

A candidate from HEAD, a commit hash or an expression such as HEAD~1 or v1.0.0~1 is unversioned. Its files are named after the first 12 characters of the commit, for example alma-815d104b133d.zip and alma-allo-815d104b133d.zip, and VERSION reads version: none. Only an existing tag spelled exactly, such as v1.0.0 or refs/tags/v1.0.0, sets the version. The tag then names both files, for example alma-v1.0.0.zip, and VERSION records it. Here v1.0.0 stands for a tag that already exists. The tag may contain only letters, digits, dots, hyphens and underscores. When a branch shares the tag's short name, the tool stops and asks for the refs/tags spelling. It never creates a tag or a version.

- The core ZIP holds an alma folder with alma.css, styleguide.html, LICENSE, skill/alma/SKILL.md, VERSION and SHA256SUMS.
- The Allo ZIP holds an alma-allo folder with VERSION, SHA256SUMS and the allo folder, which contains allo.css, AlloVariableFriendly.woff2, Allo-Oblique.woff2, Allo-BoldOblique.woff2 and OFL.txt. The author copies that allo folder beside alma.css.
- Each VERSION names the project, the package, the version or none, and the full commit. The Allo package also records Allo's release, commit, repository and licence from [UPSTREAMS.yaml](../UPSTREAMS.yaml).
- Each SHA256SUMS lists every other file in its folder, VERSION included.

The build stops without writing anything when the revision does not name a commit, the destination already exists, one of the nine source files is missing or not a regular file at that commit, or a font or OFL.txt differs from its size and hash in UPSTREAMS.yaml. The same revision gives byte-identical archives in any timezone with the same Python and zlib. verify rebuilds in memory and fails unless the directory holds exactly the two archives as regular files, not symbolic links, with the expected sizes and identical bytes.

Before attaching the assets to a release, check the source and then the candidate. After attaching them, check what was published.

1. Replace the prerelease wording in the commit you will tag, since the archives take every file from it. In the README this means the planned release and the line saying there is no release to install. In the skill it means the alma-version metadata, the statement that no release is published and the note that Alma has no published location. Once the repository URL is known, add it to both and include it in the source records for the two archives. Update the expectations for the skill and the archive checks at the same time.
2. Confirm the tag names the reviewed commit, for example with git rev-parse refs/tags/v1.0.0^{commit}.
3. Run the release checks above on that commit.
4. Build with the same exact tag spelling into a new directory and run verify with that spelling. A second build from the same revision into another new directory prints the same checksums. A build from HEAD on the same commit is an unversioned candidate with different names and VERSION, so its checksums differ.
5. Extract each archive into its own new, empty directory and run shasum -a 256 -c SHA256SUMS inside the alma and alma-allo folders.
6. List each ZIP's SHA-256, as printed by the build, on the release page beside the assets.
7. Download both assets from the release page into a new, empty directory. Compare each with its listed SHA-256, then run verify on that directory using the same tag spelling and the same Python and zlib builds.

Run the tool's checks with python3 -B -m unittest discover -s tools. They build from this checkout and from small temporary repositories, and cover committed bytes, metadata, tag spellings, reproducible output, refused inputs, existing destinations and verify refusing links and other non-files. They work in one marked agent-release-test directory under the system temporary folder and move it to the Trash afterwards on macOS.

## Finishing a change

Keep the complete guide, implementation notes, expectations and checks in agreement. The owner maintains the [specification](specifications.md).

1. Add the smallest example that shows the change to the complete [styleguide](../styleguide.html).
2. Write or extend the checks and see them fail on the current stylesheet in all three engines.
3. Change the stylesheet, then run npm test and npm run compatibility. Run npm run compare when geometry or the compared examples change.
4. Run the [studies](#studies) as well. Pin any study whose measurements the change alters.
5. Record the decision in the [implementation notes](implementations.md) with what it costs and what was measured, and put what must hold into [tests.yaml](tests.yaml). Update the README and the agent skill where an author or an agent would otherwise write the old pattern.

A value or a declaration that goes beyond what was agreed is measured first and reported to the owner for confirmation.

## Checking browser support

Apply the [browser support policy](implementations.md#browser-support) to every finding. Run npm run compatibility after changing alma.css and before a release. The [Stylelint configuration](../stylelint.config.mjs) uses [stylelint-plugin-use-baseline](https://github.com/ryo-manba/stylelint-plugin-use-baseline) at the widely available level. The command checks only the distributed stylesheet. The rule reports warnings so an intentional use of a newer feature can stay while it is reviewed.

For each warning, check the exact syntax on MDN and decide which rule applies. Ask first whether the same result can be had with widely available features. If it can, the feature is an enhancement: test the fallback with the feature disabled and document it in the implementation notes. If it cannot, the element is outside the core: confirm the feature is newly available, record the dependency in the implementation notes and mark the element in the styleguide. Review any guard flagged as redundant against the release browser targets before removing it. A clean report covers only the syntax recognised by the pinned plugin. Recheck the plugin’s data when preparing a release.

## Iterating in the browser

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

See [how the comparison isolates the examples](implementations.md#visual-comparison) before changing its controls or fixtures.

## Studies

The [research index](../research/README.md) lists the reports, study pages and historical snapshots. The [research configuration](../research/playwright.config.cjs) discovers files ending in .spec.cjs under research. Keep each check beside the study it exercises. Nothing in the shipped framework or the regular test suite depends on these files.

Run npm run compare once to cache the reference assets. From the project root, run all studies or select one by filename.

~~~sh
npm run research
npm run research -- rows.spec.cjs
~~~

On 22 December 2026 it had 390 checks. In the default run 370 passed, 8 were skipped where an engine could not establish the result and 12 need additional upstream font files. See the [Allo study](../research/typography/allo-package.md) for the pinned files and ALMA_ALLO_WEBFONTS. With those files all 24 font checks passed. The two suites exercise different CSS. The established one protects the framework. The exploratory one compares isolated alternatives and deliberately reproduces failures.

- **A study is a record of its commit.** [prototype.css](../research/review/prototype.css) is the stylesheet at e91e726, before the review's first change. A study that measured something a later change removed loads that copy, so its findings stay reproducible. These do: the accessibility study and its side-by-side view, the control study, the card page of the scope study, and the layout, dashboard, Grid recipes, fractions, multiline, columns, subgrid, stacking and width pages.
- **The [ordinary HTML](../research/typography/ordinary.md), [table scrolling](../research/table/table.md) and [table appearance](../research/table/appearance.md) studies use [the stylesheet at fb39752](../research/typography/ordinary-base.css).** Their [shared helper](../research/typography/ordinary-guide.cjs) reads styleguide.html from the same commit, checks the Git identities of both files and puts the stylesheet in the original link’s place. Use a checkout that includes fb39752. The original guide includes the inline scrolling example and predates the table classes and progress bar. Pairing its CSS with the current guide once added 36–38px of page overflow at 320px with doubled text. The ordinary HTML study still measures the separate layout pages with the pinned CSS.
- **The other studies stay on the live stylesheet.** They carry the rules they compare or measure something no change has touched: the page study, the everyday rows and the spacing, spans, responsive tracks, rounding, minimum and fill studies. The handoff pages load the [candidate stylesheet](../research/review/handoff.css), which wrote every agreed decision under its proposed names before implementation.
- **Checks on the live guide follow the guide.** The accessibility checks that open the styleguide with a font preference assert what it does now.
- **Pin a study when a change alters what it measured.** Use a copy of the stylesheet it measured and identify the revision at the top of its report. A check that only logs can pass while both sides of its comparison have quietly become the same, which is how the scope study was found.

## Reviewing a design

Read the [README](../README.md), [specification](specifications.md), [implementation notes](implementations.md) and [expectations](tests.yaml), then check which findings still hold in the current checkout. A passing check describes the framework and may encode a choice worth challenging. Keep exploratory work in the appropriate topic under research until the owner agrees a decision. Present the strongest alternatives under the same conditions, with a counterexample to the preferred one, what would change the recommendation and the smallest decision the owner needs to make. Record only explicit agreements as decisions. Keep unresolved work on the [roadmap](roadmap.md). After implementation, move the decision and expectations into the project documents, remove the roadmap entry and retain the evidence in research.

Keep external source collections, working notes and third-party snippets private. In tracked reports, describe Alma's own findings, cite public URLs and record upstream projects and imports in [UPSTREAMS.yaml](../UPSTREAMS.yaml).

## Firefox startup on macOS

On 17 December 2026, Playwright CLI 0.1.26 launched Chromium and WebKit on macOS 27.2.1, but its managed Firefox 162 build exited with “Could not find profile folder.” Supplying an explicit Firefox profile directory still failed. Pointing CFFIXED_USER_HOME at a fresh temporary directory for the Firefox CLI invocation allowed Firefox to launch and run a CSS Grid check. See [Playwright issue 42768](https://github.com/microsoft/playwright/issues/42768) for a related macOS report.

The pinned build reproduced the failure. The [fixture](../tests/fixture.cjs) applies this workaround only to Firefox on macOS.

1. Create a fresh temporary directory for the test run.
2. Pass its path as CFFIXED_USER_HOME in the Firefox launch environment, preserving other inherited variables. Leave the parent process, global CLI configuration and other browsers unchanged.
3. Validate the directory and move it to Trash after Firefox exits, including when tests fail. macOS protects some subdirectories against direct removal.

Recheck the default launch after Playwright upgrades. Remove the workaround once Firefox starts and runs the checks without it on affected Macs.
