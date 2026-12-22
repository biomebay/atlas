import type { Locale } from '@/paraglide/runtime';
import { DEFAULT_SERVER } from '@/lib/content/default-server';
import { m } from '@/paraglide/messages';
import { Icon } from '@/shared/ui/icon';
import { WikiLink } from '@/shared/ui/wiki-link';

export type TocItem = { title: string; url: string; depth: number };

export function WikiBreadcrumbs({
  title,
  server,
  serverName,
  sectionName,
  locale,
}: {
  title: string;
  server: string;
  serverName: string;
  sectionName?: string | null;
  locale: Locale;
}) {
  return (
    <nav className="wiki-breadcrumbs" aria-label={title}>
      <WikiLink href="/">{m['article.wiki']({}, { locale })}</WikiLink>
      <span>/</span>
      <WikiLink href={server === DEFAULT_SERVER ? '/' : `/${server}`}>{serverName}</WikiLink>
      {sectionName ? (
        <>
          <span>/</span>
          <span>{sectionName}</span>
        </>
      ) : null}
      <span>/</span>
      <span className="current">{title}</span>
    </nav>
  );
}

export function WikiToc({ toc, locale }: { toc: TocItem[]; locale: Locale }) {
  if (toc.length === 0) return null;

  return (
    <aside className="wiki-toc" aria-label={m['article.on-this-page']({}, { locale })}>
      <div className="wiki-toc-title">{m['article.on-this-page']({}, { locale })}</div>
      <nav className="wiki-toc-list">
        {toc.map((item, index) => (
          <a
            key={item.url}
            href={item.url}
            className={`wiki-toc-item${index === 0 ? ' active' : ''}`}
            data-depth={item.depth}
          >
            {item.title}
          </a>
        ))}
      </nav>
      <a className="wiki-toc-up" href="#nd-page">
        {m['article.back-to-top']({}, { locale })}
      </a>
    </aside>
  );
}

export function WikiMobileToc({ toc, locale }: { toc: TocItem[]; locale: Locale }) {
  if (toc.length === 0) return null;

  return (
    <details className="wiki-mobile-toc">
      <summary>
        <span>{m['article.on-this-page']({}, { locale })}</span>
        <span className="wiki-mobile-toc-count">{toc.length}</span>
        <Icon name="sprite:chevron-down" className="wiki-chevron" />
      </summary>
      <div className="wiki-mobile-toc-list">
        {toc.map((item) => (
          <a key={item.url} href={item.url} data-depth={item.depth}>
            {item.title}
          </a>
        ))}
      </div>
    </details>
  );
}
