import { cn } from "cnfast"
import type { ReactNode } from "react"
import { Icon, type IconName } from "./icon"
import { Typography } from "./typography"

export type EmptyStateProps = {
  title: string
  description?: string
  icon?: IconName
  /** One action at most: a link or a button. */
  action?: ReactNode
  variant?: "block" | "inline"
  className?: string
}

/** Shared action style, so every empty state leads with the same control. */
export const emptyActionClass = `inline-flex h-9 items-center justify-center rounded-xl
  bg-neutral-200 px-4 text-sm font-semibold text-neutral-950 duration-150
  hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-green-400`

/**
 * One visual for "nothing here": empty lists, empty sections and 404.
 * `block` is for pages and large sections, `inline` for dense panels,
 * tables and widgets where a full block would take too much space.
 */
export const EmptyState = ({
  title,
  description,
  icon,
  action,
  variant = "block",
  className,
}: EmptyStateProps) => {
  if (variant === "inline") {
    return (
      <div className={cn("flex items-center gap-1.5", className)}>
        {icon && <Icon name={icon} className="size-3.5 shrink-0 text-neutral-600" />}
        <Typography color="gray" className="text-sm leading-4">
          {title}
        </Typography>
      </div>
    )
  }

  return (
    <section className={cn("flex w-full flex-col items-center gap-3 px-6 py-12 text-center", className)}>
      {icon && <Icon name={icon} className="size-8 text-neutral-600" />}
      <div className="flex flex-col gap-1">
        <Typography className="font-semibold text-neutral-100">
          {title}
        </Typography>
        {description && (
          <Typography color="gray" className="mx-auto max-w-sm text-sm">
            {description}
          </Typography>
        )}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </section>
  )
}
