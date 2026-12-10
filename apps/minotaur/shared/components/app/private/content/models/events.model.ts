import { action, atom } from "@reatom/framework"
import { withAssign, withReset } from "@reatom/framework"
import { getEvents, type EventsSingle } from "../../../events/models/events.model"
import { client } from "@/shared/lib/client-wrapper"
import { toast } from "sonner"
import { actions, notifyAboutRestrictRole } from "../../shared/models/actions.model"
import { alertDialog } from "@/shared/components/config/alert-dialog/alert-dialog.model"
import { createCrudResource } from "../../shared/models/factories/crud-resource"
import { translate } from "@/shared/locales/helpers"

type EventCreateBody = ExtractApiBody<"postPrivatedEventsCreate">["content"]["application/json"]

export const createEventState = atom(null, "createEventState").pipe(
  withAssign((_, name) => ({
    title: atom("", `${name}.title`).pipe(withReset()),
    description: atom("", `${name}.description`).pipe(withReset()),
    initiator: atom("", `${name}.initiator`).pipe(withReset()),
    type: atom("", `${name}.type`).pipe(withReset())
  }))
)

const resetCreateEvent = action((ctx) => {
  createEventState.title.reset(ctx)
  createEventState.description.reset(ctx)
  createEventState.initiator.reset(ctx)
  createEventState.type.reset(ctx)
}, "createEvent.resetFull")

const eventResource = createCrudResource<EventsSingle, EventCreateBody>({
  name: "events",
  fetchList: (ctx) => getEvents({ limit: 12 }, { signal: ctx.controller.signal }),
  key: (event) => event.id,
  create: {
    request: (_, body) => client.post("/privated/events/create", { json: body }),
    onSuccess: (ctx) => {
      resetCreateEvent(ctx)
      actions.goBack(ctx)
      toast.success(translate["panel.event-created"]())
    },
  },
  remove: {
    request: (_, event) => client.delete("/privated/events/{id}", {
      params: { path: { id: event.id } },
    }),
    confirm: (ctx, event) => {
      alertDialog.open(ctx, {
        title: translate["panel.event-deletion"](),
        description: translate["panel.delete-this-event"](),
        onConfirm: () => eventResource.remove!(ctx, event),
      })
    },
  },
  onReject: (_, error) => notifyAboutRestrictRole(error),
})

export const events = {
  fetch: eventResource.fetch,
  dataAtom: eventResource.dataAtom,
}

const createEventBody = action((ctx): EventCreateBody => ({
  title: ctx.get(createEventState.title),
  description: ctx.get(createEventState.description),
  initiator: ctx.get(createEventState.initiator),
  type: ctx.get(createEventState.type) as EventCreateBody["type"],
}), "createEvent.body")

export const createEvent = {
  resetFull: resetCreateEvent,
  body: createEventBody,
  submit: eventResource.create!,
}

export const deleteEvent = {
  beforeSubmit: eventResource.confirmDelete!,
  submit: eventResource.remove!,
}
