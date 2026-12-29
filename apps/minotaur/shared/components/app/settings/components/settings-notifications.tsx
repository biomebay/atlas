import { reatomComponent, useUpdate } from "@reatom/npm-react";
import { spawn } from "@reatom/framework";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { Icon } from "@/shared/ui/icon";
import { Skeleton } from "@/shared/ui/skeleton";
import { Typography } from "@/shared/ui/typography";
import { dayjs } from "@/shared/lib/dayjs";
import { translate } from "@/shared/locales/helpers";
import {
  notificationsState,
  securityNotifications,
  type SecurityNotification,
} from "../models/settings-notifications.model";
import {
  securityNotificationDetail,
  securityNotificationIcon,
  securityNotificationTitle,
} from "../models/notification-format";
import { SettingsCallout } from "./ui";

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
          name={securityNotificationIcon(notification.type)}
          className="size-4"
        />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Typography className="text-sm font-medium leading-5">
            {securityNotificationTitle(notification.type)}
          </Typography>
          {!notification.read && (
            <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-medium text-gold">
              {translate["settings.security.notifications.unread"]()}
            </span>
          )}
        </div>
        <Typography color="gray" className="text-xs leading-4">
          {securityNotificationDetail(notification)}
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
