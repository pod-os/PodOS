import DOMPurify from 'dompurify';

const TRUSTED_ELEMENTS = new Set(['pos-label']);

export function sanitizeHtmlFragment(html: string): string {
  return DOMPurify.sanitize(html, {
    CUSTOM_ELEMENT_HANDLING: {
      tagNameCheck: tagName => TRUSTED_ELEMENTS.has(tagName),
    },
  });
}
