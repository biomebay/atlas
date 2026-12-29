import { action, atom, withAssign } from "@reatom/framework"
import {
  notificationsState,
  securityNotifications,
} from "@/shared/components/app/settings/models/settings-notifications.model"

export const alertAreaState = atom(null, "alertAreaState").pipe(
  withAssign((_, name) => ({
    index: atom(0, `${name}.index`),
  })),
)

export const unreadSecurityNotificationsAtom = atom((ctx) => {
  const data = ctx.spy(notificationsState.data)
  return data?.notifications.filter((notification) => !notification.read) ?? []
}, "alertArea.unread")

export const alertAreaIndexAtom = atom((ctx) => {
  const notifications = ctx.spy(unreadSecurityNotificationsAtom)
  const index = ctx.spy(alertAreaState.index)
  if (notifications.length === 0) return 0
  return Math.min(index, notifications.length - 1)
}, "alertArea.index")

export const alertArea = atom(null, "alertArea").pipe(
  withAssign((_, name) => ({
    prev: action((ctx) => {
      const count = ctx.get(unreadSecurityNotificationsAtom).length
      if (count <= 1) return

      const current = Math.min(ctx.get(alertAreaState.index), count - 1)
      alertAreaState.index(ctx, Math.max(0, current - 1))
    }, `${name}.prev`),
    next: action((ctx) => {
      const count = ctx.get(unreadSecurityNotificationsAtom).length
      if (count <= 1) return

      const current = Math.min(ctx.get(alertAreaState.index), count - 1)
      alertAreaState.index(ctx, Math.min(count - 1, current + 1))
    }, `${name}.next`),
    setIndex: action((ctx, index: number) => {
      const count = ctx.get(unreadSecurityNotificationsAtom).length
      if (count === 0) return
      alertAreaState.index(ctx, Math.max(0, Math.min(count - 1, index)))
    }, `${name}.setIndex`),
    markAllRead: action((ctx) => {
      securityNotifications.markAllRead(ctx)
    }, `${name}.markAllRead`),
    markRead: action((ctx, id: string) => {
      securityNotifications.markRead(ctx, [id])
    }, `${name}.markRead`),
  })),
)
