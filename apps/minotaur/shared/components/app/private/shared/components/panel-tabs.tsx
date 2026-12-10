import { useAtom } from "@reatom/npm-react"
import { cn } from "cnfast"
import { currentUserState } from "@/shared/models/current-user/index.model"
import { hasTabAccess, type PanelTab } from "../models/tabs.model"
import { translate } from "@/shared/locales/helpers"

type PanelTabsProps<T extends string> = {
  tabs: readonly PanelTab<T>[]
  value: T
  onChange: (value: T) => void
}

/**
 * Segmented control for page tabs. Tabs stay visible when the role lacks a
 * permission; the button is disabled so the URL and the content cannot be
 * switched to a section the user cannot read.
 */
export const PanelTabsSkeleton = ({ count = 4 }: { count?: number }) => (
  <div
    role="tablist"
    aria-busy="true"
    aria-label={translate["panel.loading"]()}
    className="flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-neutral-900 p-1"
  >
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className="h-7 w-16 shrink-0 animate-pulse rounded-lg bg-neutral-800" />
    ))}
  </div>
)

export const PanelTabs = <T extends string>({ tabs, value, onChange }: PanelTabsProps<T>) => {
  const [permissions] = useAtom(currentUserState.perms)
  const granted = permissions ?? []

  return (
    <div
      role="tablist"
      className="flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-neutral-900 p-1 scrollbar-h-2"
    >
      {tabs.map((tab) => {
        const allowed = hasTabAccess(tab, granted)
        const active = value === tab.value

        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            aria-disabled={!allowed}
            disabled={!allowed}
            title={allowed ? undefined : translate["panel.no-access"]()}
            className={cn(
              "h-7 shrink-0 rounded-lg px-2 text-xs font-medium transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-400",
              active
                ? "bg-neutral-50 text-neutral-950"
                : "text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100",
              !allowed && "cursor-not-allowed opacity-40 hover:bg-transparent hover:text-neutral-400",
            )}
            onClick={() => {
              if (allowed) onChange(tab.value)
            }}
          >
            {tab.title}
          </button>
        )
      })}
    </div>
  )
}
