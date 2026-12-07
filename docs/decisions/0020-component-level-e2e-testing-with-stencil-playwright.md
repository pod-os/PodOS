# Component-level E2E testing with @stencil/playwright

## Status

draft

## Context and Problem Statement

Currently, E2E tests only exist for the final app, such as PodOS Browser. At component level, there are only unit tests and integration tests. Not all elements are part of the browser app (for example, pos-switch / pos-case), because elements like these target dashboard builders. While integration tests can cover several scenarios, combinations of multiple elements to build custom dashboards are not yet properly tested end-to-end.

Also, testing the functionality of single PodOS tools through the whole PodOS Browser app is sometimes overkill. PodOS tools are self-contained and can work outside PodOS Browser in a simpler setup. Therefore, it should be possible to set up custom HTML dashboards and test them in a real browser.

In addition, the PodOS Browser E2E tests require a full Solid server, which is intentional: running against a real server is part of the end-to-end testing strategy. Component tests, however, look at the front end in isolation and can therefore mock the network layer, which makes them easier to set up. The complex setup is also the reason why E2E tests do not run in the continuous integration pipeline yet, which is suboptimal.

## Decision Drivers


## Considered Options


## Decision Outcome


