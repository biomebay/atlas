import { getFromDictionary } from "@/shared/models/app/utils"
import { reatomComponent } from "@reatom/npm-react"
import { Typography } from "@/shared/ui/typography"
import { usersRoles, usersRestrictState } from "./models/users.model"
import { Icon } from "@/shared/ui/icon"
import { Button } from "@/shared/ui/button"
import { Skeleton } from "@/shared/ui/skeleton"
import { type Role as RoleType } from "@/shared/components/app/private/players/users/models/users.model"
import { itemVariant } from "../../shared/components/ui"
import { Menu } from '@ark-ui/react/menu'
import { menuVariant } from "@/shared/ui/menu"
import { translate } from "@/shared/locales/helpers"
import { Noop } from "@/shared/ui/noop"

const UserActionsChangeRoleGlobalSubmit = reatomComponent(({ ctx }) => {
  const isDisabled = !ctx.spy(usersRestrictState.targetRoleId)
    || ctx.spy(usersRoles.submit.statusesAtom).isPending

  return (
    <Button
      background="white"
      className="font-semibold"
      disabled={isDisabled}
      onClick={() => usersRoles.before(ctx, [], { type: "change_role" })}
    >
      {translate["panel.apply"]()}</Button>
  )
}, "UserActionsChangeRoleGlobalSubmit")

const Role = reatomComponent<RoleProps>(({ ctx, name, id, selectedId, onClick }) => {
  const title = getFromDictionary(ctx, name)
  const isSelected = selectedId === id;

  return (
    <div
      className={itemVariant({ variant: isSelected ? "selected" : "default" })}
      onClick={() => onClick(id)}
    >
      <Typography>{title}</Typography>
    </div>
  )
}, "Role")

const RolesSkeleton = () => Array.from({ length: 3 }).map((_, idx) => <Skeleton key={idx} className="h-10 w-full" />)

type RoleProps = RoleType & {
  onClick: (id: number) => void
  selectedId?: number
}

const Roles = reatomComponent<Pick<RoleProps, "onClick" | "selectedId">>(({ ctx, selectedId, onClick }) => {
  const data = ctx.spy(usersRoles.fetch.dataAtom)

  if (ctx.spy(usersRoles.fetch.statusesAtom).isPending) return <RolesSkeleton />;
  if (!data) return <Noop title={translate["panel.nothing-found"]()} />;

  return data.map((role) => (
    <Role
      key={role.id}
      {...role}
      selectedId={selectedId}
      onClick={onClick}
    />
  ))
}, "Roles")

export const UserActionsChangeRoleGlobal = reatomComponent(({ ctx }) => {
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Button background="default" className="p-0 h-7 w-7 aspect-square sm:h-8 sm:w-8">
          <Icon name="sprite:dots-vertical" className="size-3.5 sm:size-4" />
        </Button>
      </Menu.Trigger>
      <Menu.Positioner>
        <Menu.Content className={menuVariant.content()}>
          <Menu.Arrow className={menuVariant.arrow()}>
            <Menu.ArrowTip className={menuVariant.arrowTip()} />
          </Menu.Arrow>
          <div className="flex flex-col gap-2 p-2 w-full h-full min-w-40">
            <Typography className="text-neutral-400">
              {translate["panel.available-roles"]()}</Typography>
            <div className="flex flex-col gap-1 w-full h-full">
              <Roles onClick={(roleId) => usersRestrictState.targetRoleId(ctx, roleId)} />
            </div>
            <UserActionsChangeRoleGlobalSubmit />
          </div>
        </Menu.Content>
      </Menu.Positioner>
    </Menu.Root >
  )
}, "UserActionsChangeRoleGlobal")
