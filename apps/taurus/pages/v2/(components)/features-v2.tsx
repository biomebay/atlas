import { Show } from "solid-js";
import { Link } from "@/shared/components/link";
import { sectionVariant } from "@/shared/styles/variants";
import { translate } from "@/shared/locales/helpers";
import { IdeasNav } from "../../index/(components)/gameplay";
import { BlockControls, BlockTitle, useBlockHidden } from "@/shared/components/edit/section-block";
import { IdeaPreviewCardV2 } from "./idea-preview-card-v2";

export const FeaturesSectionV2 = () => {
  const hidden = useBlockHidden("features");

  return (
    <Show when={!hidden()}>
      <div id="features" class={sectionVariant()}>
        <div class="flex flex-col items-center mx-auto responsive gap-6 justify-center relative">
          <div class="w-full flex justify-center" data-v2-reveal>
            <BlockTitle
              id="features"
              fallback={translate["features.title"]()}
              class="text-xl text-center sm:text-3xl lg:text-4xl"
            />
          </div>
          <BlockControls id="features" />
          <div class="w-full flex justify-center" data-v2-reveal>
            <IdeasNav motion />
          </div>
          <div class="w-full flex justify-center" data-v2-reveal>
            <IdeaPreviewCardV2 />
          </div>
          <div data-v2-reveal>
            <Link href="/servers" class="w-fit">
              <span class="button inline-flex items-center px-4 py-2 text-sm font-semibold text-white">
                {translate["features.more"]()}
              </span>
            </Link>
          </div>
        </div>
      </div>
    </Show>
  );
};
