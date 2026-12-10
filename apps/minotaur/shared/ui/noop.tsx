import { cn } from "cnfast"
import { translate } from "../locales/helpers"
import { EmptyState } from "./empty-state"

type NoopProps = {
  title?: string,
  className?: string
}

/** Compact inline empty state for tables, dialogs and small panels. */
export const Noop = ({
  title = translate["shared.empty"](), className
}: NoopProps) => {
  return <EmptyState variant="inline" title={title} className={cn(className)} />
}
