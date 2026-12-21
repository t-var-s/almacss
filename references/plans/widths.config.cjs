// npm test -- --config references/plans/widths.config.cjs
module.exports = {
  ...require('../../playwright.config.cjs'),
  testDir: __dirname,
  testMatch: ['layout.spec.cjs', 'widths.spec.cjs', 'scope.spec.cjs', 'stacking.spec.cjs', 'subgrid.spec.cjs', 'columns.spec.cjs', 'grid-only.spec.cjs', 'responsive-tracks.spec.cjs', 'spans.spec.cjs', 'fill.spec.cjs', 'baseline.spec.cjs', 'rounding.spec.cjs', 'minimum.spec.cjs', 'multiline.spec.cjs', 'spacing.spec.cjs', 'controls.spec.cjs', 'page.spec.cjs', 'dashboard.spec.cjs', 'rows.spec.cjs', 'access.spec.cjs', 'handoff.spec.cjs'],
  reporter: 'line',
}
