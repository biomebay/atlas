import { Releases } from "@/shared/components/app/private/system/releases"
import { SectionWrapper, WithHeader } from "@/shared/components/app/private/shared/components/ui"
import { translate } from "@/shared/locales/helpers"

export default function Page() {
  return (
    <SectionWrapper className="flex flex-col gap-2 w-full h-full">
      <WithHeader
        title={translate["panel.launcher-releases"]()}
        subtitle={translate["panel.subtitles.releases"]()}
      />
      <Releases />
    </SectionWrapper>
  )
}
