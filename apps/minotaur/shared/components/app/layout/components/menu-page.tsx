import { reatomComponent } from "@reatom/npm-react"
import { CardWithBorder } from "@/shared/ui/card-with-border"
import { Icon, type IconName } from "@/shared/ui/icon"
import { Typography } from "@/shared/ui/typography"
import { Separator } from "@/shared/ui/separator"
import { Avatar } from "@/shared/ui/avatar"
import { Link } from "@/shared/components/config/link/link"
import { createLink } from "@/shared/components/config/link/link.model"
import { currentUserState } from "@/shared/models/current-user/index.model"
import { translate } from "@/shared/locales/helpers"
import { WalletChips } from "../../wallet/components/wallet-chips"
import { settingsState } from "../../settings/models/settings.model"
import { logout } from "../../auth/models/logout.model"
import { validatedLinksAtom, type MenuLink } from "../../layout/models/navigation.model"

const LINK_ICONS: Record<MenuLink["href"], IconName> = {
  "/store/cart": "sprite:basket",
  "/store/cart/orders": "sprite:credit-card-pay",
  "/tasks": "sprite:checks",
  "/referrals": "sprite:link",
  "/ranks": "sprite:crown",
  "/lands": "sprite:map",
  "/private": "sprite:shield-half",
}

const rowClassName = `
  group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left
  duration-150 hover:bg-neutral-800
`

const RowIcon = ({ icon, destructive }: { icon: IconName, destructive?: boolean }) => (
  <span
    className={`
      flex size-9 shrink-0 items-center justify-center rounded-lg duration-150
      ${destructive
        ? "bg-red/10 text-red"
        : "bg-neutral-800 text-neutral-300 group-hover:bg-neutral-700 group-hover:text-neutral-100"
      }
    `}
  >
    <Icon name={icon} className="size-5" />
  </span>
)

const RowChevron = ({ destructive }: { destructive?: boolean }) => (
  <Icon
    name="sprite:chevron-right"
    className={`
      size-4 shrink-0 duration-150 group-hover:translate-x-0.5
      ${destructive ? "text-red/60" : "text-neutral-600 group-hover:text-neutral-400"}
    `}
  />
)

const SectionTitle = ({ title }: { title: string }) => (
  <Typography className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
    {title}
  </Typography>
)

const MenuRow = ({ icon, title, href, destructive, onClick }: {
  icon: IconName
  title: string
  href?: string
  destructive?: boolean
  onClick?: () => void
}) => {
  const content = (
    <>
      <RowIcon icon={icon} destructive={destructive} />
      <Typography
        className={`min-w-0 flex-1 truncate text-base font-semibold ${destructive ? "text-red" : "text-neutral-100"}`}
      >
        {title}
      </Typography>
      <RowChevron destructive={destructive} />
    </>
  )

  if (href) {
    return (
      <Link href={href} data-sound={true} className={rowClassName}>
        {content}
      </Link>
    )
  }

  return (
    <button type="button" data-sound={true} onClick={onClick} className={rowClassName}>
      {content}
    </button>
  )
}

export const SearchCard = () => (
  <Link
    href="/search"
    data-sound={true}
    className="
      group flex items-center gap-3 rounded-2xl border border-green-500/20
      bg-green-500/10 p-4 duration-150 hover:bg-green-500/15
    "
  >
    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-green-500/15 text-green-300">
      <Icon name="sprite:search" className="size-5" />
    </span>
    <span className="flex min-w-0 flex-1 flex-col">
      <Typography className="truncate font-semibold text-neutral-50">
        {translate["menu.search"]()}
      </Typography>
      <Typography className="truncate text-sm text-neutral-400">
        {translate["menu.search-hint"]()}
      </Typography>
    </span>
    <Icon
      name="sprite:chevron-right"
      className="size-5 shrink-0 text-green-300/70 duration-150 group-hover:translate-x-0.5"
    />
  </Link>
)

export const ProfileCard = reatomComponent(({ ctx }) => {
  const currentUser = ctx.spy(currentUserState)
  if (!currentUser) return null

  return (
    <CardWithBorder contentClassName="p-2.5">
      <Link
        href={createLink("player", currentUser.nickname)}
        data-sound={true}
        className="group flex items-center gap-3 rounded-xl px-1 py-1 duration-150 hover:bg-neutral-800"
      >
        <Avatar
          nickname={currentUser.nickname}
          url={currentUser.avatar}
          className="min-w-12 w-12"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <Typography className="truncate text-base font-semibold text-neutral-50">
            {currentUser.nickname.slice(0, 32)}
          </Typography>
          <Typography className="truncate text-sm text-neutral-400">
            {translate["layout.menu.player"]()}
          </Typography>
        </span>
        <RowChevron />
      </Link>
      <Separator className="my-2" />
      <Link
        href="/wallet"
        data-sound={true}
        aria-label={translate["menu.wallet"]()}
        className="group flex items-center justify-between gap-3 rounded-xl px-2 py-1.5 duration-150 hover:bg-neutral-800"
      >
        <WalletChips />
        <RowChevron />
      </Link>
    </CardWithBorder>
  )
}, "MenuProfileCard")

export const MenuLinks = reatomComponent(({ ctx }) => {
  const links = ctx.spy(validatedLinksAtom).filter((link) => link.href !== "/search")

  return (
    <CardWithBorder contentClassName="p-1.5">
      <SectionTitle title={translate["menu.sections.profile"]()} />
      {links.map((link) => (
        <MenuRow
          key={link.href}
          href={link.href}
          icon={LINK_ICONS[link.href] ?? "sprite:dots"}
          title={link.title}
        />
      ))}
      <Separator className="my-1.5" />
      <SectionTitle title={translate["menu.sections.account"]()} />
      <MenuRow
        icon="sprite:settings"
        title={translate["shared.header.menu.settings"]()}
        onClick={() => settingsState.isOpen(ctx, true)}
      />
      <MenuRow
        icon="sprite:logout"
        title={translate["shared.header.menu.logout"]()}
        destructive
        onClick={() => logout.withConfirm(ctx)}
      />
    </CardWithBorder>
  )
}, "MenuLinks")