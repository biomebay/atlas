import { UsersViewer } from "./models/users.model"
import { Users, UsersAutoLoad, UsersItemMenu, UsersLoadMoreError } from "./users.list"

export const UsersBody = () => {
  return (
    <div className="flex flex-col">
      <Users />
      <UsersLoadMoreError />
      <UsersAutoLoad />
      <UsersViewer />
      <UsersItemMenu />
    </div>
  )
}
