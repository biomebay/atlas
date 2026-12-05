import { reatomComponent, useAtom } from "@reatom/npm-react"
import { Button } from "@/shared/ui/button"
import { Link } from "@/shared/components/config/link/link"
import { Typography } from "@/shared/ui/typography"
import { createPageModel } from "@/shared/lib/events"
import { logout } from "@/shared/components/app/auth/models/logout.model"
import { banned } from "@/shared/components/app/auth/models/banned.model"
import { translate } from "@/shared/locales/helpers"

type Banned = {
  reason: string
  time: string
  created_at: string
}

const BannedActionButton = reatomComponent(({ ctx }) => {
  const isDisabled = ctx.spy(logout.exec.statusesAtom).isPending || ctx.spy(logout.exec.statusesAtom).isFulfilled;

  return (
    <Button
      onClick={() => logout.withConfirm(ctx)}
      disabled={isDisabled}
      className='bg-neutral-50 text-red font-semibold text-lg'
    >
      {translate["banned.logout"]()}
    </Button>
  );
}, "BannedActionButton")

const Banned = reatomComponent(({ ctx }) => {
  const data = ctx.spy(banned.fetch.dataAtom)
  if (!data) return null;

  return (
    <div className="flex flex-col gap-y-4 justify-center h-full items-center relative">
      <Typography color="gray" className="text-md font-semibold">
        {translate["banned.connection-lost"]()}
      </Typography>
      <div className="flex flex-col items-center gap-y-4">
        <Typography className="text-xl font-semibold text-red">
          {translate["banned.title"]()}
        </Typography>
        <div className="flex flex-col items-center">
          <Typography className="text-lg font-semibold text-red">
            {translate["banned.reason"]()}: <span className="text-neutral-50">{data?.reason ?? translate["banned.reason-not-specified"]()}</span>
          </Typography>
        </div>
        <div className="w-full *:w-full">
          <BannedActionButton />
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-2 w-full">
          <Link href="/report" className="w-full">
            <Button background="default" className="w-full font-semibold">
              {translate["banned.appeal"]()}
            </Button>
          </Link>
          <a href="/rules" target="_blank" rel="noreferrer" className="w-full">
            <Button background="default" className="w-full font-semibold">
              {translate["banned.rules"]()}
            </Button>
          </a>
        </div>
      </div>
    </div>
  )
}, "Banned")

const page = createPageModel({
  name: "banned",
  hooks: {
    onConnect: (ctx) => {
      banned.fetch(ctx)
    },
  }
})

export default function Page() {
  useAtom(page.dataAtom)

  return (
    <div className="flex items-center h-[80vh] justify-center w-full">
      <Banned />
    </div>
  )
}
