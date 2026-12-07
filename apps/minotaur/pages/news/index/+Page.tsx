import { NewsHeader, NewsList } from "@/shared/components/app/news/components/news-list";
import { NewsFilters } from "@/shared/components/app/news/components/news-list-filters";
import { news, NewsViewer } from "@/shared/components/app/news/models/news-list.model";
import { createPageModel } from "@/shared/lib/events";
import { getStaticImage } from "@/shared/lib/helpers";
import { PageHeaderImage } from "@/shared/ui/header-image";
import { useAtom } from "@reatom/npm-react";

const newsImage = getStaticImage("arts/wide.jpg")

const page = createPageModel({
  name: "news-list",
  hooks: {
    onConnect: (ctx) => {
      news.fetch(ctx)
    },
  }
})

export default function Page() {
  useAtom(page.dataAtom);

  return (
    <div className="flex flex-col gap-6 w-full">
      <PageHeaderImage img={newsImage} />
      <NewsHeader />
      <NewsFilters />
      <NewsList />
      <NewsViewer />
    </div>
  )
}
