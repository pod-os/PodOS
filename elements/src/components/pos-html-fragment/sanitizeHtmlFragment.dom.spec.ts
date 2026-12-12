import { ok } from 'neverthrow';
import { describe, expect, it } from 'vitest';

import { sanitizeHtmlFragment } from './sanitizeHtmlFragment';

describe('sanitizeHtmlFragment', () => {
  it('removes script elements and their content', () => {
    const dirty = '<article><h1>Pasta</h1><script>alert("xss")</script></article>';

    expect(sanitizeHtmlFragment(dirty)).toEqual(ok('<article><h1>Pasta</h1></article>'));
  });

  it('keeps trusted pos elements for rendering in the page', () => {
    const html = '<h1><pos-label></pos-label></h1>';

    expect(sanitizeHtmlFragment(html)).toEqual(ok(html));
  });
});
