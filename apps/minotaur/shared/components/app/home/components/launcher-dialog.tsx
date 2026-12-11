import { reatomComponent } from "@reatom/npm-react"
import { Dialog } from "@ark-ui/react/dialog"
import { Portal } from "@ark-ui/react/portal"
import { Button } from "@/shared/ui/button"
import { Typography } from "@/shared/ui/typography"
import { dialogBaseStyle, dialogVariant, DialogClose } from "@/shared/ui/dialog"
import { env } from "@/shared/env"
import { translate } from "@/shared/locales/helpers"
import { launcherDialog, launcherDialogOpen } from "../models/launcher-dialog.model"

const DOWNLOAD_URL = `${env.VITE_API_URL}/releases/download/windows-x86_64`
const WIKI_URL = `${env.VITE_LANDING_URL}/wiki`

const linkClass = "text-sm text-neutral-300 underline underline-offset-4 hover:text-neutral-100"

/**
 * "Start playing" for a signed-in user: the game is launcher-only, so the
 * dialog explains the install and sign-in steps and links the two wiki guides.
 * A guest is sent to the landing page instead (see HeroGuestActions).
 */
export const LauncherDialog = reatomComponent(({ ctx }) => {
  const steps = [
    translate["home.launcher.step1"](),
    translate["home.launcher.step2"](),
    translate["home.launcher.step3"](),
    translate["home.launcher.step4"](),
  ]

  return (
    <Dialog.Root
      open={ctx.spy(launcherDialogOpen)}
      onOpenChange={(details) => launcherDialog.handleOpen(ctx, details.open)}
    >
      <Portal>
        <Dialog.Backdrop className={dialogVariant.backdrop()} style={dialogBaseStyle} />
        <Dialog.Positioner className={dialogVariant.positioner()} style={dialogBaseStyle}>
          <Dialog.Content className={dialogVariant.content("w-lg")} style={dialogBaseStyle}>
            <Dialog.Title className={dialogVariant.title()}>
              {translate["home.launcher.title"]()}
            </Dialog.Title>
            <DialogClose />

            <ol className="flex w-full flex-col gap-2">
              {steps.map((step, index) => (
                <li key={step} className="flex items-start gap-2 text-sm leading-5 text-neutral-300">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded bg-neutral-800 text-xs font-semibold text-neutral-200">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            <a href={DOWNLOAD_URL} target="_blank" rel="noreferrer" className="w-full">
              <Button background="white" className="w-full text-sm font-semibold">
                {translate["home.launcher.download"]()}
              </Button>
            </a>
            <Typography color="gray" className="text-[11px] leading-4">
              {translate["home.launcher.note"]()}
            </Typography>

            <div className="flex w-full flex-col gap-1 pt-1">
              <a href={`${WIKI_URL}/launcher`} target="_blank" rel="noreferrer" className={linkClass}>
                {translate["home.launcher.install"]()}
              </a>
              <a href={`${WIKI_URL}/launcher-devices`} target="_blank" rel="noreferrer" className={linkClass}>
                {translate["home.launcher.devices"]()}
              </a>
            </div>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}, "LauncherDialog")
