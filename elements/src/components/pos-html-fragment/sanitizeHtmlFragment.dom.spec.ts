import { describe, expect, it } from 'vitest';

import { sanitizeHtmlFragment } from './sanitizeHtmlFragment';

describe('sanitizeHtmlFragment', () => {
  it('removes script elements and their content', () => {
    const dirty = '<article><h1>Pasta</h1><script>alert("xss")</script></article>';

    expect(sanitizeHtmlFragment(dirty)).toBe('<article><h1>Pasta</h1></article>');
  });
});
