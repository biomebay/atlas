import { Link } from "@/shared/components/config/link/link"
import { tv } from "tailwind-variants"
import { getFromDictionary } from "@/shared/models/app/utils";
import { currentUserState } from "@/shared/models/current-user/index.model";
import { reatomComponent } from "@reatom/npm-react";
import { cn } from "cnfast";
import { Typography } from "@/shared/ui/typography"
import { Icon } from "@/shared/ui/icon"
import { Button } from "@/shared/ui/button"
import { scrollableVariant } from "@/shared/consts/style-variants";
import { Avatar } from "@/shared/ui/avatar";
import { Noop } from "@/shared/ui/noop";
import { sidebar, sidebarGroupsAtom, toggleSidebar } from "../models/sidebar.model";
import { panelManifest, panelManifestState } from "../models/panel-manifest.model";
import { translate } from "@/shared/locales/helpers"

const UserInfo = reatomComponent(({ ctx }) => {
  const collapsed = ctx.spy(sidebar.isCollapsed)
  const currentUser = ctx.spy(currentUserState)
  if (!currentUser) return null

  const role = ctx.spy(currentUserState.role)
  if (!role) return null

  const roleTitle = getFromDictionary(ctx, role.name)

  return (
    <Link
      href="/private/profile"
      title={translate["panel.profile-and-permissions"]()}
      className={cn(
        `group flex w-full min-w-0 items-center gap-2 rounded-xl
         bg-neutral-800 px-2 py-0.5 text-left duration-150 hover:bg-neutral-700
         sm:h-10 sm:px-3 sm:py-0`,
        collapsed && "lg:justify-center lg:px-0",
      )}
    >
      <Avatar
        url={currentUser.avatar}
        nickname={currentUser.nickname}
        className="size-6 shrink-0 sm:size-7"
      />
      <Typography className={cn("hidden max-w-24 truncate text-sm font-semibold sm:block", collapsed && "lg:hidden")}>
        {currentUser.nickname}
      </Typography>
      <span
        className={cn(
          "truncate rounded-lg bg-green-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-green-400",
          collapsed && "lg:hidden",
        )}
      >
        {roleTitle}
      </span>
    </Link>
  )
}, "Info")

const linkVariant = tv({
  base: `
    flex justify-start items-center gap-1.5 group h-6 sm:h-8 rounded-xl px-2 sm:px-3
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
    text: "min-w-0 truncate font-semibold text-[12px]",
    icon: "size-4 shrink-0"
  }
})

const SidebarHeader = reatomComponent(({ ctx }) => {
  const collapsed = ctx.spy(sidebar.isCollapsed)

  return (
    <div className="flex flex-col gap-1 w-full">
      <div
        className={cn(
          "hidden lg:flex w-full items-center gap-2",
          collapsed ? "justify-center" : "justify-between",
        )}
      >
        <span className={cn("text-[11px] font-semibold uppercase tracking-wide text-neutral-500", collapsed && "lg:hidden")}>
            {translate["panel.info"]()}
          </span>
        <SidebarToggle />
      </div>
      <UserInfo />
    </div>
  )
}, "SidebarHeader")

const SidebarSkeleton = ({ collapsed }: { collapsed: boolean }) => (
  <output
    aria-busy="true"
    aria-label={translate["panel.loading"]()}
    className="flex w-full flex-row items-center gap-1 lg:flex-col lg:items-stretch lg:gap-2"
  >
    {[3, 2, 2].map((rows, group) => (
      <div
        key={group}
        className="flex shrink-0 flex-row items-center gap-1 lg:w-full lg:flex-col lg:items-stretch"
      >
        <span
          className={cn(
            "hidden h-3 w-20 animate-pulse rounded bg-neutral-800 lg:block",
            collapsed && "lg:hidden",
          )}
        />
        {Array.from({ length: rows }, (_, row) => (
          <div
            key={row}
            className={cn(
              "h-6 w-24 shrink-0 animate-pulse rounded-xl bg-neutral-800 sm:h-8",
              collapsed && "lg:size-10 lg:w-10",
            )}
          />
        ))}
      </div>
    ))}
  </output>
)

const SidebarBody = reatomComponent(({ ctx }) => {
  const manifest = ctx.spy(panelManifestState)
  const rejected = ctx.spy(panelManifest.fetch.statusesAtom).isRejected
  const permissions = ctx.spy(currentUserState.perms) ?? []
  const collapsed = ctx.spy(sidebar.isCollapsed)

  if (!manifest) {
    if (rejected) {
      return (
        <div className="flex w-full flex-col items-center gap-2">
          <Noop title={translate["panel.nothing-found"]()} />
          <Button
            background="default"
            size="headless"
            className="h-7 rounded-lg bg-neutral-800 px-2 text-xs font-medium text-neutral-300"
            onClick={() => panelManifest.fetch(ctx)}
          >
            {translate["panel.refresh"]()}
          </Button>
        </div>
      )
    }

    return <SidebarSkeleton collapsed={collapsed} />
  }

  const groups = ctx.spy(sidebarGroupsAtom)
    .map((group) => ({
      ...group,
      links: group.links.filter((link) =>
        link.permissions.some((permission) => permissions.includes(permission)),
      ),
    }))
    .filter((group) => group.links.length > 0)

  if (groups.length === 0) return <Noop title={translate["panel.nothing-found"]()} />

  return (
    <div className="flex flex-row items-center lg:items-stretch lg:flex-col gap-1 lg:gap-2 w-full">
      {groups.map((group) => (
        <div
          key={group.key}
          className="flex shrink-0 flex-row items-center gap-1 lg:w-full lg:flex-col lg:items-stretch"
        >
          <span className={cn("hidden lg:inline text-[11px] font-semibold uppercase tracking-wide text-neutral-500", collapsed && "lg:hidden")}>
            {group.title}
          </span>
          {group.links.map((link) => (
            <Link
              key={link.value}
              href={link.value}
              title={collapsed ? link.title : undefined}
              className={linkVariant({ collapsed }).base()}
            >
              <Icon name={link.icon} className={linkVariant({ collapsed }).icon()} />
              <Typography className={cn(linkVariant({ collapsed }).text(), collapsed && "lg:hidden")}>
                {link.title}
              </Typography>
              {link.hasTabs && (
                <Icon
                  name="sprite:chevron-right"
                  className={cn("ms-auto size-3.5 shrink-0 opacity-50", collapsed && "lg:hidden")}
                />
              )}
            </Link>
          ))}
        </div>
      ))}
    </div>
  )
}, "SidebarBody")

const SidebarToggle = reatomComponent(({ ctx }) => {
  const collapsed = ctx.spy(sidebar.isCollapsed)
  const label = collapsed ? translate["panel.expand"]() : translate["panel.collapse"]()

  return (
    <Button
      background="default"
      size="headless"
      title={label}
      aria-label={label}
      aria-expanded={!collapsed}
      className="flex size-7 shrink-0 items-center justify-center rounded-lg text-neutral-400"
      onClick={() => toggleSidebar(ctx)}
    >
      <Icon name={collapsed ? "sprite:arrow-right" : "sprite:arrow-left"} className="size-4" />
    </Button>
  )
}, "SidebarToggle")

export const Sidebar = reatomComponent(({ ctx }) => {
  const collapsed = ctx.spy(sidebar.isCollapsed)

  return (
    <div
      className={scrollableVariant({
        className: cn(
          `
            flex sm:h-fit sm:max-h-fit h-12 max-h-12 items-center sm:items-stretch
            sticky z-20 top-2 flex-row overflow-x-auto lg:flex-col
            border lg:border-transparent border-neutral-800 gap-2 w-full
            lg:shrink-0 p-3 bg-neutral-900 rounded-xl scrollbar-h-2 overflow-y-hidden
          `,
          collapsed ? "lg:w-16" : "lg:w-1/5",
        )
      })}
    >
      <SidebarHeader />
      <SidebarBody />
    </div>
  )
}, "Sidebar")
