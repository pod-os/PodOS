import { BinaryFile } from '@pod-os/core';
import { describe, expect, h, it, render } from '@stencil/vitest';
import { vi } from 'vitest';

import { mockOsProvider, mockPodOS } from '../../test/mockPodOS.vitest';

import './pos-html-fragment';

describe('pos-html-fragment', () => {
  it('renders the fragment fetched from src', async () => {
    const os = mockPodOS();
    mockOsProvider(os);
    vi.when(os.files().fetchFile)
      .calledWith('https://pod.test/tools/recipe.html')
      .thenResolve({
        blob: () => new Blob(['<h1>Pasta</h1>'], { type: 'text/html' }),
      } as BinaryFile);

    const page = await render(<pos-html-fragment src="https://pod.test/tools/recipe.html"></pos-html-fragment>);
    await page.waitForChanges();

    expect(os.files().fetchFile).toHaveBeenCalledWith('https://pod.test/tools/recipe.html');
    expect(page.root.innerHTML).toEqualHtml('<h1>Pasta</h1>');
  });
});
