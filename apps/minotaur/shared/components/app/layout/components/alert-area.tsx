import { reatomComponent, useUpdate } from "@reatom/npm-react"
import { useRef, type UIEvent } from "react"
import { settings } from "@/shared/components/app/settings/models/settings.model"
import {
  securityNotifications,
  type SecurityNotification,
} from "@/shared/components/app/settings/models/settings-notifications.model"
import {
  securityNotificationDetail,
  securityNotificationIcon,
  securityNotificationTitle,
} from "@/shared/components/app/settings/models/notification-format"
import { currentUserState } from "@/shared/models/current-user/index.model"
import { dayjs } from "@/shared/lib/dayjs"
import { translate } from "@/shared/locales/helpers"
import { Button } from "@/shared/ui/button"
import { CardWithBorder } from "@/shared/ui/card-with-border"
import { Icon } from "@/shared/ui/icon"
import { Typography } from "@/shared/ui/typography"
import {
  alertArea,
  alertAreaIndexAtom,
  unreadSecurityNotificationsAtom,
} from "../models/alert-area.model"

const AlertItem = reatomComponent<{
  notification: SecurityNotification
}>(({ ctx, notification }) => {
  const markOnePending = ctx.spy(securityNotifications.markRead.statusesAtom).isPending

  return (
    <CardWithBorder
      className="group w-full"
      contentClassName="bg-neutral-900 transition-colors duration-150 group-hover:bg-neutral-800"
    >
      <div className="flex h-16 w-full items-center overflow-hidden">
        <span className="h-full w-1 shrink-0 bg-gold" />
        <div className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-neutral-800 text-gold transition-colors group-hover:bg-neutral-700">
            <Icon
              name={securityNotificationIcon(notification.type)}
              className="size-4"
            />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="size-1.5 shrink-0 rounded-full bg-gold" />
              <Typography className="truncate text-sm font-semibold leading-5">
                {securityNotificationTitle(notification.type)}
              </Typography>
            </div>
            <Typography color="gray" className="truncate text-xs leading-4">
              {securityNotificationDetail(notification)}
              {" · "}
              {dayjs(notification.createdAt).fromNow()}
            </Typography>
          </div>
          <div className="flex shrink-0 items-center gap-1 self-stretch">
            <button
              type="button"
              aria-label={translate["settings.security.notifications.open-event"]()}
              title={translate["settings.security.notifications.open-event"]()}
              className="flex size-7 items-center justify-center rounded-lg bg-neutral-800 text-neutral-50 transition-colors hover:bg-neutral-700 focus-visible:opacity-100 sm:bg-transparent sm:opacity-0 sm:group-hover:bg-neutral-700 sm:group-hover:opacity-100"
              disabled={markOnePending}
              onClick={() => {
                alertArea.markRead(ctx, notification.id)
                settings.openAt(ctx, "main", "security")
              }}
            >
              <Icon name="sprite:external-link" className="size-4" />
            </button>
            <button
              type="button"
              aria-label={translate["settings.security.notifications.mark-read"]()}
              title={translate["settings.security.notifications.mark-read"]()}
              className="flex size-7 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-700 hover:text-neutral-50 focus-visible:bg-neutral-700 focus-visible:text-neutral-50 disabled:opacity-50"
              disabled={markOnePending}
              onClick={() => alertArea.markRead(ctx, notification.id)}
            >
              <Icon name="sprite:x" className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </CardWithBorder>
  )
}, "AlertItem")

export const AlertArea = reatomComponent(({ ctx }) => {
  const user = ctx.spy(currentUserState)
  const unread = ctx.spy(unreadSecurityNotificationsAtom)
  const index = ctx.spy(alertAreaIndexAtom)
  const markAllPending = ctx.spy(securityNotifications.markAllRead.statusesAtom).isPending
  const railRef = useRef<HTMLDivElement | null>(null)

  useUpdate((updateCtx) => {
    if (updateCtx.get(currentUserState)) securityNotifications.fetch(updateCtx)
  }, [Boolean(user)])

  if (!user || unread.length === 0) return null

  const current = unread[index]
  if (!current) return null

  const scrollTo = (direction: -1 | 1) => {
    const rail = railRef.current
    if (!rail) return
    rail.scrollBy({ left: direction * rail.clientWidth, behavior: "smooth" })
  }

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const rail = event.currentTarget
    if (!rail.clientWidth) return
    alertArea.setIndex(ctx, Math.round(rail.scrollLeft / rail.clientWidth))
  }

  return (
    <section
      aria-label={translate["settings.security.notifications.title"]()}
      className="mb-8 flex w-full flex-col gap-3"
    >
      <div className="flex h-8 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon name="sprite:shield-half" className="size-[18px] text-neutral-400" />
          <span className="inline-flex h-6 items-center rounded-lg bg-neutral-800 px-2 text-xs font-semibold text-neutral-50">
            {unread.length === 1
              ? translate["settings.security.notifications.new-count-one"]()
              : translate["settings.security.notifications.new-count"]({ count: unread.length })}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            background="default"
            size="headless"
            className="size-8 rounded-xl"
            aria-label={translate["settings.security.notifications.mark-all-read"]()}
            title={translate["settings.security.notifications.mark-all-read"]()}
            disabled={markAllPending}
            onClick={() => alertArea.markAllRead(ctx)}
          >
            <Icon
              name={markAllPending ? "sprite:loader-2" : "sprite:check"}
              className={markAllPending ? "size-4 animate-spin" : "size-4"}
            />
          </Button>
          <div className="hidden items-center gap-1.5 sm:flex">
            <Button
              background="default"
              size="headless"
              className="size-8 rounded-xl"
              aria-label={translate["settings.security.notifications.previous"]()}
              title={translate["settings.security.notifications.previous"]()}
              disabled={index <= 0}
              onClick={() => scrollTo(-1)}
            >
              <Icon name="sprite:arrow-left" className="size-4" />
            </Button>
            <Button
              background="default"
              size="headless"
              className="size-8 rounded-xl"
              aria-label={translate["settings.security.notifications.next"]()}
              title={translate["settings.security.notifications.next"]()}
              disabled={index >= unread.length - 1}
              onClick={() => scrollTo(1)}
            >
              <Icon name="sprite:arrow-right" className="size-4" />
            </Button>
          </div>
        </div>
      </div>
      <div
        ref={railRef}
        onScroll={handleScroll}
        className="flex w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {unread.map((notification) => (
          <div
            key={notification.id}
            className="min-w-full w-full shrink-0 snap-start"
          >
            <AlertItem notification={notification} />
          </div>
        ))}
      </div>
      <div className="h-1 w-full overflow-hidden rounded-sm bg-neutral-800/70">
        <div
          className="h-full rounded-sm bg-neutral-700 transition-[width,transform] duration-200"
          style={{
            width: `${100 / unread.length}%`,
            transform: `translateX(${index * 100}%)`,
          }}
        />
      </div>
    </section>
  )
}, "AlertArea")
