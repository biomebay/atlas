import {
  action,
  atom,
  reatomAsync,
  withAssign,
  withErrorAtom,
  withStatusesAtom,
} from "@reatom/framework";
import { client } from "@/shared/lib/client-wrapper";
import { logError } from "@/shared/lib/log";

type NotificationsPayload = ExtractApiData<"getAccountSecurityNotifications">["data"];
type MarkReadPayload = ExtractApiData<"postAccountSecurityNotificationsRead">["data"];

export type SecurityNotification = NotificationsPayload["notifications"][number];
export type SecurityNotificationsPayload = NotificationsPayload;

export const notificationsState = atom(null, "securityNotificationsState").pipe(
  withAssign((_, name) => ({
    data: atom<NotificationsPayload | null>(null, `${name}.data`),
  }))
);

export const securityNotifications = atom(null, "securityNotifications").pipe(
  withAssign((_, name) => ({
    init: action((ctx) => {
      securityNotifications.fetch(ctx);
    }, `${name}.init`),
    fetch: reatomAsync(async (ctx) => {
      return await ctx.schedule(() =>
        client.get("/account/security/notifications/", { signal: ctx.controller.signal })
      );
    }, {
      name: `${name}.fetch`,
      onFulfill: (ctx, res) => {
        notificationsState.data(ctx, res);
      },
      onReject: (_, err) => logError(err),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom()
    ),
    markRead: reatomAsync(async (ctx, ids: string[]) => {
      const res = await ctx.schedule(() =>
        client.post("/account/security/notifications/read", { json: { ids } })
      );
      return { res, ids };
    }, {
      name: `${name}.markRead`,
      onFulfill: (ctx, { res, ids }) => {
        const current = ctx.get(notificationsState.data);
        if (!current) return;

        const marked = new Set(ids);
        notificationsState.data(ctx, {
          ...current,
          unreadCount: res.unreadCount,
          notifications: current.notifications.map((notification) => (
            marked.has(notification.id) ? { ...notification, read: true } : notification
          )),
        });
      },
      onReject: (_, err) => logError(err),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom()
    ),
    markAllRead: reatomAsync(async (ctx) => {
      return await ctx.schedule(() =>
        client.post("/account/security/notifications/read", { json: { all: true } })
      );
    }, {
      name: `${name}.markAllRead`,
      onFulfill: (ctx, res: MarkReadPayload) => {
        const current = ctx.get(notificationsState.data);
        if (!current) return;

        notificationsState.data(ctx, {
          ...current,
          unreadCount: res.unreadCount,
          notifications: current.notifications.map((notification) => ({ ...notification, read: true })),
        });
      },
      onReject: (_, err) => logError(err),
    }).pipe(
      withStatusesAtom(),
      withErrorAtom()
    ),
  }))
);
