import { reatomComponent, useUpdate } from "@reatom/npm-react"
import { alertDialog } from "@/shared/components/config/alert-dialog/alert-dialog.model"
import { dayjs } from "@/shared/lib/dayjs"
import { translate } from "@/shared/locales/helpers"
import { Button } from "@/shared/ui/button"
import { EmptyState } from "@/shared/ui/empty-state"
import { Icon } from "@/shared/ui/icon"
import { Skeleton } from "@/shared/ui/skeleton"
import { Typography } from "@/shared/ui/typography"
import { SettingsBadge, SettingsCallout } from "./ui"
import { launcherDevices, type LauncherDevice } from "../models/settings-launcher-devices.model"

const STATUS_TONE: Record<LauncherDevice["status"], "positive" | "warning" | "danger"> = {
  active: "positive",
  pending: "warning",
  revoked: "danger",
}

const PLATFORM_LABELS: Record<string, string> = {
  windows: "Windows",
  linux: "Linux",
  darwin: "macOS",
}

const statusKey = (status: LauncherDevice["status"]) => {
  if (status === "active") return translate["settings.devices.sections.launcher.active"]()
  if (status === "pending") return translate["settings.devices.sections.launcher.pending"]()

  return translate["settings.devices.sections.launcher.revoked"]()
}

const platformLabel = (platform: string) => {
  const label = PLATFORM_LABELS[platform.toLowerCase()]

  return label ?? (platform || translate["settings.devices.sections.launcher.unknown-platform"]())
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
      confirmLabel: translate["settings.devices.sections.launcher.revoke"](),
      onConfirm: () => launcherDevices.revoke(ctx, device.id),
    })
  }

  return (
    <div
      className="flex flex-col gap-3 rounded-xl border border-neutral-800 bg-neutral-900/50 p-3
        sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-neutral-300">
          <Icon name="sprite:device-desktop" className="size-5" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Typography className="truncate text-sm font-medium leading-5">
              {device.name}
            </Typography>
            <SettingsBadge tone={STATUS_TONE[device.status]}>
              {statusKey(device.status)}
            </SettingsBadge>
          </div>
          <Typography color="gray" className="truncate text-xs leading-4">
            {platformLabel(device.platform)}
            {device.launcherVersion ? ` · ${device.launcherVersion}` : ""}
          </Typography>
          <Typography color="gray" className="text-xs leading-4">
            {translate["settings.devices.sections.launcher.created"]({ date: formatDate(device.createdAt) })}
            {" · "}
            {translate["settings.devices.sections.launcher.last-seen"]({ date: formatDate(device.lastSeenAt) })}
          </Typography>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {device.status === "pending" && (
          <Button
            background="positive"
            size="headless"
            aria-label={translate["settings.devices.sections.launcher.approve"]()}
            title={translate["settings.devices.sections.launcher.approve"]()}
            className="size-9 shrink-0 rounded-lg"
            disabled={busy}
            onClick={() => launcherDevices.approve(ctx, device.id)}
          >
            {approving
              ? <Icon name="sprite:loader-2" className="size-4 animate-spin duration-300" />
              : <Icon name="sprite:check" className="size-4" />}
          </Button>
        )}
        {device.status !== "revoked" && (
          <Button
            background="default"
            size="headless"
            aria-label={translate["settings.devices.sections.launcher.revoke"]()}
            title={translate["settings.devices.sections.launcher.revoke"]()}
            className="size-9 shrink-0 rounded-lg text-red"
            disabled={busy}
            onClick={revoke}
          >
            {revoking
              ? <Icon name="sprite:loader-2" className="size-4 animate-spin duration-300" />
              : <Icon name="sprite:x" className="size-4" />}
          </Button>
        )}
      </div>
    </div>
  )
}, "LauncherDeviceItem")

const LauncherDevicesError = reatomComponent(({ ctx }) => {
  return (
    <SettingsCallout tone="danger" icon="sprite:x">
      <div className="flex flex-col items-start gap-2">
        <Typography className="text-sm">
          {translate["settings.devices.sections.launcher.load-error"]()}
        </Typography>
        <Button
          background="default"
          size="small"
          className="text-xs font-semibold"
          onClick={() => launcherDevices.fetch(ctx)}
        >
          {translate["shared.retry"]()}
        </Button>
      </div>
    </SettingsCallout>
  )
}, "LauncherDevicesError")

export const LauncherDevices = reatomComponent(({ ctx }) => {
  useUpdate(launcherDevices.fetch, [])

  const data = ctx.spy(launcherDevices.fetch.dataAtom)
  const statuses = ctx.spy(launcherDevices.fetch.statusesAtom)
  const error = ctx.spy(launcherDevices.fetch.errorAtom)

  if (statuses.isFirstPending) {
    return (
      <div className="flex flex-col gap-2 w-full">
        {Array.from({ length: 2 }).map((_, idx) => <Skeleton key={idx} className="h-20 w-full rounded-xl" />)}
      </div>
    )
  }

  if (error) return <LauncherDevicesError />

  if (!data || data.length === 0) {
    return (
      <EmptyState
        variant="inline"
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
