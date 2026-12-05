import { NewsHeader, NewsList } from "@/shared/components/app/news/components/news-list";
import { NewsFilters } from "@/shared/components/app/news/components/news-list-filters";
import { news, NewsViewer } from "@/shared/components/app/news/models/news-list.model";
import { createPageModel } from "@/shared/lib/events";
import { useAtom } from "@reatom/npm-react";

const page = createPageModel({
  name: "news-list",
  hooks: {
    onConnect: (ctx) => {
      news.fetch(ctx)
    },
  }
})

export default function Page() {
  const [_] = useAtom(page.dataAtom);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 py-6 px-4">
      <NewsHeader />
      <NewsFilters />
      <NewsList />
      <NewsViewer />
    </div>
  )
}
