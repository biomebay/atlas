import { useData } from "vike-solid/useData";
import { MainWrapperPage } from "@/shared/ui/main-wrapper";
import { HeroSection } from "../index/(components)/hero";
import { JoinSection } from "../index/(components)/join";
import { NewsSection } from "../index/(components)/news";
import { CommunitySection } from "../index/(components)/community";
import { FaqSection } from "../index/(components)/faq";
import { SpawnSection } from "../index/(components)/spawn";
import { SocialsSectionV2 } from "./(components)/socials-v2";
import { useAtomAccessor } from "@/shared/lib/utils";
import { siteEdit } from "@/shared/models/site-edit.model";
import { resolveSpawnSlides } from "../index/(models)/spawn-carousel.model";
import { asBlocks, asSectionsContent, type HomeContent } from "@/shared/api/site";
import { EditProvider } from "@/shared/components/edit/edit-provider";
import { PageEdit } from "@/shared/components/edit/page-edit";
import type { Data } from "./+data";
import { FeaturesSectionV2 } from "./(components)/features-v2";

export default function Page() {
  const pageData = useData<Data>();
  const editing = useAtomAccessor(siteEdit.active);

  return (
    <MainWrapperPage
      variant="with_section"
      class={editing() ? "landing-page landing-page-v2 pb-24" : "landing-page landing-page-v2"}
    >
      <EditProvider
        page="home"
        locale={pageData.locale}
        canEdit={Boolean(pageData.canEdit)}
        canPublish={Boolean(pageData.canPublish)}
        build={(content) => ({
          kind: "home",
          slides: resolveSpawnSlides(content as HomeContent | null).map(({ imageKey, alt }) => ({ imageKey, alt })),
          sections: asSectionsContent(content),
          blocks: asBlocks(content),
        })}
      />
      <HeroSection />
      <JoinSection motion />
      <FeaturesSectionV2 />
      <NewsSection />
      <SpawnSection motion />
      <CommunitySection />
      <FaqSection />
      <SocialsSectionV2 />
      <PageEdit page="home" kind="home" content={pageData.content} canEdit={pageData.canEdit} editing={editing} />
    </MainWrapperPage>
  );
}
