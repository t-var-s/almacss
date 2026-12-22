---
name: alma
description: Customise and extend the Alma CSS framework inside a website project. Use when a project uses Alma, or the author wants to start one with it, and asks to change how pages look, add a component or variant, set up Alma's styleguide or add its optional Allo font. Not for developing Alma itself in its own repository.
license: MIT
metadata:
  alma-version: unreleased
---

# Alma

## Check your role first

This skill is for projects that use Alma. If you are working in the Alma repository itself, stop following this skill and work from that repository's README.md instead. Look at the project root, the top of the repository or folder holding the project, even when you start in a subdirectory. It is the Alma repository when the root holds skill/alma/SKILL.md, the source of this skill, together with the development files references/specifications.md and references/development.md, which never ship. A project holding only the portable files, alma.css, styleguide.html, LICENSE and skill/alma/SKILL.md, with or without an allo folder, uses Alma, so continue. If you are unsure, ask the author before changing anything.

## What Alma is

Alma is a CSS framework meant to become the author's own. The project holds its own copy of Alma's stylesheet and styleguide, and you change that copy directly. The styleguide shows the complete framework on one page, so the author can judge every change against everything else.

Your job is to keep the project's look in one coherent framework. Do not let it turn into Alma plus a growing pile of page-specific exceptions.

## Set up Alma in a project

Alma plans separate core and optional Allo ZIPs on GitHub Releases. No release is published yet.

- For a published release, compare each downloaded ZIP with the SHA-256 listed on that version's release page before extracting it. If a hash differs, stop and tell the author.
- For a local candidate supplied by the author without a release page, say that there was no published hash to compare against. Continue with the checks below.
- Extract each supplied ZIP into a separate empty folder. Check the files against the list inside each archive before copying anything. Run shasum -a 256 -c SHA256SUMS or its equivalent in alma and, if supplied, in alma-allo. If a check fails, stop and tell the author.
- For the optional package, confirm that its VERSION names the same source commit as the core's, then copy only the allo folder. Keep the extracted folders unchanged as the originals.

Keep alma.css, styleguide.html, Alma's LICENSE and VERSION together. The MIT notice stays with the stylesheet. During setup, preserve the project's existing copies of these files and add only what is missing. Changes to the project's Alma come later, when the author asks, through the styleguide process.

1. Look for an existing copy in the location the author specified, in an alma folder, at the root and wherever the site's pages link alma.css. Check for both alma.css and styleguide.html, even if only one remains. Count a licence or version file only if it belongs to Alma. Keep existing files byte for byte.
2. If all four are present, setup is done. Do not re-link pages or rewrite their boilerplate.
3. Otherwise, tell the author which files are missing and add only those, in the folder found or in a new alma folder unless the author prefers another place.
   - For a missing alma.css or styleguide.html, use the supplied files, or the source recorded in VERSION if it gives a location you can reach. A VERSION from Alma's archives names a commit but no location. Ask the author for the files if neither is available. Alma has no published location yet, so never guess a repository or URL. When its partner is already present, it may be edited, so a file from another revision may not match it. Say so, and check the styleguide with the stylesheet after adding it.
   - For a missing LICENSE, add Alma's licence from the same source. Never write over a LICENSE that belongs to the project, such as one at the site's root. If the Alma folder already holds a LICENSE that is not Alma's, ask the author where to keep Alma's notice.
   - For a missing VERSION, write it as in step 4. If the project has its own VERSION in that folder, leave it untouched and ask where to keep Alma's version record.
4. When creating VERSION, record the Alma version or source commit and where the files came from. Write unknown for any part you do not know, and say so. If you only added missing files, record their source separately. It cannot establish the origin of the files you found. Never invent a version, and never write unreleased, the value in this skill's metadata, as a version.
5. Link alma.css from the site's pages only once the file is present. Leave pages that already link it as they are. Make each new page a standalone HTML document with a doctype, a language, UTF-8, a viewport meta element, a title and a relative link to alma.css. Without the doctype a browser falls back to quirks mode, and without the viewport line a phone lays the page out at desktop width. Check that styleguide.html renders.
6. Give each new page a page region. Put class="page" on the body, or on the main element when the body holds something else, so the content stays off the edge of the window. Without it a page starts at the very edge and a focus indicator is cut there. If an existing page lacks a region, suggest adding one.

## Add Allo only when asked

Ordinary setup adds no font files or links. Alma names Allo first and falls back to the system font.

1. Copy the supplied allo folder beside alma.css, or take it from the source recorded in VERSION if it gives a location you can reach. Keep allo.css, AlloVariableFriendly.woff2, Allo-Oblique.woff2, Allo-BoldOblique.woff2 and OFL.txt together. Ask for the package if neither source is available. Preserve existing licences and VERSION.
2. Keep any existing allo files byte for byte, including local edits. Report missing files and leave pages alone until the package is complete. Fill gaps only if the fonts and OFL.txt already present match the supplied source byte for byte. If the origin is uncertain or the files disagree, ask for a matching package.
3. On the requested pages and the project’s styleguide, link the local allo.css once, immediately after alma.css. Resolve URLs relative to each document. Move or deduplicate links to that same stylesheet as needed and leave other links alone. These examples assume an alma folder at the site root.

   ```html
   <!-- index.html -->
   <link rel="stylesheet" href="alma/alma.css">
   <link rel="stylesheet" href="alma/allo/allo.css">

   <!-- alma/styleguide.html -->
   <link rel="stylesheet" href="alma.css">
   <link rel="stylesheet" href="allo/allo.css">

   <!-- blog/2026/post.html -->
   <link rel="stylesheet" href="../../alma/alma.css">
   <link rel="stylesheet" href="../../alma/allo/allo.css">
   ```

4. Keep @font-face rules and fonts out of the core and the HTML. Use only the bundled faces. The browser uses the regular italic at 500 and the bold italic at 650.
5. Report the source and include it if creating VERSION. Check that the page and guide load only the faces they use, locally. To exercise all three, try upright text, em and strong em together in a disposable page outside the project.

## Decide how to make a change

Go down this list and stop at the first step that covers the request.

1. **What Alma already has.** Check the styleguide for an existing class, modifier or plain HTML element that already does it.
2. **Custom properties.** If public --alma- custom properties can express the change, such as a colour, spacing, radius or typeface, set them. Site-wide values go in the tokens of the project's alma.css so the styleguide shows them. Values for one section or component go on that element, for example a class that sets --alma-color. Alma is designed for this, and it does not count as an exception.
3. **A change to the framework.** If custom properties cannot express it, such as a new component, a new variant, a different structure or a different behaviour, change the project's Alma through the styleguide process below.

## The styleguide process

1. **Name the general need.** Ask what this would be called if any page could use it. Prefer a modifier on an existing component to a new component, and a new component to a rule for one page.
2. **Propose it first.** Before writing CSS, tell the author in a sentence or two what you will add or change, what it will be called and what else it may affect.
3. **Write the HTML first.** Add or update the example in styleguide.html, covering its variants and states. Put the markup once inside .example > .preview. The guide displays the source automatically. A recipe that needs author CSS keeps it in a style element in the head with a data-recipe name that its example also carries, and the guide lists it below the HTML.
4. **Start in one browser.** Open the complete styleguide through Playwright in whichever of Chromium, Firefox or WebKit you prefer. Inspect the example with the current stylesheet to establish a baseline.
5. **Iterate in memory.** Read the project's alma.css as text. In the open page, replace its link in place with a style element containing the full stylesheet. Preserve any existing link to allo/allo.css. Edit that source string and update the same element’s textContent for each trial, preserving Alma’s layers and rule order. Appending unlayered overrides would give the trial rules unintended priority. Check the result in both colour schemes, including affected states and neighbouring examples.
6. **Verify the saved CSS.** Save the chosen source text to alma.css. Reload the guide without injection and confirm that the linked file reproduces the result. Check the saved guide in the other two engines. If a browser needs a fix, repeat the checks with the revised file.
7. **Ask for a review of the whole styleguide.** Point out any effects on other components and any browser checks you could not run.
8. **Only then apply it** to the page that prompted it.

## Conventions when changing Alma

- Keep every rule inside Alma's layers, declared in this order:

  ```css
  @layer alma.reset, alma.tokens, alma.base, alma.components, alma.utilities;
  ```

- Wrap component, component part and modifier selectors in :where() so they have zero specificity.
- Do not use !important. The only exception is Alma's existing rule that keeps elements with the hidden attribute hidden.
- Public custom properties start with --alma- and internal ones with --_.
- Modifier classes set custom properties instead of repeating rules. Follow the existing button modifiers. Set --_variant for a built-in colour so a section’s --alma-color still takes precedence.
- Derive hover, active and text colours from the component's colour. Use Alma’s automatic tinted labels for buttons and tags. Preserve the contrast safeguards for custom colours and the fallback for browsers without contrast-color(). If you set --alma-color-text, check that pairing in every state and fallback.
- Keep normal text at a contrast ratio of at least 4.5:1 at rest, on hover and while active, in both colour schemes.
- A component that paints its own background, as a card does, keeps --alma-color to itself and lends its text colour to the links and focus indicators inside it. Follow the card when adding one. Check a link, a focused control and a field on it in both schemes.
- Draw a boundary that has to survive forced colours with a border or an outline. A shadow disappears there.
- Set --alma-gap on the layout it should space, and --alma-column-min on the grid or the row of columns. Neither reaches a layout from a section or the root. When adding a layout class, add it to the rule that resets --alma-gap so an outer gap does not reach it.
- For a short static label, use a span with the tag class and a colour modifier or --alma-color, and put several in a tag group, a div with the tags class. Choose words that carry the meaning without the colour. A tag is not a control. A tag that links or can be pressed is a new variant, so take it through the styleguide first.
- For a close button, use a native button with the delete class, an aria-label such as Close and the × in a span with aria-hidden="true". The class only draws it. Put it in a form with method="dialog" to close the dialog around it, and follow the dismissal example in the styleguide's Buttons chapter to keep an open dialog that is not modal from covering the page.
- For a modal, follow the modal recipe in the styleguide's Modals chapter and tell the author it is outside the core because it needs invoker commands. Open a native dialog with class="card card-content" from a button with type="button", command="show-modal" and commandfor. Name the dialog by its heading, put the close button's form straight after the heading and keep the dialog outside any form. Copy the author CSS with the recipe's class renamed for the site, and keep the root overflow rule tied to that class while it is modal, never to every dialog. Explain that classic scrollbars may shift the page while it is open. Keep what readers must know outside the dialog, since the button does nothing without commands. Add no script and no popover fallback.
- For questions and answers, put native details elements directly inside a group with the accordion class, and keep the native summary and its marker. Leave out name, so each answer opens on its own. If the author wants one answer open at a time, share a name unique to that group. Explain that some browsers ignore name and that closing an earlier answer can move the new question out of view. Put the group inside a stack as one item. Add no script, ARIA or animation.
- For a short note over the page, give a card card-content the popover attribute and a unique id. Open it with a button that has type="button", popovertarget and popovertargetaction="show", and close it with a delete button inside that has type="button", popovertargetaction="hide", an aria-label and autofocus. Alma centres the open card with a gutter, caps it at 28rem and lets a long note scroll inside it. Copy the author CSS from the styleguide's Popovers chapter, which keeps the text clear of the close button's focus indicator and hides both buttons where popovers are unsupported, and tell readers that Escape closes the note. The pier-note class belongs to this recipe. Keep it or rename it in both the HTML and the author CSS. Give each note a unique id and use it in both buttons and the fallback selector. Add no other class, menu role or script.
- Let a page region set the edges and the width of a page. Do not add a wrapper with its own padding or maximum width. A child reaches further with is-wide or is-full. A region that also has the stack class spaces its children. Every direct child fills its lines, so put a button or a link inside a paragraph or a group.
- Group running text with prose. Lists there use inside markers, and figures and quotations line up with the text. Keep native numbering and check long markers in the narrowest card.
- A page region adds no space above its first child. When a page with no masthead starts with a link, follow the first link recipe in the styleguide's Page chapter and give the region a site-specific class with padding-block-start set to 1em. Keep regions that start with a masthead, and regions that follow one another, flush.
- To fill a page with a height-limited image, follow the full-width picture recipe in the styleguide's Page chapter. Give the image a site-specific class with inline-size set to 100%, a max-block-size and object-fit set to cover. Keep its alt text and width and height attributes. The crop can hide the top and bottom, so choose object-position for each picture and check that the subject stays in view in an ultrawide window.
- For a band that paints its own dark background, such as a masthead, follow the dark band recipe in the styleguide's Page chapter. Give the band its own block padding. Inside @media screen, set its background, set color-scheme to dark and restate color as var(--alma-text). Check its text, a link and a focused control on it in both schemes.
- Use columns for items that belong on one line and the grid for items that line up across rows. A row sizes its direct children, wraps them one at a time and keeps each at least as wide as its minimum. Do not add a breakpoint to stack a row. To give a column a share, use an existing size class. To add a size, set --_share on the new class and add the class to the selector that turns a share into a width, as is-half does.
- For a group that starts a new row, or halves and quarters that line up across groups, follow the recipes in the styleguide's Columns chapter. Copy the HTML into the page and the author CSS into the site's stylesheet. These classes belong to that layout. Keep a new-row marker on the first item shown. Recalculate the recipe's container thresholds if its minimum or gap changes.
- Keep the grid's auto-fit default, so a lone card fills the row. When filtered or searched results should keep their width, follow the filtered results recipe in the styleguide's Grid chapter. Give that grid a site-specific class that repeats the grid's tracks with auto-fill.
- Use card and card-content on one element for a simple panel or static notice. State the message in words even when setting --alma-color. Size an inline SVG with width and height. The reset keeps images within their containers.
- Put a table in a table-container with role="region", an aria-label and tabindex="0", and give the table the table class. Use is-bordered, is-narrow and is-fullwidth rather than page CSS for lines, compact cells and full width. Actions in the table keep their labels on one line and the region scrolls, so do not make the table's layout fixed or narrow its action column. Stripes and hover are the author's own. Check a stripe's text contrast on the actual background.
- For a known amount of work, give a plain progress element a label and write the amount beside it, outside the element, since text inside it is only fallback. Leave its look, colour and motion to the browser. For work of unknown duration, follow the status example in the styleguide's HTML elements chapter: a message in words with role="status" and no spinner or moving bar.
- Mark a toggle with aria-pressed and the current link in a set with aria-current, never with a class or a changed label. For the line inside, put the empty span from the styleguide's pressed and current example in the button or link, in every state, and let the server or the site's script change only the attribute.
- Size a control with a minimum block size and logical properties. Let long and translated labels make it taller. Keep the one-line exception inside scrolling tables.
- Preserve native behaviour, keyboard operation and visible focus, and stop nonessential motion under prefers-reduced-motion.
- Keep Alma usable by linking the stylesheet alone, with no build step or JavaScript.

## What to avoid

- Page CSS that restyles Alma components, such as .pricing .button or id selectors.
- Inline styles, except to set custom properties.
- Utility classes created for a single use.
- Copies of a component adjusted for one page.

If the author explicitly asks for a one-off, put it in the page's own stylesheet, tell them it bypasses the styleguide, and offer to turn it into a framework change later.

When you find existing page-level overrides of Alma in the project, suggest folding them into the framework through the styleguide process.

## Updating Alma

Upgrades are manual, including updates to the optional allo folder. If asked to upgrade, leave the project's copy and VERSION unchanged. Explain how the author can compare a fresh copy separately and decide which changes to carry over.
