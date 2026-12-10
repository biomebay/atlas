import { type ReactNode } from "react"
import { atom } from "@reatom/framework"
import { reatomComponent } from "@reatom/npm-react"
import { actionsState, type ActionParent } from "../models/actions.model"
import { createSectionRegistry } from "../models/factories/section-registry"
import { newsSection } from "../../content/news"
import { bannersSection } from "../../content/banners"
import { dictionariesSection } from "../../config/dictionaries"
import { eventsSection } from "../../content/events"
import { landsSection } from "../../content/lands"
import { apiKeysSection } from "../../system/api-keys"
import { tasksSection } from "../../content/tasks"

type ComponentType = (() => ReactNode) | undefined;

const sections = createSectionRegistry<ActionParent>([
  {
    actionKey: "news",
    header: { create: newsSection.Header.Create, edit: newsSection.Header.Edit, view: newsSection.Header.View },
  },
  {
    actionKey: "event",
    header: { create: eventsSection.Header.Create, edit: eventsSection.Header.Edit, view: eventsSection.Header.View },
  },
  {
    actionKey: "banner",
    header: { create: bannersSection.Header.Create, edit: bannersSection.Header.Edit, view: bannersSection.Header.View },
  },
  {
    actionKey: "dictionaries",
    header: {
      create: dictionariesSection.Header.Create,
      edit: dictionariesSection.Header.Edit,
      view: dictionariesSection.Header.View,
    },
  },
  {
    actionKey: "lands",
    header: { create: landsSection.Header.Create, edit: landsSection.Header.Edit, view: landsSection.Header.View },
  },
  {
    actionKey: "api",
    header: { create: apiKeysSection.Header.Create, edit: apiKeysSection.Header.Edit, view: apiKeysSection.Header.View },
  },
  {
    actionKey: "task",
    header: { create: tasksSection.Header.Create, edit: tasksSection.Header.Edit, view: tasksSection.Header.View },
  },
])

const actionsHeaderComponentAtom = (actionKey: ActionParent) => atom((ctx): ComponentType => {
  const targetParent = ctx.spy(actionsState.parent)
  const type = ctx.spy(actionsState.type)

  // A tab switch changes the URL but leaves the action state; view is not an open form.
  if (!targetParent || type === "view") return sections.headerFor(actionKey, "view")

  if (actionKey !== targetParent) return undefined;

  return sections.headerFor(actionKey, type)
})

export const ActionsHeaderSlot = reatomComponent<{ actionKey: ActionParent }>(({ ctx, actionKey }) => {
  const Component = ctx.spy(actionsHeaderComponentAtom(actionKey));
  if (!Component) return null;
  return <Component />
}, "ActionsHeaderSlot")
