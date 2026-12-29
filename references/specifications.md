# Alma

Alma is a modern no-build CSS framework for people who want to start with familiar, well-proportioned controls and layouts that they can override as needed. With an LLM agent, Alma also becomes a starting point for building your own CSS framework. It targets baseline newly available features with fallbacks for core functionality.

## What Alma should feel like

Alma takes visual inspiration from [Bulma](https://github.com/jgthms/bulma). The details worth preserving are the height and padding of controls, corner radii, type scale and spacing between blocks. A button and a text input should sit comfortably side by side, and the same spacing should carry through a form or a group of cards.

The palette uses OKLCH. Start with familiar hues and adjust lightness and chroma so that colours with similar roles have a similar visual weight. Exact colour matching is unnecessary.

[Allo](https://github.com/joshpuckett/allo) is Alma’s first-choice sans-serif typeface for text, headings and controls. Keep the interface readable while the font loads, when it is unavailable and when a script needs a fallback. Code uses a separate monospace stack. The main stylesheet names Allo without loading it. Alma also distributes Allo’s font files with their licence and an optional stylesheet that loads them, so authors can opt in with one more link.

Alma is an independent project under the [MIT licence](../LICENSE). It has no dependency on Bulma. Where Alma has a component equivalent to one in Bulma and it behaves the same way, it uses Bulma’s class names so the markup feels familiar to people coming from Bulma. Alma does not promise drop-in compatibility and leaves out Bulma’s helper classes.

## Using and customising Alma

- **Use the source directly.** Linking the CSS from an HTML page should be enough. Using or customising Alma requires no compiler, build step or JavaScript runtime.
- **Start with ordinary HTML.** A class should improve the appearance of an element while preserving its native behaviour. Basic styling should require little extra markup.
- **Make local changes easy.** A developer should be able to change a component’s appearance with a single class in their own unlayered stylesheet, without matching Alma’s selector structure or using !important.
- **Keep changes local.** A colour set on a single component or a section should affect the components in that scope, including their hover and active states. The rest of the page should stay unchanged.
- **Name public properties clearly.** Public custom properties start with --alma- and are documented as part of Alma’s stable interface. Other custom properties are internal and may change between versions.
- **Keep the framework small.** Aim for a minified stylesheet in the tens of kilobytes. Give each public class or custom property a clear purpose and avoid generating every combination of colour, spacing and breakpoint.
- As an open-source project, Alma currently only accepts issues, no pull requests.

## Layout

Use CSS Grid where items should line up across rows. A collection fits as many equal columns as its width allows, and items in the same column share their edges even when their content differs in length.

Use Flexbox for one-dimensional groups that wrap naturally. Columns are such a group. Columns without a specified width share their row equally, and sized columns take a fraction of the row, as in Bulma. A column that would become too narrow moves to the next line, so on narrow screens columns stack in document order. A row of buttons or tags wraps the same way at its items' natural widths. Each line distributes its own space independently.

## Accessibility and appearance

- Support light and dark colour schemes. Aim for at least 4.5:1 contrast for normal text on every built-in colour pairing and on custom colours, including hover and active states. Alma derives a readable text colour from any background, and authors can choose their own with one optional custom property.
- Preserve keyboard operation and visible focus indicators on interactive elements.
- Respect the preference for reduced motion by disabling nonessential transitions and animations.
- Check the result in Chromium, Firefox and WebKit. The core relies only on features that are Baseline widely available when a version is released. Newer features may be used as enhancements if the page stays usable and readable without them.

## Styleguide

Alma documents itself with a styleguide, starting with the first prototype. Its main page brings every styled element together in one place. It starts with ordinary HTML elements without classes, then shows each component with its colours, sizes and states. Readers can switch between the light and dark schemes. Each example shows its markup next to the rendered result, ready to copy.

The styleguide is how the current look of the framework is validated. Alma’s own releases are compared automatically with Bulma, but once a design moves away from Bulma, the styleguide serves the author’s own judgement of how Alma should look.

The styleguide uses Alma the way an author would. Its pages link the same stylesheet an author would link. Styles for the styleguide’s own layout must not change how Alma’s elements and components look, and that layout uses Alma’s own components where it can. Any scripts or build tools the styleguide needs belong to the documentation and never become a requirement for using Alma.

The styleguide also demonstrates the promises in this specification: a local override that changes just one card, a custom colour that stays readable on hover and when pressed, and a grid that stays aligned as the available width changes. The same pages serve as the test pages for the browser checks and for comparing proportions with Bulma 1.0.4, using the same font on both sides.

The styleguide starts as a single page and can grow into several pages as Alma covers more components.

### First version

The first version of the styleguide covers a button, a text input, a card, a row of columns and a grid. These examples are a proposed starting point. The first release may cover a different set of components. Alma should attempt to have element coverage close to that of Bulma.

### Interactions without JavaScript

While Alma is not exhaustive in providing every kind of interface element, it should leverage all the modern HTML/CSS affordances that provide interactions without the need for JavaScript. This includes accordions, modals, close buttons, popovers, carousels, masonries, etc.

## Building your own Alma with an agent

Alma is also a framework for building your own CSS framework with an agent. Alma ships an agent skill in the open Agent Skills format that explains how, starting with getting Alma’s stylesheet and styleguide into a project, and following the same process used to develop Alma itself.

- **Use custom properties first.** Colours, spacing, radii, typefaces and other values that public custom properties can express are changed through them, for the whole site or for one section, without touching the framework.
- **Beyond that, change the framework, not the page.** When a page needs something custom properties cannot express, such as a new component, a new variant or a different structure, the agent does not add a local override. It goes back to the styleguide, decides on a class or change to an existing component that makes sense in general, and only then applies it where it was needed.
- **Validate in the styleguide.** A change to the framework can affect all of Alma, so the agent shows it in the complete styleguide and the author checks that everything still looks right, not just the page that prompted it.
- **One framework, not a pile of exceptions.** As customisations accumulate, the styleguide remains the single place that shows the framework as it is.
- **Alma follows the same process.** Alma’s own development puts every change through the styleguide first. The skill is tested in a separate project, so agents developing Alma never mistake themselves for Alma’s users.

## Background

The [exploration notes](../research/review/exploration.md) contain the research, implementation ideas and candidate checks behind this draft.
