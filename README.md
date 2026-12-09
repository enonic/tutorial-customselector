# Custom selector tutorial

An Enonic XP 8 application with a country selector backed by CountriesNow and a
Guillotine extension that resolves the selected country's cities.

The tutorial starts with an [Introduction](docs/index.adoc), followed by five
numbered chapters:

1. [Enonic setup](docs/setup.adoc)
2. [Custom selector](docs/custom-selector.adoc)
3. [External data](docs/external-data.adoc)
4. [Adding icons](docs/adding-icons.adoc)
5. [GraphQL extension](docs/graphql-extension.adoc)

To try the finished application first, follow the [Demo](docs/demo.adoc).

The walkthrough starts from the current TypeScript starter; this repository holds
the completed application, including the optional caching optimization and startup
fixtures that create the sample project and content automatically. Intermediate
chapter listings live in `src/steps` and are checked by the same build.

## Build

Run a full build, including TypeScript checks and behavior tests:

```sh
enonic project build
```

The build uses the sandbox JDK and downloads its own Node.js. Tests mock XP
libraries; to run the application in a sandbox, follow the [Demo](docs/demo.adoc).

## Versions

The [Tested versions table](docs/index.adoc#tested-versions) lists the release lines
used to verify the tutorial. Build dependencies are specified in the Gradle
configuration and `gradle/libs.versions.toml`; npm dependencies are locked in
`package-lock.json`.

## Publishing

`docs/versions.json` publishes only `stable` from `master`, marked as the latest
version. The destination on the developer portal is configured in the portal, not
in this repository.
