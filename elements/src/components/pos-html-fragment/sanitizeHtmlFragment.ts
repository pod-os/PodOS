import { Problem } from '@pod-os/core';
import DOMPurify from 'dompurify';
import { err, ok, Result } from 'neverthrow';

const TRUSTED_ELEMENTS = new Set(['pos-label']);

export interface UnsafeHtmlFragmentProblem extends Problem {
  type: 'unsafe-html';
  violations: string[];
}

export function sanitizeHtmlFragment(html: string): Result<string, UnsafeHtmlFragmentProblem> {
  const fragment = parseFragment(html);

  const violations = findUntrustedElements(fragment);
  if (violations.length > 0) {
    return err(unsafeHtmlProblem(violations));
  }

  return ok(sanitize(fragment));
}

function parseFragment(html: string): DocumentFragment {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
}

function findUntrustedElements(fragment: DocumentFragment): string[] {
  const untrusted = new Set<string>();

  fragment.querySelectorAll('*').forEach(element => {
    const tagName = element.localName;
    if (tagName.includes('-') && !TRUSTED_ELEMENTS.has(tagName)) {
      untrusted.add(tagName);
    }
  });

  return [...untrusted];
}

function sanitize(fragment: DocumentFragment): string {
  return DOMPurify.sanitize(fragment, {
    CUSTOM_ELEMENT_HANDLING: {
      tagNameCheck: tagName => TRUSTED_ELEMENTS.has(tagName),
    },
  });
}

function unsafeHtmlProblem(violations: string[]): UnsafeHtmlFragmentProblem {
  return {
    type: 'unsafe-html',
    title: 'Unsafe HTML fragment',
    detail: `Unsupported custom elements: ${violations.join(', ')}`,
    violations,
  };
}
