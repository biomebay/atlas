import { action, atom, reatomAsync } from '@reatom/framework';
import { withAssign } from '@reatom/primitives';
import { http } from '@/lib/utils/http';

export type PageDraft = {
  server: string;
  slug: string;
  /** Version the editor started from, checked by the save endpoint. */
  version: number;
  title: string;
  description: string;
  html: string;
};

export type SaveError = 'no-permission' | 'save-error' | 'upload-error' | 'conflict';
export type SaveState = {
  status: 'idle' | 'saving' | 'error';
  error: SaveError | null;
};

export type RevisionSummary = {
  id: number;
  version: number;
  title: string;
  author: string | null;
  createdAt: string;
};

export type Revision = RevisionSummary & {
  description: string;
  markdown: string;
  html: string;
};

export const $saveState = atom<SaveState>({ status: 'idle', error: null }, 'wikiPage.saveState');

export const $draft = atom<PageDraft | null>(null, 'wikiPage.draft').pipe(
  withAssign((_, name) => ({
    start: action((ctx, draft: PageDraft) => {
      $draft(ctx, draft);
      $saveState(ctx, { status: 'idle', error: null });
    }, `${name}.start`),
    patch: action((ctx, patch: Partial<PageDraft>) => {
      const draft = ctx.get($draft);
      if (!draft) return;

      $draft(ctx, { ...draft, ...patch });
    }, `${name}.patch`),
    cancel: action((ctx) => {
      $draft(ctx, null);
      $saveState(ctx, { status: 'idle', error: null });
    }, `${name}.cancel`),
    fail: action((ctx, error: SaveError) => {
      $saveState(ctx, { status: 'error', error });
    }, `${name}.fail`),
    save: reatomAsync(
      async (ctx, input: { html: string; onSaved?: () => void }) => {
        const draft = ctx.get($draft);
        if (!draft) return null;

        $saveState(ctx, { status: 'saving', error: null });

        const response = await http
          .put(`/api/wiki/pages${draft.slug ? `/${draft.slug}` : ''}`, {
            searchParams: { server: draft.server },
            json: {
              title: draft.title,
              description: draft.description,
              html: input.html,
              version: draft.version,
            },
            throwHttpErrors: false,
          })
          .catch(() => null);

        if (!response?.ok) {
          if (response?.status === 403) throw new Error('no-permission');
          if (response?.status === 409) throw new Error('conflict');
          throw new Error('save-error');
        }

        return input.onSaved ?? null;
      },
      {
        name: `${name}.save`,
        onFulfill: (ctx, onSaved) => {
          $draft(ctx, null);
          $saveState(ctx, { status: 'idle', error: null });
          // the title may have changed and it is also shown in the sidebar
          onSaved?.();
        },
        onReject: (ctx, err) => {
          const reason = err instanceof Error ? err.message : '';
          $saveState(ctx, {
            status: 'error',
            error:
              reason === 'no-permission' || reason === 'conflict' ? reason : 'save-error',
          });
        },
      },
    ),
  })),
);

export type HistoryState = {
  open: boolean;
  loading: boolean;
  error: boolean;
  items: RevisionSummary[];
};

export const $history = atom<HistoryState>(
  { open: false, loading: false, error: false, items: [] },
  'wikiPage.history',
).pipe(
  withAssign((_, name) => ({
    open: reatomAsync(async (ctx, input: { server: string; slug: string }) => {
      $history(ctx, { open: true, loading: true, error: false, items: [] });

      const response = await http
        .get(`/api/wiki/history${input.slug ? `/${input.slug}` : ''}`, {
          searchParams: { server: input.server },
          throwHttpErrors: false,
        })
        .catch(() => null);

      if (!response?.ok) {
        $history(ctx, { open: true, loading: false, error: true, items: [] });
        return;
      }

      const data = await response.json<{ revisions: RevisionSummary[] }>();
      $history(ctx, { open: true, loading: false, error: false, items: data.revisions });
    }, `${name}.open`),
    close: action((ctx) => {
      $history(ctx, { ...ctx.get($history), open: false });
    }, `${name}.close`),
    load: reatomAsync(async (_ctx, input: { server: string; slug: string; id: number }) => {
      const response = await http
        .get(`/api/wiki/history${input.slug ? `/${input.slug}` : ''}`, {
          searchParams: { server: input.server, revision: String(input.id) },
          throwHttpErrors: false,
        })
        .catch(() => null);

      if (!response?.ok) return null;

      const data = await response.json<{ revision: Revision }>();
      return data.revision;
    }, `${name}.load`),
  })),
);

export async function uploadImage(file: File) {
  const body = new FormData();
  body.append('file', file);

  const data = await http
    .post('/api/wiki/upload', { body })
    .json<{ url: string }>()
    .catch(() => {
      throw new Error('upload-error');
    });

  return data.url;
}
