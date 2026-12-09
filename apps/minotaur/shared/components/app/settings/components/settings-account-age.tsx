import { reatomComponent, useUpdate } from "@reatom/npm-react"
import { ErrorBlock } from "@/shared/ui/error-block"
import { Icon } from "@/shared/ui/icon"
import { Skeleton } from "@/shared/ui/skeleton"
import { translate } from "@/shared/locales/helpers"
import {
  accountAge, accountAgeState, type SelfAgeBand,
} from "../models/settings-account-age.model"

const AGE_OPTIONS: SelfAgeBand[] = ["<18", "18+"]

const AGE_LABEL: Record<SelfAgeBand, () => string> = {
  "<18": () => translate["settings.account.sections.age.minor"](),
  "18+": () => translate["settings.account.sections.age.adult"](),
}

export const SettingsAccountAge = reatomComponent(({ ctx }) => {
  useUpdate(accountAge.load, [])

  const legal = ctx.spy(accountAgeState.legal)
  const loadError = ctx.spy(accountAge.load.errorAtom)
  const pending = ctx.spy(accountAge.confirm.statusesAtom).isPending

  if (loadError) {
    return <ErrorBlock title={translate["settings.account.sections.age.error"]()} />
  }

  if (!legal) return <Skeleton className="h-10 w-full" />

  const selected: SelfAgeBand | null = legal.ageBand === null
    ? null
    : legal.ageBand === "18+" ? "18+" : "<18"

  const choose = (ageBand: SelfAgeBand) => {
    if (pending || selected === ageBand) return

    accountAge.confirm(ctx, ageBand)
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1 rounded-xl bg-neutral-800 p-1">
        {AGE_OPTIONS.map((ageBand) => (
          <button
            key={ageBand}
            type="button"
            data-state={selected === ageBand}
            aria-pressed={selected === ageBand}
            disabled={pending}
            onClick={() => choose(ageBand)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2
              text-sm font-semibold text-neutral-300 duration-150 hover:bg-neutral-700
              data-[state=true]:bg-neutral-50 data-[state=true]:text-neutral-950
              disabled:cursor-not-allowed disabled:opacity-70"
          >
            {pending && selected === ageBand && (
              <Icon name="sprite:loader-2" className="size-4 animate-spin" />
            )}
            {AGE_LABEL[ageBand]()}
          </button>
        ))}
      </div>
      {selected === "<18" && (
        <span className="text-xs text-amber-400">
          {translate["settings.account.sections.age.minor-note"]()}
        </span>
      )}
    </div>
  )
}, "SettingsAccountAge")
