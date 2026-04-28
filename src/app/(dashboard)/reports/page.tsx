import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart3, TrendingUp, Wrench, Users, Star } from "lucide-react"

const reports = [
  { href: "/reports/revenue", label: "รายได้", desc: "รายได้รวมตามช่วงเวลา", icon: BarChart3 },
  { href: "/reports/profit", label: "กำไร", desc: "กำไร/ขาดทุน รายได้ vs ต้นทุน", icon: TrendingUp },
  { href: "/reports/jobs", label: "งานซ่อม", desc: "สถิติงานซ่อม สถานะ และประเภท", icon: Wrench },
  { href: "/reports/mechanics", label: "ประสิทธิภาพช่าง", desc: "จำนวนงาน เวลาเฉลี่ย คะแนน", icon: Users },
  { href: "/reports/satisfaction", label: "ความพึงพอใจ", desc: "คะแนนประเมินจากหัวหน้า/ลูกค้า", icon: Star },
]

export default function ReportsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">รายงาน</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {reports.map((r) => (
          <Link key={r.href} href={r.href}>
            <Card className="hover:bg-muted/50 cursor-pointer transition-colors h-full">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <r.icon className="size-5 text-muted-foreground" />
                  {r.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{r.desc}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
