import { reatomComponent, useUpdate } from "@reatom/npm-react"
import { alertDialog } from "@/shared/components/config/alert-dialog/alert-dialog.model"
import { dayjs } from "@/shared/lib/dayjs"
import { translate } from "@/shared/locales/helpers"
import { Button } from "@/shared/ui/button"
import { EmptyState } from "@/shared/ui/empty-state"
import { ErrorBlock } from "@/shared/ui/error-block"
import { PageLoader } from "@/shared/ui/page-loader"
import { Typography } from "@/shared/ui/typography"
import { launcherDevices, type LauncherDevice } from "../models/settings-launcher-devices.model"

const SERVER_STATUS: Record<LauncherDevice["status"], string> = {
  active: "text-green-400 bg-green-500/10",
  pending: "text-amber-400 bg-amber-500/10",
  revoked: "text-red-400 bg-red-500/10",
}

const statusKey = (status: LauncherDevice["status"]) => {
  if (status === "active") return translate["settings.devices.sections.launcher.active"]()
  if (status === "pending") return translate["settings.devices.sections.launcher.pending"]()

  return translate["settings.devices.sections.launcher.revoked"]()
}

const formatDate = (value: string | null) => value ? dayjs(value).format("DD.MM.YYYY HH:mm") : "—"

const LauncherDeviceItem = reatomComponent<{ device: LauncherDevice }>(({ ctx, device }) => {
  const approving = ctx.spy(launcherDevices.approve.statusesAtom).isPending
  const revoking = ctx.spy(launcherDevices.revoke.statusesAtom).isPending
  const busy = approving || revoking

  const revoke = () => {
    alertDialog.open(ctx, {
      title: translate["settings.devices.sections.launcher.revoke-title"](),
      description: translate["settings.devices.sections.launcher.revoke-description"](),
      onConfirm: () => launcherDevices.revoke(ctx, device.id),
    })
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-neutral-900 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex min-w-0 items-center gap-2">
          <Typography className="truncate font-medium">{device.name}</Typography>
          <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${SERVER_STATUS[device.status]}`}>
            {statusKey(device.status)}
          </span>
        </div>
        <Typography color="gray" className="text-xs">
          {device.platform === "windows" ? "Windows" : device.platform}
          {device.launcherVersion ? ` · ${device.launcherVersion}` : ""}
        </Typography>
        <Typography color="gray" className="text-xs">
          {translate["settings.devices.sections.launcher.created"]({ date: formatDate(device.createdAt) })}
          {" · "}
          {translate["settings.devices.sections.launcher.last-seen"]({ date: formatDate(device.lastSeenAt) })}
        </Typography>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {device.status === "pending" && (
          <Button
            background="white"
            className="h-8 text-xs font-semibold"
            disabled={busy}
            onClick={() => launcherDevices.approve(ctx, device.id)}
          >
            {translate["settings.devices.sections.launcher.approve"]()}
          </Button>
        )}
        {device.status !== "revoked" && (
          <Button
            background="default"
            className="h-8 text-xs font-semibold text-red"
            disabled={busy}
            onClick={revoke}
          >
            {translate["settings.devices.sections.launcher.revoke"]()}
          </Button>
        )}
      </div>
    </div>
  )
}, "LauncherDeviceItem")

export const LauncherDevices = reatomComponent(({ ctx }) => {
  useUpdate(launcherDevices.fetch, [])

  const data = ctx.spy(launcherDevices.fetch.dataAtom)
  const statuses = ctx.spy(launcherDevices.fetch.statusesAtom)
  const error = ctx.spy(launcherDevices.fetch.errorAtom)

  if (statuses.isFirstPending) return <PageLoader />
  if (error) return <ErrorBlock title={translate["settings.devices.sections.launcher.load-error"]()} />
  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon="sprite:device-desktop"
        title={translate["settings.devices.sections.launcher.empty"]()}
      />
    )
  }

  return (
    <div className="flex w-full flex-col gap-2">
      {data.map((device) => <LauncherDeviceItem key={device.id} device={device} />)}
    </div>
  )
}, "LauncherDevices")
