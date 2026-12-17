# Alma implementation notes

## Local testing and continuous integration

The [specification](specifications.md) calls for checks in Chromium, Firefox and WebKit. When the first CSS fixtures are ready, use Playwright Test to run the same checks in all three browsers. Pin the test dependency in the project lockfile and use its matching browser builds. The global Playwright CLI remains optional for interactive inspection.

Keep linting and browser tests in project scripts that contributors can run locally. Revisit continuous integration once those checks are useful on every change. Any future CI service should run the same scripts. No provider has been chosen.

## Firefox startup on macOS

On 17 December 2026, Playwright CLI 0.1.26 launched Chromium and WebKit on macOS 27.2.1, but its managed Firefox 162 build exited with “Could not find profile folder.” Supplying an explicit Firefox profile directory still failed. Pointing CFFIXED_USER_HOME at a fresh temporary directory for the Firefox CLI invocation allowed Firefox to launch and run a CSS Grid check. See [Playwright issue 42768](https://github.com/microsoft/playwright/issues/42768) for a related macOS report.

When adding Playwright Test, first try the project’s pinned Firefox build with its default settings. If the same failure occurs on macOS, apply the workaround only to Alma’s Firefox launches.

1. Create a fresh temporary directory for the test run.
2. Pass its path as CFFIXED_USER_HOME in the Firefox launch environment, preserving other inherited variables. Leave the parent process, global CLI configuration and other browsers unchanged.
3. Clean up the temporary directory after Firefox exits, including when tests fail.

Recheck the default launch after Playwright upgrades. Remove the workaround once Firefox starts and runs the checks without it on affected Macs.
