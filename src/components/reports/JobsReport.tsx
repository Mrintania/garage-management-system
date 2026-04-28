"use client"

import { useState } from "react"
import { trpc } from "@/lib/trpc/client"
import { DateRangePicker } from "./DateRangePicker"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CLAIM_STATUS_LABELS } from "@/lib/constants/status-labels"
import { REPAIR_TYPE_LABELS } from "@/lib/constants/repair-types"
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts"

const COLORS = ["#2563eb", "#16a34a", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4"]

function getDefaultRange() {
  const end = new Date()
  const start = new Date()
  start.setMonth(start.getMonth() - 3)
  return {
    startDate: start.toISOString().split("T")[0],
    endDate: end.toISOString().split("T")[0],
  }
}

export function JobsReport() {
  const [range, setRange] = useState(getDefaultRange)

  const { data, isLoading } = trpc.reports.jobStats.useQuery({
    startDate: new Date(range.startDate),
    endDate: new Date(range.endDate),
  })

  const statusData = data?.byStatus
    .filter((s) => s.count > 0)
    .map((s) => ({ name: CLAIM_STATUS_LABELS[s.status as keyof typeof CLAIM_STATUS_LABELS] ?? s.status, value: s.count })) ?? []

  const repairData = data?.byRepairType
    .map((r) => ({ name: REPAIR_TYPE_LABELS[r.type as keyof typeof REPAIR_TYPE_LABELS] ?? r.type, value: r.count }))
    .sort((a, b) => b.value - a.value) ?? []

  return (
    <div className="space-y-4">
      <DateRangePicker startDate={range.startDate} endDate={range.endDate} onChange={setRange} />

      <div className="grid sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">จำนวนงานทั้งหมด</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-8 w-20" /> : (
              <p className="text-2xl font-bold">{data?.total ?? 0} <span className="text-sm font-normal text-muted-foreground">งาน</span></p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">เวลาซ่อมเฉลี่ย</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-8 w-20" /> : (
              <p className="text-2xl font-bold">{data?.avgRepairDays ?? 0} <span className="text-sm font-normal text-muted-foreground">วัน</span></p>
            )}
          </CardContent>
        </Card>
      </div>

      {statusData.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">สัดส่วนสถานะงาน</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {repairData.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">ประเภทงานซ่อม</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {repairData.map((r, i) => (
                <div key={r.name} className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-sm shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                  <span className="text-sm flex-1">{r.name}</span>
                  <span className="text-sm font-medium">{r.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
