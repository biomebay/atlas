import { Tasks } from "@/shared/components/app/tasks/components/tasks"
import { tasksFetch } from "@/shared/components/app/tasks/models/tasks.model"
import { createPageModel } from "@/shared/lib/events"
import { useAtom } from "@reatom/npm-react"

const page = createPageModel({
  name: "tasks",
  hooks: {
    onConnect: (ctx) => {
      tasksFetch(ctx)
    }
  }
})

export default function Page() {
  useAtom(page.dataAtom);

  return (
    <div className="w-full">
      <Tasks />
    </div>
  )
}
