import { UserManagement } from "@/components/users/UserManagement"

export default function UsersPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">จัดการผู้ใช้งาน</h1>
      <UserManagement />
    </div>
  )
}
