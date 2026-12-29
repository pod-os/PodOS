import { expect } from '@playwright/test';
import type { E2EPage } from '@stencil/playwright';

import { test } from '../../../../e2e-support/fixtures';

async function renderPage(page: E2EPage, content: string) {
  await page.setContent(`
    <head>
      <link href="/build/elements.css" rel="stylesheet" />
    </head>
    <pos-app>${content}</pos-app>
  `);
}

test.describe('pos-html-fragment', () => {
  test('renders a fragment in the context of the current resource', async ({ page, pod }) => {
    const resourceUri = await test.step('Given a resource with a label', async () => {
      return await pod.putTurtle('pos-html-fragment/recipe.ttl', `<> <https://schema.org/name> "Pasta" .`);
    });

    const fragmentUri = await test.step('And an HTML fragment using pos-label', async () => {
      return await pod.putHtml('pos-html-fragment/recipe.html', '<article><h1><pos-label></pos-label></h1></article>');
    });

    await test.step('When a page renders pos-html-fragment for that fragment in the resource context', async () => {
      await renderPage(
        page,
        `<pos-resource uri="${resourceUri}">
           <pos-html-fragment src="${fragmentUri}"></pos-html-fragment>
         </pos-resource>`,
      );
    });

    await test.step('Then the heading shows the label of the current resource', async () => {
      await expect(page.getByRole('heading', { name: 'Pasta' })).toBeVisible();
    });
  });

  test('renders a fragment whose integrity hash matches', async ({ page, pod }) => {
    const fragmentUri = await test.step('Given an HTML fragment', async () => {
      return await pod.putHtml('pos-html-fragment/verified.html', '<article><h1>Verified fragment</h1></article>');
    });

    await test.step('When a page renders pos-html-fragment pinned to its sha384 hash', async () => {
      await renderPage(
        page,
        `<pos-html-fragment
           src="${fragmentUri}"
           integrity="sha384-ZrjST1fWsQZIJPzrCstzaC6LJ8wOYtkyOaPJFJDuUJgu33XLWDCvxGY3D89ZSuMB"
         ></pos-html-fragment>`,
      );
    });

    await test.step('Then the fragment is rendered', async () => {
      await expect(page.getByRole('heading', { name: 'Verified fragment' })).toBeVisible();
    });
  });
});
