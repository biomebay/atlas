import type { Permission } from "@repo/shared/types/gen/api/permissions"
import type { Ctx } from "@reatom/framework"
import { createPageModel } from "@/shared/lib/events"
import { currentUserState } from "@/shared/models/current-user/index.model"

export type PrivatePageConfig = {
  name: string
  permission?: Permission
  connect?: (ctx: Ctx) => void
  disconnect?: (ctx: Ctx) => void
  afterDisconnect?: (ctx: Ctx) => void
}

export function createPrivatePageModel({
  name, permission, connect, disconnect, afterDisconnect,
}: PrivatePageConfig) {
  return createPageModel({
    name,
    hooks: {
      onConnect: (ctx) => {
        if (permission) {
          const permissions = ctx.get(currentUserState.perms) ?? []
          if (!permissions.includes(permission)) return
        }

        connect?.(ctx)
      },
      onDisconnect: (ctx) => {
        disconnect?.(ctx)
      },
      onAfterDisconnect: afterDisconnect
        ? (ctx) => afterDisconnect(ctx)
        : undefined,
    },
  })
}
