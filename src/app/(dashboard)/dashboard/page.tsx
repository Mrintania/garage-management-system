import { auth } from "@/server/auth"
import { db } from "@/server/db"
import { ClaimStatus } from "@prisma/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ClipboardList, Wrench, CheckCircle, Clock } from "lucide-react"

export default async function DashboardPage() {
  const session = await auth()

  const [total, inRepair, completed, pending] = await Promise.all([
    db.claim.count(),
    db.claim.count({ where: { status: ClaimStatus.IN_REPAIR } }),
    db.claim.count({ where: { status: ClaimStatus.COMPLETED } }),
    db.claim.count({
      where: { status: { in: [ClaimStatus.OPENED, ClaimStatus.PURCHASING, ClaimStatus.PARTS_ARRIVED] } },
    }),
  ])

  const stats = [
    { label: "ใบเคลมทั้งหมด", value: total, icon: ClipboardList, color: "text-blue-600" },
    { label: "กำลังซ่อม", value: inRepair, icon: Wrench, color: "text-orange-600" },
    { label: "ซ่อมเสร็จแล้ว", value: completed, icon: CheckCircle, color: "text-green-600" },
    { label: "รอดำเนินการ", value: pending, icon: Clock, color: "text-yellow-600" },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">สวัสดี, {session?.user?.name}</h1>
        <p className="text-muted-foreground text-sm mt-1">ภาพรวมระบบจัดการอู่ซ่อมรถ</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <stat.icon className={`size-4 ${stat.color}`} />
                {stat.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
