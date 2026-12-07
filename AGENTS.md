# Custom selector tutorial

This repository contains the completed application and a Learn tutorial for developers
who know basic Enonic application and content-modeling concepts. Use the shared
`enonic-docs` skill for documentation changes.

- Target the latest stable XP 8 release. Keep sandbox setup commands version-free;
  `xpVersion` in the build is a dependency baseline, not a sandbox installation pin.
- Use the slug `customselector`, sandbox `tutorial_customselector`, standalone source
  folder `tutorial-customselector-enonic`, and app ID `com.example.tutorial.customselector`.
- Implement the selector as a `contentstudio.customselector` admin extension. Share
  CountriesNow API access with the Guillotine extension through `/lib/countries`.
- Use TypeScript for application code and YAML for XP 8 descriptors.
- Record versions actually verified in `docs/.variables.adoc` and show them in the
  Introduction's Tested versions table. Distinguish application verification from
  completing the reader's walkthrough.
- Include a representative image near the top of the Introduction showing the
  tutorial's working result. Use a current Content Studio screenshot for the selector.
- The agreed tutorial sequence is Introduction, 1 - Enonic setup, 2 - Custom selector,
  3 - External data, and 4 - GraphQL extension. GraphQL is a regular numbered chapter.
- Publish only `stable` from `master`, marked as latest in `docs/versions.json`.
  The portal destination is a new `doc` entry; do not add the old `guide` as a
  legacy version.
- Work is split into application upgrade, tutorial rewrite, and final walkthrough /
  publishing validation. All three phases have been verified locally. Publishing
  the changes remains a separate repository action.

Run `enonic project build -f` for compilation, type checking, and behavior tests.
Tests mock XP libraries; runtime verification additionally requires an XP sandbox,
Content Studio, Guillotine, and access to CountriesNow.
