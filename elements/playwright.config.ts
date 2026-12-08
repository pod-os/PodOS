import { expect } from '@playwright/test';
import { matchers, createConfig } from '@stencil/playwright';

expect.extend(matchers);

export default createConfig({
  use: {
    baseURL: 'http://localhost:3333',
    screenshot: 'only-on-failure',
    // allow requests from test page to the in-memory solid server
    permissions: ['local-network-access'],
  },
});
