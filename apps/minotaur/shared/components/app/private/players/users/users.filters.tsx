import { reatomComponent } from "@reatom/npm-react";
import { UserActionsChangeRoleGlobal } from "./users.change-role";
import {
  users, usersState, usersLengthAtom,
  usersSelectedLengthAtom, usersSelectedOverAtom, usersRestrict, usersRestrictState
} from "./models/users.model";
import { Skeleton } from "@/shared/ui/skeleton";
import { Button } from "@/shared/ui/button";
import { Icon } from "@/shared/ui/icon"
import { Input } from "@/shared/ui/input";
import { Menu } from '@ark-ui/react/menu'
import { UserActionsWrapper } from "./users.restrict";
import { menuVariant } from "@/shared/ui/menu";
import { Checkbox } from "@ark-ui/react/checkbox";
import { checkboxVariant } from "@/shared/ui/checkbox";
import { UsersManagement } from "./users-management";
import { translate } from "@/shared/locales/helpers"

const UsersGlobalActions = reatomComponent(({ ctx }) => {
  const isSelectedOver = ctx.spy(usersSelectedOverAtom);
  if (!isSelectedOver) return null;

  return (
    <div className="flex items-center justify-center gap-1">
      <Menu.Root>
        <Menu.Trigger asChild>
          <Button background="default" className="h-7 w-7 aspect-square p-0 sm:h-8 sm:w-8">
            <Icon name="sprite:ban" className="size-3.5 sm:size-4" />
          </Button>
        </Menu.Trigger>
        <Menu.Positioner>
          <Menu.Content className={menuVariant.content()}>
            <Menu.Arrow className={menuVariant.arrow()}>
              <Menu.ArrowTip className={menuVariant.arrowTip()} />
            </Menu.Arrow>
            <UserActionsWrapper type="global" />
          </Menu.Content>
        </Menu.Positioner>
      </Menu.Root >
      <UserActionsChangeRoleGlobal />
    </div>
  )
}, "UsersGlobalActions")

const UsersSelectedLength = reatomComponent(({ ctx }) => {
  if (!ctx.spy(usersSelectedOverAtom)) return null

  const data = ctx.spy(usersSelectedLengthAtom)
  const progress = ctx.spy(usersRestrictState.progress)
  if (data < 2 && !progress) return null;

  return (
    <>
      {translate["panel.selected"]()}{data}
      {progress && ` · ${progress.done}/${progress.total}`}
    </>
  )
}, "UsersSelectedLength")

const UsersFiltersLength = reatomComponent(({ ctx }) => {
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-400 sm:text-sm">
      <div className="flex min-w-0 items-center gap-1">
        <span className="truncate">
          {translate["panel.loaded-2"]()}
          {ctx.spy(users.fetch.statusesAtom).isPending ? <Skeleton className="h-5 w-5" /> : ctx.spy(usersLengthAtom)}
        </span>
      </div>
      <div className="flex min-w-0 items-center gap-1">
        <UsersSelectedLength />
      </div>
    </div>
  )
}, "UsersFiltersLength")

const UsersFiltersAsc = reatomComponent(({ ctx }) => {
  const searching = Boolean(ctx.spy(usersState.filters.searchQuery)?.trim())

  return (
    <Button
      background="default"
      className="h-7 w-7 aspect-square p-0 sm:h-8 sm:w-8"
      onClick={() => usersState.filters.asc(ctx, (state) => !state)}
      disabled={ctx.spy(users.fetch.statusesAtom).isPending || searching}
      title={searching ? translate["panel.search-results-are-ordered-by-relevance"]() : undefined}
    >
      {ctx.spy(usersState.filters.asc)
        ? <Icon name="sprite:arrow-up" className="size-3.5 sm:size-4" />
        : <Icon name="sprite:arrow-down" className="size-3.5 sm:size-4" />
      }
    </Button>
  )
}, 'UsersFiltersAsc')

const UsersFiltersSelect = reatomComponent(({ ctx }) => {
  return (
    <div className="flex min-h-8 w-full items-center justify-between gap-2 px-1 sm:min-h-10 sm:px-3">
      <div className="flex min-w-0 items-center gap-2">
        <Checkbox.Root
          id="users-filter-selectAll"
          checked={ctx.spy(usersRestrictState.isCheckedAll)}
          onCheckedChange={(details) =>
            typeof details.checked === 'boolean' && usersRestrict.select.all(ctx, details.checked)
          }
          className={checkboxVariant.root()}
        >
          <Checkbox.Control className={checkboxVariant.control()} />
          <Checkbox.HiddenInput />
        </Checkbox.Root>
        <label
          htmlFor="checkbox:users-filter-selectAll:input"
          className="min-w-0 truncate text-xs sm:text-sm"
        >
          {translate["panel.select-uploaded"]()}
        </label>
      </div>
      <div className="shrink-0">
        <UsersGlobalActions />
      </div>
    </div>
  )
}, "UsersFiltersSelect")

const UsersFiltersSearchQuery = reatomComponent(({ ctx }) => {
  return (
    <Input
      value={ctx.spy(usersState.filters.searchQuery) ?? ""}
      onChange={e => users.searchQueryChangeEvent(ctx, e)}
      placeholder={translate["panel.search-by-nickname"]()}
      maxLength={32}
      className="w-full h-8 flex-1 text-sm sm:text-sm"
    />
  )
}, "UsersFiltersSearchQuery")

const SORTS = [
  { label: translate["panel.by-registration-date"](), value: "created_at" },
  { label: translate["panel.by-role"](), value: "role" },
  { label: translate["panel.alphabetically"](), value: "abc" }
] as const

const UsersFiltersSort = reatomComponent(({ ctx }) => {
  const searching = Boolean(ctx.spy(usersState.filters.searchQuery)?.trim())
  const current = SORTS.find(d => d.value === ctx.spy(usersState.filters.sortBy))
  if (!current) return null;

  if (searching) {
    return (
      <Button
        className="px-2.5 h-7 w-full text-nowrap
        truncate min-w-0 text-xs sm:px-4 sm:h-8 sm:text-sm"
        background="default"
        disabled
      >
        {translate["panel.by-relevance"]()}
      </Button>
    )
  }

  return (
    <Menu.Root
      onSelect={(details) =>
        usersState.filters.sortBy(ctx, details.value as typeof SORTS[number]["value"])
      }
    >
      <Menu.Trigger asChild>
        <Button
          className="px-2.5 h-7 w-full text-nowrap
          truncate min-w-0 text-xs sm:px-4 sm:h-8 sm:text-sm"
          background="default"
        >
          {current.label}
        </Button>
      </Menu.Trigger>
      <Menu.Positioner>
        <Menu.Content className={menuVariant.content()}>
          <Menu.Arrow className={menuVariant.arrow()}>
            <Menu.ArrowTip className={menuVariant.arrowTip()} />
          </Menu.Arrow>
          <div className="flex flex-col gap-1 w-full h-full">
            {SORTS.map((sort) => (
              <Menu.Item
                key={sort.value}
                value={sort.value}
                className={menuVariant.item()}
              >
                {sort.label}
              </Menu.Item>
            ))}
          </div>
        </Menu.Content>
      </Menu.Positioner>
    </Menu.Root >
  )
}, "UsersFiltersSort")

export const UsersFilters = reatomComponent(() => {
  return (
    <div
      className="
        sticky top-14 lg:top-2 z-20 flex w-full flex-col gap-2 rounded-xl
        border border-neutral-800 bg-neutral-950/95 p-2 backdrop-blur
      "
    >
      <div className="flex w-full items-center justify-between gap-2">
        <UsersFiltersLength />
        <UsersManagement />
      </div>
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full sm:w-2/3">
          <UsersFiltersSearchQuery />
        </div>
        <div className="flex min-w-0 items-center gap-1 w-full sm:w-1/3">
          <UsersFiltersAsc />
          <UsersFiltersSort />
        </div>
      </div>
      <UsersFiltersSelect />
    </div>
  )
}, "UsersFilters")
