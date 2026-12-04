import { cn } from "@repo/ui"
import type { CSSProperties, PropsWithChildren } from "react"

type CardWithBorderProps = PropsWithChildren & {
  /** Outer box: size and layout of the card itself. */
  className?: string,
  /** Inner surface: padding, flex layout, overflow. The neutral surface and
   *  radius are applied here so the 1px gradient border stays visible. */
  contentClassName?: string,
  style?: CSSProperties
}

export const CardWithBorder = ({ children, className, contentClassName, style }: CardWithBorderProps) => {
  return (
    <div className={cn("bg-neutral-900 p-px relative rounded-xl overflow-hidden", className)} style={style}>
      <div
        className="bg-linear-to-br from-40% z-1 w-full h-full left-0 right-0 top-0 bottom-0
          absolute from-transparent via-neutral-800/40 to-neutral-800"
      />
      <div className={cn("z-2 h-full relative rounded-[inherit] bg-neutral-900", contentClassName)}>
        {children}
      </div>
    </div>
  )
}
