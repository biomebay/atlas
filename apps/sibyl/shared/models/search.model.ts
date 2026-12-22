import { action, atom, onConnect, reatomAsync } from '@reatom/framework';
import { withAssign } from '@reatom/primitives';
import { http } from '@/lib/utils/http';

export type SearchResult = {
  id: string;
  url: string;
  type: 'page';
  content: string;
  excerpt?: string | null;
  section?: string | null;
  serverName?: string | null;
  serverImage?: string | null;
};

export type SearchState = {
  open: boolean;
  query: string;
  results: SearchResult[];
  active: number;
  loading: boolean;
  error: boolean;
};

const initialState: SearchState = {
  open: false,
  query: '',
  results: [],
  active: 0,
  loading: false,
  error: false,
};

const fetchResults = reatomAsync(
  async (ctx, query: string) => {
    if (!query.trim()) return { query, results: [] as SearchResult[], error: false };

    try {
      const response = await http.get('/api/search', {
        searchParams: { query },
        signal: ctx.controller.signal,
        throwHttpErrors: false,
      });
      if (!response.ok) return { query, results: [], error: true };
      return { query, results: await response.json<SearchResult[]>(), error: false };
    } catch {
      return { query, results: [], error: true };
    }
  },
  {
    name: 'search.fetch',
    onFulfill: (ctx, payload) => {
      const state = ctx.get($search);
      if (state.query !== payload.query) return;
      $search(ctx, {
        ...state,
        loading: false,
        error: payload.error,
        results: payload.results,
        active: 0,
      });
    },
  },
);

export const $search = atom<SearchState>(initialState, 'search').pipe(
  withAssign((_, name) => ({
    open: action((ctx) => {
      $search(ctx, { ...initialState, open: true });
    }, `${name}.open`),
    close: action((ctx) => {
      $search(ctx, { ...ctx.get($search), open: false });
    }, `${name}.close`),
    setQuery: action((ctx, query: string) => {
      const state = ctx.get($search);
      $search(ctx, {
        ...state,
        query,
        active: 0,
        loading: Boolean(query.trim()),
        error: false,
        results: query.trim() ? state.results : [],
      });
      void fetchResults(ctx, query);
    }, `${name}.setQuery`),
    setActive: action((ctx, active: number) => {
      const state = ctx.get($search);
      if (!state.results.length) return;
      $search(ctx, {
        ...state,
        active: (active + state.results.length) % state.results.length,
      });
    }, `${name}.setActive`),
  })),
);

onConnect($search, (ctx) => {
  if (typeof window === 'undefined') return;

  window.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (ctx.get($search).open) $search.close(ctx);
      else $search.open(ctx);
    }
  });
});
