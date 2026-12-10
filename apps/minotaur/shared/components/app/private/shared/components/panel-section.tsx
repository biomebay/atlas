import { type ReactNode } from "react"
import { SectionTitle, SectionWrapper } from "./ui"

type PanelSectionProps = {
  id?: string
  title: string
  subtitle?: string
  /** Section key of the actions model, so a mode switch can scroll back here. */
  parent?: string
  action?: ReactNode
  children: ReactNode
}

export const PanelSection = ({ id, title, subtitle, parent, action, children }: PanelSectionProps) => (
  <SectionWrapper
    id={id}
    data-config-section={parent}
    className="flex flex-col gap-2 w-full scroll-mt-24 relative"
  >
    <div className="flex items-start justify-between gap-2 w-full">
      <SectionTitle title={title} subtitle={subtitle} />
      {action}
    </div>
    <div className="flex flex-col gap-2 w-full">
      {children}
    </div>
  </SectionWrapper>
)
