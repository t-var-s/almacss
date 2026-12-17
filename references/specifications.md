# Alma

Draft for review · 16 December 2026

Alma is an open-source CSS framework for people who want to start with familiar, well-proportioned controls and layouts, then make the design their own. A developer should be able to link a stylesheet, add classes to ordinary HTML and customise the result in their own CSS.

## What Alma should feel like

Alma takes visual inspiration from [Bulma](https://github.com/jgthms/bulma). The details worth preserving are the height and padding of controls, corner radii, type scale and spacing between blocks. A button and a text input should sit comfortably side by side, and the same spacing should carry through a form or a group of cards.

The palette uses OKLCH. Start with familiar hues and adjust lightness and chroma so that colours with similar roles have a similar visual weight. Exact colour matching is unnecessary.

[Allo](https://github.com/joshpuckett/allo) is Alma’s first-choice sans-serif typeface for text, headings and controls. Keep the interface readable while the font loads, when it is unavailable and when a script needs a fallback. Code uses a separate monospace stack.

Alma is an independent project under the [MIT licence](../LICENSE). It has no dependency on Bulma. The extent of class compatibility remains open.

## Using and customising Alma

- **Use the source directly.** Linking the CSS from an HTML page should be enough. Using or customising Alma requires no compiler, build step or JavaScript runtime.
- **Start with ordinary HTML.** A class should improve the appearance of an element while preserving its native behaviour. Basic styling should require little extra markup.
- **Make local changes easy.** A developer should be able to change a component’s appearance with a single class in their own unlayered stylesheet, without matching Alma’s selector structure or using !important.
- **Keep changes local.** A colour set on a single component or a section should affect the components in that scope, including their hover and active states. The rest of the page should stay unchanged.
- **Keep the framework small.** Aim for a minified stylesheet in the tens of kilobytes. Give each public class or custom property a clear purpose and avoid generating every combination of colour, spacing and breakpoint.

## Layout

Columns use CSS Grid. Items that occupy the same tracks should line up across rows, even when their content differs in length. On narrow screens, columns should be able to stack in document order.

Use Flexbox for one-dimensional groups that wrap naturally, such as a row of buttons or tags. Each line can distribute its own space independently.

## Accessibility and appearance

- Support light and dark colour schemes. Aim for at least 4.5:1 contrast for normal text on every built-in colour pairing, including hover and active states.
- Preserve keyboard operation and visible focus indicators on interactive elements.
- Respect the preference for reduced motion by disabling nonessential transitions and animations.
- Check the result in Chromium, Firefox and WebKit. The minimum supported versions remain open.

## First prototype

Use a button, a text input, a card and a multi-row column layout to test the design. Compare proportions with Bulma 1.0.4 using the same font on both pages. Check whether a local override changes just one card, whether a custom button colour remains readable through interaction, and whether columns stay aligned as the available width changes.

These examples are a proposed starting point. The first release may cover a different set of components.

## Open decisions

- Which class names and behaviours should be familiar to people migrating from Bulma?
- How should columns share available space when no widths are specified? Should explicit spans use a twelve-track grid?
- Which browser versions should Alma support, and which features can be optional enhancements?
- How should public custom properties be named?
- How should authors specify readable foreground colours for custom backgrounds?
- Should Alma ship Allo font files or leave loading them to the site author?

The [exploration notes](plans/exploration.md) contain the research, implementation ideas and candidate checks behind this draft.
