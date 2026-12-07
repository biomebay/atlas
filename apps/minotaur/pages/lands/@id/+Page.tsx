import { LandDetails, LandGallery, LandHead, LandLinks, LandMembers, LandSimilar } from "@/shared/components/app/land/components/land"
import { LandBannerWithEditing } from "@/shared/components/app/land/components/land-banner"

export default function Page() {
  return (
    <div className="flex flex-col xl:flex-row items-start gap-6 w-full h-full relative">
      <div className="flex flex-col gap-6 w-full xl:w-3/4 h-full">
        <div className="flex items-start gap-3 xl:gap-6 w-full h-full">
          <LandBannerWithEditing />
          <div className="flex flex-col gap-2 w-full h-full">
            <LandHead />
            <LandDetails />
          </div>
        </div>
        <LandGallery />
      </div>
      <div className="flex flex-col gap-6 w-full xl:w-1/4 sticky top-2 h-full">
        <LandLinks />
        <LandMembers />
        <LandSimilar />
      </div>
    </div>
  )
}