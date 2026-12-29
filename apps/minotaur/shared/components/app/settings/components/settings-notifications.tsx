import { reatomComponent, useUpdate } from "@reatom/npm-react";
import { spawn } from "@reatom/framework";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { Icon } from "@/shared/ui/icon";
import { Skeleton } from "@/shared/ui/skeleton";
import { Typography } from "@/shared/ui/typography";
import { dayjs } from "@/shared/lib/dayjs";
import { translate } from "@/shared/locales/helpers";
import { currentUserState } from "@/shared/models/current-user/index.model";
import { settings } from "../models/settings.model";
import {
  notificationsState,
  securityNotifications,
  type SecurityNotification,
} from "../models/settings-notifications.model";
import { SettingsCallout } from "./ui";

const TITLE_BY_TYPE: Record<SecurityNotification["type"], () => string> = {
  new_login: () => translate["settings.security.notifications.type-new-login"](),
  lockout: () => translate["settings.security.notifications.type-lockout"](),
  password_changed: () => translate["settings.security.notifications.type-password-changed"](),
  password_reset: () => translate["settings.security.notifications.type-password-reset"](),
  two_factor_enabled: () => translate["settings.security.notifications.type-two-factor-enabled"](),
  two_factor_disabled: () => translate["settings.security.notifications.type-two-factor-disabled"](),
  recovery_phrase_created: () => translate["settings.security.notifications.type-recovery-phrase-created"](),
  session_revoked: () => translate["settings.security.notifications.type-session-revoked"](),
};

const CLIENT_LABEL: Record<string, () => string> = {
  web: () => translate["settings.security.notifications.client-web"](),
  launcher: () => translate["settings.security.notifications.client-launcher"](),
};

function detailByType(notification: SecurityNotification): string {
  const ip = notification.ip ?? "—";
  const client = notification.client
    ? (CLIENT_LABEL[notification.client]?.() ?? notification.client)
    : "—";
  const device = [client, notification.browser, notification.os, notification.platform]
    .filter(Boolean)
    .join(" · ");
  const context = notification.context ?? "—";

  switch (notification.type) {
    case "new_login":
      return translate["settings.security.notifications.detail-new-login"]({
        device: device || client,
        ip,
      });
    case "lockout":
      return translate["settings.security.notifications.detail-lockout"]({ context, ip });
    case "password_changed":
      return translate["settings.security.notifications.detail-password-changed"]({ ip });
    case "password_reset":
      return translate["settings.security.notifications.detail-password-reset"]({ ip });
    case "session_revoked":
      return translate["settings.security.notifications.detail-session-revoked"]({ ip });
    case "two_factor_enabled":
      return translate["settings.security.notifications.detail-two-factor-enabled"]({ ip });
    case "two_factor_disabled":
      return translate["settings.security.notifications.detail-two-factor-disabled"]({ ip });
    case "recovery_phrase_created":
      return translate["settings.security.notifications.detail-recovery-phrase-created"]({ ip });
  }
}

function NotificationItem({ notification }: { notification: SecurityNotification }) {
  return (
    <div
      className={`flex w-full items-start gap-3 rounded-xl border p-3 ${
        notification.read
          ? "border-neutral-800/70 bg-neutral-900/30 opacity-70"
          : "border-gold/30 bg-gold/10"
      }`}
    >
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
        notification.read ? "bg-neutral-800 text-neutral-400" : "bg-gold/15 text-gold"
      }`}>
        <Icon
          name={notification.type === "new_login" ? "sprite:device-desktop" : "sprite:shield-half"}
          className="size-4"
        />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Typography className="text-sm font-medium leading-5">
            {TITLE_BY_TYPE[notification.type]()}
          </Typography>
          {!notification.read && (
            <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-medium text-gold">
              {translate["settings.security.notifications.unread"]()}
            </span>
          )}
        </div>
        <Typography color="gray" className="text-xs leading-4">
          {detailByType(notification)}
        </Typography>
        <Typography color="gray" className="text-xs leading-4">
          {dayjs(notification.createdAt).format("DD.MM.YYYY HH:mm")}
        </Typography>
      </div>
    </div>
  );
}

export const SecurityNotifications = reatomComponent(({ ctx }) => {
  useUpdate(securityNotifications.init, []);

  const fetchPending = ctx.spy(securityNotifications.fetch.statusesAtom).isFirstPending;
  const fetchError = ctx.spy(securityNotifications.fetch.errorAtom);
  const markAllPending = ctx.spy(securityNotifications.markAllRead.statusesAtom).isPending;
  const markOnePending = ctx.spy(securityNotifications.markRead.statusesAtom).isPending;
  const data = ctx.spy(notificationsState.data);

  if (fetchError && !data) {
    return (
      <SettingsCallout tone="danger" icon="sprite:x">
        <div className="flex flex-col items-start gap-2">
          <Typography className="text-sm">
            {translate["settings.security.notifications.load-error"]()}
          </Typography>
          <Button
            background="default"
            size="small"
            className="text-xs font-semibold"
            onClick={() => spawn(ctx, (spawnCtx) => securityNotifications.fetch(spawnCtx))}
          >
            {translate["shared.retry"]()}
          </Button>
        </div>
      </SettingsCallout>
    );
  }

  if (fetchPending) {
    return (
      <div className="flex flex-col gap-2 w-full">
        {Array.from({ length: 2 }).map((_, index) => (
          <Skeleton key={index} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (!data || data.notifications.length === 0) {
    return (
      <EmptyState
        variant="inline"
        title={translate["settings.security.notifications.empty"]()}
      />
    );
  }

  const markAll = () => {
    spawn(ctx, (spawnCtx) => securityNotifications.markAllRead(spawnCtx));
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      {data.unreadCount > 0 && (
        <SettingsCallout
          tone="warning"
          icon="sprite:shield-half"
          title={translate["settings.security.notifications.unread-count"]({ count: data.unreadCount })}
        >
          <div className="flex flex-wrap items-center gap-2">
            <Button
              background="default"
              size="small"
              className="text-xs font-semibold"
              disabled={markAllPending}
              withSpinner
              isLoading={markAllPending}
              onClick={markAll}
            >
              {translate["settings.security.notifications.mark-all-read"]()}
            </Button>
          </div>
        </SettingsCallout>
      )}

      <div className="flex flex-col gap-2 w-full">
        {data.notifications.map((notification) => (
          <div key={notification.id} className="flex w-full items-stretch gap-2">
            <div className="min-w-0 flex-1">
              <NotificationItem notification={notification} />
            </div>
            {!notification.read && (
              <Button
                background="default"
                size="headless"
                aria-label={translate["settings.security.notifications.mark-read"]()}
                title={translate["settings.security.notifications.mark-read"]()}
                className="size-9 shrink-0 self-center rounded-lg text-neutral-400 hover:text-green-300"
                disabled={markOnePending}
                onClick={() => spawn(ctx, (spawnCtx) => securityNotifications.markRead(spawnCtx, [notification.id]))}
              >
                <Icon name="sprite:check" className="size-4" />
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}, "SecurityNotifications");

/** Compact banner on the home page; opens the security timeline. */
export const SecurityNotificationsBanner = reatomComponent(({ ctx }) => {
  useUpdate((updateCtx) => {
    if (updateCtx.get(currentUserState)) securityNotifications.fetch(updateCtx);
  }, []);

  const user = ctx.spy(currentUserState);
  const data = ctx.spy(notificationsState.data);
  if (!user || !data || data.unreadCount === 0) return null;

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border
        border-gold/30 bg-gold/10 p-4"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gold/15 text-gold">
          <Icon name="sprite:shield-half" className="size-4" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <Typography className="font-semibold text-gold">
            {translate["settings.security.notifications.unread-count"]({ count: data.unreadCount })}
          </Typography>
          <Typography className="text-sm text-neutral-300">
            {translate["settings.security.notifications.banner-description"]()}
          </Typography>
        </div>
      </div>
      <Button
        background="default"
        className="h-8 text-sm font-semibold"
        onClick={() => settings.openAt(ctx, "main", "security")}
      >
        {translate["settings.security.notifications.open"]()}
      </Button>
    </div>
  );
}, "SecurityNotificationsBanner");
