"use client"

import { useState } from "react"
import { trpc } from "@/lib/trpc/client"
import { DateRangePicker } from "./DateRangePicker"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip, Legend } from "recharts"

function getDefaultRange() {
  const end = new Date()
  const start = new Date()
  start.setMonth(start.getMonth() - 3)
  return {
    startDate: start.toISOString().split("T")[0],
    endDate: end.toISOString().split("T")[0],
  }
}

export function SatisfactionReport() {
  const [range, setRange] = useState(getDefaultRange)

  const { data, isLoading } = trpc.reports.satisfactionTrend.useQuery({
    startDate: new Date(range.startDate),
    endDate: new Date(range.endDate),
  })

  const supervisorData = data?.supervisorAvg
    ? [
        { subject: "คุณภาพสี", score: +data.supervisorAvg.paintQuality.toFixed(1) },
        { subject: "แผ่นตัวถัง", score: +data.supervisorAvg.panelAlignment.toFixed(1) },
        { subject: "ความตรงสี", score: +data.supervisorAvg.colorMatching.toFixed(1) },
        { subject: "ความสะอาด", score: +data.supervisorAvg.cleanliness.toFixed(1) },
        { subject: "ติดตั้งอะไหล่", score: +data.supervisorAvg.partInstallation.toFixed(1) },
        { subject: "คุณภาพรวม", score: +data.supervisorAvg.overallWorkmanship.toFixed(1) },
      ]
    : []

  const customerData = data?.customerAvg
    ? [
        { subject: "ระยะเวลา", score: +data.customerAvg.repairDuration.toFixed(1) },
        { subject: "คุณภาพงาน", score: +data.customerAvg.repairQuality.toFixed(1) },
        { subject: "ราคา", score: +data.customerAvg.priceFairness.toFixed(1) },
        { subject: "ตรงเวลา", score: +data.customerAvg.onTimeDelivery.toFixed(1) },
      ]
    : []

  return (
    <div className="space-y-4">
      <DateRangePicker startDate={range.startDate} endDate={range.endDate} onChange={setRange} />

      <div className="grid sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">จำนวนการประเมินจากหัวหน้า</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-8 w-20" /> : (
              <p className="text-2xl font-bold">{data?.supervisorCount ?? 0}</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">จำนวนการประเมินจากลูกค้า</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-8 w-20" /> : (
              <p className="text-2xl font-bold">{data?.customerCount ?? 0}</p>
            )}
          </CardContent>
        </Card>
      </div>

      {supervisorData.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">ประเมินโดยหัวหน้างาน (เฉลี่ย/5)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={supervisorData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
                <Radar name="คะแนน" dataKey="score" fill="#2563eb" fillOpacity={0.4} stroke="#2563eb" />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {customerData.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">ประเมินโดยลูกค้า (เฉลี่ย/5)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={customerData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
                <Radar name="คะแนน" dataKey="score" fill="#16a34a" fillOpacity={0.4} stroke="#16a34a" />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
