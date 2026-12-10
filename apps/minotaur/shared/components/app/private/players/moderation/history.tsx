import { PageLoader } from "@/shared/ui/page-loader";
import { reatomComponent, useUpdate } from "@reatom/npm-react";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table"
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Icon } from "@/shared/ui/icon";
import { Toolbar, ToolbarGroup, ToolbarSelect } from "@/shared/ui/toolbar";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorBlock } from "@/shared/ui/error-block";
import { Typography } from "@/shared/ui/typography";
import { atom } from "@reatom/framework";
import { dayjs } from "@/shared/lib/dayjs";
import { getFromDictionary } from "@/shared/models/app/utils";
import {
  HistoryViewer, history, historyAutoLoad, historyCanAutoLoadAtom, historyDataAtom,
  historyPendingCountAtom, historyState,
  type HistoryItem, type HistorySeverity,
} from "./models/history.model";
import { createDebouncedAction } from "../../shared/models/factories/debounced-action"
import { translate } from "@/shared/locales/helpers"
import { memo, useCallback, useMemo, useRef } from "react"

const historyFiltersReady = atom(false, "historyFiltersReady")
const historyRefetch = createDebouncedAction("history.filters.refetch", history.refetchAll, 300)

const SEVERITIES: { label: string, value: Nullable<HistorySeverity> }[] = [
  { label: translate["panel.all"](), value: null },
  { label: "Info", value: "info" },
  { label: "Warning", value: "warning" },
  { label: "Danger", value: "danger" },
];

const SEVERITY_STYLE: Record<string, string> = {
  info: "text-neutral-400",
  warning: "text-yellow-400",
  danger: "text-red",
};

function formatDate(value: string) {
  const date = dayjs(value);
  return date.isValid() ? date.format("DD.MM.YYYY HH:mm:ss") : "—";
}

const HistoryFilters = reatomComponent(({ ctx }) => {
  const initiator = ctx.spy(historyState.filters.initiator);
  const event = ctx.spy(historyState.filters.event);
  const severity = ctx.spy(historyState.filters.severity);

  useUpdate((ctx) => {
    if (!ctx.get(historyFiltersReady)) {
      historyFiltersReady(ctx, true)
      return
    }

    historyRefetch.run(ctx)
  }, [initiator, event, severity]);

  return (
    <Toolbar>
      <ToolbarGroup>
        <Input
          value={initiator}
          onChange={(e) => historyState.filters.initiator(ctx, e.target.value)}
          placeholder={translate["panel.initiator"]()}
          maxLength={32}
          className="h-10"
        />
        <Input
          value={event}
          onChange={(e) => historyState.filters.event(ctx, e.target.value)}
          placeholder={translate["panel.event-for-example-players-role-update"]()}
          maxLength={128}
          className="h-10"
        />
        <ToolbarSelect
          label={translate["panel.level"]()}
          surface="card"
          items={SEVERITIES.map((item) => ({
            label: item.label,
            value: item.value ?? "all",
          }))}
          value={[severity ?? "all"]}
          onValueChange={(value) => historyState.filters.severity(
            ctx,
            value === "all" ? null : value as HistorySeverity,
          )}
        />
      </ToolbarGroup>
    </Toolbar>
  )
}, "HistoryFilters")

type HistoryRowProps = {
  item: HistoryItem
  eventTitle: string
  open: boolean
  fresh: boolean
  onToggle: (id: number) => void
}

/**
 * Rows are memoized and receive plain props: a live event or an expanded row
 * must not re-render the whole table.
 */
const HistoryRow = memo(({ item, eventTitle, open, fresh, onToggle }: HistoryRowProps) => {
  const createdAt = useMemo(() => formatDate(item.created_at), [item.created_at]);

  return (
    <>
      <TableRow
        className={fresh ? "cursor-pointer animate-[flash_2s_ease-out_forwards]" : "cursor-pointer"}
        onClick={() => onToggle(item.id)}
      >
        <TableCell className="font-medium">{item.id}</TableCell>
        <TableCell>{item.initiator}</TableCell>
        <TableCell title={item.event}>{eventTitle}</TableCell>
        <TableCell className={SEVERITY_STYLE[item.severity] ?? ""}>{item.severity}</TableCell>
        <TableCell className="text-right whitespace-nowrap">{createdAt}</TableCell>
      </TableRow>
      {open && (
        <TableRow>
          <TableCell colSpan={5}>
            <div className="flex flex-col gap-1 text-xs">
              <span className="text-neutral-400">source: {item.source} · event: {item.event}</span>
              <pre className="max-h-64 overflow-auto rounded-lg bg-neutral-950 p-2 text-[11px]">
                {JSON.stringify(item.metadata ?? {}, null, 2)}
              </pre>
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  )
})

HistoryRow.displayName = "HistoryRow"

const HistoryControls = reatomComponent(({ ctx }) => {
  const paused = ctx.spy(historyState.paused);
  const pending = ctx.spy(historyPendingCountAtom);
  const loading = ctx.spy(history.fetch.statusesAtom).isPending;

  return (
    <div className="flex items-center gap-2">
      <Button
        background="default"
        className="h-8 px-3 text-xs"
        onClick={() => history.setPaused(ctx, !paused)}
      >
        {paused
          ? pending > 0
            ? translate["panel.show-count"]({ count: pending })
            : translate["panel.continue"]()
          : translate["panel.pause"]()}
      </Button>
      <Button
        background="default"
        className="h-8 w-8 p-0"
        aria-label={translate["panel.refresh"]()}
        title={translate["panel.refresh"]()}
        disabled={loading}
        onClick={() => history.refetchAll(ctx)}
      >
        <Icon name="sprite:refresh" className={loading ? "size-4 animate-spin" : "size-4"} />
      </Button>
    </div>
  )
}, "HistoryControls")

const HistoryAutoLoad = reatomComponent(({ ctx }) => {
  const canLoad = ctx.spy(historyCanAutoLoadAtom);

  useUpdate((ctx) => {
    if (!ctx.get(historyCanAutoLoadAtom)) return;

    historyAutoLoad(ctx);
  }, [canLoad]);

  return null;
}, "HistoryAutoLoad")

const HistoryHeader = reatomComponent(({ ctx }) => {
  const data = ctx.spy(historyDataAtom)

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Typography className="text-sm text-neutral-400">
        {translate["panel.loaded"]()}{data.length}
      </Typography>
      <HistoryControls />
    </div>
  )
}, "HistoryHeader")

const HistoryTable = reatomComponent(({ ctx }) => {
  const data = ctx.spy(historyDataAtom);
  const expanded = ctx.spy(historyState.expanded);
  const freshIds = ctx.spy(historyState.freshIds);

  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;
  const toggleRow = useCallback((id: number) => {
    historyState.toggleExpanded(ctxRef.current, id);
  }, []);

  return (
    <Table>
      <TableCaption>{translate["panel.history"]()}</TableCaption>
      <TableHeader>
        <TableRow className="*:font-semibold *:text-base">
          <TableHead className="w-16">#</TableHead>
          <TableHead>{translate["panel.initiator"]()}</TableHead>
          <TableHead>{translate["panel.event"]()}</TableHead>
          <TableHead className="w-25">{translate["panel.level"]()}</TableHead>
          <TableHead className="text-right">{translate["panel.date"]()}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((item) => (
          <HistoryRow
            key={item.id}
            item={item}
            eventTitle={getFromDictionary(ctx, item.event)}
            open={expanded.has(item.id)}
            fresh={freshIds.has(item.id)}
            onToggle={toggleRow}
          />
        ))}
      </TableBody>
    </Table>
  )
}, "HistoryTable")

const HistoryFooter = reatomComponent(({ ctx }) => {
  const loadingMore = ctx.spy(history.loadMore.statusesAtom).isPending;
  const loadMoreError = ctx.spy(history.loadMore.errorAtom);

  return (
    <>
      {loadMoreError && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-red/40 px-3 py-2">
          <Typography className="text-sm text-red">
            {loadMoreError.message}
          </Typography>
          <Button
            size="small"
            background="default"
            onClick={() => {
              history.loadMore.errorAtom.reset(ctx);
              history.loadMore(ctx);
            }}
          >
            {translate["panel.retry"]()}</Button>
        </div>
      )}
      {loadingMore && (
        <div className="flex items-center justify-center gap-2 py-2 text-xs text-neutral-400">
          <Icon name="sprite:loader-2" className="size-4 animate-spin" />
          {translate["panel.loading"]()}
        </div>
      )}
      <HistoryViewer />
      <HistoryAutoLoad />
    </>
  )
}, "HistoryFooter")

export const HistoryList = reatomComponent(({ ctx }) => {
  const data = ctx.spy(historyDataAtom);
  const loading = ctx.spy(history.fetch.statusesAtom);
  const error = ctx.spy(history.fetch.errorAtom);

  return (
    <div className="flex flex-col gap-2">
      <HistoryHeader />
      <HistoryFilters />
      {loading.isFirstPending && <PageLoader />}
      {error && !loading.isPending && <ErrorBlock title={error.message} />}
      {!error && data.length === 0 && !loading.isPending && (
        <EmptyState icon="sprite:refresh" title={translate["panel.no-events-yet"]()} />
      )}
      {data.length > 0 && <HistoryTable />}
      <HistoryFooter />
    </div>
  )
}, "HistoryList")
