import { reatomComponent } from '@reatom/npm-react';
import { m } from '@/paraglide/messages';
import { $locale } from '@/shared/models/locale.model';
import { $search } from '@/shared/models/search.model';
import { $sidebarOpen } from '@/shared/models/sidebar.model';
import { HeaderControls } from '@/shared/ui/header-controls';
import { Icon } from '@/shared/ui/icon';
import { WikiLink } from '@/shared/ui/wiki-link';

export const WikiHeader = reatomComponent(({ ctx }) => {
  const locale = ctx.spy($locale);

  return (
    <header className="wiki-header">
      <div className="wiki-header-inner">
        <WikiLink className="wiki-logo" href="/" aria-label="Biomebay wiki">
          <img src="/web-app-manifest-512x512.png" alt="" width={40} height={40} />
          <span className="wiki-brand">
            <span className="wiki-wordmark">Biomebay</span>
            <span className="wiki-wikisub">wiki</span>
          </span>
        </WikiLink>

        <button
          type="button"
          data-testid="search-trigger"
          className="wiki-search-trigger"
          aria-label={m['search.trigger']({}, { locale })}
          onClick={() => $search.open(ctx)}
        >
          <Icon name="sprite:search" className="wiki-search-icon" />
          <span>{m['search.trigger']({}, { locale })}</span>
          <span className="wiki-search-keys">
            <kbd>⌘</kbd>
            <kbd>K</kbd>
          </span>
        </button>

        <div className="wiki-header-controls">
          <HeaderControls />
        </div>

        <div className="wiki-mobile-actions">
          <button
            type="button"
            className="wiki-control-btn"
            aria-label={m['search.trigger']({}, { locale })}
            onClick={() => $search.open(ctx)}
          >
            <Icon name="sprite:search" className="size-[19px]" />
          </button>
          <button
            type="button"
            className="wiki-control-btn wiki-menu-btn"
            aria-label={m['sidebar.open']({}, { locale })}
            onClick={() => $sidebarOpen.open(ctx)}
          >
            <Icon name="sprite:menu-2" className="size-5" />
          </button>
        </div>
      </div>
    </header>
  );
}, 'WikiHeader');
