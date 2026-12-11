import DOMPurify from 'dompurify';

export function sanitizeHtmlFragment(html: string): string {
  return DOMPurify.sanitize(html);
}
