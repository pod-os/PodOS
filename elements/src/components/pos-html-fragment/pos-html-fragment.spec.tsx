import { BinaryFile, BrokenFile as BrokenFileData } from '@pod-os/core';
import { beforeEach, describe, expect, h, it, render } from '@stencil/vitest';
import { Mock, vi } from 'vitest';

import session from '../../store/session';
import { mockOsProvider, mockPodOS } from '../../test/mockPodOS.vitest';
import { BrokenFile } from '../broken-file/BrokenFile';

import './pos-html-fragment';

vi.mock('../broken-file/BrokenFile');

const rawBytes = { headers: { Accept: 'application/octet-stream' } };

describe('pos-html-fragment', () => {
  beforeEach(() => {
    session.dispose();
  });

  it('renders the fragment fetched as raw bytes', async () => {
    const os = mockPodOS();
    mockOsProvider(os);
    vi.when(os.files().fetchFile)
      .calledWith('https://pod.test/tools/recipe.html', rawBytes)
      .thenResolve({
        blob: () => new Blob(['<h1>Pasta</h1>'], { type: 'text/html' }),
      } as BinaryFile);

    const page = await render(<pos-html-fragment src="https://pod.test/tools/recipe.html"></pos-html-fragment>);
    await page.waitForChanges();

    expect(os.files().fetchFile).toHaveBeenCalledWith('https://pod.test/tools/recipe.html', rawBytes);
    expect(page.root.innerHTML).toEqualHtml('<h1>Pasta</h1>');
  });

  it('shows a progress bar while the fragment is loading', async () => {
    const os = mockPodOS();
    mockOsProvider(os);
    vi.when(os.files().fetchFile)
      .calledWith('https://pod.test/tools/recipe.html', rawBytes)
      .thenReturn(new Promise(() => null));

    const page = await render(<pos-html-fragment src="https://pod.test/tools/recipe.html"></pos-html-fragment>);
    await page.waitForChanges();

    expect(page.root.querySelector('sl-progress-bar')).not.toBeNull();
  });

  it('renders a broken file when the fragment cannot be fetched', async () => {
    const os = mockPodOS();
    mockOsProvider(os);
    const brokenFile = {
      url: 'https://pod.test/tools/missing.html',
      status: { code: 404, text: 'Not Found' },
      blob: () => null,
    } as unknown as BrokenFileData;
    vi.when(os.files().fetchFile)
      .calledWith('https://pod.test/tools/missing.html', rawBytes)
      .thenResolve(brokenFile as unknown as BinaryFile);
    (BrokenFile as Mock).mockReturnValue(<div class="error">404 - Not Found</div>);

    const page = await render(<pos-html-fragment src="https://pod.test/tools/missing.html"></pos-html-fragment>);
    await page.waitForChanges();

    const error = page.root.querySelector('.error');

    expect(error).not.toBeNull();
    expect(error).toHaveTextContent('404 - Not Found');
  });

  it('shows a refusal when the fragment contains an unsupported custom element', async () => {
    const os = mockPodOS();
    mockOsProvider(os);
    vi.when(os.files().fetchFile)
      .calledWith('https://pod.test/tools/unsafe.html', rawBytes)
      .thenResolve({
        blob: () => new Blob(['<h1><pos-unknown>B</pos-unknown></h1>'], { type: 'text/html' }),
      } as BinaryFile);

    const page = await render(<pos-html-fragment src="https://pod.test/tools/unsafe.html"></pos-html-fragment>);
    await page.waitForChanges();

    const error = page.root.querySelector('.error');

    expect(error).not.toBeNull();
    expect(error).toHaveTextContent('Unsupported custom elements: pos-unknown');
  });

  it('re-fetches the fragment when fetch() is called', async () => {
    const os = mockPodOS();
    mockOsProvider(os);
    const fetched = vi.when(os.files().fetchFile).calledWith('https://pod.test/tools/recipe.html', rawBytes);
    fetched.thenResolve({
      blob: () => new Blob(['<h1>Pasta</h1>'], { type: 'text/html' }),
    } as BinaryFile);

    const page = await render<HTMLPosHtmlFragmentElement>(
      <pos-html-fragment src="https://pod.test/tools/recipe.html"></pos-html-fragment>,
    );
    await page.waitForChanges();

    fetched.thenResolve({
      blob: () => new Blob(['<h1>Risotto</h1>'], { type: 'text/html' }),
    } as BinaryFile);

    await page.root.fetch();
    await page.waitForChanges();

    expect(os.files().fetchFile).toHaveBeenCalledTimes(2);
    expect(page.root.innerHTML).toEqualHtml('<h1>Risotto</h1>');
  });

  it('re-fetches the fragment when the user logs in', async () => {
    const os = mockPodOS();
    mockOsProvider(os);
    const fetched = vi.when(os.files().fetchFile).calledWith('https://pod.test/tools/recipe.html', rawBytes);
    fetched.thenResolve({
      blob: () => new Blob(['<h1>Pasta</h1>'], { type: 'text/html' }),
    } as BinaryFile);

    const page = await render(<pos-html-fragment src="https://pod.test/tools/recipe.html"></pos-html-fragment>);
    await page.waitForChanges();

    fetched.thenResolve({
      blob: () => new Blob(['<h1>Risotto</h1>'], { type: 'text/html' }),
    } as BinaryFile);
    session.state.isLoggedIn = true;
    await page.waitForChanges();

    expect(os.files().fetchFile).toHaveBeenCalledTimes(2);
    expect(page.root.innerHTML).toEqualHtml('<h1>Risotto</h1>');
  });

  it('re-fetches the fragment when the user logs out', async () => {
    session.state.isLoggedIn = true;
    const os = mockPodOS();
    mockOsProvider(os);
    const fetched = vi.when(os.files().fetchFile).calledWith('https://pod.test/tools/recipe.html', rawBytes);
    fetched.thenResolve({
      blob: () => new Blob(['<h1>Pasta</h1>'], { type: 'text/html' }),
    } as BinaryFile);

    const page = await render(<pos-html-fragment src="https://pod.test/tools/recipe.html"></pos-html-fragment>);
    await page.waitForChanges();

    fetched.thenResolve({
      blob: () => new Blob(['<h1>Risotto</h1>'], { type: 'text/html' }),
    } as BinaryFile);
    session.state.isLoggedIn = false;
    await page.waitForChanges();

    expect(os.files().fetchFile).toHaveBeenCalledTimes(2);
    expect(page.root.innerHTML).toEqualHtml('<h1>Risotto</h1>');
  });

  it('shows an error when fetching the fragment fails', async () => {
    const os = mockPodOS();
    mockOsProvider(os);
    vi.when(os.files().fetchFile)
      .calledWith('https://pod.test/tools/recipe.html', rawBytes)
      .thenReject(new Error('network error'));

    const page = await render(<pos-html-fragment src="https://pod.test/tools/recipe.html"></pos-html-fragment>);
    await page.waitForChanges();

    const error = page.root.querySelector('details.error');

    expect(error).not.toBeNull();
    expect(error).toHaveTextContent('network error');
  });

  it('passes the integrity hash when fetching the fragment', async () => {
    const os = mockPodOS();
    mockOsProvider(os);
    vi.when(os.files().fetchFile)
      .calledWith('https://pod.test/tools/recipe.html', { ...rawBytes, integrity: 'sha384-abc' })
      .thenResolve({
        blob: () => new Blob(['<h1>Pasta</h1>'], { type: 'text/html' }),
      } as BinaryFile);

    const page = await render(
      <pos-html-fragment src="https://pod.test/tools/recipe.html" integrity="sha384-abc"></pos-html-fragment>,
    );
    await page.waitForChanges();

    expect(os.files().fetchFile).toHaveBeenCalledWith('https://pod.test/tools/recipe.html', {
      ...rawBytes,
      integrity: 'sha384-abc',
    });
    expect(page.root.innerHTML).toEqualHtml('<h1>Pasta</h1>');
  });

  it('re-fetches the fragment when the integrity hash changes', async () => {
    const os = mockPodOS();
    mockOsProvider(os);
    vi.when(os.files().fetchFile)
      .calledWith('https://pod.test/tools/recipe.html', { ...rawBytes, integrity: 'sha384-old' })
      .thenResolve({
        blob: () => new Blob(['<h1>Pasta</h1>'], { type: 'text/html' }),
      } as BinaryFile);

    const page = await render<HTMLPosHtmlFragmentElement>(
      <pos-html-fragment src="https://pod.test/tools/recipe.html" integrity="sha384-old"></pos-html-fragment>,
    );
    await page.waitForChanges();
    expect(page.root.innerHTML).toEqualHtml('<h1>Pasta</h1>');

    vi.when(os.files().fetchFile)
      .calledWith('https://pod.test/tools/recipe.html', { ...rawBytes, integrity: 'sha384-new' })
      .thenResolve({
        blob: () => new Blob(['<h1>Risotto</h1>'], { type: 'text/html' }),
      } as BinaryFile);

    page.root.integrity = 'sha384-new';
    await page.waitForChanges();

    expect(os.files().fetchFile).toHaveBeenLastCalledWith('https://pod.test/tools/recipe.html', {
      ...rawBytes,
      integrity: 'sha384-new',
    });
    expect(page.root.innerHTML).toEqualHtml('<h1>Risotto</h1>');
  });
});
