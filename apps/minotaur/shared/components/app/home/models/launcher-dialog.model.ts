import { atom, type Ctx } from "@reatom/framework"

/** The launcher download dialog opened from the "start playing" button. */
export const launcherDialogOpen = atom(false, "launcherDialogOpen")

export const launcherDialog = {
  open: (ctx: Ctx) => launcherDialogOpen(ctx, true),
  close: (ctx: Ctx) => launcherDialogOpen(ctx, false),
  handleOpen: (ctx: Ctx, open: boolean) => launcherDialogOpen(ctx, open),
}
