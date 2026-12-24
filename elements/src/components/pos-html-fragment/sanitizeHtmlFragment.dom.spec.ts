import { err, ok } from 'neverthrow';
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

  it('rejects unknown custom elements instead of silently dropping them', () => {
    const result = sanitizeHtmlFragment('<h1><pos-unknown>B</pos-unknown></h1>');

    expect(result).toEqual(
      err({
        type: 'unsafe-html',
        title: 'Unsafe HTML fragment',
        detail: 'Unsupported custom elements: pos-unknown',
        violations: ['pos-unknown'],
      }),
    );
  });
});
