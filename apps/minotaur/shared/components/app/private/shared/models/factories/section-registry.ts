import type { ReactNode } from "react"
import type { ActionType } from "../actions.model"

export type SectionHeader = Partial<Record<ActionType, () => ReactNode>>

export type SectionDescriptor<Key extends string> = {
  actionKey: Key
  header?: SectionHeader
}

export function createSectionRegistry<Key extends string>(
  sections: readonly SectionDescriptor<Key>[],
) {
  const map = new Map(sections.map((section) => [section.actionKey, section]))

  return {
    headerFor: (actionKey: Key, type: ActionType) => map.get(actionKey)?.header?.[type],
  }
}
