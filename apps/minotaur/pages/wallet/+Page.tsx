import { WalletView } from "@/shared/components/app/wallet/components/wallet-view"
import { balance } from "@/shared/components/app/wallet/models/balance.model"
import { createPageModel } from "@/shared/lib/events"
import { useAtom } from "@reatom/npm-react"

const page = createPageModel({
  name: "wallet",
  hooks: {
    onConnect: (ctx) => {
      balance.fetch(ctx)
    }
  }
})

export default function Page() {
  useAtom(page.dataAtom);

  return <WalletView />
}
