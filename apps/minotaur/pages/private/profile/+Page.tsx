import { action, atom, type AtomState } from "@reatom/framework"
import { useAtom, useCtx } from "@reatom/npm-react"
import { Avatar } from "@/shared/ui/avatar"
import { Input } from "@/shared/ui/input"
import { Noop } from "@/shared/ui/noop"
import { Toolbar, ToolbarActions, ToolbarGroup } from "@/shared/ui/toolbar"
import { Typography } from "@/shared/ui/typography"
import { translate } from "@/shared/locales/helpers"
import { createPageModel } from "@/shared/lib/events"
import { currentUserState } from "@/shared/models/current-user/index.model"
import { getFromDictionary } from "@/shared/models/app/utils"
import { SectionWrapper, WithHeader } from "@/shared/components/app/private/shared/components/ui"
import { permissionsCatalog } from "@/shared/components/app/private/shared/models/permissions-catalog.model"
import {
  formatAccountDate, permissionCountAtom, permissionFilteredCountAtom,
  permissionGroupsAtom, permissionSearch,
} from "@/shared/components/app/private/shared/models/sidebar.model"

const profilePage = createPageModel({
  name: "private.profile",
  hooks: {
    onConnect: (ctx) => {
      permissionsCatalog.fetch(ctx)
    },
  },
})

const profileState = atom((ctx) => {
  const user = ctx.spy(currentUserState)
  const role = ctx.spy(currentUserState.role)
  if (!user || !role) return null

  return {
    user,
    roleTitle: getFromDictionary(ctx, role.name),
    registeredAt: formatAccountDate(user.meta.reg_date),
    permissionsCount: ctx.spy(permissionCountAtom),
    groups: ctx.spy(permissionGroupsAtom),
    filteredCount: ctx.spy(permissionFilteredCountAtom),
    search: ctx.spy(permissionSearch),
  }
}, "profileState")

const setProfileSearch = action((ctx, value: string) => {
  permissionSearch(ctx, value)
}, "setProfileSearch")

type Profile = NonNullable<AtomState<typeof profileState>>

const PermissionsGrid = ({ groups }: { groups: Profile["groups"] }) => (
  <div className="grid gap-3 sm:grid-cols-2">
    {groups.map((group) => (
      <div key={group.key} className="flex min-w-0 flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <Typography className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
            {group.title}
          </Typography>
          <span className="text-[11px] text-neutral-500">{group.items.length}</span>
        </div>
        <ul className="flex flex-col gap-0.5">
          {group.items.map((item) => (
            <li
              key={item.name}
              className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1 hover:bg-neutral-800/60"
              title={item.name}
            >
              <span className={`size-1.5 shrink-0 rounded-full ${item.danger ? "bg-red" : "bg-green-500"}`} />
              <span className="truncate text-xs text-neutral-200">{item.title}</span>
              <span className="ms-auto hidden shrink-0 font-mono text-[10px] text-neutral-500 sm:block">
                {item.name}
              </span>
            </li>
          ))}
        </ul>
      </div>
    ))}
  </div>
)

const ProfileHeader = ({ user, roleTitle }: { user: Profile["user"], roleTitle: string }) => (
  <div className="flex items-center gap-3 border-b border-neutral-800 pb-3">
    <Avatar
      url={user.avatar}
      nickname={user.nickname}
      className="size-12 shrink-0"
    />
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <Typography className="truncate text-lg font-semibold">
          {user.nickname}
        </Typography>
        <span className="rounded-lg bg-green-500/15 px-2 py-0.5 text-[11px] font-semibold text-green-400">
          {roleTitle}
        </span>
      </div>
      <Typography color="gray" className="truncate text-xs">
        UUID: {user.uuid}
      </Typography>
    </div>
  </div>
)

const ProfileStats = ({ permissionsCount, groupsCount, registeredAt }: {
  permissionsCount: number
  groupsCount: number
  registeredAt: string
}) => (
  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-400">
    <span>
      {translate["panel.permissions"]()}:{" "}
      <span className="font-semibold text-neutral-100">{permissionsCount}</span>
    </span>
    <span>
      {translate["panel.sections"]()}:{" "}
      <span className="font-semibold text-neutral-100">{groupsCount}</span>
    </span>
    <span>
      {translate["panel.registration"]()}:{" "}
      <span className="font-semibold text-neutral-100">{registeredAt}</span>
    </span>
  </div>
)

const ProfileToolbar = ({ search, filteredCount, permissionsCount, onSearch }: {
  search: string
  filteredCount: number
  permissionsCount: number
  onSearch: (value: string) => void
}) => (
  <Toolbar>
    <ToolbarGroup>
      <Input
        value={search}
        onChange={(event) => onSearch(event.target.value)}
        placeholder={translate["panel.search-by-permissions"]()}
        className="col-span-2 h-10 sm:col-span-1"
      />
    </ToolbarGroup>
    <ToolbarActions>
      <span className="text-xs text-neutral-500">
        {filteredCount === permissionsCount
          ? translate["panel.permissions-count"]({ count: permissionsCount })
          : translate["panel.permissions-filtered"]({ filtered: filteredCount, total: permissionsCount })}
      </span>
    </ToolbarActions>
  </Toolbar>
)

const PermissionsBody = ({ groups, permissionsCount }: Pick<Profile, "groups" | "permissionsCount">) => {
  if (permissionsCount === 0) return <Noop title={translate["panel.no-permissions-assigned"]()} />
  if (groups.length === 0) return <Noop title={translate["panel.nothing-found"]()} />

  return <PermissionsGrid groups={groups} />
}

export default function Page() {
  useAtom(profilePage.dataAtom)

  const [profile] = useAtom(profileState)
  const ctx = useCtx()

  if (!profile) return null

  return (
    <SectionWrapper className="flex flex-col gap-3 w-full">
      <WithHeader
        title={translate["panel.profile-and-permissions"]()}
        subtitle={translate["panel.subtitles.profile"]()}
      />
      <ProfileHeader user={profile.user} roleTitle={profile.roleTitle} />
      <ProfileStats
        permissionsCount={profile.permissionsCount}
        groupsCount={profile.groups.length}
        registeredAt={profile.registeredAt}
      />
      <ProfileToolbar
        search={profile.search}
        filteredCount={profile.filteredCount}
        permissionsCount={profile.permissionsCount}
        onSearch={(value) => setProfileSearch(ctx, value)}
      />
      <PermissionsBody groups={profile.groups} permissionsCount={profile.permissionsCount} />
    </SectionWrapper>
  )
}
