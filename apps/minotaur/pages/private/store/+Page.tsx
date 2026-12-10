import { reatomComponent } from "@reatom/npm-react"
import {
  Components, StoreFilters, StoreHeader, Wrapper,
} from "@/shared/components/app/private/economy/store"
import { storeState } from "@/shared/components/app/private/economy/models/store.model"

export default reatomComponent(({ ctx }) => {
  const target = ctx.spy(storeState.searchParamTarget)

  return (
    <Wrapper>
      <StoreHeader />
      {target === "view" && <StoreFilters />}
      <Components />
    </Wrapper>
  )
}, "StorePage")
