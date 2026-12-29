import { UsersViewer } from "./models/users.model"
import { Users, UsersAutoLoad, UsersItemMenu, UsersLoadMoreError } from "./users.list"
import { UsersDrawer } from "./users.drawer"

export const UsersBody = () => {
  return (
    <div className="flex flex-col">
      <Users />
      <UsersLoadMoreError />
      <UsersAutoLoad />
      <UsersViewer />
      <UsersItemMenu />
      <UsersDrawer />
    </div>
  )
}
