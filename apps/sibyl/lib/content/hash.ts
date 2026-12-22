import { createHash } from 'node:crypto';

export type HashablePage = {
  title: string;
  description: string;
  html: string;
};

/** Source fingerprint; stale when `wiki_page_translations.source_hash` differs. */
export function sourceHash(page: HashablePage) {
  return createHash('sha256')
    .update(`${page.title}\n${page.description}\n${page.html}`)
    .digest('hex')
    .slice(0, 32);
}
