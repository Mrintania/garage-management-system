"use client"

import { useState } from "react"
import { trpc } from "@/lib/trpc/client"
import { DateRangePicker } from "./DateRangePicker"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { StarRating } from "@/components/evaluation/StarRating"

function getDefaultRange() {
  const end = new Date()
  const start = new Date()
  start.setMonth(start.getMonth() - 3)
  return {
    startDate: start.toISOString().split("T")[0],
    endDate: end.toISOString().split("T")[0],
  }
}

export function MechanicsReport() {
  const [range, setRange] = useState(getDefaultRange)

  const { data, isLoading } = trpc.reports.mechanicStats.useQuery({
    startDate: new Date(range.startDate),
    endDate: new Date(range.endDate),
  })

  return (
    <div className="space-y-4">
      <DateRangePicker startDate={range.startDate} endDate={range.endDate} onChange={setRange} />

      <Card>
        <CardContent className="pt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ช่าง</TableHead>
                <TableHead className="text-center">งานทั้งหมด</TableHead>
                <TableHead className="text-center">เสร็จแล้ว</TableHead>
                <TableHead className="text-center">เวลาเฉลี่ย (วัน)</TableHead>
                <TableHead>คะแนนเฉลี่ย</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading
                ? Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 5 }).map((_, j) => (
                        <TableCell key={j}><Skeleton className="h-5 w-full" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                : !data || data.length === 0
                ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      ไม่มีข้อมูล
                    </TableCell>
                  </TableRow>
                )
                : data.map((row) => (
                    <TableRow key={row.mechanic.id}>
                      <TableCell className="font-medium">{row.mechanic.name}</TableCell>
                      <TableCell className="text-center">{row.jobCount}</TableCell>
                      <TableCell className="text-center">{row.completedCount}</TableCell>
                      <TableCell className="text-center">{row.avgDays}</TableCell>
                      <TableCell>
                        {row.avgEvalScore
                          ? <div className="flex items-center gap-1">
                              <StarRating value={Math.round(row.avgEvalScore)} onChange={() => {}} readOnly size="sm" />
                              <span className="text-xs text-muted-foreground">({row.avgEvalScore.toFixed(1)})</span>
                            </div>
                          : <span className="text-muted-foreground text-sm">-</span>}
                      </TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
