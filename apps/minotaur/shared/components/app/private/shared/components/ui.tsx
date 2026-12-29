import { Link } from "@/shared/components/config/link/link"
import { Button } from "@/shared/ui/button"
import { tv, type VariantProps } from "tailwind-variants"
import { Typography } from "@/shared/ui/typography"
import type { IconName } from "@/shared/ui/icon"
import { Icon } from "@/shared/ui/icon"
import { reatomComponent } from "@reatom/npm-react";
import { type ActionParent, type ActionType, actions, getIsSelectedActionAtom } from "../models/actions.model";
import type { ComponentPropsWithoutRef, HTMLAttributes, ReactNode } from "react";
import { cn } from "cnfast"
import { translate } from "@/shared/locales/helpers"

type ButtonProps = ComponentPropsWithoutRef<"button">

const buttonVariant = tv({
  base: `p-0! h-6! rounded-lg!`,
  variants: {
    type: {
      icon: "w-6! aspect-square bg-neutral-800 hover:bg-neutral-700",
      action: "min-w-6!"
    },
    variant: {
      default: "",
      danger: "hover:bg-red/70",
      selected: "bg-neutral-50 text-neutral-950"
    }
  },
  compoundVariants: [
    { type: "action", variant: "default", class: "bg-neutral-800 text-neutral-50" }
  ],
  defaultVariants: {
    type: "icon"
  }
})

export const DeleteButton = ({ className, ...props }: ButtonProps) => {
  return (
    <Button className={buttonVariant({ variant: "danger", className })} {...props}>
      <Icon name="sprite:trash" className="size-4" />
    </Button>
  )
}
export const EditButton = ({ className, ...props }: ButtonProps) => {
  return (
    <Button className={buttonVariant({ className })} {...props}>
      <Icon name="sprite:pencil" className="size-4" />
    </Button>
  )
}
export const LinkButton = ({ link, label }: { link: string; label?: string }) => {
  return (
    <Link
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className={buttonVariant({ className: "flex items-center justify-center rounded-xl" })}
    >
      <Icon name="sprite:arrow-right" className="size-4 -rotate-45" />
    </Link>
  )
}
export const AddButton = ({ className, ...props }: ButtonProps) => {
  return (
    <Button className={buttonVariant({ className })} {...props}>
      <Icon name="sprite:plus" className="size-4" />
    </Button >
  )
}

type ActionButtonProps = ButtonProps & Pick<VariantProps<typeof buttonVariant>, "variant"> & {
  icon: IconName
}

export const ActionButton = ({ variant, className, children, icon: iconName, ...props }: ActionButtonProps) => {
  return (
    <Button className={buttonVariant({ type: "action", variant, className })} {...props}>
      {children && (
        <div className="px-2">
          {children}
        </div>
      )}
      <Icon name={iconName} className="size-4" />
    </Button>
  )
}

export const itemVariant = tv({
  base: `flex items-center justify-start h-8 border text-neutral-50 rounded-lg px-4 cursor-pointer`,
  variants: {
    variant: {
      default: "border-neutral-800",
      selected: "border-green-800"
    }
  },
  defaultVariants: {
    variant: "default"
  }
})

export const SectionTitle = ({ title, subtitle }: { title: string, subtitle?: string }) => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <Typography className="text-base font-semibold">
      {title}
    </Typography>
    {subtitle && (
      <Typography color="gray" className="text-xs">
        {subtitle}
      </Typography>
    )}
  </div>
)

export const WithHeader = ({ title, subtitle, children }: {
  title: string
  subtitle?: string
  children?: ReactNode
}) => {
  return (
    <div className="flex items-start justify-between gap-2 w-full">
      <SectionTitle title={title} subtitle={subtitle} />
      {children}
    </div>
  )
}

export const SectionWrapper = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => {
  return <div className={cn(`p-3 bg-neutral-900 rounded-xl`, className)} {...props} />
}

export const sectionActionVariant = tv({
  slots: {
    root: "h-8 min-w-8 gap-1.5 py-0",
    label: "text-sm font-semibold",
    icon: "size-4"
  },
  variants: {
    state: {
      default: {
        root: "bg-neutral-800 text-neutral-50 px-3"
      },
      selected: {
        root: "bg-neutral-50 text-neutral-950 p-0"
      }
    }
  },
  defaultVariants: {
    state: "default"
  }
})

export const SectionCreateButton = ({ onClick, label, className }: {
  onClick: () => void
  label?: string
  className?: string
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className={cn(
      "absolute right-0 top-0 z-10 flex size-8 cursor-pointer items-center justify-center rounded-bl-2xl",
      "bg-neutral-50 p-0 text-neutral-950 shadow-lg",
      className,
    )}
  >
    <Icon
      name="sprite:plus"
      className="size-4"
      color="#0a0d0d"
      stroke="#0a0d0d"
      style={{ color: "#0a0d0d" }}
    />
  </button>
)

export type SectionActionProps = {
  parent: ActionParent
  type: ActionType
  title?: string
  icon?: { idle: IconName, active: IconName }
  className?: string
  /** Renders the idle action as a floating circle in the section corner. */
  floating?: boolean
  /** Renders the active action as a round cancel button in the corner. */
  corner?: boolean
}

export const SectionAction = reatomComponent<SectionActionProps>(({
  ctx, parent, type, title, className, floating, corner,
  icon = { idle: "sprite:plus", active: "sprite:x" }
}) => {
  const isSelected = ctx.spy(getIsSelectedActionAtom(parent, type))
  const isFloating = Boolean(floating && !isSelected)
  const styles = sectionActionVariant({ state: isSelected ? "selected" : "default" })

  const handle = () => {
    if (isSelected) {
      actions.goBack(ctx)
    } else {
      actions.open(ctx, { parent, type })
    }
  }

  if (corner && isSelected) {
    return (
      <button
        type="button"
        onClick={handle}
        aria-label={translate["panel.cancel"]()}
        title={translate["panel.cancel"]()}
        className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-none
          bg-neutral-800 p-0 text-neutral-300 transition-colors hover:bg-neutral-700 hover:text-neutral-100"
      >
        <Icon name={icon.active} className="size-4" />
      </button>
    )
  }

  if (isFloating) {
    return <SectionCreateButton onClick={handle} label={title} />
  }

  return (
    <Button
      onClick={handle}
      aria-pressed={isSelected}
      className={styles.root({ className })}
    >
      {!isSelected && title && (
        <Typography className={styles.label()}>
          {title}
        </Typography>
      )}
      <Icon name={isSelected ? icon.active : icon.idle} className={styles.icon()} />
    </Button>
  )
}, "SectionAction")

export const ButtonXSubmit = ({
  className, ...props
}: Pick<ComponentPropsWithoutRef<"button">, "className" | "onClick" | "disabled">) => {
  return (
    <Button
      background="positive"
      className={cn("h-8 w-8 shrink-0 rounded-none! p-0", className)}
      {...props}
    >
      {/* Inline path: the corner submit must not depend on the sprite cache. */}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="size-4 shrink-0 text-white"
      >
        <path d="m5 12 5 5L20 7" />
      </svg>
    </Button>
  )
}
