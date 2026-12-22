import type { WikiPageData } from '@/functions/wiki';
import { m } from '@/paraglide/messages';
import { WikiBreadcrumbs, WikiToc } from '@/shared/components/wiki/wiki-parts';
import { WikiPage } from '@/shared/components/wiki/wiki-page';
import { WikiLink } from '@/shared/ui/wiki-link';

export function WikiPageView({ data }: { data: WikiPageData }) {
  if (data.kind === 'empty') {
    const locale = data.locale;

    return (
      <article id="nd-page" className="wiki-article wiki-empty-article">
        <WikiBreadcrumbs
          title={data.name}
          server={data.server}
          serverName={data.serverName}
          locale={locale}
        />
        <h1 className="wiki-title">{data.name}</h1>
        <p className="wiki-lead">{m['server.empty.lead']({}, { locale })}</p>
        <div className="wiki-empty-state">
          <h2>{m['server.empty.title']({}, { locale })}</h2>
          <p>{m['server.empty.body']({ name: data.name }, { locale })}</p>
          <div className="wiki-empty-actions">
            <WikiLink className="wiki-btn wiki-btn-primary" href="/">
              {m['server.empty.open']({ name: data.defaultServerName }, { locale })}
            </WikiLink>
            {data.serverMapUrl ? (
              <a
                className="wiki-btn wiki-btn-subtle"
                href={data.serverMapUrl}
                target="_blank"
                rel="noreferrer"
              >
                {m['server.empty.map']({}, { locale })}
              </a>
            ) : null}
          </div>
        </div>
      </article>
    );
  }

  return (
    <>
      <WikiPage
        server={data.server}
        serverName={data.serverName}
        serverImage={data.serverImage}
        slug={data.slug}
        version={data.version}
        title={data.title}
        description={data.description}
        html={data.html}
        toc={data.toc}
        translationStale={data.translationStale}
        editSource={data.editSource}
        markdownUrl={data.markdownUrl}
        canEdit={data.canEdit}
        sectionName={data.sectionName}
        updatedAt={data.meta.updatedAt}
        readingMinutes={data.readingMinutes}
        prev={data.prev}
        next={data.next}
      />
      <WikiToc toc={data.toc} locale={data.locale} />
    </>
  );
}
