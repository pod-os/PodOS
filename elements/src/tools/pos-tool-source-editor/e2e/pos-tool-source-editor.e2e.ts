import { expect } from '@playwright/test';
import { test } from '@stencil/playwright';

test.describe('pos-tool-source-editor', () => {
  test('shows the source of a file', async ({ page }) => {
    await test.step('Given a readable and writable turtle file', async () => {
      await page.route('https://pod.test/public/file.ttl', route =>
        route.fulfill({
          status: 200,
          contentType: 'text/turtle',
          body: `<> <https://schema.org/name> "Test Data" .`,
          headers: {
            'accept-patch': 'text/n3, application/sparql-update',
            'wac-allow': 'user="read write append control",public="read write append control"',
            'access-control-expose-headers': 'accept-patch, wac-allow',
          },
        }),
      );
    });

    await test.step('When a page renders a pos-tool-source-editor for that resource', async () => {
      await page.setContent(`
      <pos-app>
        <pos-resource uri="https://pod.test/public/file.ttl">
          <pos-tool-source-editor></pos-tool-source-editor>
        </pos-resource>
      </pos-app>
    `);
    });

    await test.step('Then a textbox contains the raw turtle source', async () => {
      await expect(page.getByRole('textbox')).toContainText('<> <https://schema.org/name> "Test Data" .');
    });
  });
});
