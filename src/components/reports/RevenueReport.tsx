"use client"

import { useState } from "react"
import { trpc } from "@/lib/trpc/client"
import { DateRangePicker } from "./DateRangePicker"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { PAYMENT_TYPE_LABELS } from "@/lib/constants/repair-types"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts"

function getDefaultRange() {
  const end = new Date()
  const start = new Date()
  start.setMonth(start.getMonth() - 3)
  return {
    startDate: start.toISOString().split("T")[0],
    endDate: end.toISOString().split("T")[0],
  }
}

export function RevenueReport() {
  const [range, setRange] = useState(getDefaultRange)

  const { data, isLoading } = trpc.reports.revenueSummary.useQuery({
    startDate: new Date(range.startDate),
    endDate: new Date(range.endDate),
  })

  const chartData = data
    ? Object.entries(data.byPaymentType).map(([type, amount]) => ({
        name: PAYMENT_TYPE_LABELS[type as keyof typeof PAYMENT_TYPE_LABELS] ?? type,
        รายได้: amount,
      }))
    : []

  return (
    <div className="space-y-4">
      <DateRangePicker startDate={range.startDate} endDate={range.endDate} onChange={setRange} />

      <div className="grid sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">รายได้รวม</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-8 w-32" /> : (
              <p className="text-2xl font-bold">
                {(data?.total ?? 0).toLocaleString("th-TH")} <span className="text-sm font-normal text-muted-foreground">บาท</span>
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">จำนวนใบแจ้งหนี้ที่ชำระแล้ว</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-8 w-20" /> : (
              <p className="text-2xl font-bold">{data?.count ?? 0} <span className="text-sm font-normal text-muted-foreground">ใบ</span></p>
            )}
          </CardContent>
        </Card>
      </div>

      {chartData.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">รายได้ตามประเภทการชำระ</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v: number) => [`${v.toLocaleString("th-TH")} บาท`, "รายได้"]} />
                <Bar dataKey="รายได้" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
