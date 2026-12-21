# How long is a line of prose?

The [text group](../../references/implementations.md#text-group) uses 32em. A common width in em keeps the measure tied to the local font size. The [handoff](../review/handoff.md#fourth-finding--the-inset-and-the-measure-the-studies-used-still-hold) compares languages, typefaces and units.

## Choosing the measure

The measure was first tried on nine paragraphs of the specification, each of at least 250 characters, at a 1440px viewport and a 16px root, in Allo Friendly and system-ui in all three engines. Only full lines were counted. At 60rem they averaged 126 to 129 characters and the longest reached 137. At 32em they averaged 65.6 with Allo and 66.6 with system-ui, and the longest had 74. At 52ch the averages ran from 65.1 to 68, because a [ch is the advance of the zero](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length#ch), which is wider than many letters and spaces. These are samples. Wording, typeface, script and wrapping all move the result.

## Applying it to the guide

**Running text at Alma's measure.** Each note and each property description has the prose class, so the [text group](../../references/implementations.md#text-group) gives it 32em of its own text, 480px at the guide's 15px. The guide's own limit of 72ch is gone. With it the notes averaged 86 to 96 characters on full lines and reached 102, and the descriptions averaged up to 121 and reached 127 at a 1700px window. They now average 59 to 66 and reach 74 at most. WebKit breaks its lines earlier under text-wrap set to pretty, which is the 59. Where the window is wider than the measure the page is 4 to 5% taller, 14469px for 13775px at a 1440px window and 16868px for 16192px at 800px. At 390px the window is already narrower than the measure and nothing moves. This is the first of Alma's classes the chrome uses. The [specification](../../references/specifications.md#styleguide) asks its layout to use Alma's components where it can, and the page region and the stack are not used yet.

The [guide checks](../../tests/chrome.spec.cjs) measure the examples across viewport widths. See the [roadmap](../../references/roadmap.md#owed-to-the-guide) for the remaining work on the guide's layout.
