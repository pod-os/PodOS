
<!-- Auto Generated Below -->


## Overview

Fetches the raw bytes of an HTML fragment with the authenticated session,
verifies their integrity if a hash is given, sanitizes the HTML and renders
it inside the page.

## Properties

| Property    | Attribute   | Description                                                                       | Type     | Default     |
| ----------- | ----------- | --------------------------------------------------------------------------------- | -------- | ----------- |
| `integrity` | `integrity` | Subresource Integrity metadata (e.g. `sha384-…`) the fetched fragment must match. | `string` | `undefined` |
| `src`       | `src`       | URL of the HTML fragment to render.                                               | `string` | `undefined` |


## Events

| Event         | Description | Type               |
| ------------- | ----------- | ------------------ |
| `pod-os:init` |             | `CustomEvent<any>` |


## Methods

### `fetch() => Promise<void>`

Re-fetches the fragment from `src`.

#### Returns

Type: `Promise<void>`




----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
