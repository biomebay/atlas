import { client } from "@/shared/lib/client-wrapper"
import { logError } from "@/shared/lib/log"
import {
  reatomAsync, spawn, withAbort, withCache, withDataAtom, withErrorAtom, withStatusesAtom,
  reatomMap, reatomSet, sleep, withAssign, withConcurrency, withReset,
  action, atom, batch,
  type Ctx
} from "@reatom/framework"
import { withLocalStorage } from "@reatom/persist-web-storage"
import { toast } from "sonner"
import { notifyAboutRestrictRole } from "../../../shared/models/actions.model"
import { DEFAULT_SOFT_DELAY } from "@/shared/consts"
import { invariant, isEmptyArray } from "@/shared/lib/utils"
import { alertDialog } from "@/shared/components/config/alert-dialog/alert-dialog.model"
import { createViewerModel } from "@/shared/models/shared.model"
import { env } from "@/shared/env"
import { translate } from "@/shared/locales/helpers"

export type PrivatedUser = PrivatedUsersPayload["data"][number]
export type PrivatedUsersPayload = ExtractApiData<"getPrivatedUserList">["data"]

export type UserSecurity = {
  account: {
    id: number
    nickname: string
    uuid: string
    created_at: string
    password_updated_at: string | null
    recovery_active: boolean
  }
  twoFactor: {
    enabled: boolean
    confirmed_at: string | null
    backupCodesRemaining: number
  }
  sessions: Array<{
    id: string
    client: string
    ip: string
    created_at: string
    last_seen: string
    browser: string
    os: string
    platform: string
    new_device: boolean
  }>
  trustedDevices: Array<{
    id: number
    client: string
    ip: string | null
    user_agent: string | null
    created_at: string
    last_used_at: string | null
    expires_at: string
    revoked_at: string | null
    active: boolean
  }>
  loginHistory: Array<{
    id: number
    ip: string
    browser: string
    os: string
    platform: string
    client: string
    new_device: boolean
    created_at: string
  }>
  events: Array<{
    id: number
    event: string
    result: string
    ip: string | null
    user_agent: string | null
    metadata: unknown
    created_at: string
  }>
}

type UsersQuery = ExtractApiParams<"getPrivatedUserList">["query"];
type UsersSort = NonNullable<UsersQuery["sort"]>

export const { Component: UsersViewer, inViewAtom: usersListInView } = createViewerModel({
  name: "users-list",
})

export const usersState = atom(null, "usersState").pipe(
  withAssign((_, name) => ({
    filters: atom(null).pipe(
      withAssign(() => ({
        searchQuery: atom<Nullable<string>>(null),
        asc: atom(false).pipe(withLocalStorage({ key: "privated-users-asc" })),
        sortBy: atom<UsersSort>("created_at").pipe(withLocalStorage({ key: "privated-users-sort" })),
        startCursor: atom<Nullable<string>>(null).pipe(withReset()),
        endCursor: atom<Nullable<string>>(null).pipe(withReset())
      }))
    ),
    data: reatomMap<string, PrivatedUsersPayload["data"][number]>(new Map(), `${name}.data`),
    meta: atom<PrivatedUsersPayload["meta"] | null>(null, `${name}.meta`)
  }))
)

usersState.filters.sortBy.onChange((ctx) => users.refetchAll(ctx))
usersState.filters.asc.onChange((ctx) => users.refetchAll(ctx))

export const usersDataArrAtom = atom<PrivatedUsersPayload["data"]>((ctx) => Array.from(ctx.spy(usersState.data).values()))

async function getUsers(query: UsersQuery) {
  return client.get("/privated/user/list", { params: { query } })
}

const getParams = action((ctx): UsersQuery => ({
  limit: 32,
  searchQuery: ctx.get(usersState.filters.searchQuery) ?? undefined,
  asc: ctx.get(usersState.filters.asc),
  sort: ctx.get(usersState.filters.sortBy),
  startCursor: ctx.get(usersState.filters.startCursor) ?? undefined,
  endCursor: ctx.get(usersState.filters.endCursor) ?? undefined
}))

export const users = atom(null, "users").pipe(
  withAssign((_, name) => ({
    searchQueryChangeEvent: action(async (ctx, e: React.ChangeEvent<HTMLInputElement>) => {
      usersState.filters.searchQuery(ctx, e.target.value)
      await ctx.schedule(() => sleep(DEFAULT_SOFT_DELAY))
      users.refetchAll(ctx)
    }).pipe(
      // Last keystroke wins.
      withConcurrency("last-in-win")
    ),
    fetch: reatomAsync(async (ctx) => {
      return await ctx.schedule(() => getUsers(getParams(ctx)))
    }, {
      name: `${name}.fetch`,
      onFulfill: (ctx, res) => {
        usersState.data(ctx, new Map(res.data.map((d) => [d.nickname, d])))
        usersState.meta(ctx, res.meta)
      },
      onReject: (_, e) => notifyAboutRestrictRole(e)
    }).pipe(
      withStatusesAtom(),
      withCache({ swr: false }),
      withAbort()
    ),
    refetchAll: action((ctx) => {
      // A new query invalidates the in-flight cursor.
      users.update.abort(ctx)
      users.update.errorAtom.reset(ctx)
      usersState.filters.endCursor.reset(ctx)
      usersState.filters.startCursor.reset(ctx)
      users.fetch.cacheAtom.reset(ctx)
      users.fetch(ctx);
    }),
    update: reatomAsync(async (ctx) => {
      return await ctx.schedule(() => getUsers(getParams(ctx)))
    }, {
      name: `${name}.update`,
      onFulfill: (ctx, res) => {
        usersState.data(ctx, (state) => new Map([...state, ...res.data.map(d => [d.nickname, d] as const)]))
        usersState.meta(ctx, res.meta)
      },
      onReject: (ctx, e) => {
        // Opaque cursors can outlive a deploy; fall back to the first page.
        if (e instanceof Error && e.message === "INVALID_CURSOR") {
          users.refetchAll(ctx)
          return
        }

        notifyAboutRestrictRole(e)
      }
    }).pipe(
      withStatusesAtom(),
      withErrorAtom(),
      withAbort(),
      // Prevent the same cursor firing twice.
      withConcurrency("first-in-win")
    ),
    fetchSingle: reatomAsync(async (ctx, nickname: string) => {
      return await ctx.schedule(() =>
        client.get("/privated/user/{nickname}", { params: { path: { nickname } } })
      )
    }, `${name}.fetchSingle`).pipe(
      withDataAtom(),
      withCache({ swr: false }),
      withStatusesAtom(),
      withErrorAtom(),
      withAbort()
    ),
    fetchSecurity: reatomAsync(async (ctx, nickname: string) => {
      return await ctx.schedule(async () =>
        client.raw.get<UserSecurity>(`/privated/user/${encodeURIComponent(nickname)}/security`)
      )
    }, `${name}.fetchSecurity`).pipe(
      withDataAtom(),
      withStatusesAtom(),
      withErrorAtom(),
      withAbort()
    ),
    rejectSkin: reatomAsync(async (ctx, args: { nickname: string, skinName: string }) => {
      const result = await client.delete("/privated/user/{nickname}/skin", {
        params: { path: { nickname: args.nickname } },
        json: { skinName: args.skinName },
      })

      const data = await client.get("/privated/user/{nickname}", {
        params: { path: { nickname: args.nickname } },
      })
      users.fetchSingle.dataAtom(ctx, data)

      return result
    }, {
      name: `${name}.rejectSkin`,
      onFulfill: () => toast.success(translate["panel.skin-rejected"]()),
      onReject: (_, e) => logError(e, { type: "combined" }),
    }).pipe(withStatusesAtom()),
    rejectAllSkins: reatomAsync(async (ctx, nickname: string) => {
      const result = await client.delete("/privated/user/{nickname}/skins", {
        params: { path: { nickname } },
      })

      const data = await client.get("/privated/user/{nickname}", {
        params: { path: { nickname } },
      })
      users.fetchSingle.dataAtom(ctx, data)

      return result
    }, {
      name: `${name}.rejectAllSkins`,
      onFulfill: () => toast.success(translate["panel.skins-rejected"]()),
      onReject: (_, e) => logError(e, { type: "combined" }),
    }).pipe(withStatusesAtom())
  }))
)

const USERS_GROUP = ["restricts", "auth"] as const
const USERS_ROLES_TYPE = ["change_role", "reset"] as const;
/** The API caps one restrict request at 16; keep headroom for the order consumer. */
const RESTRICT_BATCH_SIZE = 12;
const RESTRICT_CONFIRM_OVER = 20;

type UsersControlRolesType = typeof USERS_ROLES_TYPE[number]
type UsersGroupExtended = typeof USERS_GROUP[number]

export const usersRestrictState = atom(null, "_usersRestrictState").pipe(
  withAssign((_, name) => ({
    nicknames: reatomSet<string>([], `${name}.nicknames`).pipe(withReset()),
    targetRoleId: atom<Nullable<number>>(null, `${name}.targetRoleId`).pipe(withReset()),
    fields: atom(null, `${name}.fields`).pipe(
      withAssign((_, name) => ({
        reason: atom<Nullable<string>>(null, `${name}.reason`).pipe(withReset()),
        duration: atom<Nullable<string>>(null, `${name}.duration`).pipe(withReset()),
      }))
    ),
    isOpen: atom(false, `${name}.isOpen`),
    selectedId: atom<Nullable<string>>(null, `${name}.selectedId`).pipe(withReset()),
    isCheckedAll: atom(false, `${name}.isCheckedAll`).pipe(withReset()),
    selectedUser: atom<Nullable<string>>(null, `${name}.selectedUser`).pipe(withReset()),
    progress: atom<Nullable<{ done: number, total: number }>>(null, `${name}.progress`).pipe(withReset())
  }))
)
export const usersRestrict = atom(null, "_usersRestrict").pipe(
  withAssign((_, name) => ({
    submit: reatomAsync(async (ctx, event: string) => {
      const nicknames = [...ctx.get(usersRestrictState.nicknames)]
      const batches: string[][] = []

      for (let index = 0; index < nicknames.length; index += RESTRICT_BATCH_SIZE) {
        batches.push(nicknames.slice(index, index + RESTRICT_BATCH_SIZE))
      }

      const applied: string[] = []
      const failed: string[] = []
      usersRestrictState.progress(ctx, { done: 0, total: nicknames.length })

      for (let index = 0; index < batches.length; index++) {
        const batch = batches[index]
        const body: ExtractApiBody<"postPrivatedUserRestrictCreate">["content"]["application/json"] = {
          type: event as "ban" | "unban" | "mute" | "unmute" | "kick",
          nicknames: batch,
          args: {
            reason: ctx.get(usersRestrictState.fields.reason) ?? undefined,
            time: ctx.get(usersRestrictState.fields.duration) ?? undefined
          }
        }

        try {
          const result = await client
            .post("/privated/user/restrict/create", { timeout: 20000, json: body })

          const accepted = result?.ok
            ? batch
            : result?.payload ?? []
          const rejected = result?.ok
            ? []
            : result?.failed ?? batch.filter((nickname) => !accepted.includes(nickname))

          applied.push(...accepted)
          failed.push(...rejected)
        } catch (error) {
          // The current and all remaining batches were not confirmed by this
          // request; keep them selected for a retry.
          failed.push(...batches.slice(index).flat())
          break
        }

        usersRestrictState.progress(ctx, {
          done: applied.length + failed.length,
          total: nicknames.length,
        })
      }

      return { nicknames, applied, failed }
    }, {
      name: `${name}.submit`,
      onFulfill: (ctx, res) => {
        if (!res) return;

        const { failed } = res;
        usersRestrictState.progress.reset(ctx);

        if (failed.length > 0) {
          usersRestrictState.nicknames(ctx, new Set(failed));
          usersRestrictState.isCheckedAll(ctx, false);
          toast.error(translate["panel.restrictions-failed"]());
          return;
        }

        // Restrictions are refetched from the API.
        usersRestrictState.isOpen(ctx, false)
        usersRestrictState.fields.reason.reset(ctx)
        usersRestrictState.fields.duration.reset(ctx)
        usersRestrictState.nicknames.reset(ctx)
      },
      onReject: (ctx, e) => {
        // Keep the selection: the operator can retry the failed batch.
        usersRestrictState.progress.reset(ctx)
        notifyAboutRestrictRole(e)
        logError(e, { type: "combined" })
      }
    }).pipe(
      withStatusesAtom()
    ),
    handleEvent: action((ctx, event: string, nicknames: string[]) => {
      for (const nickname of nicknames) {
        usersRestrictState.nicknames.add(ctx, nickname);
      }

      const selected = [...ctx.get(usersRestrictState.nicknames)]

      if (selected.length > RESTRICT_CONFIRM_OVER) {
        alertDialog.open(ctx, {
          title: translate["panel.apply-to-selected"](),
          description: translate["panel.apply-to-selected-description"]({ count: selected.length }),
          onConfirm: () => usersRestrict.submit(ctx, event),
        })
        return
      }

      spawn(ctx, (spawnCtx) => usersRestrict.submit(spawnCtx, event))
    }),
    resetAll: action((ctx) => {
      usersRestrictState.nicknames.reset(ctx)
      usersRestrictState.targetRoleId.reset(ctx)
    }),
    select: {
      single: action((ctx, value: boolean | string, nickname: string) => {
        if (typeof value !== 'boolean') return;

        if (value) {
          usersRestrictState.nicknames.add(ctx, nickname)
        } else {
          usersRestrictState.nicknames.delete(ctx, nickname)
        }
      }),
      all: action((ctx, value: boolean) => {
        if (value) {
          const users = ctx.get(usersDataArrAtom);
          if (!users || users.length === 0) throw new Error("Users is not defined")

          const nicknames = users.map((user) => user.nickname)

          batch(ctx, () => {
            usersRestrictState.nicknames(ctx, new Set(nicknames))
            usersRestrictState.isCheckedAll(ctx, true);
          })
        } else {
          batch(ctx, () => {
            usersRestrictState.nicknames.reset(ctx)
            usersRestrictState.isCheckedAll.reset(ctx)
          })
        }
      })
    }
  }))
)
export const usersRoles = atom(null, "_usersRoles").pipe(
  withAssign((_, name) => ({
    fetch: reatomAsync(async (ctx) => {
      return await ctx.schedule(() => client.get("/privated/role/list", { signal: ctx.controller.signal }))
    }, {
      name: `${name}.fetch`,
      onReject: (_, e) => notifyAboutRestrictRole(e)
    }).pipe(
      withDataAtom(null, (_, data) => isEmptyArray(data) ? null : data),
      withCache({ swr: false }),
      withStatusesAtom(),
      withAbort()
    ),
    submit: reatomAsync(async (ctx, type: UsersControlRolesType, targetRoleId: number) => {
      const nicknames = [...ctx.get(usersRestrictState.nicknames)]

      const body: ExtractApiBody<"postPrivatedUserRoles">["content"]["application/json"] = {
        type, nicknames, targetRoleId
      }

      const result = await client
        .post("/privated/user/roles", { json: body })

      return { nicknames, targetRoleId, result }
    }, {
      name: `${name}.submit`,
      onEffect: (ctx, [type, targetRoleId]) => {
        if (type !== "change_role") return;

        const role = ctx.get(usersRoles.fetch.dataAtom)?.find((item) => item.id === targetRoleId);
        if (!role) return;

        updateUsersData(ctx, [...ctx.get(usersRestrictState.nicknames)], { role });
      },
      onFulfill: (ctx, res) => {
        if (!res) return;

        const { result, nicknames, targetRoleId } = res;

        if (!result.ok) {
          toast.error("Is not updated")
          users.refetchAll(ctx)
          return;
        }

        if (nicknames.length <= 2) {
          const targetRoleName = ctx.get(usersRoles.fetch.dataAtom)?.find(role => role.id === targetRoleId)?.name;
          invariant(targetRoleName, "Target role name is not defined")

          updateUsersData(ctx, nicknames, { role: { id: targetRoleId, name: targetRoleName } })
        } else {
          users.refetchAll(ctx)
        }

        usersRestrict.resetAll(ctx)
        usersRestrictState.selectedId.reset(ctx)
      },
      onReject: (ctx, e) => {
        users.refetchAll(ctx)
        notifyAboutRestrictRole(e)
        usersRestrict.resetAll(ctx)
        logError(e, { type: "combined" })
      }
    }).pipe(
      withStatusesAtom()
    ),
    before: action((ctx, nicknames: string[], { type }: { type: UsersControlRolesType }) => {
      for (const nickname of nicknames) {
        usersRestrictState.nicknames.add(ctx, nickname);
      }

      const targetRoleId = ctx.get(usersRestrictState.targetRoleId)
      invariant(targetRoleId, "Target role id is not defined")

      usersRoles.submit(ctx, type, targetRoleId)
    }, `${name}.before`)
  }))
)

export const usersDrawer = atom(null, "usersDrawer").pipe(
  withAssign((_, name) => ({
    nickname: atom<Nullable<string>>(null, `${name}.nickname`).pipe(withReset()),
    eventsExpanded: atom(false, `${name}.eventsExpanded`).pipe(withReset()),
    open: action((ctx, nickname: string) => {
      users.fetchSingle.abort(ctx);
      users.fetchSecurity.abort(ctx);
      users.fetchSingle.dataAtom.reset(ctx);
      users.fetchSecurity.dataAtom.reset(ctx);
      users.fetchSingle.errorAtom.reset(ctx);
      users.fetchSecurity.errorAtom.reset(ctx);
      usersDrawer.eventsExpanded.reset(ctx);
      usersDrawer.nickname(ctx, nickname);
      users.fetchSingle(ctx, nickname);
      users.fetchSecurity(ctx, nickname);
    }, `${name}.open`),
    close: action((ctx) => {
      users.fetchSingle.abort(ctx);
      users.fetchSecurity.abort(ctx);
      users.fetchSingle.dataAtom.reset(ctx);
      users.fetchSecurity.dataAtom.reset(ctx);
      users.fetchSingle.errorAtom.reset(ctx);
      users.fetchSecurity.errorAtom.reset(ctx);
      usersDrawer.eventsExpanded.reset(ctx);
      usersDrawer.nickname.reset(ctx);
    }, `${name}.close`),
    toggleEvents: action((ctx) => {
      usersDrawer.eventsExpanded(ctx, (value) => !value);
    }, `${name}.toggleEvents`),
    changeRole: action((ctx, nickname: string, roleId: number) => {
      usersRestrictState.nicknames(ctx, new Set([nickname]));
      usersRestrictState.targetRoleId(ctx, roleId);
      usersRoles.before(ctx, [nickname], { type: "change_role" });
    }, `${name}.changeRole`),
  }))
)

export type Role = { name: string, id: number }

export const usersLengthAtom = atom((ctx) => ctx.spy(usersDataArrAtom)?.length ?? 0)
export const usersSelectedLengthAtom = atom((ctx) => ctx.spy(usersRestrictState.nicknames).size ?? 0)

const updateUsersData = action((
  ctx,
  nicknames: string[],
  updates: Partial<PrivatedUser>
) => {
  users.fetch.cacheAtom.reset(ctx);
  usersState.data(ctx, (state) => {
    const updated: typeof state = new Map();

    for (const [key, value] of state) {
      const targets = nicknames.includes(value.nickname);
      updated.set(key, targets ? { ...value, ...updates } : value);
    }

    return updated;
  });

  const single = ctx.get(users.fetchSingle.dataAtom);
  if (single && nicknames.includes(single.nickname)) {
    users.fetchSingle.dataAtom(ctx, { ...single, ...updates });
  }
})

export const usersSelectedOverAtom = atom((ctx) => ctx.spy(usersSelectedLengthAtom) >= 2)

usersRestrictState.selectedId.onChange((ctx, state) => !state &&
  usersRestrictState.targetRoleId.reset(ctx)
)
usersState.meta.onChange((ctx, state) => state &&
  usersState.filters.endCursor(ctx, (prev) => state.endCursor ? state.endCursor : prev)
)
export const isCheckedAtom = (nickname: string) => atom((ctx) => ctx.spy(usersRestrictState.nicknames).has(nickname))

//#region users management
export const usersAuthState = atom(null, "usersAuthState").pipe(
  withAssign((_, name) => ({
    deleteUser: atom(null, `${name}.deleteUser`).pipe(
      withAssign((_, name) => ({
        isOpen: atom(false, `${name}.isOpen`),
        nickname: atom("", `${name}.nickname`).pipe(withReset()),
        isConfirmed: atom(false, `${name}.isConfirmed`)
      }))
    ),
    createUser: atom(null, `${name}.createUser`).pipe(
      withAssign((_, name) => ({
        isOpen: atom(false, `${name}.isOpen`),
        nickname: atom("", `${name}.nickname`).pipe(withReset()),
        password: atom("", `${name}.password`).pipe(withReset()),
      }))
    ),
    invite: atom(null, `${name}.invite`).pipe(
      withAssign((_, name) => ({
        isOpen: atom(false, `${name}.isOpen`),
        nickname: atom("", `${name}.nickname`).pipe(withReset()),
        link: atom<Nullable<string>>(null, `${name}.link`).pipe(withReset()),
      }))
    )
  }))
)

export const usersAuth = atom(null, "usersAuth").pipe(
  withAssign((_, name) => ({
    requestDelete: action((ctx, nickname: string) => {
      usersAuthState.deleteUser.nickname(ctx, nickname);
      usersAuthState.deleteUser.isConfirmed(ctx, false);
      usersAuthState.deleteUser.isOpen(ctx, true);
    }, `${name}.requestDelete`),
    deleteUser: atom(null, `${name}.deleteUser`).pipe(
      withAssign((_, name) => ({
        submit: reatomAsync(async (ctx, e?: React.FormEvent) => {
          if (e) e.preventDefault();

          const isConfirmed = ctx.get(usersAuthState.deleteUser.isConfirmed)

          if (!isConfirmed) {
            alertDialog.open(ctx, {
              title: translate["panel.delete-this-player"](),
              onConfirm: () => {
                usersAuthState.deleteUser.isConfirmed(ctx, true)
                return usersAuth.deleteUser.submit(ctx, e)
              },
              errorAtom: usersAuth.deleteUser.submit.errorAtom,
            })

            return
          }

          usersAuth.deleteUser.submit.errorAtom.reset(ctx);

          const nickname = ctx.get(usersAuthState.deleteUser.nickname);

          const json: ExtractApiBody<"postPrivatedUserAuthUnregister">["content"]["application/json"] = {
            nickname,
            strict: false
          }

          return await client.post("/privated/user/auth/unregister", { json })
        }, {
          name: `${name}.submit`,
          // Optimistic removal; refetch on failure.
          onEffect: (ctx) => {
            const nickname = ctx.get(usersAuthState.deleteUser.nickname);
            if (nickname) usersState.data.delete(ctx, nickname);
          },
          onFulfill: (ctx, res) => {
            if (!res) return;

            const { nickname } = res;

            usersAuthState.deleteUser.isOpen(ctx, false);
            usersAuthState.deleteUser.isConfirmed(ctx, false);

            usersState.data.delete(ctx, nickname)
            if (ctx.get(usersDrawer.nickname) === nickname) usersDrawer.close(ctx);
          },
          onReject: (ctx, e) => {
            users.refetchAll(ctx)
            logError(e, { type: "combined" })
          }
        }).pipe(
          withStatusesAtom(),
          withErrorAtom()
        )
      }))
    ),
    invite: reatomAsync(async (ctx, e: React.FormEvent) => {
      e.preventDefault()

      const nickname = ctx.get(usersAuthState.invite.nickname)

      return await client.post("/privated/user/auth/invite", {
        json: { nickname },
      })
    }, {
      name: `${name}.invite`,
      onFulfill: (ctx, res) => {
        if (!res) return

        usersAuthState.invite.link(ctx, `${env.VITE_APP_URL}/auth?callback_query=${res.token}`)
        users.refetchAll(ctx)
      },
      onReject: (_, e) => logError(e, { type: "combined" })
    }).pipe(
      withStatusesAtom(),
      withErrorAtom()
    ),
    handleEvent: action((ctx, type: string, nicknames: string[]) => {
      if (type !== "unregister") return;

      const nickname = nicknames[0];
      if (!nickname) return;

      usersAuth.requestDelete(ctx, nickname);
    }),
    createUser: atom(null, 'createUser').pipe(
      withAssign((_, name) => ({
        submit: reatomAsync(async (ctx, e: React.FormEvent) => {
          e.preventDefault()

          const json: ExtractApiBody<"postPrivatedUserAuthRegister">["content"]["application/json"] = {
            nickname: ctx.get(usersAuthState.createUser.nickname),
            password: ctx.get(usersAuthState.createUser.password),
          }

          usersAuth.createUser.submit.errorAtom.reset(ctx);

          return await client.post("/privated/user/auth/register", { json })
        }, {
          name: `${name}.submit`,
          onFulfill: (ctx) => {
            usersAuthState.createUser.isOpen(ctx, false)
            toast.success(translate["panel.user-created"]())
            users.refetchAll(ctx)
          },
          onReject: (_, e) => logError(e, { type: "combined" })
        }).pipe(
          withStatusesAtom(),
          withErrorAtom()
        )
      }))
    )
  }))
)

usersAuthState.deleteUser.isOpen.onChange((ctx, state) => {
  if (!state) {
    usersAuthState.deleteUser.nickname.reset(ctx)
    usersAuth.deleteUser.submit.errorAtom.reset(ctx)
  }
})

usersAuthState.createUser.isOpen.onChange((ctx, state) => {
  if (!state) {
    usersAuthState.createUser.nickname.reset(ctx)
    usersAuthState.createUser.password.reset(ctx);
    usersAuth.createUser.submit.errorAtom.reset(ctx);
  }
})
//#endregion

type UserActionField = {
  label: string,
  value: string
}
type UserActionBase = {
  fields?: UserActionField[],
  childs?: UserActionChilds[],
  label: string,
}
export type UserActionChilds = UserActionBase & {
  event: string,
}
export type UserAction = UserActionBase & {
  group: string,
}

export const USER_ACTIONS: UserAction[] = [
  {
    group: "restricts",
    label: translate["panel.restrictions"](),
    childs: [
      {
        label: translate["panel.ban"](),
        event: "ban",
        fields: [
          { label: translate["panel.term"](), value: "duration" },
          { label: translate["panel.reason"](), value: "reason" }
        ]
      },
      {
        label: translate["panel.unban"](),
        event: "unban",
      },
      {
        label: translate["panel.mute"](),
        event: "mute",
        fields: [
          { label: translate["panel.term"](), value: "duration" },
          { label: translate["panel.reason"](), value: "reason" }
        ]
      },
      {
        label: translate["panel.unmute"](),
        event: "unmute"
      },
      {
        label: translate["panel.kick"](),
        event: "kick",
        fields: [
          { label: translate["panel.reason"](), value: "reason" }
        ]
      },
      {
        label: translate["panel.sign-out-of-the-session"](),
        event: "unlogin",
      },
    ]
  },
  {
    group: "auth",
    label: translate["panel.delete"](),
    childs: [
      {
        label: translate["panel.delete"](),
        event: "unregister",
      }
    ]
  }
]

const CALLBACKS: Record<UsersGroupExtended, (ctx: Ctx, event: string, nicknames: string[]) => void> = {
  "auth": (ctx, event, nicknames) => usersAuth.handleEvent(ctx, event, nicknames),
  "restricts": (ctx, event, nicknames) => usersRestrict.handleEvent(ctx, event, nicknames),
}

export const usersControl = atom(null, "usersControl").pipe(
  withAssign((_, _name) => ({
    start: action((ctx, event: string, group: string, nickname?: string) => {
      const cb = CALLBACKS[group as UsersGroupExtended]

      if (cb) {
        cb(ctx, event, nickname ? [nickname] : [])
      } else {
        console.warn(`No callback for group: ${group}`)
      }
    })
  }))
)
