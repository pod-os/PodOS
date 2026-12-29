# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## 0.47.0

### Added

- [pos-html-fragment](https://pod-os.org/reference/elements/components/pos-html-fragment/): New element that renders sanitised HTML fragments.

### Fixed

- [pos-tool-source-editor](https://pod-os.org/reference/elements/tools/pos-tool-source-editor/): After updating RDF sources, the new data will be shown in other tools, like the data tool
- [pos-markdown-document](https://pod-os.org/reference/elements/components/pos-markdown-document/): After changing document contents, the updated metadata (e.g. last modified, file sizes) will show up in the data tool

## 0.46.0

### Added

- [pos-save-status](https://pod-os.org/reference/elements/components/pos-save-status/): New element to render a save status indicator
- [pos-tool-source-editor](https://pod-os.org/reference/elements/tools/pos-tool-source-editor/): New tool to edit the source code of a document using [CodeMirror](https://codemirror.net/)
  - syntax highlighting for Markdown and turtle documents
  - Uses the VS Code theme matching the user's preferred color scheme (dark / light)
- [pos-type-router](https://pod-os.org/reference/elements/components/pos-type-router/): Now offers `pos-tool-source-editor` for RDF and Markdown documents

### Changed

- [pos-new-thing-form](https://pod-os.org/reference/elements/components/pos-new-thing-form/) can create a new thing without needing to specify a type

### Fixed

- [pos-dialog](https://pod-os.org/reference/elements/components/pos-dialog/), [pos-add-new-thing](https://pod-os.org/reference/elements/components/https://pod-os.org/reference/elements/components/pos-add-new-thing//): Close the dialog when the form is submitted

## 0.45.1

### Fixed

- [pos-markdown-document](https://pod-os.org/reference/elements/components/pos-markdown-document/): mentioning things by name now works when the name contains spaces

## 0.45.0

### Breaking Changes

- [pos-make-findable](https://pod-os.org/reference/elements/components/pos-make-findable/) and [pos-navigation](https://pod-os.org/reference/elements/components/pos-navigation/): the DOM events `pod-os:search:index-created` and `pod-os:search:index-updated` are no longer emitted. Search results stay up to date automatically, as the search index is now managed by `@pod-os/core`.

### Changed

- [pos-markdown-document](https://pod-os.org/reference/elements/components/pos-markdown-document/):
  - Findable things (from label index) can now be mentioned using the `#` character as a trigger
  - New things can be created and added to the Pod using the same feature

## 0.44.0

### Changed

- [pos-literals](https://pod-os.org/reference/elements/components/pos-literals/): literal values can now be edited in place when the user has write access to the resource.

## 0.43.0

## Breaking Changes

- [pos-switch](https://pod-os.org/reference/elements/components/pos-switch/) and [pos-case](https://pod-os.org/reference/elements/components/pos-case/):
  - semantics of `else` attribute changed. Those cases are now scoped to the preceding `if-`.
  - now use [`display: contents`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/display#contents) style, so that the elements do not interfere with, e.g. flex layout

### Changed

- [pos-switch](https://pod-os.org/reference/elements/components/pos-switch/) and [pos-case](https://pod-os.org/reference/elements/components/pos-case/):
  - Added attributes `(some|every)-value-(eq|gt|gte|lt|lte)` to test if some/every value linked by `if-property` or `if-rev` is equal to/greater than/less than the attribute.

## 0.42.0

### Changed

- Adding data, e.g. via [pos-add-relation](https://pod-os.org/reference/elements/components/pos-add-relation/) or [pos-add-literal-value](../docs/elements/components/pos-add-literal-value) now works on Non-RDF documents. Data will be added to the corresponding [description resource](https://solidproject.org/TR/protocol#auxiliary-resources-description-resource).

## 0.41.0

### Changed

- [pos-value](https://pod-os.org/reference/elements/components/pos-value/), [pos-label](https://pod-os.org/reference/elements/components/pos-label/) and [pos-description](https://pod-os.org/reference/elements/components/pos-description/): update reactively when data in store changes

## 0.40.0

### Changed

- [pos-login-form](https://pod-os.org/reference/elements/components/pos-login-form):
  - Added a "Remember me" checkbox to the login form
  - When checked, the selected Identity Provider (IdP) URL is persisted in local settings and pre-filled on the next login
  - When unchecked, any previously remembered IdP URL is cleared from local settings

### Fixed

- [pos-login](https://pod-os.org/reference/elements/components/pos-login/): style adjustment: centre username with the logout button

## 0.39.0

### Added

- `@pod-os/elements` now includes a [Custom Elements Manifest](https://github.com/webcomponents/custom-elements-manifest) at `dist/custom-elements.json` that can be used in IDEs to
  enable auto-completion for web components.
- [pos-add-relation](https://pod-os.org/reference/elements/components/pos-add-relation/): New component to add a relation (link) to a thing
- [pos-relations](https://pod-os.org/reference/elements/components/pos-relations/): Allows to add a new relation, if resource is editable

### Fixed

- `elements.css` does not set a height for the body element any more. This led to scrolling bugs in custom dashboards. The setting moved to `pos-app-browser` who original needs it for its own layout.

## 0.38.0

### Changed

- [pos-switch](https://pod-os.org/reference/elements/components/pos-switch/) and [pos-case](https://pod-os.org/reference/elements/components/pos-case/): Added `ifProperty` and `ifRev` to test if resource is part of a specific forward or backward link

## 0.37.0

### Added

- [pos-switch](https://pod-os.org/reference/elements/components/pos-switch/) and [pos-case](https://pod-os.org/reference/elements/components/pos-case/) : New components for conditional rendering
- [pos-share](https://pod-os.org/reference/elements/components/pos-share/)
  - provides the means to share a resource with other apps or by copying its URI

### Changed

- [pos-container-contents](https://pod-os.org/reference/elements/components/pos-container-contents/): Now reactively updates when changes are pushed by [LdpContainer.observeContains](https://pod-os.org/reference/core/classes/ldpcontainer/#observeContains)

## 0.36.0

### Changed

- The `pod-os:module` can now trigger loading any Solid Data module that is installed / configured via importmap.

## 0.35.0

## Added

- [pos-tool-attachments](https://pod-os.org/reference/elements/tools/pos-tool-attachments/): New tool to manage attachments of a thing
- [pos-attachments](https://pod-os.org/reference/elements/components/pos-attachments/): New component to display attachments of a thing
- [pos-type-index-entries](https://pod-os.org/reference/elements/components/pos-type-index-entries/): New component to display type index entries

### Fixed

- upload picture from device camera https://github.com/pod-os/PodOS/issues/171

### Changed

- [pos-app-dashboard](https://pod-os.org/reference/elements/apps/pos-app-dashboard/)
  - Now displays public and private type index entries in card-style containers

## 0.34.0

## Changed

- [pos-list](https://pod-os.org/reference/elements/components/pos-list):
  - renders the template for all things from the store if they match the type given in attribute `if-typeof`

## 0.33.0

## Breaking Changes

- Removed dependency on ionic components. If your PodOS-based application relies on those, you have to include ionic yourself to continue using them.

## Added

- [pos-upload](https://pod-os.org/reference/elements/components/pos-upload/): A file upload component with drag-and-drop support based on [Uppy](https://uppy.io/)

## Changed

- replaced several icons that came with ionic
- some visual changes in progress bars, loading skeletons due to migration from ionic to shoelace
- [pos-predicate](https://pod-os.org/reference/elements/components/pos-predicate/):
  - added tooltips to show full predicate URIs
- [pos-type-badges](https://pod-os.org/reference/elements/components/pos-type-badges/):
  - style changes
  - added tooltips to the expand / collapse button
- [pos-picture](https://pod-os.org/reference/elements/components/pos-picture/):
  - Added picture upload functionality with drag-and-drop interface
  - Shows upload button on hover when resource is editable
  - New `no-upload` property to disable upload functionality
  - Upload button shown even when no picture is present

## 0.32.0

### Added

- [pos-container-toolbar](https://pod-os.org/reference/elements/components/pos-container-toolbar/): A toolbar for LDP containers that allows adding new files and folders to a container

### Changes

- [pos-container-contents](https://pod-os.org/reference/elements/components/pos-container-contents/): Now uses the new [pos-container-toolbar](https://pod-os.org/reference/elements/components/pos-container-toolbar/) component to show container actions
- [pos-error-toast](https://pod-os.org/reference/elements/components/pos-error-toast/):
  - Now based on shoelace alert instead of ionic, which brings a new, more aligned design
  - Can handle `pos-os:error` events containing a PodOS [`Problem`](https://pod-os.org/reference/core/interfaces/problem/) in addition to a TypeScript `Error`

## 0.31.0

### Added

- [pos-markdown-document](https://pod-os.org/reference/elements/components/pos-markdown-document/): Render and edit Markdown documents with WYSIWYG editor and auto-save

### Changed

- [pos-document](https://pod-os.org/reference/elements/components/pos-document/):
  - Now renders Markdown files using the new [pos-markdown-document](https://pod-os.org/reference/elements/components/pos-markdown-document/) component
- [pos-app-document-viewer](https://pod-os.org/reference/elements/apps/pos-app-document-viewer/):
  - Removed redundant information that is already present in the generic view
  - provides dedicated view & editor for markdown
  - ⚠ This element will be probably renamed in the future, since it also provides document editors

## 0.30.1

### Fixed

- [pos-type-router](https://pod-os.org/reference/elements/components/pos-type-router/): Ensure the selected tool uses all available width

## 0.30.0

### Changed

- [pos-type-router](https://pod-os.org/reference/elements/components/pos-type-router/): Allows switching between multiple tools that are a fit for the current resource

### Added

- [pos-tool-select](https://pod-os.org/reference/elements/components/pos-tool-select/): Allows selecting a tool from within a set of available tools

### Fixed

- [pos-document](https://pod-os.org/reference/elements/components/pos-document/): adjust iframe background in dark mode

## 0.29.0

- PodOS can now handle JSON-LD documents as regular RDF documents and work with their data

## 0.28.0

### ⚠ BREAKING CHANGES

- - [pos-app](../docs/elements/components/pos-app):
  - If the user is logged in, pos-app now shows only shows the child contents after the user profile has been loaded. A loading indicator is shown until then.
  - This also involves pos-app creating a shadow root which might affect styling and dom encapsulation
  - The underlying authentication lib has been changed to [@uvdsl/solid-oidc-client-browser](https://github.com/uvdsl/solid-oidc-client-browser), which handles login and session refresh differently. Please consult the library documentation for details.

### Changed

- [pos-rich-link](../docs/elements/components/pos-rich-link):
  - can now receive a resource to use for the link
  - can now follow `rel` and `rev` to discover a resource to use for the link
  - can use custom content by providing it in an unnamed slot
- [pos-login-form](../docs/elements/components/pos-login-form):
  - update the list of Identity Providers (IdPs) to contain trailing slashes where needed
  - removed IdPs that are outdated or do not work anymore with the new auth lib
- [pos-app](../docs/elements/components/pos-app):
  - fires event `pod-os:loaded` as soon as PodOS is ready to be used
  - this event gives access to the PodOS instance and an authenticated fetcher

## 0.27.0

### ⚠ BREAKING CHANGES

- [pos-navigation](../docs/elements/components/pos-navigation)
  - `pos-navigation-bar` has been renamed to `pos-navigation`
  - `pos-navigation` is now a more complex navigation widget, not just an input field.
  - It is planned to evolve into an Omnibox for searching and navigating in PodOS Browser.

### Added

- [pos-user-menu](../docs/elements/components/pos-user-menu): A menu that shows the user avatar and allows to log out and navigate to dashboard, settings and own user profile

### Changed

- [pos-list](../docs/elements/components/pos-list): Added storybook example using CSS grid and table aria roles
- [pos-login](../docs/elements/components/pos-login)
  - will now open the login dialog when a `pod-os:login` event is received on the document
  - will perform logout when a `pod-os:logout` event is received on the document
  - components that will be shown when logged in can now be customized with the named slot `if-logged-in`
- [pos-picture](../docs/elements/components/pos-picture)
  - Now renders its children as fallback content if no picture is available
- [pos-app-browser](../docs/elements/apps/pos-app-browser)
  - now shows [pos-user-menu](../docs/elements/components/pos-user-menu) when signed in
  - redesigned navigation bar

### Fixed

- [pos-app-browser](../docs/elements/apps/pos-app-browser): prevent error message flashing up while uri is unset on hard refresh
- [pos-rich-link](../docs/elements/components/pos-rich-link): max width on small screens reduced to 100%

## 0.26.0

### ⚠ BREAKING CHANGES

- The global stylesheet (elements.css) now applies theming based on the user's system preferences (dark vs. light), this also affects the document body background by default.
  - If you don't like that, you may overwrite the background with your own style, but keep in mind that in dark mode other styles may rely on a dark background (e.g., white text)
  - You may choose not to include the stylesheet at all, in that case make sure to at least [include pollen.css](https://www.pollen.style/basics/getting-started#quick-start), because PodOS relies on variables defined there. Additionally, you should define the PodOS-specific variables. Take a look into [global.css](https://github.com/pod-os/PodOS/blob/main/elements/src/global.css) to see what is available and what the default is.

### Added

- [pos-list](../docs/elements/components/pos-list):
  - Basic implementation of an element to list things related to a resource with a custom display
- 🌃 Dark mode: Various elements now adjust their styling based on user preferences (prefers-color-scheme dark / light)

### Changed

- minor style adjustments in several elements

## 0.25.2

### Fixed

- Login issues due to solid-client-authn-browser version from pod-os/core

## 0.25.1

### Fixed

Rolled back to stencil to 4.24, due to a blank page issue with the ionic version in use (see https://github.com/stenciljs/core/issues/6274). Since we are phasing out ionic, we will delay the stencil update until then.

## 0.25.0

### Added

- `IndexedDbOfflineCache`: A PodOS cache implementation that uses IndexedDB to store data for offline usage
- [pos-app-settings](../docs/elements/apps/pos-app-settings)
  - A settings app, which currently only serves the Offline Cache setting
- [pos-setting-offline-cache](../docs/elements/apps/pos-app-settings/pos-setting-offline-cache): Enable / Disable offline cache

### Changed

- [pos-app](../docs/elements/components/pos-app):
  - Is now capable of reading local settings from localstorage
  - will enable offline cache using IndexedDB when found in the settings
- [pos-error-toast](../docs/elements/components/pos-error-toast):
  - Will pre-fetch relevant child components, so that errors can be shown even when offline and the components would otherwise not have been loaded yet
- [pos-internal-router](../docs/elements/components/pos-internal-router):
  - will navigate to the settings app for URI `pod-os:settings`

## 0.24.1

### Fixed

- [pos-make-findable](../docs/elements/components/pos-make-findable)
  - also emits index update event, when one of multiple indexes is chosen

## 0.24.0

### Changed

- [pos-make-findable](../docs/elements/components/pos-make-findable)
  - creates a default label index if the user has not yet configured one
- [pos-navigation-bar](../docs/elements/components/pos-navigation-bar)
  - keeps the search index up-to-date after making things findable

## 0.23.1

### Fixed

- [pos-make-findable](../docs/elements/components/pos-make-findable)
  - Now waits for the index to load before indicating the status, so that no wrong indication is made on hard page reload
  - Error on dashboard (empty URI) prevented

## 0.23.0

## Added

- [pos-make-findable](../docs/elements/components/pos-make-findable): Widget to add a resource to a label index to make it findable by search

## Changed

- [pos-navigation-bar](../docs/elements/components/pos-navigation-bar): Add "make-findable" feature

## 0.22.1

### Fixed

- [pos-container-contents](../docs/elements/components/pos-container-contents): Style fixes
- [pos-rich-link](../docs/elements/components/pos-rich-link): Larger font sizes on mobile
- some more minor style fixes

## 0.22.0

## Added

- [pos-image](../docs/elements/components/pos-image): new property `blurred-background`
- [pos-picture](../docs/elements/components/pos-image): new property `blurred-background`

## Changed

- [pos-app-generic](../docs/elements/apps/pos-app-generic): Redesign

## 0.21.0

### Added

- [pos-predicate](../docs/elements/components/pos-predicate): a component to render a predicate in a human-centric way

### Changed

- [pos-label](../docs/elements/components/pos-label): shorter fallback labels
- [pos-rich-link](../docs/elements/components/pos-rich-link): Redesigned to reduce clutter and duplicate information
- [pos-relations](../docs/elements/components/pos-relations): shorter labels for predicates & redesign
- [pos-reverse-relations](../docs/elements/components/pos-reverse-relations): shorter labels for predicates & redesign
- [pos-literals](../docs/elements/components/pos-literals): shorter labels for predicates & redesign
- [pos-container-contents](../docs/elements/components/pos-container-contents): does not show URI anymore
- [pos-subjects](../docs/elements/components/pos-subjects): redesign
- [pos-navigation-abr](../docs/elements/components/pos-navigation-bar): Style changes for search results

## 0.20.0

### ⚠ BREAKING CHANGES

- [pos-app-browser](../docs/elements/apps/pos-app-browser)
  - new `mode` property, defaulting to `standalone`, if you want to preserve the old behaviour, set it to `pod` instead. Otherwise, the app will show the new dashboard component, if now `uri` query param is present.
- [pos-router](../docs/elements/components/pos-router)
  - new `mode` property, defaulting to `standalone`, if you want to preserve the old behaviour, set it to `pod` instead. Otherwise, the router will route to the new dashboard component, if now `uri` query param is present.

### Added

- [pos-internal-router](../docs/elements/components/pos-internal-router)
  - a router that handles internal URIs starting with `pod-os:`
- [pos-app-dashboard](../docs/elements/apps/pos-app-dashboard)
  - A dashboard app, that can serve as an entry point to PodOS

## 0.19.0

### ⚠ BREAKING CHANGES

- [pos-router](../docs/elements/components/pos-router)
  - new event `pod-os:route-changed`, that fires whenever the `uri` query param changes
  - The router does not include a `pos-resource` and `pos-type-router` anymore. You have to include them yourself, if you want to restore the old behaviour:

```tsx
<pos-router onPod-os:route-changed={e => (this.uri = e.detail)}>
  <pos-resource uri={this.uri}>
    <pos-type-router />
  </pos-resource>
</pos-router>
```

### Changed

- [pos-login](../docs/elements/components/pos-login): Minor styling adjustments
- [pos-app-browser](../docs/elements/apps/pos-app-browser)
  - redesign of header, footer and navigation bar
- [pos-image](../docs/elements/components/pos-image)
  - new CSS variable --object-fit to apply [object-fit](https://developer.mozilla.org/en-US/docs/Web/CSS/object-fit) to the img (defaults to `cover`)

## 0.18.0

- [pos-image](../docs/elements/components/pos-image)
  - fall back to normal img tag with src on CORS errors

## 0.17.0

- [pos-app](../docs/elements/components/pos-app)
  - Can now handle new events of type `pod-os:module`, to asynchronously load a module and pass it to the component that triggered the event. Currently only the `contacts` module is supported.
  - new property `restore-previous-session` allows to restore the session after a refresh or opening in new tab
  - fires new event `pod-os:session-restored` whenever a session is restored
- [pos-app-browser](../docs/elements/apps/pos-app-browser)
  - new property `restore-previous-session` allows to restore the session after a refresh or opening in new tab
- [pos-router](../docs/elements/components/pos-router)
  - will navigate back to the original URL after a session has been restored

## 0.16.0

### Added

- [pos-dialog](../docs/elements/components/pos-dialog): A dialog component with a common style
- [pos-login-form](../docs/elements/components/pos-login-form): A form to select a identity provider for logging in

### Changed

- [pos-login](../docs/elements/components/pos-login): Now shows a dedicated login dialog using [pos-login-form](../docs/elements/components/pos-login-form) instead of a browser prompt

## 0.15.0

### Changed

- [pos-navigation-bar](../docs/elements/components/pos-navigation-bar): Support multiple private label indexes for search

## 0.14.0

### Changed

- [pos-app](../docs/elements/components/pos-app): After login `pos-app` now loads the preferences file that is linked in the user's WebID profile (if any).
- [pos-rich-link](../docs/elements/components/pos-rich-link): Redesigned & removed dependency on ionic. Added variables to apply custom styles.
- [pos-navigation-bar](../docs/elements/components/pos-navigation-bar): Added full text search for users that have a label index.

## 0.13.0

### Added

- [pos-add-new-thing](../docs/elements/components/pos-add-new-thing): A button and dialog to add a new thing
- [pos-new-thing-form](../docs/elements/components/pos-new-thing-form): A form to add a new thing by type and name

### Changed

- [pos-router](../docs/elements/components/pos-router): Allow to add a thing based on the current location
- [pos-select-term](../docs/elements/components/pos-select-term): Delegates focus to internal input. Can receive a value via attribute.

## 0.12.0

### Added

- [pos-select-term](../docs/elements/components/pos-select-term): An input component to select from a list of common terms
- [pos-add-literal-value](../docs/elements/components/pos-add-literal-value): An input component to add a value to a property of a resource
- [pos-error-toast](../docs/elements/components/pos-error-toast): Shows a toast when an error occurs

### Changed

- [pos-literals](../docs/elements/components/pos-literals): Allows to add a property value when resource is editable

## 0.11.0

### Breaking change

- [pos-app](../docs/elements/components/pos-app): Decouple pos-app from ionic ion-app, so that basic elements can be used without ionic. If you want to keep the existing behaviour as before you need to manually wrap everything within `<pos-app></pos-app>` in an additional `<ion-app></ion-app>`.

### Added

- New event `pod-os:resource-loaded` is fired after `pos-resource`, `pos-image` or `pos-document` finished loading the requested resource.
- [pos-value](../docs/elements/components/pos-value): A component to render a value for a given predicate

## 0.10.0

### Added

- [pos-app-ldp-container](../docs/elements/apps/pos-app-ldp-container): View an LDP container and its contents
- [pos-container-contents](../docs/elements/components/pos-container-contents): A list of everything a LDP container contains

## 0.9.0

### Breaking Changes

- pos-app-pdf-viewer renamed to [pos-app-document-viewer](../docs/elements/apps/pos-app-document-viewer) to reflect that it can show many types of documents.
- pos-pdf renamed to [pos-document](../docs/elements/components/pos-pdf) to reflect that it can display many kinds of documents.

### Changed

- [pos-type-router](../docs/elements/components/pos-type-router): Route to pos-app-document-viewer for more document resources, like html, markdown and others.

## 0.8.0

### Added

- [pos-app-pdf-viewer](../docs/elements/apps/pos-app-pdf-viewer): A viewer for pdf document resources
- [pos-pdf](../docs/elements/components/pos-pdf): A component to render a PDF document

### Changed

- [pos-type-router](../docs/elements/components/pos-type-router): Route to pos-app-pdf-viewer for pdf resources
- [pos-image](../docs/elements/components/pos-image): Added alt attribute
- [pos-picture](../docs/elements/components/pos-picture): Adds resource label as alt attribute to image

## 0.7.0

### Added

- [pos-app-image-viewer](../docs/elements/apps/pos-app-image-viewer): A viewer for image resources
- [pos-image](../docs/elements/components/pos-image): New CSS custom properties for max-width and max-height

### Changed

- [pos-type-router](../docs/elements/components/pos-type-router): Route to pos-app-image-viewer for image resources

## 0.6.0

### Added

- [pos-type-badges](../docs/elements/components/pos-type-badges): Show rdf types as simple badges
- Show type badges in [pos-app-generic](../docs/elements/apps/pos-app-generic) and [pos-app-rdf-document](../docs/elements/apps/pos-app-rdf-document)

### Changed

- Remove types from [pos-relations](../docs/elements/components/pos-relations)
- Better error description when [pos-resource](../docs/elements/components/pos-resource) fails to load

## 0.5.0

### Added

- [pos-app-browser](../docs/elements/apps/pos-app-browser): PodOS browser application
- [pos-navigation-bar](../docs/elements/components/pos-navigation-bar): Navigate to URI by entering it

## 0.4.0

### Added

- [pos-subjects](../docs/elements/components/pos-subjects): List subjects mentioned in a document
- [pos-app-rdf-document](../docs/elements/apps/pos-app-rdf-document): Shows information from rdf documents
- [pos-type-router](../docs/elements/components/pos-type-router): Routes to apps depending on resource type

## 0.3.0

### Added

- [pos-picture](../docs/elements/components/pos-picture)

### Changed

- Show resource picture in pos-app-generic
- pos-login: Show picture of signed-in user

## 0.2.0

### Added

- [pos-image](../docs/elements/components/pos-image)

## 0.1.0

### Added

- [Components](../docs/elements/components/):
  - pos-app
  - pos-resource
  - pos-label
  - pos-description
  - pos-literals
  - pos-login
  - pos-relations
  - pos-reverse-relations
  - pos-rich-link
  - pos-router
- Apps:
  - [pos-app-generic](../docs/elements/apps/pos-app-generic)
