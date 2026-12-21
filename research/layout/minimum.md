# What does a grid minimum promise?

Question 7 of the [CSS review](../review/css-review.md). Open the [comparison](minimum.html) from disk. Start with six Portuguese actions and change the available width from 960px to 968px. Allow room for the study’s own margins. The width control caps the collection within the available space.

**Agreed direction.** Give an ordinary grid a useful starting density. Keep 14rem provisionally for short cards. Let each collection choose a different preferred width when its content warrants one. Every item still needs to work below that width.

## Why 14rem?

The [layout experiment](layout.html) in bd49e77 used 14rem for a grid of five city cards with short summaries and a “View details” action. The same number appeared as a starting width for a text field. Commit 81f97aa brought the field into the prototype and d50e795 brought in the grid. I found no measurement explaining the original number or reason the two should change together.

The [implementation notes](../../references/implementations.md#auto-fitting-grid) explain the benefit of scaling with root text size. The [checks](../../references/tests.yaml) preserve the resulting track counts. The [specification](../../references/specifications.md) leaves the number open. [Bulma’s Smart Grid](https://bulma.io/documentation/grid/smart-grid/) starts at 9rem. The study borrows that number while holding Alma’s other rules constant.

## Inspect the moment another track fits

With a 16px root, 14rem gives each track 224px. Four tracks and three 24px gaps need exactly 968px. All three engines agreed on what happened to the same six cards.

- At 960px, three 304px cards leave 256px each after padding. All three actions fit on one line.
- At 968px, four 224px cards leave 176px each. “View details” needs about 121px, “Add to my collection” 183px and “Adicionar à minha coleção” 227px in Allo. The prototype’s Portuguese button exceeds the interior by 51px, extends past the card edge and causes horizontal overflow. Allowing the button to grow vertically keeps the action visible on two lines.
- At 1000px, the four interiors reach 184px. The English equivalent now fits on one line. The Portuguese label still wraps.

Adding space can make the contents of each card narrower. A smaller gap can do the same. At 960px with a 16px gap the fourth card already fits, leaving 180px inside. Test immediately after a track appears, including inside a sidebar or another layout. A roomy screenshot a few pixels earlier can hide a failure.

## Which compromises suit the content?

**Actions.** The Portuguese action and 48px of padding need roughly 275px to stay on one line in this example. The 18rem trial allows 288px. At 968px it gives three cards per row and keeps six cards on two rows. In Chromium the collection shrinks from 328px to 280px tall. At 900px the result reverses. With 14rem the three 284px cards already fit the label. With 18rem only two fit across and the collection grows from 280px to 432px. At a 125% root the label wraps in the three-column version even at 900px. Keeping a translated label on one line is a preference that depends on the type and the copy.

**Photographs.** At 968px, 9rem gives five thumbnails about 174px wide and one on the next row. With 14rem there are four at 224px and two below. With 18rem there are two rows of three at about 307px. For just two photos all four trials give two 472px images because auto-fit collapses unused tracks. For a contact sheet, judge whether people can identify the subject. For inspection, judge whether they can see the relevant detail. Captions and image geometry alone cannot answer either question. Load the [NASA photographs](https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?mission=AS11&roll=40&frame=5903) in the study to compare them visually.

**Field and button.** The unpadded search group needs about 332px to stay together given the prototype’s 224px field basis, a 24px gap and an 84px button. At 968px even the 18rem trial puts the button below the field. The 21rem trial keeps the pair together in two columns. That estimate depends on what the field is for. A short code and a trip search deserve separate consideration, as [GOV.UK’s text input guidance](https://design-system.service.gov.uk/components/text-input/) illustrates. If moving the button below is acceptable, there is no reason to reserve that much space.

## What should Alma decide?

The [Grid repetition rules](https://www.w3.org/TR/css-grid-2/#auto-repeat) require a fixed sizing bound for auto-repeat. With a flexible 1fr maximum, replacing the preferred minimum with min-content cannot tell Grid how many equal tracks to create. Flexbox can wrap items using their individual content sizes when alignment across rows is unimportant.

Keep native auto-fit, cap the preferred minimum at 100% and let items reflow. At 320px with a 200% root, all four trials reduce to one 320px track. The Portuguese label still needs to wrap. A larger grid minimum alone cannot protect a control in a narrow parent. The wrapping rules here are experimental and leave the control height question open.

We chose the first of two behaviours when authors provide no width.

- **A working collection immediately.** At 14rem the short action has about 55px spare inside the narrowest ordinary card. At 9rem it would have only 96px in total. Starting at 18rem or 21rem gives up useful columns for content that may never need the space. Keep the existing local override and avoid adding presets based on three examples.
- **One column until the author supplies a width.** This avoids guessing the intended density. It also makes an unconfigured collection behave like a stack even when several short cards could fit. Prefer this if representative pages routinely need overrides or if authors consistently mistake the default for a guarantee about their content.

This follows the separation between arranging items and styling their contents in [CUBE CSS composition](https://cube.fyi/composition.html) and the question of where a rule belongs in [Every Layout’s Axioms](https://every-layout.dev/rudiments/axioms/). Revisit the number if real collections across languages and fonts show a better compromise at their tightest widths. Revisit the gallery separately with an actual image selection task.

## Reproduce

The [Playwright study](minimum.spec.cjs) compares four minimums under 205 combinations per engine across Chromium, Firefox and WebKit. It checks column counts, horizontal overflow and button fit with wrapping enabled, and records the prototype failures separately. The photographs use offline placeholders of the same aspect ratio for geometry. Loading the images is optional. The tests do not establish legibility, focus visibility or usability.

```sh
npm run research -- minimum.spec.cjs
```
