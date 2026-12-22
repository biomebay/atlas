import { reatomComponent } from '@reatom/npm-react';
import { useRouter, useRouterState } from '@tanstack/react-router';
import type { WikiServer } from '@/functions/wiki';
import { m } from '@/paraglide/messages';
import { $locale } from '@/shared/models/locale.model';
import { $search } from '@/shared/models/search.model';
import { Icon } from '@/shared/ui/icon';
import { serverIcon } from '@/shared/ui/page-icons';
import { serverForPath, WikiLink } from '@/shared/ui/wiki-link';

function SearchExcerpt({ text }: { text: string }) {
  let highlighted = false;
  return (
    <>
      {text.split(/(\[H\]|\[\/H\])/).map((part, index) => {
        if (part === '[H]') {
          highlighted = true;
          return null;
        }
        if (part === '[/H]') {
          highlighted = false;
          return null;
        }
        return highlighted ? <mark key={index}>{part}</mark> : part;
      })}
    </>
  );
}

export const WikiSearchDialog = reatomComponent<{ servers: WikiServer[] }>(
  ({ ctx, servers }) => {
    const router = useRouter();
    const pathname = useRouterState({ select: (state) => state.location.pathname });
    const locale = ctx.spy($locale);
    const state = ctx.spy($search);
    const activeServer = serverForPath(servers, pathname);

    if (!state.open) return null;

    const select = (url: string) => {
      $search.close(ctx);
      if (url === '/') void router.navigate({ to: '/' });
      else {
        void router.navigate({
          to: '/$',
          params: { _splat: url.replace(/^\//, '') },
        });
      }
    };

    return (
      <div
        className="wiki-search-overlay"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) $search.close(ctx);
        }}
      >
        <div
          className="wiki-search-dialog"
          role="dialog"
          aria-modal="true"
          aria-label={m['search.dialog']({}, { locale })}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              $search.close(ctx);
            } else if (event.key === 'ArrowDown') {
              event.preventDefault();
              $search.setActive(ctx, state.active + 1);
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              $search.setActive(ctx, state.active - 1);
            } else if (event.key === 'Enter' && state.results[state.active]) {
              event.preventDefault();
              select(state.results[state.active].url);
            }
          }}
        >
          <div className="wiki-search-head">
            <Icon name="sprite:search" className="wiki-search-icon" />
            <input
              autoFocus
              value={state.query}
              onChange={(event) => $search.setQuery(ctx, event.target.value)}
              placeholder={m['search.placeholder']({}, { locale })}
              aria-label={m['search.placeholder']({}, { locale })}
            />
            <button
              type="button"
              className="wiki-search-esc"
              onClick={() => $search.close(ctx)}
            >
              esc
            </button>
          </div>
          <div className="wiki-search-body">
            {state.loading ? null : state.error ? (
              <p className="wiki-search-empty">{m['search.error']({}, { locale })}</p>
            ) : state.query.trim() && state.results.length === 0 ? (
              <p className="wiki-search-empty">{m['search.empty']({}, { locale })}</p>
            ) : state.results.length > 0 ? (
              <>
                <div className="wiki-search-group-label">
                  {m['search.results']({}, { locale })}
                  <span>{state.results.length}</span>
                </div>
                {state.results.map((result, index) => (
                  <WikiLink
                    key={result.id}
                    href={result.url}
                    className={`wiki-search-result${index === state.active ? ' active' : ''}`}
                    onMouseEnter={() => $search.setActive(ctx, index)}
                    onClick={() => $search.close(ctx)}
                  >
                    <span className="wiki-search-result-main">
                      <span className="wiki-search-result-title">{result.content}</span>
                      {result.excerpt ? (
                        <span className="wiki-search-result-excerpt">
                          <SearchExcerpt text={result.excerpt} />
                        </span>
                      ) : null}
                    </span>
                    <span className="wiki-search-result-path">
                      <span className="wiki-search-result-server">
                        {serverIcon(result.serverImage ?? null)}
                        {result.serverName ?? activeServer?.name ?? ''}
                      </span>
                      {result.section ? <span>{result.section}</span> : null}
                    </span>
                  </WikiLink>
                ))}
              </>
            ) : null}
          </div>
          <div className="wiki-search-foot">
            <span className="wiki-search-hint">
              <kbd>↑</kbd>
              <kbd>↓</kbd> {m['search.hint-select']({}, { locale })}
            </span>
            <span className="wiki-search-hint">
              <kbd>↵</kbd> {m['search.hint-open']({}, { locale })}
            </span>
            <span className="wiki-search-hint">
              <kbd>esc</kbd> {m['search.hint-close']({}, { locale })}
            </span>
            <span className="wiki-search-scope">
              {serverIcon(activeServer?.image ?? null)}
              {m['search.scope']({ server: activeServer?.name ?? '' }, { locale })}
            </span>
          </div>
        </div>
      </div>
    );
  },
  'WikiSearchDialog',
);
