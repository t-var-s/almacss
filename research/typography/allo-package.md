# Optional Allo package

Study for the [optional Allo package](../../references/roadmap.md#release-preparation) on the stylesheet at 76629e2. It compares the files [Allo v1.2.5](https://github.com/joshpuckett/allo/tree/966975b4ea954dcdbb8eabd15e4fbfa313433775) offers, measures them and tries candidate @font-face rules in Chromium, Firefox and WebKit on macOS. Nothing here is a release file. The candidate stylesheets exist only in [the study](allo-package.spec.cjs).

**Decision, 22 December 2026.** The owner chose Friendly with regular and bold obliques for the optional package. The three original files total 548,776 bytes, plus 4,433 bytes for OFL.txt and a separate stylesheet. The study compared this smaller set with the four-weight recommendation below. With two obliques, emphasis in a button uses the regular drawing. Italic headings and strong emphasis inside them share the bold drawing.

## What upstream offers at the pin

The tag v1.2.5 is commit 966975b, the commit in [UPSTREAMS.yaml](../../UPSTREAMS.yaml). The [allo-font 1.2.5](https://www.npmjs.com/package/allo-font/v/1.2.5) package on npm records the same commit as its gitHead. Every size and hash below comes from the files at that commit and matches its [SHA256SUMS](https://github.com/joshpuckett/allo/blob/966975b4ea954dcdbb8eabd15e4fbfa313433775/fonts/SHA256SUMS).

- **AlloVariable.woff2**, 953,628 bytes. Family name Allo Variable. Axes opsz 9 to 32 (default 14), wght 100 to 900 (default 400) and ROND 0 to 100 (default 50).
- **AlloVariableFriendly.woff2**, 385,428 bytes. Family name Allo Variable Friendly. The same font with ROND removed and fixed at 50, leaving opsz and wght. The comparison already caches it as dist/Allo.woff2.
- **Nine static obliques**, 737,396 bytes together. Thin 72,208, ExtraLight 80,536, Light 80,572, Oblique (400) 75,696, Medium 86,324, SemiBold 86,432, Bold 87,652, ExtraBold 87,120 and Black 80,856, each named Allo-WeightOblique.woff2. Each is a CFF font with family Allo, an italic angle of −9° and the italic bit set. The [upstream README](https://github.com/joshpuckett/allo/blob/966975b4ea954dcdbb8eabd15e4fbfa313433775/README.md#sources) says they are separate drawings cut at opsz 14 and ROND 50, not a slant axis. There is no variable italic.
- **Nine static uprights** and the same 18 faces as OTF. Not needed when the variable roman is offered.
- **Two stylesheets.** [allo.css](https://github.com/joshpuckett/allo/blob/966975b4ea954dcdbb8eabd15e4fbfa313433775/allo.css) and [allo-friendly.css](https://github.com/joshpuckett/allo/blob/966975b4ea954dcdbb8eabd15e4fbfa313433775/allo-friendly.css) map the variable roman to font-weight 100 900 and each of the nine obliques to its weight with font-style: italic, all with font-display: swap and paths under fonts/webfonts.
- **No subsets.** Upstream publishes no unicode-range or language subsets.

In fonttools 4.69.1 all of these roman and oblique files map the same 831 code points: Basic Latin, Latin-1, Latin Extended-A, part of Latin Extended Additional, about 98 Cyrillic characters, punctuation, currency, arrows and symbols, with two characters from the Greek block. They share vertical metrics (ascender 1984, descender −494, no line gap, at 2048 units per em), so switching between roman and oblique does not change line height.

## Licence and attribution

The [OFL.txt](https://github.com/joshpuckett/allo/blob/966975b4ea954dcdbb8eabd15e4fbfa313433775/OFL.txt) at the pin carries two copyright lines, Josh Puckett 2026 and The Inter Project Authors 2016, and declares no Reserved Font Name. Each font repeats both notices in its name table. The licence allows redistribution bundled with software, provided the copyright notice and licence accompany the fonts. The fonts may not be sold by themselves.

- Shipping the original files with OFL.txt beside them meets the licence. A one-line comment at the top of Alma's font stylesheet, as upstream's own stylesheets have, names the version, licence and specimen at allo.joshpuckett.me.
- Subsetting or instancing makes a Modified Version under the OFL. With no Reserved Font Name it may keep the name Allo, but it must stay under the OFL with the licence, and its bytes no longer match upstream's checksums.

**Original filenames suffice.** They state the weight and style and are unique within the folder, and keeping them lets anyone verify each file against upstream's SHA256SUMS. The family name inside a file does not matter on the web, because @font-face sets the name CSS uses. Alma's stylesheet can use its own relative path without renaming the files.

## Which oblique a weight gets

A browser picks among the faces declared for a family by the [font-weight matching rule](https://www.w3.org/TR/css-fonts-4/#font-style-matching). For a weight from 400 to 500 it first tries heavier faces up to 500, then lighter faces, then heavier ones above 500. Below 400 it tries lighter faces first, then heavier. Above 500 it tries heavier faces first, then lighter. [bolder](https://www.w3.org/TR/css-fonts-4/#relative-weights) turns 400 or 500 into 700 and Alma's 650 headings into 900.

alma.css sets text at 400, buttons at 500 and headings at 650. Fields reset to 400 with the font shorthand, and placeholders are italic. So Alma's own markup asks for italics at 400 (em, placeholders), 500 (em in a button), 650 (em or i in a heading), 700 (em in strong in text or in a button) and 900 (em in strong in a heading).

- **Two obliques, 400 and 700.** 500 gets the 400 oblique and 900 gets the 700 oblique. An em in a button is lighter than the button's label, and adding strong to an italic heading makes no visible difference to its weight.
- **Four obliques, 400, 500, 700 and 900.** Every weight Alma's markup produces gets the face upstream assigns to it, except 650, which every package maps to the 700 oblique because 650 tries heavier faces first. Author weights outside Alma's set get a different oblique than they would with all nine: 100 to 300 get 400, 600 gets 700 and 800 gets 900.
- **All nine.** Each hundred gets its own drawing. 650 still gets 700.

This differs from an earlier probe in this study with 400, 500, 600 and 700, which never requested the 600 oblique and had no face for 900.

**Measured.** In each engine, an em at each of 100 to 900 and 650 on its own page requested exactly the oblique the rule predicts, for two, four and nine obliques. A ladder of the same weights painted identical pixels to the predicted face declared alone for every weight, and different pixels from the face the rule would choose next. Setting font-synthesis: none changed nothing, so no slant or weight was synthesised. Two negative controls behaved as expected in all three engines. The roman alone was slanted by synthesis, and that slant differed from the drawn 400 oblique. A package with only the 400 oblique was emboldened by synthesis at 700.

**Real markup.** Seven elements at 388 and 720px, each on its own page, requested the oblique for its computed weight in every engine.

- An em in a paragraph and a field's italic placeholder requested the 400 oblique with any package. The placeholder computed weight 400.
- &lt;button class="button"&gt;&lt;em&gt;Guardar alterações&lt;/em&gt;&lt;/button&gt; computed 500. It requested MediumOblique with four or nine and Oblique with two.
- &lt;h2&gt;&lt;strong&gt;&lt;em&gt;Light on the Tagus&lt;/em&gt;&lt;/strong&gt;&lt;/h2&gt; computed 900. It requested BlackOblique with four or nine and BoldOblique with two.
- Strong emphasis in a paragraph or a button and an i in a heading requested BoldOblique with any package.
- Four obliques painted every element identically to nine at both widths. Two painted the button's em and the heading's strong em differently from nine at both widths, and everything else identically.

**The guide.** The current styleguide with any of the three packages linked requested only the Friendly roman and the 400 oblique in each engine.

## Byte counts

WOFF2 is already compressed. gzip at level 9 made each file slightly larger. These figures count the unmodified WOFF2 response bodies, without HTTP headers. The licence adds 4,433 bytes. These counts are separate from the CSS size budget.

- **Roman.** Friendly 385,428. Full variable 953,628.
- **Obliques.** Two, 163,348. Four, 330,528. Nine, 737,396.
- **Packages with Friendly.** Two obliques 548,776, three files. Four obliques 715,956, five files. Nine obliques 1,122,824, ten files. With the full variable roman each is 568,200 bytes more.

**A page downloads only the faces its text uses.** In these runs a face was requested only when an element on the page used it, so a page's cost depends on its content as well as the package.

- For a page that uses the roman, start with 385,428 bytes. The next three examples each add one italic face to that page.
- With an em in text, 461,124 with any package.
- With an em in a button, 461,124 with two obliques and 471,752 with four or nine.
- With strong emphasis in a heading, 473,080 with two and 466,284 with four or nine, because the black oblique is the smaller file.
- All seven real-markup elements on one page requested 3 files and 548,776 bytes with two obliques, and 5 files and 715,956 bytes with four or nine.

So four obliques cost a page more than two only where its text uses an italic at 500 or 900, and that is where two obliques paint a different weight. Nine cost a page the same as four for every weight Alma's markup produces, and add 406,868 bytes to the package for author weights at 100 to 300, 600 and 800.

## Subsetting

[allo-subsets.sh](allo-subsets.sh) repeats these with the fonttools command-line tools, using the latin, latin-ext and cyrillic ranges Google Fonts serves, keeping every layout feature and the full name table. It checks each output still carries the copyright and licence records and copies OFL.txt beside them.

- **Latin**, 231 code points. Friendly 176,784. The four obliques 35,272, 39,796, 40,456 and 37,048. Together 329,356 bytes, 54% less than the original five.
- **Latin with Latin Extended**, 422 code points. Together 464,672 bytes, 35% less.
- **Cyrillic alone**, 101 code points. Friendly 107,472.
- **Fewer axis values.** Limiting Friendly's weight to 400 to 700 gave 286,148 bytes, but Alma's markup reaches 900. Fixing opsz at 14 gave 176,852 bytes but drops the display design Allo applies to large text. Both together gave 133,516. The script keeps the source timestamp so repeated trials produce the same compressed sizes.

A unicode-range split would load only what a page's text needs, at the cost of extra files per face, a build step Alma does not otherwise have and modified fonts to keep in step with upstream. Characters outside the shipped subsets, such as Vietnamese or Cyrillic in a Latin-only package, would fall back to the next font in the stack.

## Full variable or Friendly

At the default roundness the two romans gave the same layout. A test line at 12, 14, 18, 24 and 40px, at weights 400, 650 and 700, measured the same width and height with either file in each engine. Instanced in fonttools at four locations, both had identical advance widths. Outlines matched exactly at 400 and differed by at most 0.68 of 2,048 units at 650 and 700. The browsers painted identical pixels for the 400 lines in all three engines. The 40px line at 700 in every engine, and the 24px line at 650 in WebKit, differed in their pixels while keeping the same box. Setting font-variation-settings: "ROND" 100 changed every line in the full font.

The full variable font is worth 568,200 more bytes only to a page that changes roundness. Alma exposes no roundness setting, and the obliques are fixed at a roundness of 50, so a sharp or round page would pair its roman with obliques of another roundness.

## Loading and failure

The candidate used font-display: swap as upstream does. The font response was held until after the measurement, then released, and in a separate run aborted. Visibility compares a screenshot of the paragraph with a transparent copy of it. Playwright waits for document.fonts.ready before a screenshot unless PW_TEST_SCREENSHOT_NO_FONTS_READY is set, so the check sets it while the response is held. These runs used the Friendly roman only.

- **Delayed, with swap.** In each run text was visible in the fallback at the first check, under 0.2 seconds after the request on this machine, and swapped to Allo on release.
- **Delayed, with block.** The control stayed invisible for the two seconds polled, which shows the comparison can detect invisible text.
- **Blocked.** Text stayed readable in the fallback with the fallback's width.
- **FontFace.status.** Chromium and Firefox reported loading while the font was held and error when it was blocked. WebKit reported error while a swap font was still held, and unloaded after the request was aborted. Checks should rely on painting, requests and widths, not on status.
- **Swap shift.** On macOS, where system-ui is San Francisco, a 24px pangram grew from 610.6 to 616.3px, 0.9%, when Allo arrived. Other systems' fallbacks were not measured.

The core stylesheet alone made no font requests in any engine and registered no font faces. Its paragraphs computed Allo, system-ui, sans-serif.

## Study recommendation before the decision

Offer upstream's AlloVariableFriendly.woff2, Allo-Oblique.woff2, Allo-MediumOblique.woff2, Allo-BoldOblique.woff2 and Allo-BlackOblique.woff2, unmodified and under their original names, with OFL.txt. Write Alma's own stylesheet with five @font-face rules in the family Allo: the roman at font-weight 100 900 and the obliques at 400, 500, 700 and 900 with font-style: italic, all with font-display: swap. The package is 715,956 bytes of fonts plus the licence. In these runs it painted the seven examples identically to all nine obliques.

- **Compared with two obliques.** They save 167,180 package bytes. When a button’s em is the only italic, the page saves 10,628 bytes. When regular and bold italics are already in use, adding the medium and black faces costs the full 167,180 bytes. But a button's em is set lighter than its label and a heading's strong emphasis loses its extra weight. When a heading’s strong em is the only italic, two obliques cost 6,796 bytes more.
- **Against all nine.** They match upstream's allo-friendly.css, which could then ship verbatim, and give author-chosen weights their own drawings. For Alma's own weights they cost a page the same as four, and they add 406,868 bytes to the package.
- **Against the full variable font.** It costs 2.5 times as much, lays out the same and paints the same at text weights. Its only addition is a roundness that Alma does not expose and the obliques cannot follow.
- **Against subsetting now.** It roughly halves the bytes at the cost of coverage, a build step, modified fonts and files that no longer match upstream.

**What would change this.** A new weight in alma.css, such as a 600 label, changes which obliques its markup reaches. Authors asking for light or extra-bold italics would favour all nine. A package size limit below 715,956 bytes would favour two obliques, accepting the lost distinctions. A first-load budget under 385 KB would justify a Latin subset. Alma exposing roundness would favour the full font, but its italics would need roundness too. A variable oblique or official subsets in a later Allo release would remove the main costs above.

## What the implementation should test

- **font-core-loads-none.** Serve the page from a routed http origin and record requests. The core stylesheet alone requests no font file and document.fonts is empty. File requests bypass Playwright routing in Firefox, so a routed origin is more reliable than file:// pages.
- **font-optional-italic.** With the selected regular and bold files, put an em at each weight on its own page and check that it requests the expected oblique. Compare its pixels with the expected face declared alone and with the next face the matching rule would choose, which must differ. Check that font-synthesis: none changes nothing. Keep a negative control, such as the 400 oblique alone at 700, that must show synthesis.
- **Real markup.** With the selected files an em in a button and an italic placeholder request the 400 oblique. An i in a heading and strong emphasis in that heading request the 700 oblique.
- **font-readable-while-loading.** Hold the font response and compare the paragraph with a transparent copy, with font-display: block as a control that must fail. Abort the response and check the fallback width. Do not assert FontFace.status.
- **Lazy faces.** A page without italics requests only the roman.
- **Provenance and licence.** The shipped fonts match upstream's SHA256SUMS at the pinned commit, OFL.txt is beside them and the stylesheet names the version and licence. Record the imported files in UPSTREAMS.yaml.
- **Size.** Report the font bytes separately from the CSS budget.

## Observations not tested

The core stack names Allo. Upstream's static OTF fonts have the family name Allo, while the variable fonts are named Allo Variable and Allo Variable Friendly. A reader with the static fonts installed would match the core stack by name. One with only the variable font installed would not. This follows from the name tables. No fonts were installed to try it.

## Reproducing

Run npm run compare once to cache Allo Friendly. The offline checks then need no network.

```sh
npm run research -- allo-package.spec.cjs
```

The weight, markup, guide and full variable checks need ten more files: AlloVariable.woff2 and the nine obliques. The study verifies each against the pinned hashes. Download them to a temporary directory outside the repository and outside dist.

```sh
webfonts="$(mktemp -d "${TMPDIR%/}/agent-allo-webfonts.XXXXXX")"
pin=https://raw.githubusercontent.com/joshpuckett/allo/966975b4ea954dcdbb8eabd15e4fbfa313433775/fonts/webfonts
for weight in Thin ExtraLight Light "" Medium SemiBold Bold ExtraBold Black; do
  curl -sfL "$pin/Allo-${weight}Oblique.woff2" -o "$webfonts/Allo-${weight}Oblique.woff2"
done
curl -sfL "$pin/AlloVariable.woff2" -o "$webfonts/AlloVariable.woff2"
cp dist/Allo.woff2 "$webfonts/AlloVariableFriendly.woff2"
ALMA_ALLO_WEBFONTS="$webfonts" npm run research -- allo-package.spec.cjs
```

The subset trial writes to an empty directory outside the repository.

```sh
subsets="$(mktemp -d "${TMPDIR%/}/agent-allo-subsets.XXXXXX")"
sh research/typography/allo-subsets.sh "$webfonts" "$subsets"
```

On 22 December 2026, on macOS with Playwright 1.66.0-alpha-2026-12-10, the offline run passed 12 checks and skipped 12. With ALMA_ALLO_WEBFONTS all 24 passed. Byte counts, coverage and the outline comparison came from fonttools 4.69.1. The subset sizes come from allo-subsets.sh with the same version.
