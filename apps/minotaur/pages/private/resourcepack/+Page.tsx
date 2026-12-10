import { ResourcePacks } from "@/shared/components/app/private/system/resourcepack"
import { SectionWrapper, WithHeader } from "@/shared/components/app/private/shared/components/ui"
import { translate } from "@/shared/locales/helpers"

export default function Page() {
  return (
    <SectionWrapper className="flex flex-col gap-2 w-full h-full">
      <WithHeader
        title={translate["panel.resourcepacks"]()}
        subtitle={translate["panel.subtitles.resourcepack"]()}
      />
      <ResourcePacks />
    </SectionWrapper>
  )
}
