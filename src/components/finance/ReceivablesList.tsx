"use client"

import { trpc } from "@/lib/trpc/client"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { toThaiDate } from "@/lib/thai-date"

export function ReceivablesList() {
  const { data, isLoading } = trpc.finance.getReceivables.useQuery()

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
      </div>
    )
  }

  if (!data || data.length === 0) {
    return <p className="text-center text-muted-foreground py-10">ไม่มีลูกหนี้ค้างชำระ</p>
  }

  const totalOwed = data.reduce((s, r) => s + r.totalOwed, 0)

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>บริษัทประกัน</TableHead>
              <TableHead className="text-center">จำนวนใบ</TableHead>
              <TableHead className="text-right">ยอดค้างชำระ (บาท)</TableHead>
              <TableHead>ค้างมาตั้งแต่</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => (
              <TableRow key={row.insurer.id}>
                <TableCell className="font-medium">{row.insurer.nameTh}</TableCell>
                <TableCell className="text-center">{row.count}</TableCell>
                <TableCell className="text-right font-semibold text-destructive">
                  {row.totalOwed.toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {toThaiDate(row.oldestDate)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex justify-end">
        <p className="text-sm font-semibold">
          รวมทั้งหมด:{" "}
          <span className="text-destructive text-base">{totalOwed.toLocaleString("th-TH", { minimumFractionDigits: 2 })}</span>{" "}
          บาท
        </p>
      </div>
    </div>
  )
}
