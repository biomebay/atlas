import { Avatar } from "@/shared/ui/avatar"
import { pageState } from "@/shared/models/page-context.model"
import { reatomComponent, useAtom } from "@reatom/npm-react"
import { Typography } from "@/shared/ui/typography"
import { dayjs } from "@/shared/lib/dayjs"
import { createPageModel } from "@/shared/lib/events"
import { Button } from "@/shared/ui/button"
import { currentUserState } from "@/shared/models/current-user/index.model"
import { PageLoader } from "@/shared/ui/page-loader"
import { BackButton } from "@/shared/ui/back-button"
import { ClientOnly } from "vike-react/ClientOnly"
import { lazy } from "react"
import { translate } from "@/shared/locales/helpers"
import { users, type PrivatedUser } from "@/shared/components/app/private/players/users/models/users.model"

const ReactSkinview3d = lazy(() => import("react-skinview3d").then((m) => ({ default: m.ReactSkinview3d })));

const formatDate = (value: string | null | undefined) => value
  ? dayjs(value).format("DD.MM.YYYY HH:mm")
  : "-";

const UserInfo = reatomComponent(({ ctx }) => {
  if (ctx.spy(users.fetchSingle.statusesAtom).isPending) return <PageLoader />

  const data = ctx.spy(users.fetchSingle.dataAtom);
  if (!data) return null;

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex sm:flex-row flex-col w-full gap-4 items-start">
      <div className="flex flex-col items-start w-full sm:w-[100%-300px] h-full">
        <Avatar url={data.avatar} nickname={data.nickname} className="h-20 w-20 mb-4" />
        <Typography>
          ID: {data.player?.id ?? "Unregistered"}
        </Typography>
        <Typography>
          {translate["panel.nickname-2"]()}{data.nickname} ({data.lower_case_nickname})
        </Typography>
        {translate["panel.registration-2"]()}{data.created_at ? dayjs(data.created_at.toString()).format("DD.MM.YYYY hh:mm") : "none"}
        <Typography>
          UUID: {data.uuid}
        </Typography>
        <Typography>
          {translate["panel.role-2"]()}{data.role ? `${data.role.name} ${data.role.id}` : `none`}
        </Typography>
      </div>
      <div className="flex w-full bg-neutral-900 h-[390px] rounded-lg p-2 sm:w-[300px]">
        {data.skin?.[0].skin_url ? (
          <ClientOnly>
            <ReactSkinview3d
              skinUrl={data.skin[0].skin_url}
              height="390"
              width="300"
              options={{ zoom: 0.8 }}
            />
          </ClientOnly>
        ) : (
          <span className="m-auto text-neutral-400">{translate["panel.no-skin"]()}</span>
        )}
      </div>
      </div>
      {ctx.spy(currentUserState.perms).includes("skins.moderate") && data.skin && data.skin.length > 0 && (
        <SkinsModeration nickname={data.nickname} skins={data.skin} />
      )}
    </div>
  )
}, "UserInfo")

const SkinsModeration = reatomComponent<{ nickname: string, skins: NonNullable<PrivatedUser["skin"]> }>(({
  ctx, nickname, skins
}) => (
  <div className="flex flex-col gap-2 w-full max-w-2xl">
    <Typography className="font-semibold">{translate["panel.skins"]()}</Typography>
    {skins.map((skin) => (
      <div
        key={skin.skin_identifier}
        className="flex items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-900/40 px-3 py-2"
      >
        <div className="flex flex-col min-w-0">
          <Typography className="text-sm truncate">{skin.skin_identifier}</Typography>
          <Typography className="text-xs text-neutral-500">
            {dayjs(skin.timestamp * 1000).format("DD.MM.YYYY HH:mm")}
          </Typography>
        </div>
        <Button
          background="default"
          className="h-8 px-3 text-xs"
          disabled={ctx.spy(users.rejectSkin.statusesAtom).isPending}
          onClick={() => users.rejectSkin(ctx, { nickname, skinName: skin.skin_identifier })}
        >
          {translate["panel.reject"]()}</Button>
      </div>
    ))}
    <Button
      background="default"
      className="h-9 px-3 text-sm w-fit"
      disabled={ctx.spy(users.rejectAllSkins.statusesAtom).isPending}
      onClick={() => users.rejectAllSkins(ctx, nickname)}
    >
      {translate["panel.reject-all"]()}</Button>
  </div>
), "SkinsModeration")

const SecurityCard = ({ title, children }: { title: string, children: React.ReactNode }) => (
  <section className="flex flex-col gap-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-4">
    <Typography className="font-semibold text-sm">{title}</Typography>
    {children}
  </section>
)

const AccountSecurity = reatomComponent(({ ctx }) => {
  const pending = ctx.spy(users.fetchSecurity.statusesAtom).isPending
  const security = ctx.spy(users.fetchSecurity.dataAtom)

  if (pending && !security) return <PageLoader />
  if (!security) return null

  return (
    <div className="flex flex-col gap-4 w-full max-w-4xl">
      <Typography className="text-lg font-semibold">{translate["panel.security-title"]()}</Typography>

      <div className="grid gap-3 sm:grid-cols-3">
        <SecurityCard title="2FA">
          <Typography className="text-sm">
            {security.twoFactor.enabled
              ? `${translate["panel.security-enabled"]()} · ${translate["panel.security-backup-codes"]()}: ${security.twoFactor.backupCodesRemaining}`
              : translate["panel.security-disabled"]()}
          </Typography>
        </SecurityCard>
        <SecurityCard title={translate["panel.security-recovery"]()}>
          <Typography className="text-sm">
            {security.account.recovery_active ? translate["panel.security-active"]() : translate["panel.security-disabled"]()}
          </Typography>
        </SecurityCard>
        <SecurityCard title={translate["panel.security-password-updated"]()}>
          <Typography className="text-sm">{formatDate(security.account.password_updated_at)}</Typography>
        </SecurityCard>
      </div>

      <SecurityCard title={`${translate["panel.security-sessions"]()} (${security.sessions.length})`}>
        {security.sessions.length === 0 ? (
          <Typography className="text-sm text-neutral-400">{translate["panel.security-no-sessions"]()}</Typography>
        ) : security.sessions.map((session) => (
          <div key={session.id} className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-300 border-b border-neutral-800 last:border-0 py-2">
            <span>{session.client} · {session.ip}</span>
            <span>{session.browser} / {session.os} / {session.platform}</span>
            <span>{translate["panel.security-last-seen"]()}: {formatDate(session.last_seen)}</span>
          </div>
        ))}
      </SecurityCard>

      <SecurityCard title={`${translate["panel.security-devices"]()} (${security.trustedDevices.length})`}>
        {security.trustedDevices.length === 0 ? (
          <Typography className="text-sm text-neutral-400">{translate["panel.security-no-devices"]()}</Typography>
        ) : security.trustedDevices.map((device) => (
          <div key={device.id} className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-300 border-b border-neutral-800 last:border-0 py-2">
            <span>{device.client} · {device.ip ?? "-"} · {device.active ? translate["panel.security-active"]() : translate["panel.security-disabled"]()}</span>
            <span className="truncate max-w-xl">{device.user_agent ?? "-"}</span>
            <span>{translate["panel.security-expires"]()}: {formatDate(device.expires_at)}</span>
          </div>
        ))}
      </SecurityCard>

      <SecurityCard title={`${translate["panel.security-events"]()} (${security.events.length})`}>
        {security.events.length === 0 ? (
          <Typography className="text-sm text-neutral-400">{translate["panel.security-no-events"]()}</Typography>
        ) : security.events.slice(0, 30).map((event) => (
          <div key={event.id} className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-300 border-b border-neutral-800 last:border-0 py-2">
            <span className="font-medium">{event.event}</span>
            <span>{event.result}</span>
            <span>{event.ip ?? "-"}</span>
            <span>{formatDate(event.created_at)}</span>
          </div>
        ))}
      </SecurityCard>
    </div>
  )
}, "AccountSecurity")

const page = createPageModel({
  name: "users",
  hooks: {
    onSpy: (ctx, _dataAtom, routeParams) => {
      const nickname = routeParams?.nickname ?? ""
      users.fetchSingle(ctx, nickname)
      users.fetchSecurity(ctx, nickname)
    },
  },
  spyedAtom: pageState.routeParams
})

export default function Page() {
  useAtom(page.dataAtom)

  return (
    <div className="flex flex-col w-full gap-4 justify-center h-full">
      <BackButton />
      <UserInfo />
      <AccountSecurity />
    </div>
  )
}
