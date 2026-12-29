# Alma

<img src="logo/alma_logo.webp" alt="Alma logo" width="300">

Alma is an open-source CSS framework in early development. Inspired by [Bulma](https://github.com/jgthms/bulma), it aims to offer familiar proportions, columns that wrap, a grid that lines up and styles you can override with plain CSS. It looks towards modern CSS conventions and incorporates working with LLM agents.

Open [styleguide.html](styleguide.html) directly in a browser to try the prototype. The examples and chapter links work without JavaScript. With the guide’s script enabled, you can switch colour schemes, pick a custom colour, adjust layouts and copy each example’s HTML. Recipes such as the [dark masthead](styleguide.html#page-dark-band) also include author CSS to copy into your stylesheet. There’s no release to install yet.

To use the prototype in a project, copy [alma.css](alma.css), the styleguide and the [licence](LICENSE) into the same folder. Keep the licence with the stylesheet when you edit or share it. Save this page in that folder and open it in a browser. The doctype keeps browsers in standards mode, and the viewport line lets phones lay the page out at their own width. The framework needs no build or JavaScript.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Hello, Alma</title>
  <link rel="stylesheet" href="alma.css">
</head>
<body class="page">
  <h1>Hello, Alma.</h1>
  <p><button class="button is-primary">Save</button></p>
</body>
</html>
```

The page class leaves space at both sides of the window and limits content to 72rem. If your page starts with a link, [leave 1em above it](styleguide.html#page-first-link) for the focus outline. The [page chapter](styleguide.html#page) shows how one part of a page can use more room or reach both edges, and how a prose group keeps text to a comfortable line. In [a prose group](styleguide.html#html-prose), list markers sit inside the first line and figures and quotations align with the text.

To label an item, use a span with class="tag" and a colour modifier such as is-success, and put several tags in a div with class="tags" to wrap them 0.5rem apart. A tag is a static label, not a control, so choose words that carry its meaning without the colour. The [tags chapter](styleguide.html#tags) shows the colours and a tag beside text.

Set --alma-color on a component or section to change its colour. The [property reference](styleguide.html#properties) lists the available custom properties. The [draft specification](references/specifications.md) describes the longer-term goals.

Alma names the Allo typeface first and falls back to the system font, so a page loads no fonts by default. To use Allo, copy the [allo](allo) folder beside alma.css and link its stylesheet after Alma’s. Keep OFL.txt with the fonts. From a page in a subfolder, write the path relative to that page, such as ../allo/allo.css.

```html
<link rel="stylesheet" href="alma.css">
<link rel="stylesheet" href="allo/allo.css">
```

The folder holds Allo’s variable roman with regular and bold italics, 549 KB in all. A browser downloads only the faces a page uses, 385 KB for upright text and 461 KB with regular italics. Text shows in the fallback font until Allo arrives.

For a pressed toggle button or a current link styled as a button, add an empty span with class="button-mark" and aria-hidden="true" as a direct child. Keep the span in both states. Your server or script sets aria-pressed on the button or aria-current on the link. See [pressed and current](styleguide.html#button-states).

To dismiss a dialog without a script, put a button with class="delete" and aria-label="Close" in a form with method="dialog" inside it, and keep the × in a span with aria-hidden="true". The class draws a ring in the text colour inside a target of at least 24px, and the form closes the dialog. An open dialog that is not modal sits over the page by default, so [the dismissal example](styleguide.html#button-delete) also lists author CSS that keeps it in place.

The [modal recipe](styleguide.html#modal-command) sits outside the core because it needs invoker commands. A button with type="button", command="show-modal" and commandfor opens a dialog with class="card card-content", named by its heading, and the close button follows the heading. Copy its author CSS too. It centres and sizes the dialog and hides the page's overflow only while that dialog is modal, so keyboard focus returns to a button in view. A page with classic scrollbars may shift sideways meanwhile. Where commands are missing the button does nothing, so keep what readers must know outside the dialog.

For a list of questions and answers, put native details elements directly inside a div with class="accordion". Each question opens on its own and keeps the browser's marker and keys, and links in an open answer join the keyboard order. See the [accordion example](styleguide.html#accordion).

For a short note over the page, give an element with class="card card-content" the popover attribute and a unique id. A button with popovertarget and popovertargetaction="show" opens it, and a close button inside with popovertargetaction="hide" and autofocus closes it. Give both type="button". Alma centres the open card with a gutter and lets a long note scroll inside it. Escape closes it too. The [popover example](styleguide.html#popovers) has author CSS that keeps the note readable where popovers are unsupported. Its pier-note class belongs to the recipe. Keep or rename it in both the HTML and the CSS, and use each note's unique id in both buttons and the fallback selector.

Inside a page, use a stack to space items vertically, a cluster to wrap a row of controls and a container to centre a narrower block. Try the [live gap control](styleguide.html#composition) to change the space between items while keeping card padding intact.

For a simple panel like Bulma’s box, put class="card card-content" on one element. Use the same [card](styleguide.html#cards) for a static notice in place of notification. Give the message in words and add a local colour if useful.

```html
<p class="card card-content" style="--alma-color: var(--alma-warning)">
  <strong>Pier change.</strong> The 18:40 ferry now leaves from pier 2.
</p>
```

For collections, put the items directly inside a div with class="grid". Try the [auto-fitting grid](styleguide.html#grid) to see how many columns fit at different widths. Set --alma-column-min on the grid to change the preferred minimum of 14rem. A lone card fills the row. When a search or filter should keep results the same width, copy the [filtered results recipe](styleguide.html#grid-filtered).

For a deliberate split, put the items inside a div with class="columns". They share the row equally, and a size such as is-half or is-one-third gives one item its share. An item that would be narrower than 12rem moves to the next line. The [columns chapter](styleguide.html#columns) shows the five sizes and how to change the minimum.

To [start a new row](styleguide.html#columns-new-row) or [align halves and quarters across groups](styleguide.html#columns-shared-tracks), copy the recipe’s HTML into your page and its author CSS into your stylesheet.

To show progress, label a plain progress element and write the amount beside it, outside the element. The browser draws the bar and Alma keeps it within its container. When you cannot tell how long the work will take, say what is happening in a paragraph with role="status" instead of showing a spinner. The [progress examples](styleguide.html#html-progress) have HTML to copy.

Give a table the table class and put it in a table-container with a label and tabindex="0". It then scrolls sideways inside its own region, and the keyboard can reach it. Add is-bordered, is-narrow or is-fullwidth as needed. Actions in a table keep their labels on one line and the region scrolls further. The [tables example](styleguide.html#html-tables) has HTML to copy.

```html
<div class="table-container" role="region" aria-label="Editions" tabindex="0">
  <table class="table">…</table>
</div>
```

## Release files

The first version is planned as two ZIPs on GitHub Releases. The core contains the editable stylesheet, guide, licence and agent skill. The second contains the optional [Allo package](allo).

For a published version, compare each ZIP’s SHA-256 with the value on that version’s release page before extracting it. For example, run shasum -a 256 alma-v1.0.0.zip with your download’s filename. Stop if the values differ. Use unpublished candidates only from a source you trust.

Extract each ZIP into a separate empty folder. Run shasum -a 256 -c SHA256SUMS in alma and, if you downloaded the fonts, in alma-allo. This checks the extracted files against the list inside each ZIP. Stop if any file fails. For a new installation, keep the originals and copy the alma folder into your project.

For Allo, check that both VERSION files name the same source commit before combining them. Copy the allo folder from alma-allo beside your project’s alma.css and link it as shown above.

Keep VERSION with your project’s copy. Upgrades are manual. Unpack a newer version separately and review what you want to carry over before changing your files.

## Issues

Alma has a single maintainer and accepts issues but not pull requests. To report a bug or suggest something, see [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems privately, as [SECURITY.md](SECURITY.md) describes.

## Working on Alma

This section is for the maintainer and their agents. Start with the [roadmap](references/roadmap.md) for open work or the [development guide](references/development.md#finishing-a-change) to make a change. Edit the example in the styleguide first. The guide derives copyable HTML from the live examples.

Three documents describe Alma together.

- The [specification](references/specifications.md) sets the product goals and belongs to the project owner.
- The [implementation notes](references/implementations.md) explain the design principles, current behaviour and trade-offs.
- The [expectations](references/tests.yaml) describe what must hold, independently of how it is checked.

The repository is named almacss. The framework is called Alma, and its files, classes and custom properties keep the alma name. The [logo folder](logo) holds the logo in two sizes, the favicon and a [social preview](logo/preview.png). The [logo notes](references/implementations.md#logo) explain how to rebuild them.

The [research index](research/README.md) connects decisions to studies and earlier prototypes. [UPSTREAMS.yaml](UPSTREAMS.yaml) records the projects that inform Alma.

### Checks

Run these from the project root using the versions in [package-lock.json](package-lock.json).

- npm test runs the offline framework checks in Chromium, Firefox and WebKit.
- npm run compatibility checks [alma.css](alma.css) against the [browser support policy](references/implementations.md#browser-support).
- npm run compare refreshes the [comparison page](comparison.html) and checks geometry against Bulma 1.0.4. The first run downloads and verifies Bulma, Allo Friendly and their licences.
- npm run research runs the [exploratory checks](references/development.md#studies). Run the comparison once first to cache the reference files.

The [skill](skill/alma/SKILL.md) folder holds the agent skill that Alma ships to its users, for building their own Alma in their projects. If you or your agent are developing Alma, treat it as source to edit, like the stylesheet, not as instructions to follow. The skill holds instructions only. Share it with alma.css, the styleguide and the licence.

[MIT licence](LICENSE)
