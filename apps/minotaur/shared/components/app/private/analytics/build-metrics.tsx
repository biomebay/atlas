import { reatomComponent, useUpdate } from "@reatom/npm-react"
import {
  CartesianGrid, Legend, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts"
import {
  Toolbar, ToolbarActions, ToolbarGroup, ToolbarSelect
} from "@/shared/ui/toolbar"
import { ErrorBlock } from "@/shared/ui/error-block"
import { EmptyState } from "@/shared/ui/empty-state"
import { PageLoader } from "@/shared/ui/page-loader"
import { Typography } from "@/shared/ui/typography"
import { dayjs } from "@/shared/lib/dayjs"
import {
	buildMetricsState, BUILD_METRIC_RANGES, loadBuildMetrics,
	type BuildMetricApp, type BuildMetricRange,
} from "./models/build-metrics.model"
import { translate } from "@/shared/locales/helpers"

const APPS: { value: BuildMetricApp, label: string }[] = [
	{ value: "minotaur", label: "minotaur" },
	{ value: "sibyl", label: "sibyl" },
	{ value: "taurus", label: "taurus" },
]

const COLORS = {
	total: "#1db954",
	client: "#5b8def",
	server: "#f4b942",
}

const toMb = (bytes: number) => bytes / 1024 / 1024

const formatBytes = (bytes: number) => {
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
	return `${toMb(bytes).toFixed(2)} MB`
}

const StatCard = ({
  title, value, hint
}: {
  title: string, value: string, hint?: string
}) => (
  <div className="flex flex-col gap-1 rounded-xl
    border border-neutral-800 bg-neutral-900 p-3">
    <span className="text-[10px] font-medium uppercase tracking-wide text-neutral-500">
      {title}
    </span>
		<span className="text-xl font-semibold text-neutral-50">{value}</span>
		{hint && <span className="text-xs text-neutral-500">{hint}</span>}
	</div>
)

const AppTabs = reatomComponent(({ ctx }) => {
	const active = ctx.spy(buildMetricsState.app)

	return (
		<ToolbarSelect
			label={translate["panel.application"]()}
          surface="card"
			items={APPS.map((app) => ({ label: app.label, value: app.value }))}
			value={[active]}
			onValueChange={(value) => buildMetricsState.app(ctx, value as BuildMetricApp)}
		/>
	)
}, "BuildMetricsAppTabs")

const RangeSwitch = reatomComponent(({ ctx }) => {
	const range = ctx.spy(buildMetricsState.range)

	return (
		<ToolbarSelect
			label={translate["panel.period"]()}
			surface="card"
			items={BUILD_METRIC_RANGES.map(({ label, value }) => ({ label, value }))}
			value={[range]}
			onValueChange={(value) => buildMetricsState.range(ctx, value as BuildMetricRange)}
		/>
	)
}, "BuildMetricsRangeSwitch")

export const BuildMetrics = reatomComponent(({ ctx }) => {
	const app = ctx.spy(buildMetricsState.app)
	const range = ctx.spy(buildMetricsState.range)
	useUpdate(loadBuildMetrics, [app, range])

	const data = ctx.spy(loadBuildMetrics.dataAtom)
	const status = ctx.spy(loadBuildMetrics.statusesAtom)
	const error = ctx.spy(loadBuildMetrics.errorAtom)

	if (status.isFirstPending) return <PageLoader />
	if (error) return <ErrorBlock title={error.message} />

	const latest = data[0]
	const chartData = [...data].reverse().map((row) => ({
		date: dayjs(row.createdAt).format("DD.MM HH:mm"),
		total: toMb(row.metrics.totalBytes),
		client: toMb(row.metrics.clientJsBytes),
		server: toMb(row.metrics.serverJsBytes),
	}))

	return (
		<div className="flex flex-col gap-3 w-full min-w-0">
			<Toolbar>
				<ToolbarGroup>
					<AppTabs />
					<RangeSwitch />
				</ToolbarGroup>
				<ToolbarActions>
					<Typography color="gray" className="text-xs">
            {translate["panel.main-latest"]()}{data.length} {translate["panel.records"]()}
          </Typography>
				</ToolbarActions>
			</Toolbar>
			{latest && (
				<div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatCard
            title={translate["panel.total"]()}
            value={formatBytes(latest.metrics.totalBytes)}
            hint={dayjs(latest.createdAt).format("DD.MM.YYYY HH:mm")}
          />
					<StatCard title="Client JS" value={formatBytes(latest.metrics.clientJsBytes)} />
					<StatCard title="Server JS" value={formatBytes(latest.metrics.serverJsBytes)} />
					<StatCard title="Commit" value={latest.commitSha.slice(0, 7)} hint={latest.stage} />
				</div>
			)}
			{chartData.length === 0 ? (
        <EmptyState
          icon="sprite:stars"
          title={translate["panel.there-are-no-measurements-for-this-app-yet"]()}
        />
			) : (
          <div className="h-90 w-full rounded-xl
            border border-neutral-800 bg-neutral-900 p-2 sm:p-4">
					<ResponsiveContainer width="100%" height="100%">
						<LineChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
							<CartesianGrid stroke="#2b2b2b" strokeDasharray="3 3" />
							<XAxis dataKey="date" stroke="#8b8b8b" tick={{ fontSize: 11 }} minTickGap={24} />
							<YAxis
								stroke="#8b8b8b"
								tick={{ fontSize: 11 }}
								width={54}
								tickFormatter={(value) => `${Number(value).toFixed(1)} MB`}
							/>
							<Tooltip
                  contentStyle={{
                    background: "#171717",
                    border: "1px solid #2b2b2b",
                    borderRadius: 12
                  }}
								labelStyle={{ color: "#d4d4d4" }}
								formatter={(value) => `${Number(value).toFixed(2)} MB`}
							/>
							<Legend />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="total"
                  stroke={COLORS.total}
                  strokeWidth={2}
                  dot={{ r: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="client"
                  name="client JS"
                  stroke={COLORS.client}
                  strokeWidth={2}
                  dot={{ r: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="server"
                  name="server JS"
                  stroke={COLORS.server}
                  strokeWidth={2}
                  dot={{ r: 2 }}
                />
						</LineChart>
					</ResponsiveContainer>
				</div>
			)}
		</div>
	)
}, "BuildMetrics")
