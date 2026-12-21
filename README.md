# Alma

Alma is an open-source CSS framework in early development. Inspired by [Bulma](https://github.com/jgthms/bulma), it aims to offer familiar proportions, columns that wrap, a grid that lines up and styles you can override with plain CSS.

Open [styleguide.html](styleguide.html) directly in a browser to try the prototype. Switch colour schemes, pick a custom colour and copy the HTML beside each example. There’s no release to install yet.

To use the prototype in a project, copy [alma.css](alma.css) and the styleguide into the same folder. Link the stylesheet from your page. The framework needs no build or JavaScript.

```html
<link rel="stylesheet" href="alma.css">
<body class="page">
  <h1>Hello, Alma.</h1>
  <p><button class="button is-primary">Save</button></p>
</body>
```

The page class keeps the content off the edge of the window and inside a limit of 72rem. Without it a page starts at the very edge. The [page chapter](styleguide.html#page) shows how one part of a page can use more room or reach both edges, and how a prose group keeps text to a comfortable line.

Set --alma-color on a component or section to change its colour. The [property reference](styleguide.html#properties) lists the available custom properties. The [draft specification](references/specifications.md) describes the longer-term goals.

Inside a page, use a stack to space items vertically, a cluster to wrap a row of controls and a container to centre a narrower block. Try the [live gap control](styleguide.html#composition) to change the space between items while keeping card padding intact.

For collections, put the items directly inside a div with class="grid". Try the [auto-fitting grid](styleguide.html#grid) to see how many columns fit at different widths. Set --alma-column-min on the grid to change the preferred minimum of 14rem.

For a deliberate split, put the items inside a div with class="columns". They share the row equally, and a size such as is-half or is-one-third gives one item its share. An item that would be narrower than 12rem moves to the next line. The [columns chapter](styleguide.html#columns) shows the five sizes and how to change the minimum.

## Working on Alma

Alma is developed from three documents in [references](references): the specification, the [implementation notes](references/implementations.md) and the expectations in [tests.yaml](references/tests.yaml). The notes open with the [design principles](references/implementations.md#design-principles) every layout decision follows. The studies behind them live in [references/plans](references/plans), and the [review plan](references/plans/css-review.md) there lists what is still open. [UPSTREAMS.yaml](UPSTREAMS.yaml) records the projects that inform Alma.

Open the [layout study](references/plans/layout.html) from disk to resize eight layouts and compare the prototype's columns with the auto-fitting grid, proportional tracks and a sidebar. It is a record of the first prototype and uses a copy of that stylesheet. The [findings](references/plans/layout.md) explain the trade-offs, and the notes on [columns](references/implementations.md#columns) describe what replaced them.

Edit the example in the styleguide and the rule in the stylesheet together, example first. The guide derives copyable HTML from the live examples. The notes list the steps for [finishing a change](references/implementations.md#finishing-a-change).

- Run npm run compatibility to check [alma.css](alma.css) against Baseline Widely available. This uses the project-local Stylelint dependencies from [package-lock.json](package-lock.json). Findings are warnings. Review each one against the [browser support policy](references/implementations.md#browser-support).
- Run npm test for offline Chromium, Firefox and WebKit checks. They use the Playwright version in the lockfile and its matching browser builds. The runner can also use an existing Playwright CLI installation containing that exact version.
- Run npm run compare to refresh [the side-by-side comparison](comparison.html) and check geometry against Bulma 1.0.4. The first run downloads and verifies Bulma, Allo Friendly and their licences. The page then works from disk. Rerun after changing the stylesheet or examples.

The [skill](skill/alma/SKILL.md) folder holds the agent skill that Alma ships to its users, for building their own Alma in their projects. If you or your agent are developing Alma, treat it as source to edit, like the stylesheet, not as instructions to follow.

[MIT licence](LICENSE)
