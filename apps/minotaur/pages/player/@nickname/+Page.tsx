import { PlayerLands } from "@/shared/components/app/player/components/lands"
import { PlayerSkin } from "@/shared/components/app/player/components/skin"
import { PlayerInfo } from "@/shared/components/app/player/components/info";
import { PurchasesHistory } from "@/shared/components/app/player/components/details";
import { useAtom } from "@reatom/npm-react";
import { PlayerActivity } from "@/shared/components/app/player/components/activity";
import { PlayerActivityChart } from "@/shared/components/app/player/components/activity-chart";
import { isIdentityAtom, playerState } from "@/shared/components/app/player/models/player.model";
import { PlayerSeemsLikePlayers } from "@/shared/components/app/player/components/seems-like-players";
// Temporarily disabled: player socials are not shown yet.
// import { PlayerSocials } from "@/shared/components/app/player/components/socials";
import { createPageModel } from "@/shared/lib/events";
import { pageState } from "@/shared/models/page-context.model";

const PlayerPrivated = () => {
  return (
    <>
      <PurchasesHistory />
    </>
  )
}

const PlayerPublic = () => {
  return (
    <>
      <PlayerInfo />
      <PlayerActivity />
      <PlayerActivityChart />
      <PlayerLands />
      <PlayerSeemsLikePlayers />
    </>
  )
}

const page = createPageModel({
  name: "player",
  hooks: {
    onDisconnect: (ctx) => {
      playerState.nickname.reset(ctx);
      playerState.data.reset(ctx);
    },
    onSpy: (ctx, _, routeParams) => {
      playerState.nickname(ctx, routeParams.nickname);
    },
  },
  spyedAtom: pageState.routeParams
})

export default function Page() {
  useAtom(page.dataAtom);
  const [isIdentity] = useAtom(isIdentityAtom);

  return (
    <div className="flex flex-col lg:flex-row relative w-full h-full items-start gap-8">
      <div
        className="flex flex-col justify-center items-center w-full gap-12 lg:w-[calc(30%-16px)]
          lg:min-w-[calc(30%-16px)] lg:sticky pt-2 lg:top-0"
      >
        <PlayerSkin />
        {/* Temporarily disabled: player socials are not shown yet. */}
        {/* {isIdentity && <PlayerSocials />} */}
      </div>
      <div className="flex flex-col w-full gap-12 lg:w-[calc(70%-16px)] lg:min-w-[calc(70%-16px)] h-full">
        <PlayerPublic />
        {isIdentity && <PlayerPrivated />}
      </div>
    </div>
  )
}
