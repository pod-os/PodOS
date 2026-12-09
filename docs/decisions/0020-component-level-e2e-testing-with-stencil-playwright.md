# Component-level E2E testing with @stencil/playwright

- Status: accepted, supersedes [0004-no-stencil-e2e-tests.md](0004-no-stencil-e2e-tests.md)
- Deciders: [Angelo Veltens](https://angelo.veltens.org/profile/card#me)
- Date: 2026-12-09

## Context and Problem Statement

Currently, E2E tests only exist for the final app, such as PodOS Browser. At component level, there are only unit tests and integration tests. Not all elements are part of the browser app (for example, pos-switch / pos-case), because elements like these target dashboard builders. While integration tests can cover several scenarios, combinations of multiple elements to build custom dashboards are not yet properly tested end-to-end.

Also, testing the functionality of single PodOS tools through the whole PodOS Browser app can be overkill. PodOS tools are self-contained and can work outside PodOS Browser in a simpler setup. E2E tests on that level require a full build of the app. A workaround running the tests against the Stencil dev server exists, but goes against the idea of app level e2e tests that test the app as deployed.

In addition, the PodOS Browser E2E tests use a full file-based Solid server. The server has to provide the files for each testing scenario. Test that manipulate or create resources pollute the file system. Running tests in parallel has to be coordinated to prevent test pollution. Cleanups are currently done manually after executing the tests and the tests are only run locally, not in the CI pipeline.

Since decision [0004-no-stencil-e2e-tests.md](0004-no-stencil-e2e-tests.md) several Stencil major versions where released, including a modernization of the E2E setup using Playwright, which mitigates the problems described in the old decision record.


## Decision Drivers

- tools (like `pos-tool-source-editor`) should be easily end-to-end testable in isolation without building and running the full PodOS Browser
- we want to be able to test element combinations used in custom dashboards in a real browser
- we want to run e2e tests in parallel and isolated from each other
- e2e tests must be easy to run and debug
- test fixtures need to be easy to set up and defined close to the test that need them 
- e2e test must run in the CI pipeline

## Considered Options

1. stick with the existing app-level e2e test setup
2. Follow the current E2E testing approach [recommended by Stencil](https://stenciljs.com/docs/testing/playwright/e2e-testing), with 
   1. network mocked using [playwright routes](https://playwright.dev/docs/api/class-route)
   2. a real Community Solid Server
      - file-based vs. in-memory
      - auth disabled vs. real Web Access Control (WAC)

## Decision Outcome

The existing app-level E2E tests will be complemented by component-level E2E tests as recommended by Stencil. In future only use-cases that require a full app will be tested on app level. We use a real Community Solid Server including Web Access Control, but with data kept in memory and isolated between tests.

### Positive Consequences 

- tools can be tested on their own
- element combinations that we expect to be used in custom dashboards can be tested
- automatic cleanup due to in-memory data
- The tests manage their own fixtures
- E2E tests can be included in the CI pipeline
- Playwright tests are easy to run and debug using the Playwright UI
- faster feedback from e2e tests, before the component is integrated and built with the Browser app.

### Negative Consequences

- Two levels of E2E testing need to be separated and explained to new developers
- Existing app-level E2E tests might fit better on the elements level and need to be migrated in the future
- only test against the dev build, not the production bundle
- @stencil/playwright is quite jung (pre 1.0) and might have bugs