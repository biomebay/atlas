import type { IconName } from "@/shared/ui/icon"
import { translate } from "@/shared/locales/helpers"
import type { SecurityNotification } from "./settings-notifications.model"

const TITLE_BY_TYPE: Record<SecurityNotification["type"], () => string> = {
  new_login: () => translate["settings.security.notifications.type-new-login"](),
  lockout: () => translate["settings.security.notifications.type-lockout"](),
  password_changed: () => translate["settings.security.notifications.type-password-changed"](),
  password_reset: () => translate["settings.security.notifications.type-password-reset"](),
  two_factor_enabled: () => translate["settings.security.notifications.type-two-factor-enabled"](),
  two_factor_disabled: () => translate["settings.security.notifications.type-two-factor-disabled"](),
  recovery_phrase_created: () => translate["settings.security.notifications.type-recovery-phrase-created"](),
  session_revoked: () => translate["settings.security.notifications.type-session-revoked"](),
}

const CLIENT_LABEL: Record<string, () => string> = {
  web: () => translate["settings.security.notifications.client-web"](),
  launcher: () => translate["settings.security.notifications.client-launcher"](),
}

export function securityNotificationTitle(type: SecurityNotification["type"]): string {
  return TITLE_BY_TYPE[type]()
}

export function securityNotificationDetail(notification: SecurityNotification): string {
  const ip = notification.ip ?? "—"
  const client = notification.client
    ? (CLIENT_LABEL[notification.client]?.() ?? notification.client)
    : "—"
  const device = [client, notification.browser, notification.os, notification.platform]
    .filter(Boolean)
    .join(" · ")
  const context = notification.context ?? "—"

  switch (notification.type) {
    case "new_login":
      return translate["settings.security.notifications.detail-new-login"]({
        device: device || client,
        ip,
      })
    case "lockout":
      return translate["settings.security.notifications.detail-lockout"]({ context, ip })
    case "password_changed":
      return translate["settings.security.notifications.detail-password-changed"]({ ip })
    case "password_reset":
      return translate["settings.security.notifications.detail-password-reset"]({ ip })
    case "session_revoked":
      return translate["settings.security.notifications.detail-session-revoked"]({ ip })
    case "two_factor_enabled":
      return translate["settings.security.notifications.detail-two-factor-enabled"]({ ip })
    case "two_factor_disabled":
      return translate["settings.security.notifications.detail-two-factor-disabled"]({ ip })
    case "recovery_phrase_created":
      return translate["settings.security.notifications.detail-recovery-phrase-created"]({ ip })
  }
}

export function securityNotificationIcon(type: SecurityNotification["type"]): IconName {
  if (type === "new_login") return "sprite:device-desktop"
  return "sprite:shield-half"
}
