"use client"

import { useState } from "react"
import { trpc } from "@/lib/trpc/client"
import { DateRangePicker } from "./DateRangePicker"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

function getDefaultRange() {
  const end = new Date()
  const start = new Date()
  start.setMonth(start.getMonth() - 3)
  return {
    startDate: start.toISOString().split("T")[0],
    endDate: end.toISOString().split("T")[0],
  }
}

export function ProfitReport() {
  const [range, setRange] = useState(getDefaultRange)

  const { data, isLoading } = trpc.reports.profitSummary.useQuery({
    startDate: new Date(range.startDate),
    endDate: new Date(range.endDate),
  })

  const stats = data
    ? [
        { label: "รายได้รวม", value: data.revenue, color: "text-blue-600" },
        { label: "ต้นทุนรวม", value: data.cost, color: "text-red-600" },
        { label: "กำไรขั้นต้น", value: data.grossProfit, color: data.grossProfit >= 0 ? "text-green-600" : "text-destructive" },
        { label: "อัตรากำไร", value: `${data.margin.toFixed(1)}%`, color: "text-purple-600", isPercent: true },
      ]
    : []

  return (
    <div className="space-y-4">
      <DateRangePicker startDate={range.startDate} endDate={range.endDate} onChange={setRange} />
      <div className="grid sm:grid-cols-2 gap-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)
          : stats.map((s) => (
              <Card key={s.label}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-muted-foreground">{s.label}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className={`text-2xl font-bold ${s.color}`}>
                    {s.isPercent ? s.value : `${Number(s.value).toLocaleString("th-TH")}`}
                    {!s.isPercent && <span className="text-sm font-normal text-muted-foreground ml-1">บาท</span>}
                  </p>
                </CardContent>
              </Card>
            ))}
      </div>
    </div>
  )
}
