import { expect } from '@playwright/test';
import type { E2EPage } from '@stencil/playwright';

import { test } from '../../../../e2e-support/fixtures';

async function renderPage(page: E2EPage, fileUri: string) {
  await page.setContent(`
    <head>
      <link href="/build/elements.css" rel="stylesheet" />
    </head>
    <pos-app>
      <pos-resource uri="${fileUri}">
        <pos-tool-source-editor></pos-tool-source-editor>
      </pos-resource>
    </pos-app>
  `);
}

test.describe('pos-tool-source-editor', () => {
  test('the user can type into the editor and save their changes', async ({ page, pod }) => {
    const fileUri = await test.step('Given a readable and writable turtle file', async () => {
      return await pod.putTurtle('pos-tool-source-editor/file.ttl', `<> <https://schema.org/name> "Test Data" .`);
    });

    await test.step('When a page renders a pos-tool-source-editor for that resource', async () => {
      await renderPage(page, fileUri);
    });

    const textbox = page.getByRole('textbox').describe('Source editor');
    const status = page.getByRole('status').describe('Save status');

    await test.step('Then a textbox contains the raw turtle source', async () => {
      await expect(textbox).toContainText('<> <https://schema.org/name> "Test Data" .');
    });

    await test.step('When the user types into the editor', async () => {
      await textbox.click();
      await textbox.pressSequentially('<> <https://schema.org/name> "Typed in browser" .');
    });

    await test.step('Then the status indicates pending changes', async () => {
      await expect(status).toContainText('pending changes');
    });

    await test.step('And the editor contains the typed source', async () => {
      await expect(textbox).toContainText('Typed in browser');
    });

    await test.step('When the user saves', async () => {
      await page.getByRole('button', { name: 'Save' }).click();
    });

    await test.step('Then the status indicates all changes are saved', async () => {
      await expect(status).toContainText('all saved');
    });

    await test.step('And the pod serves the new content', async () => {
      const response = await fetch(fileUri);
      expect(response.status).toBe(200);
      expect(await response.text()).toContain('Typed in browser');
    });
  });

  test('shows the source of a read-only file', async ({ page, pod }) => {
    const fileUri = await test.step('Given a readable but not writable turtle file', async () => {
      const uri = await pod.putTurtle(
        'pos-tool-source-editor/readonly.ttl',
        `<> <https://schema.org/name> "Read Only" .`,
      );
      await pod.makeReadOnly('pos-tool-source-editor/readonly.ttl');
      return uri;
    });

    await test.step('When a page renders a pos-tool-source-editor for that resource', async () => {
      await renderPage(page, fileUri);
    });

    await test.step('Then a textbox contains the raw turtle source', async () => {
      await expect(page.getByRole('textbox')).toContainText('<> <https://schema.org/name> "Read Only" .');
    });

    await test.step('And there is no save button', async () => {
      await expect(page.getByRole('button', { name: 'Save' })).toHaveCount(0);
    });
  });
});
