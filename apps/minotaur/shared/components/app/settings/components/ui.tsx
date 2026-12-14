import { reatomComponent } from "@reatom/npm-react"
import { Typography } from "@/shared/ui/typography"
import { Icon, type IconName } from "@/shared/ui/icon"
import { cn } from "cnfast"
import { tv, type VariantProps } from "tailwind-variants"
import { type ReactNode } from "react"
import { type SettingsSectionItem, settings, settingsState } from "../models/settings.model"
import { BackButton } from "@/shared/ui/back-button"
import { appState } from "@/shared/models/app/index.model"

const badgeVariant = tv({
  base: "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium leading-none",
  variants: {
    tone: {
      positive: "bg-green-600/15 text-green-300",
      warning: "bg-gold/15 text-gold",
      danger: "bg-red/15 text-red",
      neutral: "bg-neutral-800 text-neutral-300",
    },
  },
  defaultVariants: {
    tone: "neutral",
  },
})

const badgeDotVariant = tv({
  base: "size-1.5 rounded-full",
  variants: {
    tone: {
      positive: "bg-green-400",
      warning: "bg-gold",
      danger: "bg-red",
      neutral: "bg-neutral-500",
    },
  },
  defaultVariants: {
    tone: "neutral",
  },
})

export const SettingsBadge = ({ tone, children }: VariantProps<typeof badgeVariant> & { children: ReactNode }) => (
  <span className={badgeVariant({ tone })}>
    <span className={badgeDotVariant({ tone })} />
    {children}
  </span>
)

const calloutVariant = tv({
  base: "flex items-start gap-3 rounded-xl border p-3 sm:p-4",
  variants: {
    tone: {
      warning: "border-gold/30 bg-gold/10",
      danger: "border-red/30 bg-red/10",
      info: "border-neutral-800 bg-neutral-900/50",
    },
  },
  defaultVariants: {
    tone: "info",
  },
})

const calloutIconVariant = tv({
  base: "flex size-8 shrink-0 items-center justify-center rounded-lg",
  variants: {
    tone: {
      warning: "bg-gold/15 text-gold",
      danger: "bg-red/15 text-red",
      info: "bg-neutral-800 text-neutral-300",
    },
  },
  defaultVariants: {
    tone: "info",
  },
})

export const SettingsCallout = ({
  tone, icon, title, children, className,
}: VariantProps<typeof calloutVariant> & {
  icon?: IconName
  title?: string
  children?: ReactNode
  className?: string
}) => (
  <div className={calloutVariant({ tone, className })}>
    {icon && (
      <span className={calloutIconVariant({ tone })}>
        <Icon name={icon} className="size-4" />
      </span>
    )}
    <div className="flex min-w-0 flex-col gap-1">
      {title && <Typography className="text-sm font-medium">{title}</Typography>}
      {children}
    </div>
  </div>
)

export const SettingsHint = ({ children, className }: { children: ReactNode; className?: string }) => (
  <Typography color="gray" className={cn("text-xs leading-4", className)}>
    {children}
  </Typography>
)

export const SettingsSection = ({
  title, description, children
}: SettingsSectionItem) => {
  return (
    <div className="flex flex-col gap-4 w-full">
      <div className="flex flex-col gap-1 min-w-0">
        <Typography className="text-lg leading-5 font-semibold">
          {title}
        </Typography>
        <Typography color="gray" className="truncate text-wrap leading-4! text-sm">
          {description}
        </Typography>
      </div>
      {children}
    </div>
  )
}

export const SettingsContentWrapper = reatomComponent<{
  title: string, description?: string, children: ReactNode
}>(({
  ctx, title, description, children
}) => {
  const isMobile = ctx.spy(appState.current.isMobile)
  const isChild = Boolean(ctx.spy(settingsState.target).child)

  return (
    <div className="flex flex-col gap-4 w-full">
      {isMobile && (
        <div className="flex items-center gap-2">
          {isChild && (
            <BackButton
              event="custom"
              onClick={() => settings.back(ctx)}
            />
          )}
          <Typography className="text-xl leading-6 font-semibold">
            {title}
          </Typography>
        </div>
      )}
      {description && (
        <Typography>
          {description}
        </Typography>
      )}
      {children}
    </div>
  )
}, "SettingsContentWrapper")