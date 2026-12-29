import { BinaryFile, BrokenFile as BrokenFileData, PodOS } from '@pod-os/core';
import { beforeEach, describe, expect, h, it, render } from '@stencil/vitest';
import { Mock, vi } from 'vitest';

import session from '../../store/session';
import { mockOsProvider, mockPodOS } from '../../test/mockPodOS.vitest';
import { BrokenFile } from '../broken-file/BrokenFile';

import './pos-html-fragment';

vi.mock('../broken-file/BrokenFile');

const RECIPE_URL = 'https://pod.test/tools/recipe.html';
const rawBytes = { headers: { Accept: 'application/octet-stream' } };

describe('pos-html-fragment', () => {
  beforeEach(() => {
    session.dispose();
  });

  it('renders the fragment fetched as raw bytes', async () => {
    const os = givenOs();
    givenFragment(os, '<h1>Pasta</h1>');

    const page = await render(<pos-html-fragment src={RECIPE_URL}></pos-html-fragment>);
    await page.waitForChanges();

    expect(os.files().fetchFile).toHaveBeenCalledWith(RECIPE_URL, rawBytes);
    expect(page.root.innerHTML).toEqualHtml('<h1>Pasta</h1>');
  });

  it('shows a progress bar while the fragment is loading', async () => {
    const os = givenOs();
    vi.when(os.files().fetchFile)
      .calledWith(RECIPE_URL, rawBytes)
      .thenReturn(new Promise(() => null));

    const page = await render(<pos-html-fragment src={RECIPE_URL}></pos-html-fragment>);
    await page.waitForChanges();

    expect(page.root.querySelector('sl-progress-bar')).not.toBeNull();
  });

  it('renders a broken file when the fragment cannot be fetched', async () => {
    const os = givenOs();
    const url = 'https://pod.test/tools/missing.html';
    const brokenFile = {
      url,
      status: { code: 404, text: 'Not Found' },
      blob: () => null,
    } as unknown as BrokenFileData;
    vi.when(os.files().fetchFile)
      .calledWith(url, rawBytes)
      .thenResolve(brokenFile as unknown as BinaryFile);
    (BrokenFile as Mock).mockReturnValue(<div class="error">404 - Not Found</div>);

    const page = await render(<pos-html-fragment src={url}></pos-html-fragment>);
    await page.waitForChanges();

    const error = page.root.querySelector('.error');

    expect(error).not.toBeNull();
    expect(error).toHaveTextContent('404 - Not Found');
  });

  it('shows a refusal when the fragment contains an unsupported custom element', async () => {
    const os = givenOs();
    const url = 'https://pod.test/tools/unsafe.html';
    givenFragment(os, '<h1><pos-unknown>B</pos-unknown></h1>', { url });

    const page = await render(<pos-html-fragment src={url}></pos-html-fragment>);
    await page.waitForChanges();

    const error = page.root.querySelector('.error');

    expect(error).not.toBeNull();
    expect(error).toHaveTextContent('Unsupported custom elements: pos-unknown');
  });

  it('re-fetches the fragment when fetch() is called', async () => {
    const os = givenOs();
    const fragment = givenFragment(os, '<h1>Pasta</h1>');

    const page = await render<HTMLPosHtmlFragmentElement>(<pos-html-fragment src={RECIPE_URL}></pos-html-fragment>);
    await page.waitForChanges();

    fragment.respond('<h1>Risotto</h1>');

    await page.root.fetch();
    await page.waitForChanges();

    expect(os.files().fetchFile).toHaveBeenCalledTimes(2);
    expect(page.root.innerHTML).toEqualHtml('<h1>Risotto</h1>');
  });

  it('re-fetches the fragment when the user logs in', async () => {
    const os = givenOs();
    const fragment = givenFragment(os, '<h1>Pasta</h1>');

    const page = await render(<pos-html-fragment src={RECIPE_URL}></pos-html-fragment>);
    await page.waitForChanges();

    fragment.respond('<h1>Risotto</h1>');
    session.state.isLoggedIn = true;
    await page.waitForChanges();

    expect(os.files().fetchFile).toHaveBeenCalledTimes(2);
    expect(page.root.innerHTML).toEqualHtml('<h1>Risotto</h1>');
  });

  it('re-fetches the fragment when the user logs out', async () => {
    session.state.isLoggedIn = true;
    const os = givenOs();
    const fragment = givenFragment(os, '<h1>Pasta</h1>');

    const page = await render(<pos-html-fragment src={RECIPE_URL}></pos-html-fragment>);
    await page.waitForChanges();

    fragment.respond('<h1>Risotto</h1>');
    session.state.isLoggedIn = false;
    await page.waitForChanges();

    expect(os.files().fetchFile).toHaveBeenCalledTimes(2);
    expect(page.root.innerHTML).toEqualHtml('<h1>Risotto</h1>');
  });

  it('shows an error when fetching the fragment fails', async () => {
    const os = givenOs();
    vi.when(os.files().fetchFile).calledWith(RECIPE_URL, rawBytes).thenReject(new Error('network error'));

    const page = await render(<pos-html-fragment src={RECIPE_URL}></pos-html-fragment>);
    await page.waitForChanges();

    const error = page.root.querySelector('details.error');

    expect(error).not.toBeNull();
    expect(error).toHaveTextContent('network error');
  });

  it('passes the integrity hash when fetching the fragment', async () => {
    const os = givenOs();
    const integrity = 'sha384-abc';
    givenFragment(os, '<h1>Pasta</h1>', { integrity });

    const page = await render(<pos-html-fragment src={RECIPE_URL} integrity={integrity}></pos-html-fragment>);
    await page.waitForChanges();

    expect(os.files().fetchFile).toHaveBeenCalledWith(RECIPE_URL, {
      ...rawBytes,
      integrity,
    });
    expect(page.root.innerHTML).toEqualHtml('<h1>Pasta</h1>');
  });

  it('re-fetches the fragment when the integrity hash changes', async () => {
    const os = givenOs();
    givenFragment(os, '<h1>Pasta</h1>', { integrity: 'sha384-old' });

    const page = await render<HTMLPosHtmlFragmentElement>(
      <pos-html-fragment src={RECIPE_URL} integrity="sha384-old"></pos-html-fragment>,
    );
    await page.waitForChanges();
    expect(page.root.innerHTML).toEqualHtml('<h1>Pasta</h1>');

    givenFragment(os, '<h1>Risotto</h1>', { integrity: 'sha384-new' });

    page.root.integrity = 'sha384-new';
    await page.waitForChanges();

    expect(os.files().fetchFile).toHaveBeenLastCalledWith(RECIPE_URL, {
      ...rawBytes,
      integrity: 'sha384-new',
    });
    expect(page.root.innerHTML).toEqualHtml('<h1>Risotto</h1>');
  });

  function givenOs(): PodOS {
    const os = mockPodOS();
    mockOsProvider(os);
    return os;
  }

  function givenFragment(
    os: PodOS,
    html: string,
    { url = RECIPE_URL, integrity }: { url?: string; integrity?: string } = {},
  ) {
    const init = integrity ? { ...rawBytes, integrity } : rawBytes;
    const fetched = vi.when(os.files().fetchFile).calledWith(url, init);

    const respond = (content: string) =>
      fetched.thenResolve({
        blob: () => new Blob([content], { type: 'text/html' }),
      } as BinaryFile);

    respond(html);

    return { respond };
  }
});
