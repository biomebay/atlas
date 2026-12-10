import { reatomComponent, useUpdate } from "@reatom/npm-react"
import {
  Area, AreaChart, Bar, BarChart,
  CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts"
import { cn } from "cnfast"
import { serverName } from "@/shared/lib/server-name"
import { Toolbar, ToolbarActions, ToolbarGroup, ToolbarIconButton, ToolbarSelect } from "@/shared/ui/toolbar"
import { ErrorBlock } from "@/shared/ui/error-block"
import { EmptyState } from "@/shared/ui/empty-state"
import { PageLoader } from "@/shared/ui/page-loader"
import { Typography } from "@/shared/ui/typography"
import { Icon } from "@/shared/ui/icon"
import { dayjs } from "@/shared/lib/dayjs"
import {
  PLAYERS_CHARTS, PLAYERS_RANGES,
  playersMetrics, playersState, setPlayersRange, setPlayersServer,
  type PlayersChartMode, type PlayersPoint, type PlayersRange,
} from "./models/players-metrics.model"
import { translate } from "@/shared/locales/helpers"

const COLORS = {
  joins: "#1db954",
  quits: "#f4645a",
  unique: "#5b8def",
  online: "#a78bfa",
}

const card = "flex flex-col gap-1 rounded-xl border border-neutral-800 bg-neutral-900 p-3"

const StatCard = ({ title, value, hint }: { title: string, value: string, hint?: string }) => (
  <div className={card}>
    <span className="text-[10px] font-medium uppercase tracking-wide text-neutral-500">{title}</span>
    <span className="text-xl font-semibold text-neutral-50">{value}</span>
    {hint && <span className="text-xs text-neutral-500">{hint}</span>}
  </div>
)

const formatPoint = (at: string, range: PlayersRange) =>
  dayjs(at).format(range === "24h" ? "HH:mm" : "DD.MM HH:mm")

/**
 * Concurrency per bucket: the running balance of joins minus quits. The window
 * starts at zero, so the first points can undercount a session that began
 * before the range; the shape is right, the absolute value slowly catches up.
 */
const withOnline = (series: PlayersPoint[]) => {
  let balance = 0

  return series.map((point) => {
    balance = Math.max(0, balance + point.joins - point.quits)

    return { ...point, online: balance }
  })
}

const PlayersChart = ({ series, range, mode }: { series: PlayersPoint[], range: PlayersRange, mode: PlayersChartMode }) => {
  const data = withOnline(series).map((point) => ({
    label: formatPoint(point.at, range),
    joins: point.joins,
    quits: point.quits,
    unique: point.unique,
    online: point.online,
  }))

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid stroke="#262626" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "#737373", fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis tick={{ fill: "#737373", fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip
            contentStyle={{ background: "#171717", border: "1px solid #262626", borderRadius: 12, fontSize: 12 }}
            labelStyle={{ color: "#a3a3a3" }}
          />
          {(mode === "all" || mode === "joins") && (
            <Area type="monotone" dataKey="joins" name={translate["panel.logins"]()} stroke={COLORS.joins} fill={COLORS.joins} fillOpacity={0.15} strokeWidth={2} />
          )}
          {(mode === "all" || mode === "quits") && (
            <Area type="monotone" dataKey="quits" name={translate["panel.logouts"]()} stroke={COLORS.quits} fill={COLORS.quits} fillOpacity={0.1} strokeWidth={2} />
          )}
          {mode === "online" && (
            <Area type="monotone" dataKey="online" name={translate["panel.online"]()} stroke={COLORS.online} fill={COLORS.online} fillOpacity={0.15} strokeWidth={2} />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

const ChartSwitch = reatomComponent(({ ctx }) => {
  const mode = ctx.spy(playersState.chart)

  return (
    <ToolbarSelect
      label={translate["panel.activity"]()}
          surface="card"
      items={PLAYERS_CHARTS.map((option) => ({ label: option.label, value: option.value }))}
      value={[mode]}
      onValueChange={(value) => playersState.chart(ctx, value as PlayersChartMode)}
    />
  )
}, "PlayersChartSwitch")

const ServersChart = ({ servers }: { servers: { server: string, online: number }[] }) => {
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={servers.map((entry) => ({ ...entry, server: serverName(entry.server) }))}
          margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
        >
          <CartesianGrid stroke="#262626" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="server" tick={{ fill: "#737373", fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fill: "#737373", fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip
            contentStyle={{ background: "#171717", border: "1px solid #262626", borderRadius: 12, fontSize: 12 }}
            labelStyle={{ color: "#a3a3a3" }}
          />
          <Bar dataKey="online" name={translate["panel.online"]()} fill={COLORS.unique} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

const RangeSwitch = reatomComponent(({ ctx }) => {
  const range = ctx.spy(playersState.range)

  return (
    <ToolbarSelect
      label={translate["panel.period"]()}
          surface="card"
      items={PLAYERS_RANGES.map((option) => ({ label: option.label, value: option.value }))}
      value={[range]}
      onValueChange={(value) => setPlayersRange(ctx, value as PlayersRange)}
    />
  )
}, "PlayersRangeSwitch")

const ServerSwitch = reatomComponent<{ servers: string[] }>(({ ctx, servers }) => {
  const selected = ctx.spy(playersState.server)

  return (
    <ToolbarSelect
      label={translate["panel.server"]()}
          surface="card"
      items={[
        { label: translate["panel.all"](), value: "all" },
        ...servers.map((server) => ({ label: serverName(server), value: server })),
      ]}
      value={[selected ?? "all"]}
      onValueChange={(value) => setPlayersServer(ctx, value === "all" ? null : value)}
    />
  )
}, "PlayersServerSwitch")

const LiveBadge = reatomComponent(({ ctx }) => {
  const connected = ctx.spy(playersState.connected)

  return (
    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-400">
      <span className={cn("size-2 rounded-full", connected ? "bg-green-500" : "bg-neutral-600")} />
      {connected ? "live" : "offline"}
    </span>
  )
}, "PlayersLiveBadge")

const RecentEvents = reatomComponent(({ ctx }) => {
  const recent = ctx.spy(playersState.recent)
  if (recent.length === 0) return <EmptyState variant="inline" title={translate["panel.nothing-found"]()} />

  return (
    <div className="flex flex-col gap-1">
      {recent.map((event, index) => (
        <div
          key={`${event.date}-${event.name}-${index}`}
          className="flex items-center justify-between gap-2 rounded-lg border border-neutral-800 px-2 py-1 text-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className={cn("size-1.5 shrink-0 rounded-full", event.type === "join" ? "bg-green-500" : "bg-red")} />
            <Typography className="truncate text-sm">{event.name}</Typography>
            <span className="text-neutral-500">{serverName(event.server)}</span>
          </div>
          <span className="shrink-0 text-neutral-500">{dayjs(event.date).format("HH:mm:ss")}</span>
        </div>
      ))}
    </div>
  )
}, "PlayersRecentEvents")

export const PlayersMetrics = reatomComponent(({ ctx }) => {
  useUpdate(playersMetrics, [])

  // Spy the snapshot first: it owns the SSE connection through onConnect.
  const response = ctx.spy(playersMetrics.dataAtom)
  const statuses = ctx.spy(playersMetrics.statusesAtom)
  const error = ctx.spy(playersMetrics.errorAtom)

  if (statuses.isFirstPending) return <PageLoader />
  if (error) {
    const notDeployed = /NOT_FOUND|404/i.test(error.message)

    return (
      <ErrorBlock
        title={notDeployed ? translate["panel.player-metrics-are-not-deployed-yet"]() : error.message}
      />
    )
  }
  if (!response) return <EmptyState icon="sprite:user-circle" title={translate["panel.player-metrics-are-not-deployed-yet"]()} />

  const summary = response
  const range = ctx.spy(playersState.range)
  const chartMode = ctx.spy(playersState.chart)
  const live = ctx.spy(playersState.live)

  // The snapshot is the base; SSE deltas keep the counters moving until the next fetch.
  const byServer = new Map<string, number>()
  for (const entry of summary.online.byServer) {
    byServer.set(entry.server ?? "unknown", entry.online)
  }
  for (const [server, delta] of Object.entries(live)) {
    byServer.set(server, (byServer.get(server) ?? 0) + delta)
  }

  const servers = [...byServer.entries()]
    .map(([server, online]) => ({ server, online: Math.max(0, online) }))
    .sort((a, b) => b.online - a.online)

  const onlineTotal = servers.reduce((sum, entry) => sum + entry.online, 0)
  const totals = summary.totals

  return (
    <div className="flex flex-col gap-3 w-full">
      <Toolbar>
        <ToolbarGroup>
          <RangeSwitch />
          <ServerSwitch servers={summary.servers} />
          <ChartSwitch />
        </ToolbarGroup>
        <ToolbarActions>
          <LiveBadge />
          <ToolbarIconButton
            aria-label={translate["panel.refresh"]()}
            className="bg-neutral-800 hover:bg-neutral-700"
            onClick={() => playersMetrics(ctx)}
          >
            <Icon name="sprite:refresh" className="size-4" />
          </ToolbarIconButton>
        </ToolbarActions>
      </Toolbar>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
        <StatCard title={translate["panel.online"]()} value={String(onlineTotal)} hint={translate["panel.servers-count"]({ count: servers.length })} />
        <StatCard title={translate["panel.logins"]()} value={String(totals.joins)} hint={translate["panel.for-the-period"]()} />
        <StatCard title={translate["panel.logouts"]()} value={String(totals.quits)} hint={translate["panel.for-the-period"]()} />
        <StatCard title={translate["panel.unique"]()} value={String(totals.unique)} hint={translate["panel.for-the-period"]()} />
        <StatCard title={translate["panel.online-peak"]()} value={String(totals.peakOnline)} hint={translate["panel.by-hour"]()} />
      </div>
      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Typography className="text-sm font-semibold">{translate["panel.activity"]()}</Typography>
            {chartMode === "online" && (
              <span className="text-lg font-semibold text-neutral-50" title={translate["panel.players-online"]()}>
                {onlineTotal}
              </span>
            )}
          </div>
        </div>
        <PlayersChart series={summary.series} range={range} mode={chartMode} />
      </div>
      <div className="grid gap-2 lg:grid-cols-2">
        <div className={card}>
          <Typography className="text-sm font-semibold">{translate["panel.online-by-server"]()}</Typography>
          <ServersChart servers={servers} />
        </div>
        <div className={card}>
          <Typography className="text-sm font-semibold">{translate["panel.latest-events"]()}</Typography>
          <RecentEvents />
        </div>
      </div>
    </div>
  )
}, "PlayersMetrics")
