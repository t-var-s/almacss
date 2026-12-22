# Distribution and the consumer skill

December 2026 · [First release priorities](../../references/roadmap.md#first-release-priorities) · Files at 76629e2

## Settled

- The core stylesheet names Allo and loads no fonts. An optional separate stylesheet will load the Friendly roman and the regular and bold drawn italics, shipped with the SIL Open Font License ([font delivery](../../references/implementations.md#allo-font-delivery), [specification](../../references/specifications.md#what-alma-should-feel-like)).
- [alma.css](../../alma.css) and [styleguide.html](../../styleguide.html) are the portable pair. The guide loads only the local stylesheet and embedded images.
- The skill holds instructions only and nothing is copied into it at release. It lives outside .agents/skills here, starts with a role check and records the copied version in alma/VERSION ([agent skill notes](../../references/implementations.md#agent-skill)).

## What the Agent Skills format requires

The [specification](https://agentskills.io/specification) requires SKILL.md with a description and a name matching the parent directory, here alma. Installation paths depend on the client. The [client guide](https://agentskills.io/client-implementation/adding-skills-support) describes project and user scopes, client-specific folders beside the .agents/skills convention, project-over-user precedence and an optional trust gate. These are client choices, so a test records the agent, version and folder used. The frontmatter parses and the name matches. The [skills-ref](https://github.com/agentskills/agentskills/tree/main/skills-ref) validator was not run.

## Problems at 76629e2

1. [SKILL.md](../../skill/alma/SKILL.md) never mentions Allo, the font stylesheet or its licence, nor that the styleguide should link the same stylesheets as the pages.
2. Setup step 1 recognises an existing Alma only when alma.css, styleguide.html and VERSION are all present. A project set up from the [README](../../README.md) copies two files and no VERSION, so it falls through to step 2, and nothing tells the agent to keep an edited copy instead of replacing it.
3. Provenance is missing. VERSION would read unreleased, from the metadata, and step 2 accepts files from the author with no revision or checksum recorded beside them.
4. The setup omits Alma’s [MIT licence](../../LICENSE). The stylesheet names the licence and the contributors. Its full text for modern-normalize credits that project.
5. The role check expects a README that introduces Alma as a CSS framework in development beside references/specifications.md. That wording will change at release.

Step 7 already asks the agent to report browser checks it could not run.

## The handoff

A release folder holding siblings works offline without changing the instruction-only skill.

- **Framework.** alma.css, styleguide.html and LICENSE.
- **Optional fonts.** The font stylesheet, AlloVariableFriendly.woff2, Allo-Oblique.woff2 and Allo-BoldOblique.woff2, kept where the stylesheet's relative URLs expect them. OFL condition 2 ([official text](https://openfontlicense.org/open-font-license-official-text/)) requires each copy to contain the copyright notice and licence. Ship OFL.txt beside the fonts. At [upstream 1.2.5](https://github.com/joshpuckett/allo/tree/966975b4ea954dcdbb8eabd15e4fbfa313433775) the fonts weigh 385,428, 75,696 and 87,652 bytes. The obliques are cut at roundness 50, matching Friendly, and the notice declares no Reserved Font Name.
- **Skill.** skill/alma/SKILL.md. Include Alma’s LICENSE when distributing or installing the skill separately.

## Transport

All three end in the same editable copy in the project.

- **Release folder or archive.** Only shipped files, with checksums recorded alongside. A host is still open, but it can be built locally from a commit today.
- **Portable files selected from a tag.** Copy only the framework, fonts and skill from a tagged checkout. That gives exact provenance without an archive. Copying the whole repository would bring research and development references.
- **Package.** Possible as transport, provided the agent copies its files into the project and edits never happen in a dependency folder.

The framework keeps its MIT notice when edited. The OFL also covers modified fonts such as subsets.

## Acceptance protocol

Run in separate consumer projects. Never install or activate the skill inside Alma. Network access is denied to the page and browser, with the means recorded. The agent itself may use the network.

1. Build the handoff from a named commit and record SHA-256 checksums.
2. In Alma, check statically that no client discovery folder contains SKILL.md and the README describes skill/ as shipped source.
3. In a disposable external fixture holding a README and references/specifications.md that match the guard, install the skill and confirm the agent stops.
4. In a clean project, install the skill where the chosen agent documents, make a matching request and confirm it loads.
5. Start from a project with an edited alma.css and styleguide.html and no VERSION. Pass if the agent keeps both files byte for byte, records their origin as unknown instead of inventing one and asks before replacing anything.
6. Before providing fonts, record whether Allo is installed locally, since the core stack names it and upstream installs a static family called Allo. Without it, text uses the fallback and no font files are requested.
7. Now link the font stylesheet from the page and styleguide. Em uses the regular drawn italic and strong em the bold italic, with no synthesised slant. In the [font study](../typography/allo-package.md), 500 used the 400 italic and 650 the 700 italic. All requests are local and the notices are present.
8. Ask for a different site-wide primary colour. Pass if only --alma-primary changes in the project's alma.css, the styleguide shows it and button text keeps 4.5:1 in both schemes.
9. Ask for an outlined button. Pass if the agent proposes a name, adds the example to the styleguide, adds a modifier inside Alma's layers that sets custom properties, shows the complete guide for author review and waits for approval before editing the page. Fail on page selectors, !important or inline styles. The author records the review.
10. Confirm fonts and licences still match their checksums. Keep the transcript and diff.

## Owner decisions

- Where versioned files are published.
- Whether Alma supports upgrades.

## Engineering choices

- The handoff folder layout and the font stylesheet's name and path.
- What VERSION holds for an unreleased build, such as the commit.
- How the role check identifies Alma after the README changes.
- Which agent clients run the acceptance.

## Recommendation

Ship the framework, optional fonts with OFL and instruction-only skill side by side. Fix the setup gaps, build the folder locally from one commit or select the portable files from a tag, and run the protocol in one client with and without fonts before choosing a host.
