import { client } from "@/shared/lib/client-wrapper";
import { apiBaseUrl } from "@/shared/env";
import { createViewerModel } from "@/shared/models/shared.model";
import {
  action, atom, reatomAsync, spawn, withAbort, withAssign, withConcurrency,
  withErrorAtom, withStatusesAtom, type Ctx,
} from "@reatom/framework";
import { notifyAboutRestrictRole } from "../../../shared/models/actions.model";

const createEs = (path: string, init: EventSourceInit) =>
  new EventSource(`${apiBaseUrl}/${path}`, init)

export type HistorySeverity = "info" | "warning" | "danger";

export type HistoryItem = ExtractApiData<"getPrivatedHistoryList">["data"]["data"][number]
export type HistoryMeta = ExtractApiData<"getPrivatedHistoryList">["data"]["meta"]

export const { Component: HistoryViewer, inViewAtom: historyInView } = createViewerModel({
  name: "history-list",
});

export const historyState = atom(null, "historyState").pipe(
  withAssign((_, name) => ({
    filters: atom(null, `${name}.filters`).pipe(
      withAssign((_, filters) => ({
        initiator: atom("", `${filters}.initiator`),
        event: atom("", `${filters}.event`),
        severity: atom<Nullable<HistorySeverity>>(null, `${filters}.severity`),
      }))
    ),
    instance: atom<EventSource | null>(null, `${name}.es`),
    paused: atom(false, `${name}.paused`),
    pending: atom<HistoryItem[]>([], `${name}.pending`),
    freshIds: atom<Set<number>>(new Set<number>(), `${name}.freshIds`),
    expanded: atom<Set<number>>(new Set<number>(), `${name}.expanded`),
    queue: atom<HistoryItem[]>([], `${name}.queue`),
    flushScheduled: atom(false, `${name}.flushScheduled`),
    toggleExpanded: action((ctx, id: number) => {
      const next = new Set(ctx.get(historyState.expanded));
      next.has(id) ? next.delete(id) : next.add(id);
      historyState.expanded(ctx, next);
    }, `${name}.toggleExpanded`),
  }))
);

const historyData = atom<HistoryItem[]>([], "history.data");
const historyMeta = atom<HistoryMeta | null>(null, "history.meta");

function filtersParams(ctx: Ctx): Record<string, string> {
  const initiator = ctx.get(historyState.filters.initiator).trim();
  const event = ctx.get(historyState.filters.event).trim();
  const severity = ctx.get(historyState.filters.severity);

  return {
    ...(initiator ? { initiator } : {}),
    ...(event ? { event } : {}),
    ...(severity ? { severity } : {}),
  };
}

async function requestPage(params: Record<string, string | number | undefined>) {
  return client.get("/privated/history/list", {
    params: { query: params as Record<string, never> },
  })
}

function newestFirst(items: HistoryItem[]) {
  return [...items].sort((a, b) => {
    const byDate = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    return byDate !== 0 ? byDate : b.id - a.id;
  });
}

function uniquePrepend(current: HistoryItem[], items: HistoryItem[]) {
  const ids = new Set(current.map((item) => item.id));
  const fresh = newestFirst(items).filter((item) => !ids.has(item.id));
  return [...fresh, ...current];
}

const PUSH_FLUSH_MS = 200;
const FRESH_FLASH_MS = 2500;

export const history = atom(null, "history").pipe(
  withAssign((_, name) => ({
    fetch: reatomAsync(async (ctx) => {
      return await ctx.schedule(() => requestPage({ ...filtersParams(ctx), limit: 50 }));
    }, {
      name: `${name}.fetch`,
      onFulfill: (ctx, result) => {
        const page = Array.isArray(result?.data) ? result.data : [];
        historyData(ctx, (current) => uniquePrepend(page, current));
        historyMeta(ctx, result?.meta ?? null);
      },
      onReject: (_, error) => notifyAboutRestrictRole(error),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
      withAbort()
    ),
    loadMore: reatomAsync(async (ctx) => {
      const meta = ctx.get(historyMeta);
      if (!meta?.endCursor) return null;

      return await ctx.schedule(() => requestPage({
        ...filtersParams(ctx),
        limit: 50,
        endCursor: meta.endCursor,
      }));
    }, {
      name: `${name}.loadMore`,
      onFulfill: (ctx, result) => {
        if (!result) return;

        function uniqueAppend(current: HistoryItem[], items: HistoryItem[]) {
          const ids = new Set(current.map((item) => item.id));
          return [...current, ...items.filter((item) => !ids.has(item.id))];
        }

        const items = Array.isArray(result.data) ? result.data : [];
        historyData(ctx, (current) => uniqueAppend(current, items));
        historyMeta(ctx, result.meta ?? null);
      },
      onReject: (_, error) => notifyAboutRestrictRole(error),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
      withAbort(),
      withConcurrency("first-in-win")
    ),
    refetchAll: action((ctx) => {
      history.loadMore.abort(ctx);
      history.loadMore.errorAtom.reset(ctx);
      historyMeta(ctx, null);
      historyData(ctx, []);
      historyState.pending(ctx, []);
      historyState.freshIds(ctx, new Set());
      historyState.queue(ctx, []);
      history.fetch(ctx);
    }),
    /** Buffer live events. */
    push: action((ctx, item: HistoryItem) => {
      historyState.queue(ctx, (current) => (
        current.some((queued) => queued.id === item.id) ? current : [...current, item]
      ));

      if (ctx.get(historyState.flushScheduled)) return;

      historyState.flushScheduled(ctx, true);
      setTimeout(() => {
        historyState.flushScheduled(ctx, false);
        history.flush(ctx);
      }, PUSH_FLUSH_MS);
    }),
    flush: action((ctx) => {
      const queued = ctx.get(historyState.queue);
      if (queued.length === 0) return;

      historyState.queue(ctx, []);

      if (ctx.get(historyState.paused)) {
        historyState.pending(ctx, (current) => uniquePrepend(current, queued));
        return;
      }

      historyData(ctx, (current) => uniquePrepend(current, queued));
      const ids = queued.map((item) => item.id);

      historyState.freshIds(ctx, (current) => {
        const next = new Set(current);
        for (const id of ids) next.add(id);
        return next;
      });

      // Clear the flash ids.
      setTimeout(() => {
        historyState.freshIds(ctx, (current) => {
          const next = new Set(current);
          for (const id of ids) next.delete(id);
          return next;
        });
      }, FRESH_FLASH_MS);
    }),
    setPaused: action((ctx, paused: boolean) => {
      historyState.paused(ctx, paused);

      if (paused) return;

      const pending = ctx.get(historyState.pending);
      if (pending.length > 0) {
        historyData(ctx, (current) => uniquePrepend(current, pending));
      }

      historyState.pending(ctx, []);
    }),
    connect: action((ctx) => {
      const existing = ctx.get(historyState.instance);
      if (existing) return;

      const es = createEs("privated/history/events", { withCredentials: true });
      es.addEventListener("payload", (event) => {
        try {
          const payload = JSON.parse((event as MessageEvent).data) as HistoryItem;
          history.push(ctx, payload);
        } catch (error) {
          console.error("history payload", error);
        }
      });

      historyState.instance(ctx, es);
    }),
    disconnect: action((ctx) => {
      ctx.get(historyState.instance)?.close();
      historyState.instance(ctx, null);
      historyState.pending(ctx, []);
      historyState.freshIds(ctx, new Set());
      historyState.queue(ctx, []);
      historyState.flushScheduled(ctx, false);
    }),
  }))
);

export const historyDataAtom = historyData;
export const historyMetaAtom = historyMeta;

export const historyPendingCountAtom = atom((ctx) => ctx.spy(historyState.pending).length);

/** Requires a visible sentinel and an end cursor. */
export const historyCanAutoLoadAtom = atom((ctx) => {
  const inView = ctx.spy(historyInView);
  const meta = ctx.spy(historyMeta);
  const pending = ctx.spy(history.loadMore.statusesAtom).isPending;
  const error = ctx.spy(history.loadMore.errorAtom);

  return Boolean(inView && meta?.hasNextPage && meta.endCursor && !pending && !error);
}, "history.canAutoLoad");

export const historyAutoLoad = action((ctx) => {
  if (!ctx.get(historyCanAutoLoadAtom)) return;

  spawn(ctx, (spawnCtx) => history.loadMore(spawnCtx));
}, "history.autoLoad");
