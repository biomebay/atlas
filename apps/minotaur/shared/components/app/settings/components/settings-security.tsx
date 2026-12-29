import { reatomComponent } from "@reatom/npm-react"
import { Typography } from "@/shared/ui/typography"
import { translate } from "@/shared/locales/helpers"
import { SettingsContentWrapper, SettingsCallout, SettingsSection } from "./ui"
import { type SettingsSectionItem } from "../models/settings.model"
import { twoFactorState } from "../models/settings-two-factor.model"
import { recoveryState } from "../models/settings-recovery.model"
 import { TwoFactorSettings } from "./settings-two-factor"
 import { RecoverySettings } from "./settings-recovery"
 import { SecurityNotifications } from "./settings-notifications"

 const SECURITY_SECTIONS: SettingsSectionItem[] = [
   {
     title: translate["settings.security.notifications.title"](),
     description: translate["settings.security.notifications.description"](),
     children: <SecurityNotifications />
   },
   {
     title: translate["settings.security.two-factor.title"](),
    description: translate["settings.security.two-factor.description"](),
    children: <TwoFactorSettings />
  },
  {
    title: translate["settings.security.recovery.title"](),
    description: translate["settings.security.recovery.description"](),
    children: <RecoverySettings />
  },
]

const SecurityNotice = reatomComponent(({ ctx }) => {
  const twoFactor = ctx.spy(twoFactorState.status)
  const recovery = ctx.spy(recoveryState.status)

  if (!twoFactor || !recovery) return null
  if (twoFactor.enabled && recovery.active) return null

  let title = translate["settings.security.notice.both-title"]()
  let description = translate["settings.security.notice.both-description"]()

  if (twoFactor.enabled) {
    title = translate["settings.security.notice.recovery-title"]()
    description = translate["settings.security.notice.recovery-description"]()
  } else if (recovery.active) {
    title = translate["settings.security.notice.two-factor-title"]()
    description = translate["settings.security.notice.two-factor-description"]()
  }

  return (
    <SettingsCallout tone="warning" icon="sprite:shield-half" title={title}>
      <Typography color="gray" className="text-sm leading-5">
        {description}
      </Typography>
    </SettingsCallout>
  )
}, "SecurityNotice")

export const SettingsMainSecurity = () => {
  return (
    <SettingsContentWrapper title={translate["settings.security.title"]()}>
      <div className="flex flex-col gap-8 w-full h-full">
        <SecurityNotice />
        {SECURITY_SECTIONS.map((section, idx) => <SettingsSection key={idx} {...section} />)}
      </div>
    </SettingsContentWrapper>
  )
}
