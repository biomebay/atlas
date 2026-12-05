import { Link } from "@/shared/components/config/link/link"
import { tv } from "tailwind-variants"
import { getFromDictionary } from "@/shared/models/app/utils";
import { currentUserState } from "@/shared/models/current-user/index.model";
import { reatomComponent } from "@reatom/npm-react";
import { type AtomState } from "@reatom/framework";
import { clsx } from "cnfast";
import { Typography } from "@/shared/ui/typography"
import { Icon } from "@/shared/ui/icon"
import { Button } from "@/shared/ui/button"
import { Dialog } from '@ark-ui/react/dialog'
import { Portal } from '@ark-ui/react/portal'
import { dialogVariant, DialogClose } from "@/shared/ui/dialog";
import { scrollableVariant } from "@/shared/consts/style-variants";
import { Avatar } from "@/shared/ui/avatar";
import { Noop } from "@/shared/ui/noop";
import {
  copyPermissions, formatAccountDate, permissionCopied, permissionCountAtom,
  permissionFilteredCountAtom, permissionGroupsAtom, permissionSearch, sidebar,
  sidebarLinks, toggleSidebar
} from "../models/sidebar.model";
import { Input } from "@/shared/ui/input";
import { translate } from "@/shared/locales/helpers"

const InfoCell = ({ label, value }: { label: string, value: string }) => (
  <div className="flex flex-col gap-0.5 rounded-lg border border-neutral-800 bg-neutral-800/40 px-3 py-1">
    <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</span>
    <span className="truncate text-sm font-semibold">{value}</span>
  </div>
)

type PermissionGroups = AtomState<typeof permissionGroupsAtom>

const PermissionsGrid = ({ groups }: { groups: PermissionGroups }) => (
  <div className="grid w-full gap-2 sm:grid-cols-2">
    {groups.map((group) => (
      <div
        key={group.key}
        className="flex flex-col gap-1.5 rounded-xl border border-neutral-800 p-2"
      >
        <div className="flex items-center justify-between gap-2">
          <Typography className="text-sm font-semibold">
            {group.title}
          </Typography>
          <span className="rounded-lg bg-neutral-800 px-1.5 py-0.5
            text-[11px] font-medium text-neutral-400">
            {group.items.length}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          {group.items.map((item) => (
            <div
              key={item.name}
              className="flex items-start gap-1.5 rounded-lg bg-neutral-800/60 px-2 py-1"
            >
              <Icon
                name={item.danger ? "sprite:shield-half" : "sprite:check"}
                className={`size-3 shrink-0 mt-0.5 ${item.danger ? "text-red" : "text-green-500"}`}
              />
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-[12px] text-neutral-200" title={item.name}>
                  {item.title}
                </span>
                <span className="truncate font-mono text-[10px] text-neutral-500" title={item.name}>
                  {item.name}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
)

const PermissionsBody = ({ groups, permissionsCount }: { groups: PermissionGroups, permissionsCount: number }) => {
  if (permissionsCount === 0) return <Noop title={translate["panel.no-permissions-assigned"]()} />
  if (groups.length === 0) return <Noop title={translate["panel.nothing-found"]()} />

  return <PermissionsGrid groups={groups} />
}

const UserInfo = reatomComponent(({ ctx }) => {
  const open = ctx.spy(sidebar.infoIsOpened)
  const collapsed = ctx.spy(sidebar.isCollapsed)

  const currentUser = ctx.spy(currentUserState);
  if (!currentUser) return null;

  const role = ctx.spy(currentUserState.role)
  if (!role) return null;

  const groups = ctx.spy(permissionGroupsAtom)
  const permissionsCount = ctx.spy(permissionCountAtom)
  const filteredCount = ctx.spy(permissionFilteredCountAtom)
  const search = ctx.spy(permissionSearch)
  const copied = ctx.spy(permissionCopied)
  const roleTitle = getFromDictionary(ctx, role.name)
  const registeredAt = formatAccountDate(currentUser.meta.reg_date)

  return (
    <Dialog.Root
      open={open}
      onOpenChange={({ open: next }) => sidebar.infoIsOpened(ctx, next)}
    >
      <Dialog.Trigger
        className={clsx(
          `
            group flex w-full min-w-0 items-center justify-between
            gap-2 rounded-xl bg-neutral-800 px-2 py-0.5 text-left
            duration-150 hover:bg-neutral-700 sm:h-10 sm:px-3 sm:py-0
          `,
          collapsed && "lg:justify-center lg:px-0",
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Avatar
            url={currentUser.avatar}
            nickname={currentUser.nickname}
            className="size-6 shrink-0 sm:size-7"
          />
          <Typography className={clsx("hidden max-w-24 truncate text-sm font-semibold sm:block", collapsed && "lg:hidden")}>
            {currentUser.nickname}
          </Typography>
          <span
            className={clsx(
              "truncate rounded-lg bg-green-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-green-400",
              collapsed && "lg:hidden",
            )}
          >
            {roleTitle}
          </span>
        </div>
        <div className={clsx("flex shrink-0 items-center gap-1.5 text-neutral-400", collapsed && "lg:hidden")}>
          <span
            title={translate["panel.total-permissions"]()}
            className="hidden rounded-lg bg-neutral-900
              px-1.5 py-0.5 text-[10px] font-semibold sm:inline-flex"
          >
            {permissionsCount}
          </span>
          <Icon name="sprite:arrows-diagonal" className="size-3.5 sm:size-4" />
        </div>
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop className={dialogVariant.backdrop()} />
        <Dialog.Positioner className={dialogVariant.positioner()}>
          <Dialog.Content className={dialogVariant.content("items-start! justify-start! max-h-[80vh] overflow-hidden max-w-[min(760px,calc(100vw-16px))]!")}>
            <div className="flex flex-col gap-1 pr-8">
              <Dialog.Title className={dialogVariant.title()}>
                {translate["panel.profile-and-permissions"]()}</Dialog.Title>
              <Typography color="gray" className="text-sm">
                {translate["panel.the-role-defines-the-available-sections-of-the-p"]()}</Typography>
            </div>
            <div
              className="
                flex w-full flex-col gap-3 rounded-xl
                border border-neutral-800 bg-neutral-800/40 p-3 sm:flex-row sm:items-center
              "
            >
              <Avatar
                url={currentUser.avatar}
                nickname={currentUser.nickname}
                className="size-12 shrink-0"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Typography className="truncate text-lg font-semibold">
                    {currentUser.nickname}
                  </Typography>
                  <span className="rounded-lg bg-green-500/15 px-2 py-0.5 text-[11px]
                    font-semibold text-green-400">
                    {roleTitle}
                  </span>
                </div>
                <Typography color="gray" className="truncate text-xs">
                  UUID: {currentUser.uuid}
                </Typography>
              </div>
            </div>
            <div className="grid w-full gap-2 sm:grid-cols-3">
              <InfoCell label={translate["panel.permissions"]()} value={permissionsCount.toString()} />
              <InfoCell label={translate["panel.sections"]()} value={groups.length.toString()} />
              <InfoCell label={translate["panel.registration"]()} value={registeredAt} />
            </div>
            <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                value={search}
                onChange={(event) => permissionSearch(ctx, event.target.value)}
                placeholder={translate["panel.search-by-permissions"]()}
                className="h-8 flex-1"
              />
              <div className="flex items-center gap-2">
                <span className="text-xs text-neutral-500">
                  {filteredCount === permissionsCount
                    ? translate["panel.permissions-count"]({ count: permissionsCount })
                    : translate["panel.permissions-filtered"]({ filtered: filteredCount, total: permissionsCount })}
                </span>
                <Button
                  background="default"
                  data-sound="copy"
                  className="h-8 px-3 text-xs"
                  disabled={filteredCount === 0}
                  onClick={() => copyPermissions(ctx)}
                >
                  {copied ? translate["panel.copied"]() : translate["panel.copy"]()}
                </Button>
              </div>
            </div>
            <div
              className={scrollableVariant({
                className: "flex min-h-0 w-full flex-1 flex-col gap-2 overflow-y-auto pr-1"
              })}
            >
              <PermissionsBody groups={groups} permissionsCount={permissionsCount} />
            </div>
            <DialogClose />
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}, "Info")

const linkVariant = tv({
  base: `
    flex justify-start items-center gap-2 group h-6 sm:h-10 rounded-xl px-2 sm:px-4
    data-[state=inactive]:bg-neutral-800 data-[state=inactive]:text-neutral-50
    data-[state=active]:bg-neutral-50 data-[state=active]:text-neutral-950
  `,
  variants: {
    collapsed: {
      true: "lg:justify-center lg:px-0 lg:size-10 lg:shrink-0",
      false: ""
    }
  },
  defaultVariants: {
    collapsed: false
  },
  slots: {
    text: "font-semibold text-nowrap text-sm",
    icon: "size-4 shrink-0"
  }
})

const SidebarHeader = reatomComponent(({ ctx }) => {
  const collapsed = ctx.spy(sidebar.isCollapsed)

  return (
    <div className="flex flex-col gap-1 w-full">
      <span className={clsx("hidden lg:inline", collapsed && "lg:hidden")}>{translate["panel.info"]()}</span>
      <UserInfo />
    </div>
  )
}, "SidebarHeader")

const SidebarBody = reatomComponent(({ ctx }) => {
  const permissions = ctx.spy(currentUserState.perms) ?? []
  const collapsed = ctx.spy(sidebar.isCollapsed)

  return (
    <div className="flex flex-row items-center lg:items-stretch lg:flex-col gap-1 w-full">
      <span className={clsx("hidden lg:inline", collapsed && "lg:hidden")}>{translate["panel.navigation"]()}</span>
      {sidebarLinks.map((link) => {
        const allowed = link.permissions.some((permission) => permissions.includes(permission))

        return (
          <Link
            key={link.title}
            href={link.value}
            aria-disabled={!allowed}
            tabIndex={allowed ? undefined : -1}
            title={collapsed ? link.title : undefined}
            className={clsx(
              linkVariant({ collapsed }).base(),
              !allowed && "opacity-40 pointer-events-none",
            )}
          >
            <Icon name={link.icon} className={linkVariant({ collapsed }).icon()} />
            <Typography className={clsx(linkVariant({ collapsed }).text(), collapsed && "lg:hidden")}>
              {link.title}
            </Typography>
          </Link>
        )
      })}
    </div>
  )
}, "SidebarBody")

const SidebarToggle = reatomComponent(({ ctx }) => {
  const collapsed = ctx.spy(sidebar.isCollapsed)

  return (
    <Button
      background="default"
      title={collapsed ? translate["panel.expand"]() : translate["panel.collapse"]()}
      className={clsx(
        "hidden lg:flex h-8 shrink-0 items-center gap-2 rounded-xl px-3 text-neutral-400",
        collapsed && "lg:justify-center lg:px-0",
      )}
      onClick={() => toggleSidebar(ctx)}
    >
      <Icon name={collapsed ? "sprite:arrow-right" : "sprite:arrow-left"} className="size-4 shrink-0" />
      <Typography className={clsx("text-xs font-semibold", collapsed && "lg:hidden")}>
        {translate["panel.collapse"]()}</Typography>
    </Button>
  )
}, "SidebarToggle")

export const Sidebar = reatomComponent(({ ctx }) => {
  const collapsed = ctx.spy(sidebar.isCollapsed)

  return (
    <div
      className={scrollableVariant({
        className: clsx(
          `
            flex sm:h-fit sm:max-h-fit h-12 max-h-12 items-center sm:items-stretch
            sticky z-20 top-2 flex-row overflow-x-auto lg:flex-col
            border lg:border-transparent border-neutral-800 gap-2 lg:gap-4 w-full
            lg:shrink-0 p-2 lg:p-3 bg-neutral-900 rounded-xl scrollbar-h-2 overflow-y-hidden
          `,
          collapsed ? "lg:w-16" : "lg:w-1/4",
        )
      })}
    >
      <SidebarHeader />
      <SidebarBody />
      <div className="hidden lg:flex lg:mt-auto lg:w-full">
        <SidebarToggle />
      </div>
    </div>
  )
}, "Sidebar")
