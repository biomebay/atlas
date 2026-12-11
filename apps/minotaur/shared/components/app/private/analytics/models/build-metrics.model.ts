import {
  atom, reatomAsync,
  withAssign, withDataAtom, withErrorAtom, withStatusesAtom
} from "@reatom/framework"
import { panelClient } from "@/shared/lib/client-wrapper"
import { translate } from "@/shared/locales/helpers"

export type BuildMetricApp = "minotaur" | "sibyl" | "taurus"
export type BuildMetricRange = "7d" | "30d" | "90d" | "365d" | "all"

const RANGE_DAYS: Record<Exclude<BuildMetricRange, "all">, number> = {
	"7d": 7,
	"30d": 30,
	"90d": 90,
	"365d": 365,
}

export const BUILD_METRIC_RANGES: { value: BuildMetricRange, label: string }[] = [
	{ value: "7d", label: translate["panel.7-days"]() },
	{ value: "30d", label: translate["panel.30-days"]() },
	{ value: "90d", label: translate["panel.90-days"]() },
	{ value: "365d", label: translate["panel.365-days"]() },
	{ value: "all", label: translate["panel.all-time"]() },
]

export const buildMetricsState = atom(null, "buildMetricsState").pipe(
	withAssign((_, name) => ({
		app: atom<BuildMetricApp>("minotaur", `${name}.app`),
		range: atom<BuildMetricRange>("30d", `${name}.range`),
	}))
)

export const loadBuildMetrics = reatomAsync(async (ctx) => {
	const app = ctx.get(buildMetricsState.app)
	const range = ctx.get(buildMetricsState.range)
	const days = range === "all" ? undefined : RANGE_DAYS[range]

	return await panelClient.get("/metrics/build", {
		params: { query: { app, branch: "main", limit: 300, ...(days !== undefined ? { days } : {}) } },
	})
}, {
	name: "loadBuildMetrics",
	onReject: (_, error) => console.error("BUILD_METRICS", error),
}).pipe(
	withDataAtom([]),
	withStatusesAtom(),
	withErrorAtom(),
)
