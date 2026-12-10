import { reatomComponent, useUpdate } from "@reatom/npm-react"
import { usersState } from "./models/users.model"
import { UsersFilters } from "./users.filters"

const UsersFiltersScrollTop = reatomComponent(({ ctx }) => {
  const sort = ctx.spy(usersState.filters.sortBy)
  const asc = ctx.spy(usersState.filters.asc)

  useUpdate(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }, [sort, asc])

  return null
}, "UsersFiltersScrollTop")

export const UsersHeader = () => {
  return (
    <>
      <UsersFiltersScrollTop />
      <UsersFilters />
    </>
  )
}
