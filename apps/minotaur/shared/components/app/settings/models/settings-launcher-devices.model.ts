import {
  reatomAsync,
  withDataAtom, withErrorAtom, withStatusesAtom
} from "@reatom/framework"
import { toast } from "sonner"
import { client } from "@/shared/lib/client-wrapper"
import { translate } from "@/shared/locales/helpers"

export type LauncherDevice = ExtractApiData<"getAuthDevices">["data"][number]

export const launcherDevices = {
  fetch: reatomAsync(async (ctx) => {
    return await ctx.schedule(() => client.get("/auth/devices/"))
  }, {
    name: "launcherDevices.fetch",
    onReject: (_, error) => console.error("LAUNCHER_DEVICES", error),
  }).pipe(
    withDataAtom([] as LauncherDevice[]),
    withStatusesAtom(),
    withErrorAtom(),
  ),
  approve: reatomAsync(async (ctx, id: string) => {
    return await client.post("/auth/devices/{id}/approve", {
      params: { path: { id } },
    })
  }, {
    name: "launcherDevices.approve",
    onFulfill: (ctx) => launcherDevices.fetch(ctx),
    onReject: () => toast.error(translate["settings.devices.error"]()),
  }).pipe(
    withStatusesAtom()
  ),
  revoke: reatomAsync(async (ctx, id: string) => {
    return await client.delete("/auth/devices/{id}", {
      params: { path: { id } },
    })
  }, {
    name: "launcherDevices.revoke",
    onFulfill: (ctx) => launcherDevices.fetch(ctx),
    onReject: () => toast.error(translate["settings.devices.error"]()),
  }).pipe(
    withStatusesAtom()
  ),
}
