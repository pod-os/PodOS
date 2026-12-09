# PodOS testing strategy

## PodOS core

### Unit tests

Unit tests only test a single class or function, everything else is mocked.

Naming convention: `*.spec.ts`

### Integration tests

Test the integration with other components. May use a real rdflib store and
verify against its contents. Network requests are mocked by mocking the `fetch`
function.

Naming convention: `*.integration.spec.ts`

## PodOS elements

### Unit Tests

Unit tests only test a single component, everything else is mocked. The
component under test needs to be imported explicitly:

```ts
import "./pos-label";
```

Unit tests are configured to use the
[Stencil Vitest Plugin](https://github.com/stenciljs/vitest#stencil-vitest-plugin),
so that changes compile on the fly and dependencies can be mocked.

Unit tests that target plain functions / classes and do not need a DOM can be
run with plain node.

Naming conventions:

- `*.spec.tsx` for component unit test, using a dom environment
- `*.spec.ts` for unit tests, that only need a node environment
- `*.dom.spec.ts` for unit tests that don't render components, but still need a
  dom environment

### Integration Tests

Integration tests verify a component in integration with other components (e.g.
a real `pos-app` / `pos-resource` around it) and with `@pod-os/core`. The tests
are very close to the real behaviour, but they run within `happy-dom` and not a
real browser. Network requests are mocked using a mock service worker provided
by [msw](https://mswjs.io).

The tests run against a compiled bundle, so after every change to the production
code, a build has to be done. The bundle embeds `@pod-os/core`, so after
changing core, rebuild core first, then elements. All custom elements provided
by the bundle can be used in the test without any imports.

Naming convention: `*.integration.spec.tsx`

### End-to-end tests (E2E)

End-to-end tests (E2E) verify the component behaviour in a real browser with a
real Solid Pod. Those tests are meant to test common combinations of PodOS
elements that people might use in custom dashboards and the features of the more
complex [PodOS tools](../../elements/tools).

Component-level E2E tests close the gap left by integration tests: integration
with a real Pod and a real browser.

Each test renders a minimal page and runs it against an in-memory Solid Server.
Tests deploy their own fixtures and control access rights via real ACLs.

Naming convention: `*.e2e.ts` in an `e2e/` folder next to the component under
test.

## PodOS apps

### End-to-end tests (E2E)

Application-level E2E (`apps/tests`): the full PodOS Browser app, with sign-in,
navigation and cross-component flows. These E2E tests run a real browser against
the application as it will be deployed. Compared to the E2E tests of PodOS
elements they do not need to test every detail of a tool or component in use.
They focus on the surrounding application behaviour, like search and navigation,
sign-in, service-worker integration and complex workflows.

Both levels are acceptance tests from the user's perspective and follow the same
style (see below). They cover the happy path only: edge cases, error states and
timing details belong at the unit and integration levels.

#### Page objects

E2E tests interact through page and component objects
(`apps/tests/page-objects/`):

- **Describe every locator.** Locators a test acts on carry `.describe("...")`
  with a semantic name from the user's perspective ("Edit button", "Editor") —
  the name reads as the object the user works with, not the DOM role it happens
  to have.
- **Extract page and component objects.** Repeated DOM detail moves into a page
  object; a component with its own locators is a component object. Tests speak
  in intention (`editor.replaceContent(...)`), not in locators.
- **Children are obtained through their owner.** A popup or menu belonging to a
  UI element is exposed as a child of that element's page object
  (`editor.mentionMenu()`), never instantiated in the test. Mounting details
  (e.g. a popup attached to `document.body`) are the object's concern.
- **Scope assertions to the containing object.** Assert content where it lives
  (`editor.link(...)`), not against the whole page — a match elsewhere must not
  pass the assertion.


## Writing acceptance tests

E2E tests (both for elements and apps) are acceptance tests from the user's
perspective:

- **Speak user intention.** Test and step names describe what the user wants
  ("the user can follow the link to visit the mentioned thing"), never the
  mechanics ("clicking a button"). Condense steps that form one user action.
- **No technical steps.** A test neither probes the served bundle (e.g.
  `customElements.get(...)`) nor verifies environment prerequisites — choosing
  the right config (see above) is that job.
- **Feature placement.** A test belongs to the spec file of the UI surface it
  exercises: a markdown-editor feature goes into `markdown-editing.spec.ts`, not
  into a spec file of its own.