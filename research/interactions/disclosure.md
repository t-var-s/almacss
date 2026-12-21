# Which interactions worked without JavaScript?

On 20 December 2026 a standalone trial exercised the Modern Web Guidance examples with page scripting disabled in Chromium 160, Firefox 162 and Playwright WebKit 27.2. A repeat on 21 December gave the same results. The trial used the upstream examples without Alma's stylesheet. The [roadmap](../../references/roadmap.md#open-decisions) tracks the work to reproduce them in the guide.

## What worked in all three engines

- **[Dialog](https://github.com/GoogleChrome/modern-web-guidance-src/blob/ec6923b5e7d765b132bf5096f0b0b2361ddaa8d2/guides/ui-components/dialog/guide.md).** A command button opened a modal on click or Enter. The autofocus control received focus. Escape closed the dialog and returned focus after keyboard activation. A form with method="dialog" also closed it and returned a value.
- **[Popover](https://github.com/GoogleChrome/modern-web-guidance-src/blob/ec6923b5e7d765b132bf5096f0b0b2361ddaa8d2/guides/ui-atoms/viewport-aware-dropdowns/guide.md).** Both popovertarget and commandfor opened the panel. It aligned with its trigger and flipped above it near the bottom edge. Tab moved focus into the panel and Escape returned it to the trigger.
- **[Accordion](https://github.com/GoogleChrome/modern-web-guidance-src/blob/ec6923b5e7d765b132bf5096f0b0b2361ddaa8d2/guides/ui-components/accordion/guide.md).** Opening one details element closed the other with the same name.

## Differences and limits

Only Chromium prevented scrolling beneath the modal during synthetic wheel tests. WebKit did not return focus to a mouse-activated trigger. Firefox opened the accordion without the height animation.

The trial did not cover older browsers, touch, real wheel input or assistive technology. Check those separately and apply the [browser support policy](../../references/implementations.md#browser-support) when choosing which behaviours Alma can promise.
