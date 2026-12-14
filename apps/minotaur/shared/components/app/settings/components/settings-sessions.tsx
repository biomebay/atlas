import { reatomComponent, useUpdate } from "@reatom/npm-react"
import { spawn } from "@reatom/framework"
import { Button } from "@/shared/ui/button"
import { EmptyState } from "@/shared/ui/empty-state"
import { Icon, type IconName } from "@/shared/ui/icon"
import { Skeleton } from "@/shared/ui/skeleton"
import { Typography } from "@/shared/ui/typography"
import { alertDialog } from "@/shared/components/config/alert-dialog/alert-dialog.model"
import { isEmptyArray } from "@/shared/lib/utils"
import { dayjs } from "@/shared/lib/dayjs"
import { translate } from "@/shared/locales/helpers"
import { SettingsBadge, SettingsCallout } from "./ui"
import { sessions, sessionsState, type SessionPayload } from "../models/settings-security.model"

const PLATFORM_ICONS: Record<string, IconName> = {
  desktop: "sprite:device-desktop",
  mobile: "sprite:device-mobile",
  tablet: "sprite:device-mobile",
  unknown: "sprite:question-mark",
}

const SessionItemTrigger = ({ session, current }: { session: SessionPayload; current?: boolean }) => {
  const { browser, os, platform, ip, created_at, last_seen, new_device } = session
  const platformIcon = PLATFORM_ICONS[platform?.type ?? "unknown"] ?? PLATFORM_ICONS.unknown
  const browserLabel = [browser.name, browser.version].filter(Boolean).join(" ")
    || translate["settings.devices.sections.sessions.unknown-device"]()
  const osLabel = [os?.name, os?.versionName].filter(Boolean).join(" ")
  const createdAt = dayjs(created_at).format("DD.MM.YYYY HH:mm")
  const lastSeen = dayjs(last_seen).format("DD.MM.YYYY HH:mm")
  const deviceLine = osLabel ? `${osLabel} · ${ip}` : ip

  return (
    <div className="flex w-full items-start gap-3 rounded-xl border border-neutral-800 bg-neutral-900/50 p-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-neutral-300">
        <Icon name={platformIcon} className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Typography className="truncate text-sm font-medium leading-5">
            {browserLabel}
          </Typography>
          {current && (
            <SettingsBadge tone="positive">
              {translate["settings.devices.sections.sessions.this-device"]()}
            </SettingsBadge>
          )}
          {new_device && (
            <SettingsBadge tone="warning">
              {translate["settings.devices.sections.sessions.new-device"]()}
            </SettingsBadge>
          )}
        </div>
        <Typography color="gray" className="truncate text-xs leading-4">
          {deviceLine}
        </Typography>
        <Typography color="gray" className="text-xs leading-4">
          {translate["settings.devices.sections.sessions.created"]({ date: createdAt })}
          {" · "}
          {translate["settings.devices.sections.sessions.last-seen"]({ date: lastSeen })}
        </Typography>
      </div>
    </div>
  )
}

const SessionsError = reatomComponent(({ ctx }) => {
  return (
    <SettingsCallout tone="danger" icon="sprite:x">
      <div className="flex flex-col items-start gap-2">
        <Typography className="text-sm">
          {translate["settings.devices.sections.sessions.load-error"]()}
        </Typography>
        <Button
          background="default"
          size="small"
          className="text-xs font-semibold"
          onClick={() => spawn(ctx, (spawnCtx) => sessions.refetchAll(spawnCtx))}
        >
          {translate["shared.retry"]()}
        </Button>
      </div>
    </SettingsCallout>
  )
}, "SessionsError")

const SessionItem = reatomComponent<{ session: SessionPayload; type: "current" | "active" }>(({
  ctx, type, session,
}) => {
  const terminating = ctx.spy(sessions.terminateById.statusesAtom).isPending
  const endingAll = ctx.spy(sessions.terminateAll.statusesAtom).isPending
  const isCurrent = type === "current"
  const isLoading = terminating || endingAll

  const terminate = () => alertDialog.open(ctx, {
    title: translate["settings.devices.sections.sessions.end-session-confirm"](),
    description: translate["settings.devices.sections.sessions.end-session-description"](),
    confirmLabel: translate["settings.devices.sections.sessions.end-this-session"](),
    onConfirm: () => sessions.terminateById(ctx, session.id),
    errorAtom: sessions.terminateById.errorAtom,
  })

  const terminateAll = () => spawn(ctx, (spawnCtx) => sessions.terminateAll(spawnCtx))

  if (isCurrent) {
    return (
      <div
        className="flex w-full flex-col gap-2 inert:opacity-60 inert:pointer-events-none"
        inert={isLoading}
      >
        <SessionItemTrigger session={session} current />
        <Button
          variant="danger"
          size="small"
          className="self-start text-xs font-semibold"
          disabled={isLoading}
          withSpinner
          isLoading={endingAll}
          onClick={terminateAll}
        >
          {translate["settings.devices.sections.sessions.end-all-sessions"]()}
        </Button>
      </div>
    )
  }

  return (
    <div
      className="flex w-full items-center gap-2 inert:opacity-60 inert:pointer-events-none"
      inert={isLoading}
    >
      <div className="min-w-0 flex-1">
        <SessionItemTrigger session={session} />
      </div>
      <Button
        background="default"
        size="headless"
        aria-label={translate["settings.devices.sections.sessions.end-this-session"]()}
        title={translate["settings.devices.sections.sessions.end-this-session"]()}
        className="size-9 shrink-0 rounded-lg text-neutral-400 hover:text-red"
        disabled={isLoading}
        onClick={terminate}
      >
        <Icon name="sprite:logout" className="size-4" />
      </Button>
    </div>
  )
}, "SessionItem")

const SessionsListActive = reatomComponent(({ ctx }) => {
  if (ctx.spy(sessions.fetchActive.errorAtom)) return <SessionsError />

  if (ctx.spy(sessions.fetchActive.statusesAtom).isFirstPending) {
    return (
      <div className="flex flex-col gap-2 w-full">
        {Array.from({ length: 2 }).map((_, idx) => <Skeleton key={idx} className="h-20 w-full rounded-xl" />)}
      </div>
    )
  }

  const data = ctx.spy(sessionsState.activeList)
  if (!data || isEmptyArray(data)) {
    return <EmptyState variant="inline" title={translate["settings.devices.sections.sessions.empty"]()} />
  }

  return (
    <div className="flex flex-col gap-2 w-full">
      {data.map((session) => <SessionItem key={session.id} session={session} type="active" />)}
    </div>
  )
}, "SessionsListActive")

const SessionsListCurrent = reatomComponent(({ ctx }) => {
  if (ctx.spy(sessions.fetchCurrent.errorAtom)) return <SessionsError />

  if (ctx.spy(sessions.fetchCurrent.statusesAtom).isFirstPending) {
    return <Skeleton className="h-20 w-full rounded-xl" />
  }

  const current = ctx.spy(sessionsState.current)
  if (!current) return null

  return <SessionItem session={current} type="current" />
}, "SessionsListCurrent")

const LoginHistory = reatomComponent(({ ctx }) => {
  if (ctx.spy(sessions.fetchHistory.errorAtom)) {
    return (
      <Typography color="gray" className="text-sm">
        {translate["settings.devices.sections.sessions.history.load-error"]()}
      </Typography>
    )
  }

  if (ctx.spy(sessions.fetchHistory.statusesAtom).isFirstPending) {
    return (
      <div className="flex flex-col gap-2 w-full">
        {Array.from({ length: 3 }).map((_, idx) => <Skeleton key={idx} className="h-14 w-full rounded-xl" />)}
      </div>
    )
  }

  const data = ctx.spy(sessionsState.history)
  if (!data || isEmptyArray(data)) {
    return <EmptyState variant="inline" title={translate["settings.devices.sections.sessions.history.empty"]()} />
  }

  return (
    <div className="flex flex-col gap-2 w-full">
      {data.map((event) => (
        <div
          key={event.id}
          className="flex items-start justify-between gap-3 rounded-xl border border-neutral-800
            bg-neutral-900/50 px-3 py-2"
        >
          <div className="flex min-w-0 flex-col gap-0.5">
            <Typography className="truncate text-sm font-medium leading-5">
              {event.browser}
            </Typography>
            <Typography color="gray" className="text-xs leading-4">
              {event.os} · {event.ip} · {
                event.client === "launcher"
                  ? translate["settings.devices.sections.sessions.history.client-launcher"]()
                  : translate["settings.devices.sections.sessions.history.client-web"]()
              }
            </Typography>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <Typography color="gray" className="text-xs leading-4">
              {dayjs(event.created_at).format("DD.MM.YYYY HH:mm")}
            </Typography>
            {event.new_device && (
              <SettingsBadge tone="warning">
                {translate["settings.devices.sections.sessions.new-device"]()}
              </SettingsBadge>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}, "LoginHistory")

const SectionLabel = ({ children }: { children: string }) => (
  <Typography className="text-sm font-medium leading-4 text-neutral-300">
    {children}
  </Typography>
)

export const SessionsList = () => {
  useUpdate(sessions.init, [])

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex flex-col gap-2 w-full">
        <SectionLabel>{translate["settings.devices.sections.sessions.current-session"]()}</SectionLabel>
        <SessionsListCurrent />
      </div>
      <div className="flex flex-col gap-2 w-full">
        <SectionLabel>{translate["settings.devices.sections.sessions.active-sessions"]()}</SectionLabel>
        <SessionsListActive />
      </div>
      <div className="flex flex-col gap-2 w-full">
        <SectionLabel>{translate["settings.devices.sections.sessions.history.title"]()}</SectionLabel>
        <LoginHistory />
      </div>
    </div>
  )
}
