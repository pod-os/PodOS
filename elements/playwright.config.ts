import { expect } from '@playwright/test';
import { matchers, createConfig } from '@stencil/playwright';

expect.extend(matchers);

export default createConfig({
  use: {
    baseURL: 'http://localhost:3333',
    screenshot: 'only-on-failure',
  },
});
