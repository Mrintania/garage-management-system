"use client"

import { useState } from "react"
import Link from "next/link"
import { trpc } from "@/lib/trpc/client"
import { InvoiceStatus } from "@prisma/client"
import { INVOICE_STATUS_LABELS } from "@/lib/constants/status-labels"
import { InvoiceStatusBadge } from "./InvoiceStatusBadge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { toThaiDate } from "@/lib/thai-date"
import { ChevronLeft, ChevronRight } from "lucide-react"

export function InvoiceList() {
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | "ALL">("ALL")
  const [page, setPage] = useState(1)

  const { data, isLoading } = trpc.finance.listInvoices.useQuery({
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    page,
    limit: 20,
  })

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Select
          value={statusFilter}
          onValueChange={(v) => {
            setStatusFilter(v as InvoiceStatus | "ALL")
            setPage(1)
          }}
        >
          <SelectTrigger className="w-48">
            <SelectValue placeholder="ทุกสถานะ" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">ทุกสถานะ</SelectItem>
            {Object.entries(INVOICE_STATUS_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>เลขที่</TableHead>
              <TableHead>ใบเคลม</TableHead>
              <TableHead>ทะเบียน</TableHead>
              <TableHead className="text-right">ยอดรวม (บาท)</TableHead>
              <TableHead>วันที่</TableHead>
              <TableHead>สถานะ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-5 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              : data?.items.length === 0
              ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-10">
                    ไม่พบรายการ
                  </TableCell>
                </TableRow>
              )
              : data?.items.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell>
                      <Link
                        href={`/claims/${inv.claimId}/invoice`}
                        className="font-medium text-primary hover:underline"
                      >
                        {inv.invoiceNumber}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm">{inv.claim.claimNumber}</TableCell>
                    <TableCell className="text-sm">{inv.claim.licensePlate}</TableCell>
                    <TableCell className="text-right font-medium">
                      {Number(inv.grandTotal).toLocaleString("th-TH")}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {inv.issuedAt ? toThaiDate(inv.issuedAt) : "-"}
                    </TableCell>
                    <TableCell><InvoiceStatusBadge status={inv.status} /></TableCell>
                  </TableRow>
                ))}
          </TableBody>
        </Table>
      </div>

      {data && data.pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">ทั้งหมด {data.total} รายการ</p>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
              <ChevronLeft className="size-4" />
            </Button>
            <span className="flex items-center text-sm px-2">{page} / {data.pages}</span>
            <Button variant="outline" size="icon" onClick={() => setPage((p) => Math.min(data.pages, p + 1))} disabled={page === data.pages}>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
