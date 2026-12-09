import { createHash } from 'node:crypto';

export type HashablePage = {
  title: string;
  description: string;
  html: string;
};

/**
 * Fingerprint of the Russian source. Stored as `wiki_pages.content_hash` and
 * copied into `wiki_page_translations.source_hash` at translation time, so a
 * mismatch means the translation is stale.
 */
export function sourceHash(page: HashablePage) {
  return createHash('sha256')
    .update(`${page.title}\n${page.description}\n${page.html}`)
    .digest('hex')
    .slice(0, 32);
}
