import { MenuLinks, ProfileCard, SearchCard } from "@/shared/components/app/layout/components/menu-page";
import { translate } from "@/shared/locales/helpers";
import { Typography } from "@/shared/ui/typography";

export default function Page() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <div className="flex flex-col gap-1 px-1">
        <Typography className="text-2xl font-semibold text-neutral-50">
          {translate["menu.title"]()}
        </Typography>
        <Typography className="text-sm text-neutral-400">
          {translate["menu.subtitle"]()}
        </Typography>
      </div>
      <SearchCard />
      <ProfileCard />
      <MenuLinks />
    </div>
  )
}
