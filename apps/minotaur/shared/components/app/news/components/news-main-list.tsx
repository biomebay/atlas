import { reatomComponent } from "@reatom/npm-react"
import { Typography } from "@/shared/ui/typography"
import { Link } from "@/shared/components/config/link/link"
import { EmptyState } from "@/shared/ui/empty-state"
import { tv } from "tailwind-variants"
import { newsState, type PublicNewsSingle } from "../models/news.model"
import { isEmptyArray } from "@/shared/lib/utils"
import { createLink } from "@/shared/components/config/link/link.model"
import { translate } from "@/shared/locales/helpers"
import { CardWithBorder } from "@/shared/ui/card-with-border"

const newsItemVariant = tv({
  base: `
    flex flex-col flex-shrink-0 md:flex-[0_0_calc((100%/2)-0.5rem)] w-full lg:flex-1
    h-57 sm:h-72 overflow-hidden
  `,
  slots: {
    img: `object-cover h-[148px] sm:h-[200px]`,
    content: `flex flex-col gap-1 justify-between p-3 sm:p-4 w-full`
  }
})

const NewsItem = ({ id, title, imageUrl }: PublicNewsSingle) => {
  return (
    <CardWithBorder contentClassName={newsItemVariant().base()}>
      <img
        draggable={false}
        src={imageUrl!}
        alt=""
        width={1920}
        loading="lazy"
        height={1080}
        className={newsItemVariant().img()}
      />
      <div className={newsItemVariant().content()}>
        <Typography className="text-lg font-semibold text-nowrap truncate">
          {title}
        </Typography>
        <Link href={createLink("news", id)} className="w-fit">
          <Typography className="text-neutral-400">
            {translate["shared.news.single.showMore"]()}
          </Typography>
        </Link>
      </div>
    </CardWithBorder>
  )
}

export const NewsList = reatomComponent(({ ctx }) => {
  const data = ctx.spy(newsState.data)

  if (!data || isEmptyArray(data)) {
    return <EmptyState icon="sprite:book" title={translate["shared.empty"]()} />
  }

  return data.map(news => <NewsItem key={news.id} {...news} />)
}, "NewsList")
