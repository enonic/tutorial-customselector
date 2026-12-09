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
- Keep the build identical to the current `starter-ts` (Gradle, tsdown, tsconfig
  files, lint, and Jest), adding only what the tutorial tells readers to add.
  Write tests the starter's way, as Jest tests under `src/jest/server`.
- Write for frontend developers working in TypeScript and JavaScript. Prefer the
  simplest supported Enonic libraries, conventions, and extension mechanisms that
  achieve the learning objective. Keep dependencies and infrastructure minimal.
  Do not introduce Java, OSGi, or platform internals when a supported TS/JS
  approach exists. If none exists, explain the limitation before expanding scope;
  reconsider the example rather than turning it into a platform-development lesson.
- Serve flag images through the TypeScript admin extension using the HTTP Client
  library. Keep Content Studio's default CSP; describe manual CSP configuration
  as an alternative requiring setup on each installation.
- The completed app seeds the Public `customselector` project and draft John Doe
  from `main.ts`. Preserve existing content and project settings on startup; skip
  a conflicting project without this app assigned. Keep fixture setup out of the
  step-by-step tutorial, which teaches manual project and content creation.
- Refer to extension code as an implementation or a JavaScript/TypeScript module.
- Teach fetching, search, pagination, and verification before an optional caching
  optimization in the external-data chapter. Both paths must support the GraphQL
  chapter. The completed application includes the caching optimization.
- Keep intermediate chapter listings as TypeScript files under `src/steps/<chapter>/`,
  mirroring their resource paths, and include them from the chapters. They are
  type-checked and tested with the application but not packaged in it.
- Do not add instructions for stopping or switching sandboxes; the CLI asks
  whether to stop a running sandbox when another one starts.
- Put each independently runnable shell command in its own code block, including
  version checks, directory changes, builds, and deployments. Readers copy and run
  individual code blocks from the developer portal.
- Use `enonic dev` throughout the numbered chapters to automatically build and
  deploy saved source changes, including Guillotine extensions. Restart it after
  Gradle dependency changes; refresh Query Playground to load schema changes.
  Describe this to readers as changing Enonic libraries and explain that it
  requires restarting the build process.
  Keep tutorial commands suited to interactive use, without automation-only `-f`
  flags or redundant manual build/deploy steps.
- Record verified release lines in `docs/.variables.adoc` and show them in the
  Introduction's Tested versions table. Use minor version lines such as `8.1`;
  use major-only lines only when compatibility across the major is established.
  Omit testing dates and exact patch versions from documentation and the README.
  Distinguish application verification from completing the reader's walkthrough.
- Include a representative image near the top of the Introduction showing the
  tutorial's working result. Use a current Content Studio screenshot for the selector.
- The agreed tutorial sequence is Introduction, 1 - Enonic setup, 2 - Custom selector,
  3 - External data, 4 - Adding icons, and 5 - GraphQL extension. GraphQL is a regular numbered chapter.
- Keep Demo unnumbered after the chapters. Use `demo_customselector` and
  `demo-customselector-enonic` to isolate it from the walkthrough, retaining the
  same application ID and content project identifier in the separate sandbox.
  Clone this repository and use `enonic project deploy` for a single build and
  deployment. Let its prompts create/select and link the demo sandbox with the
  Essentials template; do not add separate sandbox creation/link commands or
  use `enonic dev` in the demo.
- Start each chapter with one introductory paragraph, then use a heading to
  introduce technical context or the first task.
- Publish only `stable` from `master`, marked as latest in `docs/versions.json`.
  The portal destination is a new `doc` entry; do not add the old `guide` as a
  legacy version.
- Work is split into application upgrade, tutorial rewrite, and final walkthrough /
  publishing validation. All three phases have been verified locally. Publishing
  the changes remains a separate repository action.

Run `enonic project build -f` for compilation, type checking, and behavior tests.
Jest tests mock XP libraries; runtime verification additionally requires an XP sandbox,
Content Studio, Guillotine, and access to CountriesNow.
