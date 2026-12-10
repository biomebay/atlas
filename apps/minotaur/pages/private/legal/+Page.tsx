import { PrivateLegal } from "@/shared/components/app/private/payments/legal"
import { WithHeader } from "@/shared/components/app/private/shared/components/ui"
import { translate } from "@/shared/locales/helpers"

export default function Page() {
  return (
    <div className="flex flex-col gap-2 w-full h-full">
      <WithHeader
        title={translate["payments.admin.page.title"]()}
        subtitle={translate["panel.subtitles.legal"]()}
      />
      <PrivateLegal />
    </div>
  )
}
