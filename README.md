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
fixtures that create the sample project and content automatically. The main
walkthrough works without caching, and the GraphQL chapter supports either path.
The application upgrade, chapter rewrite, browser
walkthrough, and local publishing checks are complete.

## Build and run

From this checkout, create an isolated sandbox with the latest available XP 8 and
the Essentials apps. No runtime version flag is needed:

```sh
enonic sandbox create tutorial_customselector -t essentials
```

Accept starting the sandbox when prompted. Then link this checkout to it:

```sh
enonic project sandbox tutorial_customselector
```

Start development mode:

```sh
enonic dev
```

If the sandbox already exists, start with `enonic project sandbox`. The build uses
the sandbox JDK and downloads its own Node.js. Development mode starts the linked
sandbox, builds and deploys the application, and watches for source changes.
Leave it running to automatically build and deploy your edits. Restart development
mode after changing Enonic libraries. Its XP dependency baseline is recorded
separately in `gradle.properties`.

For a full verification build, including TypeScript checks and 19 behavior tests,
run this from a second terminal in the application folder:

```sh
enonic project build
```

Open [Content Studio](http://localhost:8080/admin/com.enonic.app.contentstudio/main),
select the **Custom selector tutorial** project, and open **John Doe**. Norway is
already selected. The saved country name is the selector's ID.

On startup, `main.ts` creates the Public `customselector` project with this app
assigned and loads the John Doe fixture into its draft branch. Existing project
settings and content are preserved on restart or redeploy. A missing `/john-doe`
is recreated; the fixture is not published automatically. If a project with the
same identifier exists without this application assigned, initialization skips it
and logs a warning. Assign the app yourself and restart it to load the fixture.

The step-by-step tutorial starts from a separate starter application and teaches
project and content creation manually; it does not require these startup fixtures.

Press `Ctrl+C` to stop the watcher, then stop the sandbox with `enonic sandbox stop`.
Resume from this checkout with `enonic dev`. Only one CLI-managed sandbox can run
at a time.

## Application verification

The [Tested versions table](docs/index.adoc#tested-versions) lists the release lines
used to verify the tutorial. Documentation uses minor version lines such as
`8.1`, without testing dates or patch versions.

Build dependencies are specified in the Gradle configuration and
`gradle/libs.versions.toml`; npm dependencies are locked in `package-lock.json`.

The browser walkthrough used a fresh Essentials sandbox and the current
`starter-ts`. It covered project creation and application assignment, the five
static options, saving and reopening `/john-doe`, live case-insensitive search,
loading additional result pages, and restoring the saved Norway selection.
Both documented queries ran in Query Playground. The extended query returned
Norway and 1,275 cities, including Oslo, without GraphQL errors. The API supplied
222 countries at verification time; these external lists can change.

The chapter builds passed the starter's type checks, lint, and four tests. The
completed repository also passes the full application build, including all 19
behavior tests.

The TypeScript flag proxy was verified in Content Studio with its default CSP.
The saved Norway selection and all four `nor` search results loaded SVG images
through the sandbox origin, with successful responses and no CSP violations.

A fresh Essentials sandbox also verified startup fixtures: installing the app
created the project and John Doe, GraphQL returned the sample data, and Content
Studio opened the Person form with Norway and its flag. Redeployment preserved
the content's ID and data. Tests also cover edited content, existing project
settings, missing sample content, and a project without this app assigned.

## Publishing verification

`docs/versions.json` publishes only `stable` from `master`, marked as the latest
version. This is the rewritten XP 8 tutorial for the new `doc` destination
configured in Content Studio. The old `guide` is not included as a legacy version.
The destination content type and location are configured in the developer portal,
not in the version manifest.

All five pages rendered with the publishing workflow's Docker image and AsciiDoc
options. Checks covered source includes, navigation, internal anchors, shared
attributes, images, task structure, and external documentation links.

The repository's default branch is `master`; its documentation workflow is active,
the `gh-pages` branch exists, and the organization supplies
`DEVELOPER_PORTAL_WEBHOOK_SECRET` to this repository. The workflow rebuilds on
documentation changes and changes to application sources included by the chapters.
It explicitly grants the token permission to update `gh-pages`.

No push, workflow dispatch, or portal publication was performed during validation.
The remote generation and portal import must be checked after publishing the changes.

For the verification project's `/john-doe` record, the query is:

```graphql
{
  guillotine(project: "customselector", branch: "draft") {
    get(key: "/john-doe") {
      ... on com_example_tutorial_customselector_Person {
        data {
          firstName
          lastName
          country
          countryDetails {
            country
            cities
          }
        }
      }
    }
  }
}
```

Run this in Query Playground as a signed-in user with access to the project.
CountriesNow is an external dependency. Failed or malformed responses are not
cached; the selector returns a controlled error, while city lookup failures surface
as GraphQL field errors. Country and city results are cached separately for one hour.
