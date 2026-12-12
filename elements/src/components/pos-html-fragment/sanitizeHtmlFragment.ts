import { Problem } from '@pod-os/core';
import DOMPurify from 'dompurify';
import { ok, Result } from 'neverthrow';

const TRUSTED_ELEMENTS = new Set(['pos-label']);

export interface UnsafeHtmlFragmentProblem extends Problem {
  type: 'unsafe-html';
  violations: string[];
}

export function sanitizeHtmlFragment(html: string): Result<string, UnsafeHtmlFragmentProblem> {
  return ok(
    DOMPurify.sanitize(html, {
      CUSTOM_ELEMENT_HANDLING: {
        tagNameCheck: tagName => TRUSTED_ELEMENTS.has(tagName),
      },
    }),
  );
}
