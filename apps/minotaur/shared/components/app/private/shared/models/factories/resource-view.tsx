import type { ReactNode } from "react"
import { ErrorBlock } from "@/shared/ui/error-block"

export type ResourceStatus = {
  isFirstPending: boolean
  isPending: boolean
}

export type ResourceViewProps = {
  status: ResourceStatus
  error?: { message: string } | null
  empty?: boolean
  skeleton?: ReactNode
  emptyState?: ReactNode
  children: ReactNode
}

export function ResourceView({
  status, error, empty, skeleton, emptyState, children,
}: ResourceViewProps) {
  if (status.isFirstPending) return <>{skeleton}</>
  if (error) return <ErrorBlock title={error.message} />
  if (empty) return <>{emptyState}</>
  return <>{children}</>
}
