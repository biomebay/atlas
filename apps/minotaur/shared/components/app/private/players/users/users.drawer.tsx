import { lazy, type ReactNode } from "react"
import { ClientOnly } from "vike-react/ClientOnly"
import { Menu } from "@ark-ui/react/menu"
import { Portal } from "@ark-ui/react/portal"
import { reatomComponent } from "@reatom/npm-react"
import { DrawerContent, DrawerPrimitives, DrawerRoot } from "@repo/ui"
import { cn } from "cnfast"
import { toast } from "sonner"
import { Avatar } from "@/shared/ui/avatar"
import { Button } from "@/shared/ui/button"
import { CardWithBorder } from "@/shared/ui/card-with-border"
import { ErrorBlock } from "@/shared/ui/error-block"
import { Icon, type IconName } from "@/shared/ui/icon"
import { menuVariant } from "@/shared/ui/menu"
import { Separator } from "@/shared/ui/separator"
import { Skeleton } from "@/shared/ui/skeleton"
import { Typography } from "@/shared/ui/typography"
import { appState } from "@/shared/models/app/index.model"
import { currentUserState } from "@/shared/models/current-user/index.model"
import { getFromDictionary } from "@/shared/models/app/utils"
import { dayjs } from "@/shared/lib/dayjs"
import { translate } from "@/shared/locales/helpers"
import {
  users,
  usersDrawer,
  usersRestrictState,
  usersRoles,
  type PrivatedUser,
  type UserSecurity,
} from "./models/users.model"
import { UserActionsWrapper } from "./users.restrict"

const ReactSkinview3d = lazy(() =>
  import("react-skinview3d").then((module) => ({ default: module.ReactSkinview3d })),
)

const toDayjs = (value: unknown) => {
  if (value === null || value === undefined) return null
  if (typeof value === "string" || typeof value === "number" || value instanceof Date) {
    return dayjs(value)
  }
  return dayjs(String(value))
}

const formatDate = (value: unknown) => {
  const date = toDayjs(value)
  return date?.isValid() ? date.format("DD.MM.YYYY") : "—"
}

const formatDateTime = (value: unknown) => {
  const date = toDayjs(value)
  return date?.isValid() ? date.format("DD.MM.YYYY HH:mm") : "—"
}

const formatRelative = (value: string | null | undefined) => {
  if (!value) return "—"
  const date = dayjs(value)
  if (!date.isValid()) return "—"
  if (dayjs().diff(date, "minute") < 1) return translate["panel.user-drawer.sessions-now"]()
  return date.fromNow()
}

const formatEventTime = (value: string | null | undefined) => {
  if (!value) return "—"
  const date = dayjs(value)
  if (!date.isValid()) return "—"
  const now = dayjs()
  if (date.isSame(now, "day")) return date.format("HH:mm")
  if (date.isSame(now.subtract(1, "day"), "day")) {
    return translate["panel.user-drawer.yesterday"]()
  }
  return date.format("DD.MM")
}

const shortUuid = (value: string) => (
  value.length <= 10 ? value : `${value.slice(0, 4)}…${value.slice(-4)}`
)

const clientLabel = (client: string) => {
  if (client === "web") return translate["settings.security.notifications.client-web"]()
  if (client === "launcher") return translate["settings.security.notifications.client-launcher"]()
  return client || "—"
}

const clientIcon = (client: string, platform = "", os = ""): IconName => {
  if (/ios|android|mobile/i.test(`${platform} ${os}`)) return "sprite:device-mobile"
  if (/launcher/i.test(client)) return "sprite:device-gamepad-2"
  return "sprite:device-desktop"
}

const sessionTitle = (session: UserSecurity["sessions"][number]) => {
  const browser = session.browser && session.browser !== "unknown" ? session.browser : clientLabel(session.client)
  const os = session.os && session.os !== "unknown" ? session.os : ""
  return [browser, os].filter(Boolean).join(" · ")
}

const securityEventTitle = (event: string): string => {
  switch (event) {
    case "login_success":
      return translate["panel.user-drawer.events.login-success"]()
    case "login_failed":
      return translate["panel.user-drawer.events.login-failed"]()
    case "lockout":
      return translate["panel.user-drawer.events.lockout"]()
    case "password_changed":
      return translate["panel.user-drawer.events.password-changed"]()
    case "password_reset":
      return translate["panel.user-drawer.events.password-reset"]()
    case "two_factor_enabled":
      return translate["panel.user-drawer.events.two-factor-enabled"]()
    case "two_factor_disabled":
      return translate["panel.user-drawer.events.two-factor-disabled"]()
    case "two_factor_login_failed":
      return translate["panel.user-drawer.events.two-factor-login-failed"]()
    case "recovery_phrase_created":
      return translate["panel.user-drawer.events.recovery-phrase-created"]()
    case "session_revoked":
      return translate["panel.user-drawer.events.session-revoked"]()
    case "sessions_revoked":
      return translate["panel.user-drawer.events.sessions-revoked"]()
    case "register":
      return translate["panel.user-drawer.events.register"]()
    case "login_challenge":
      return translate["panel.user-drawer.events.login-challenge"]()
    case "reauth_failed":
      return translate["panel.user-drawer.events.reauth-failed"]()
    case "recovery_failed":
      return translate["panel.user-drawer.events.recovery-failed"]()
    case "invite_accepted":
      return translate["panel.user-drawer.events.invite-accepted"]()
    case "referral_accepted":
      return translate["panel.user-drawer.events.referral-accepted"]()
    default:
      return event
  }
}

const securityEventIcon = (event: string): IconName => {
  if (event.includes("login") || event.includes("register") || event.includes("accepted")) return "sprite:arrow-right"
  if (event.includes("failed") || event.includes("lockout")) return "sprite:x"
  if (event.includes("two_factor")) return "sprite:shield-half"
  if (event.includes("password")) return "sprite:lock"
  if (event.includes("recovery")) return "sprite:refresh"
  if (event.includes("session")) return "sprite:device-desktop"
  return "sprite:shield-half"
}

const securityEventTone = (event: string) => {
  if (event.includes("failed") || event.includes("lockout")) return "text-red"
  if (event.includes("success") || event.includes("register") || event.includes("accepted")) return "text-green-400"
  if (event.includes("two_factor") || event.includes("recovery")) return "text-gold"
  return "text-neutral-400"
}

const RoleBadge = ({ label }: { label: string }) => (
  <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-green-950 px-2.5 text-xs font-semibold text-green-400">
    <span className="size-1.5 rounded-full bg-green-400" />
    {label}
  </span>
)

const StatusLine = ({ label }: { label: string }) => (
  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-50 sm:text-[15px]">
    <span className="size-1.5 rounded-full bg-green-400" />
    {label}
  </span>
)

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <Typography className="text-[11px] leading-4 text-neutral-500">{label}</Typography>
    {children}
  </div>
)

const FieldValue = ({ children }: { children: ReactNode }) => (
  <Typography className="truncate text-sm font-semibold leading-5 text-neutral-50">
    {children}
  </Typography>
)

const SectionCard = ({
  icon,
  title,
  count,
  action,
  children,
}: {
  icon: IconName
  title: string
  count?: number
  action?: ReactNode
  children: ReactNode
}) => (
  <CardWithBorder contentClassName="flex flex-col gap-2 p-4">
    <div className="flex min-h-6 items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <Icon name={icon} className="size-4 shrink-0 text-neutral-400" />
        <Typography className="truncate text-sm font-semibold leading-5 text-neutral-50">
          {title}
        </Typography>
        {count !== undefined && (
          <span className="inline-flex h-5.5 min-w-5.5 items-center justify-center rounded-lg bg-neutral-800 px-1.5 text-xs font-semibold text-neutral-50">
            {count}
          </span>
        )}
      </div>
      {action}
    </div>
    {children}
  </CardWithBorder>
)

const RestrictMenu = reatomComponent<{ nickname: string; children: ReactNode }>(({
  nickname, children,
}) => (
  <Menu.Root>
    <Menu.Trigger asChild>{children}</Menu.Trigger>
    <Portal>
      <Menu.Positioner>
        <Menu.Content className={menuVariant.content("min-w-48")}>
          <Menu.Arrow className={menuVariant.arrow()}>
            <Menu.ArrowTip className={menuVariant.arrowTip()} />
          </Menu.Arrow>
          <div className="flex flex-col gap-0.5 p-1">
            <UserActionsWrapper nickname={nickname} type="single" />
          </div>
        </Menu.Content>
      </Menu.Positioner>
    </Portal>
  </Menu.Root>
), "RestrictMenu")

const RoleMenu = reatomComponent<{
  nickname: string
  currentRoleId?: number | null
}>(({ ctx, nickname, currentRoleId }) => {
  const roles = ctx.spy(usersRoles.fetch.dataAtom)
  const pending = ctx.spy(usersRoles.submit.statusesAtom).isPending

  return (
    <Menu.Root positioning={{ placement: "bottom-end" }}>
      <Menu.Trigger asChild>
        <Button
          background="positive"
          size="headless"
          className="size-8 rounded-xl p-0 text-[13px] font-semibold sm:h-9 sm:w-auto sm:px-3"
        >
          <Icon name="sprite:user-shield" className="size-4" />
          <span className="hidden sm:inline">{translate["panel.user-drawer.change-role"]()}</span>
          <Icon name="sprite:chevron-down" className="hidden size-3.5 sm:block" />
        </Button>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content className={menuVariant.content("min-w-44")}>
            <div className="flex flex-col gap-0.5 p-1">
              <Typography className="px-2 pb-1 pt-1 text-[10px] uppercase tracking-wide text-neutral-500">
                {translate["panel.available-roles"]()}
              </Typography>
              {roles ? roles.map((role) => (
                <Menu.Item
                  key={role.id}
                  value={`role-${role.id}`}
                  disabled={pending || role.id === currentRoleId}
                  className={menuVariant.item()}
                  onClick={() => usersDrawer.changeRole(ctx, nickname, role.id)}
                >
                  <span className="flex w-full items-center justify-between gap-2">
                    {getFromDictionary(ctx, role.name)}
                    {role.id === currentRoleId && (
                      <Icon name="sprite:check" className="size-3.5 text-green-400" />
                    )}
                  </span>
                </Menu.Item>
              )) : [0, 1, 2].map((index) => (
                <Skeleton key={index} className="mx-1 my-0.5 h-7" />
              ))}
            </div>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  )
}, "RoleMenu")

const DrawerSkeleton = ({ isMobile }: { isMobile: boolean }) => (
  <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
    <div className="flex shrink-0 items-start justify-between gap-3">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="h-3.5 w-52" />
      </div>
      <div className="flex items-center gap-2">
        <Skeleton className="size-8 rounded-xl sm:h-9 sm:w-24" />
        <Skeleton className="size-8 rounded-xl sm:h-9 sm:w-32" />
        <Skeleton className="size-8 rounded-xl sm:size-9" />
      </div>
    </div>
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
      <div className="flex flex-col gap-4 sm:flex-row">
        <Skeleton className="h-48 flex-1" />
        {!isMobile && <Skeleton className="h-48 w-[272px] shrink-0" />}
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-[84px]" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.73fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-52" />
          <Skeleton className="h-40" />
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-80" />
          <Skeleton className="h-44" />
        </div>
      </div>
    </div>
  </div>
)

const drawerClassName = (isMobile: boolean) => cn(
  "gap-0 overflow-hidden bg-neutral-950 p-2 text-neutral-50",
  isMobile
    ? "h-[66.6667dvh] max-h-[66.6667dvh] w-full rounded-t-lg border border-b-0 border-neutral-800"
    : "h-full w-full rounded-l-lg border border-r-0 border-neutral-800 sm:w-3/5",
)

const drawerStyle = (isMobile: boolean) => (
  isMobile ? { height: "66.6667dvh", maxHeight: "66.6667dvh" } : undefined
)

const DrawerError = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <div className="flex min-h-0 flex-1 flex-col gap-4 p-2">
    <ErrorBlock title={message} />
    <Button
      background="default"
      className="h-9 w-fit px-3 text-sm font-semibold"
      onClick={onRetry}
    >
      {translate["panel.retry"]()}
    </Button>
  </div>
)

const ProfileCard = reatomComponent<{
  data: PrivatedUser
  security?: UserSecurity | null
}>(({ ctx, data, security }) => {
  const roleLabel = data.role ? getFromDictionary(ctx, data.role.name) : ""

  return (
    <CardWithBorder contentClassName="flex gap-3.5 p-4">
      <div className="flex size-14 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-neutral-950">
        <Avatar url={data.avatar} nickname={data.nickname} className="size-14 rounded-xl" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <Typography className="text-sm font-semibold leading-5 text-neutral-50">
            {translate["panel.user-drawer.profile"]()}
          </Typography>
          <span className="inline-flex h-5.5 items-center gap-1 rounded-full bg-green-950 px-2 text-[11px] font-semibold text-green-400">
            <span className="size-1.5 rounded-full bg-green-400" />
            {data.player
              ? translate["panel.user-drawer.active"]()
              : translate["panel.user-drawer.no-player"]()}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2">
          <div className="flex flex-col gap-2">
            <Field label={translate["panel.user-drawer.id"]()}>
              <FieldValue>{security?.account.id ?? data.player?.id ?? "—"}</FieldValue>
            </Field>
            <Field label={translate["panel.user-drawer.uuid"]()}>
              <div className="flex min-w-0 items-center gap-1.5">
                <Typography className="truncate font-mono text-xs font-medium leading-[18px] text-neutral-300">
                  {security?.account.uuid ? shortUuid(security.account.uuid) : "—"}
                </Typography>
                {security?.account.uuid && (
                  <button
                    type="button"
                    aria-label={translate["shared.copy.aria"]()}
                    title={translate["shared.copy.aria"]()}
                    className="flex size-4.5 shrink-0 items-center justify-center rounded text-neutral-500 transition-colors hover:text-neutral-100"
                    onClick={() => {
                      void navigator.clipboard.writeText(security.account.uuid)
                      toast.success(translate["shared.copy.success"]())
                    }}
                  >
                    <Icon name="sprite:copy" className="size-3" />
                  </button>
                )}
              </div>
            </Field>
            <Field label={translate["panel.nickname"]()}>
              <FieldValue>@{data.nickname}</FieldValue>
            </Field>
          </div>
          <div className="flex flex-col gap-2">
            <Field label={translate["panel.registration"]()}>
              <FieldValue>{formatDateTime(data.created_at)}</FieldValue>
            </Field>
            <Field label={translate["panel.user-drawer.last-login"]()}>
              <FieldValue>{formatDateTime(security?.loginHistory?.[0]?.created_at)}</FieldValue>
            </Field>
            <Field label={translate["panel.role"]()}>
              <FieldValue>{roleLabel || "—"}</FieldValue>
            </Field>
          </div>
        </div>
      </div>
    </CardWithBorder>
  )
}, "ProfileCard")

const SkinCard = reatomComponent<{ data: PrivatedUser }>(({ data }) => {
  const skinUrl = data.skin?.[0]?.skin_url

  return (
    <CardWithBorder className="min-h-[196px] w-full shrink-0 sm:w-[272px]" contentClassName="flex flex-col items-center justify-between">
      <div className="flex w-full items-center justify-between gap-2 px-3 pt-2.5">
        <Typography className="text-xs font-semibold leading-4 text-neutral-50">
          {translate["panel.user-drawer.skin-3d"]()}
        </Typography>
      </div>
      <div className="flex h-[132px] w-[104px] items-center justify-center overflow-hidden rounded-lg bg-neutral-950">
        {skinUrl ? (
          <ClientOnly fallback={<Skeleton className="size-full" />}>
            <ReactSkinview3d
              skinUrl={skinUrl}
              height="132"
              width="104"
              options={{ zoom: 0.8 }}
            />
          </ClientOnly>
        ) : (
          <Typography color="gray" className="px-2 text-center text-[11px] leading-4">
            {translate["panel.no-skin"]()}
          </Typography>
        )}
      </div>
      <Typography className="w-full pb-2 text-center text-[11px] leading-4 text-neutral-500">
        {skinUrl ? translate["panel.user-drawer.rotate-hint"]() : " "}
      </Typography>
    </CardWithBorder>
  )
}, "SkinCard")

const SummaryCard = ({
  icon,
  title,
  value,
  subtitle,
}: {
  icon: IconName
  title: ReactNode
  value: ReactNode
  subtitle?: string
}) => (
  <CardWithBorder contentClassName="flex items-center gap-2.5 p-2.5 sm:p-3">
    <span className="hidden size-8 shrink-0 items-center justify-center rounded-lg bg-neutral-800 text-neutral-400 sm:flex">
      <Icon name={icon} className="size-4" />
    </span>
    <div className="flex min-w-0 flex-col gap-0.5">
      <Typography className="truncate text-[11px] leading-4 text-neutral-500">{title}</Typography>
      <div className="truncate text-xs font-semibold leading-4 text-neutral-50 sm:text-[15px] sm:leading-5">
        {value}
      </div>
      {subtitle && (
        <Typography className="truncate text-[11px] leading-4 text-neutral-500">{subtitle}</Typography>
      )}
    </div>
  </CardWithBorder>
)

const SummaryCards = ({ security }: { security: UserSecurity }) => (
  <div className="grid grid-cols-3 gap-2.5">
    <SummaryCard
      icon="sprite:shield-half"
      title={(
        <>
          <span className="sm:hidden">{translate["panel.user-drawer.two-factor-short"]()}</span>
          <span className="hidden sm:inline">{translate["panel.user-drawer.two-factor"]()}</span>
        </>
      )}
      value={security.twoFactor.enabled
        ? <StatusLine label={translate["panel.security-enabled"]()} />
        : <span className="text-neutral-500">{translate["panel.security-disabled"]()}</span>}
      subtitle={security.twoFactor.enabled
        ? translate["panel.user-drawer.backup-codes"]({ count: security.twoFactor.backupCodesRemaining })
        : undefined}
    />
    <SummaryCard
      icon="sprite:refresh"
      title={(
        <>
          <span className="sm:hidden">{translate["panel.user-drawer.recovery-short"]()}</span>
          <span className="hidden sm:inline">{translate["panel.security-recovery"]()}</span>
        </>
      )}
      value={security.account.recovery_active
        ? <StatusLine label={translate["panel.security-active"]()} />
        : <span className="text-neutral-500">{translate["panel.security-disabled"]()}</span>}
    />
    <SummaryCard
      icon="sprite:lock"
      title={(
        <>
          <span className="sm:hidden">{translate["panel.user-drawer.password-short"]()}</span>
          <span className="hidden sm:inline">{translate["panel.security-password-updated"]()}</span>
        </>
      )}
      value={formatDate(security.account.password_updated_at)}
    />
  </div>
)

const SessionsCard = reatomComponent<{ sessions: UserSecurity["sessions"] }>(({ sessions }) => (
  <SectionCard icon="sprite:device-desktop" title={translate["panel.security-sessions"]()} count={sessions.length}>
    {sessions.length === 0 ? (
      <Typography className="text-sm text-neutral-400">
        {translate["panel.security-no-sessions"]()}
      </Typography>
    ) : sessions.slice(0, 5).map((session, index) => (
      <div key={session.id} className="flex flex-col gap-2">
        {index > 0 && <Separator />}
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-neutral-800 text-neutral-400">
            <Icon name={clientIcon(session.client, session.platform, session.os)} className="size-4" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Typography className="truncate text-sm font-semibold leading-5 text-neutral-50">
              {sessionTitle(session)}
            </Typography>
            <Typography className="truncate text-xs leading-4 text-neutral-500">
              {session.ip || "—"} · {formatRelative(session.last_seen)}
            </Typography>
          </div>
        </div>
      </div>
    ))}
  </SectionCard>
), "SessionsCard")

const DevicesCard = reatomComponent<{ devices: UserSecurity["trustedDevices"] }>(({ devices }) => {
  const active = devices.filter((device) => device.active)

  return (
    <SectionCard
      icon="sprite:shield"
      title={translate["panel.security-devices"]()}
      count={active.length}
      action={(
        <Typography className="hidden text-xs leading-4 text-neutral-500 sm:block">
          {translate["panel.user-drawer.without-2fa"]()}
        </Typography>
      )}
    >
      {active.length === 0 ? (
        <Typography className="text-sm text-neutral-400">
          {translate["panel.security-no-devices"]()}
        </Typography>
      ) : active.slice(0, 5).map((device, index) => (
        <div key={device.id} className="flex flex-col gap-2">
          {index > 0 && <Separator />}
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-neutral-800 text-neutral-400">
              <Icon name={clientIcon(device.client)} className="size-4" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <Typography className="truncate text-sm font-semibold leading-5 text-neutral-50">
                {clientLabel(device.client)}
              </Typography>
              <Typography className="truncate text-xs leading-4 text-neutral-500">
                {device.ip ?? "—"} · {translate["panel.security-expires"]()} {formatDate(device.expires_at)}
              </Typography>
            </div>
          </div>
        </div>
      ))}
    </SectionCard>
  )
}, "DevicesCard")

const SkinsReviewCard = reatomComponent<{
  nickname: string
  skins: NonNullable<PrivatedUser["skin"]>
}>(({ ctx, nickname, skins }) => {
  const rejectPending = ctx.spy(users.rejectSkin.statusesAtom).isPending
  const rejectAllPending = ctx.spy(users.rejectAllSkins.statusesAtom).isPending

  return (
    <SectionCard
      icon="sprite:shirt"
      title={translate["panel.user-drawer.skins-review"]()}
      count={skins.length}
      action={(
        <Button
          background="default"
          size="small"
          className="h-7 px-2.5 text-xs font-semibold"
          disabled={rejectAllPending}
          onClick={() => users.rejectAllSkins(ctx, nickname)}
        >
          {translate["panel.reject-all"]()}
        </Button>
      )}
    >
      {skins.map((skin, index) => (
        <div key={skin.skin_identifier} className="flex flex-col gap-2">
          {index > 0 && <Separator />}
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-neutral-800 text-neutral-400">
              <Icon name="sprite:shirt" className="size-3.5" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <Typography className="truncate text-sm font-semibold leading-5 text-neutral-50">
                {skin.skin_identifier}
              </Typography>
              <Typography className="truncate text-xs leading-4 text-neutral-500">
                {dayjs(skin.timestamp * 1000).format("DD.MM.YYYY HH:mm")}
              </Typography>
            </div>
            <Button
              background="default"
              size="small"
              className="h-7 shrink-0 px-2.5 text-xs font-semibold"
              disabled={rejectPending}
              onClick={() => users.rejectSkin(ctx, { nickname, skinName: skin.skin_identifier })}
            >
              {translate["panel.reject"]()}
            </Button>
          </div>
        </div>
      ))}
    </SectionCard>
  )
}, "SkinsReviewCard")

const SecurityLogCard = reatomComponent<{ events: UserSecurity["events"] }>(({ ctx, events }) => {
  const expanded = ctx.spy(usersDrawer.eventsExpanded)
  const visible = expanded ? events : events.slice(0, 6)

  return (
    <SectionCard
      icon="sprite:history"
      title={translate["panel.user-drawer.security-log"]()}
      action={events.length > 6 ? (
        <button
          type="button"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-green-400 transition-colors hover:text-green-300"
          onClick={() => usersDrawer.toggleEvents(ctx)}
        >
          {expanded ? translate["panel.collapse"]() : translate["panel.all"]()}
          <Icon
            name={expanded ? "sprite:arrow-down" : "sprite:arrow-right"}
            className="size-3.5"
          />
        </button>
      ) : undefined}
    >
      {visible.length === 0 ? (
        <Typography className="text-sm text-neutral-400">
          {translate["panel.user-drawer.no-events"]()}
        </Typography>
      ) : visible.map((event) => (
        <div key={event.id} className="flex min-w-0 items-center gap-2">
          <span className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-lg bg-neutral-800",
            securityEventTone(event.event),
          )}>
            <Icon name={securityEventIcon(event.event)} className="size-3.5" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0">
            <Typography className="truncate text-[13px] font-semibold leading-[18px] text-neutral-50">
              {securityEventTitle(event.event)}
            </Typography>
            <Typography className="truncate text-[11px] leading-3.5 text-neutral-500">
              {event.ip ?? "—"}
            </Typography>
          </div>
          <Typography className="shrink-0 text-[11px] leading-3.5 text-neutral-500">
            {formatEventTime(event.created_at)}
          </Typography>
        </div>
      ))}
    </SectionCard>
  )
}, "SecurityLogCard")

const RestrictionsCard = reatomComponent<{ nickname: string }>(({ nickname }) => (
  <SectionCard icon="sprite:ban" title={translate["panel.user-drawer.restrictions"]()}>
    <div className="flex items-start gap-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-neutral-800 text-green-400">
        <Icon name="sprite:shield" className="size-4" />
      </span>
      <Typography className="text-sm leading-5 text-neutral-400">
        {translate["panel.user-drawer.restrictions-hint"]()}
      </Typography>
    </div>
    <RestrictMenu nickname={nickname}>
      <Button
        variant="danger"
        background="default"
        className="h-8 w-fit px-3 text-xs font-semibold"
      >
        <Icon name="sprite:plus" className="size-3.5" />
        {translate["panel.user-drawer.issue-restriction"]()}
      </Button>
    </RestrictMenu>
  </SectionCard>
), "RestrictionsCard")

const LoadedDrawer = reatomComponent<{
  nickname: string
  data: PrivatedUser
  security: UserSecurity
  isMobile: boolean
}>(({ ctx, nickname, data, security, isMobile }) => {
  const canModerateSkins = ctx.spy(currentUserState.perms).includes("skins.moderate")
  const roleLabel = data.role ? getFromDictionary(ctx, data.role.name) : ""
  const meta = translate["panel.user-drawer.meta"]({
    id: security.account.id,
    nickname: data.nickname,
    date: formatDate(data.created_at),
  })
  const skins = data.skin ?? []

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
      <header className="flex shrink-0 items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex min-w-0 items-center gap-2">
            <DrawerPrimitives.Title className="truncate text-[22px] font-semibold leading-7 text-neutral-50 sm:text-2xl">
              {data.nickname}
            </DrawerPrimitives.Title>
            {roleLabel && <RoleBadge label={roleLabel} />}
          </div>
          <DrawerPrimitives.Description className="truncate text-xs leading-4 text-neutral-500">
            {meta}
          </DrawerPrimitives.Description>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <RestrictMenu nickname={nickname}>
            <Button
              background="default"
              size="headless"
              aria-label={translate["panel.user-drawer.restrict"]()}
              title={translate["panel.user-drawer.restrict"]()}
              className="size-8 rounded-xl p-0 text-[13px] font-semibold sm:h-9 sm:w-auto sm:px-3"
            >
              <Icon name="sprite:ban" className="size-4" />
              <span className="hidden sm:inline">{translate["panel.user-drawer.restrict"]()}</span>
            </Button>
          </RestrictMenu>
          <RoleMenu nickname={nickname} currentRoleId={data.role?.id} />
          <Button
            background="default"
            size="headless"
            aria-label={translate["panel.close"]()}
            title={translate["panel.close"]()}
            className="size-8 rounded-xl sm:size-9"
            onClick={() => usersDrawer.close(ctx)}
          >
            <Icon name="sprite:x" className="size-4" />
          </Button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain pb-1 pr-0.5">
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="min-w-0 flex-1">
            <ProfileCard data={data} security={security} />
          </div>
          {!isMobile && <SkinCard data={data} />}
        </div>
        {isMobile && <SkinCard data={data} />}
        <SummaryCards security={security} />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.73fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            <SessionsCard sessions={security.sessions} />
            <DevicesCard devices={security.trustedDevices} />
            {canModerateSkins && skins.length > 0 && (
              <SkinsReviewCard nickname={nickname} skins={skins} />
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <SecurityLogCard events={security.events} />
            <RestrictionsCard nickname={nickname} />
          </div>
        </div>
      </div>
    </div>
  )
}, "LoadedDrawer")

const UsersDrawerContent = reatomComponent<{ nickname: string }>(({ ctx, nickname }) => {
  const isMobile = ctx.spy(appState.current.isMobile)
  const data = ctx.spy(users.fetchSingle.dataAtom)
  const security = ctx.spy(users.fetchSecurity.dataAtom)
  const userPending = ctx.spy(users.fetchSingle.statusesAtom).isPending
  const securityPending = ctx.spy(users.fetchSecurity.statusesAtom).isPending
  const userError = ctx.spy(users.fetchSingle.errorAtom)
  const securityError = ctx.spy(users.fetchSecurity.errorAtom)
  const error = userError ?? (data ? securityError : null)

  if (error && (!data || !security)) {
    return (
      <DrawerContent
        side={isMobile ? "bottom" : "right"}
        grabber={false}
        className={drawerClassName(isMobile)}
        style={drawerStyle(isMobile)}
      >
        {isMobile && (
          <div className="flex h-4 shrink-0 items-center justify-center">
            <span className="h-1 w-9 rounded-sm bg-neutral-600" />
          </div>
        )}
        <DrawerPrimitives.Title className="sr-only">{nickname}</DrawerPrimitives.Title>
        <DrawerError
          message={error.message}
          onRetry={() => usersDrawer.open(ctx, nickname)}
        />
      </DrawerContent>
    )
  }

  if (!data || !security || ((userPending || securityPending) && !data)) {
    return (
      <DrawerContent
        side={isMobile ? "bottom" : "right"}
        grabber={false}
        className={drawerClassName(isMobile)}
        style={drawerStyle(isMobile)}
      >
        {isMobile && (
          <div className="flex h-4 shrink-0 items-center justify-center">
            <span className="h-1 w-9 rounded-sm bg-neutral-600" />
          </div>
        )}
        <DrawerPrimitives.Title className="sr-only">
          {translate["panel.loading"]()}
        </DrawerPrimitives.Title>
        <DrawerSkeleton isMobile={isMobile} />
      </DrawerContent>
    )
  }

  return (
    <DrawerContent
      side={isMobile ? "bottom" : "right"}
      grabber={false}
      className={drawerClassName(isMobile)}
      style={drawerStyle(isMobile)}
    >
      {isMobile && (
        <div className="flex h-4 shrink-0 items-center justify-center">
          <span className="h-1 w-9 rounded-sm bg-neutral-600" />
        </div>
      )}
      <LoadedDrawer
        nickname={nickname}
        data={data}
        security={security}
        isMobile={isMobile}
      />
    </DrawerContent>
  )
}, "UsersDrawerContent")

export const UsersDrawer = reatomComponent(({ ctx }) => {
  const nickname = ctx.spy(usersDrawer.nickname)

  return (
    <DrawerRoot
      open={nickname !== null}
      onOpenChange={(open) => {
        if (!open) usersDrawer.close(ctx)
      }}
    >
      {nickname && <UsersDrawerContent nickname={nickname} />}
    </DrawerRoot>
  )
}, "UsersDrawer")
