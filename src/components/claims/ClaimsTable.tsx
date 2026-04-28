"use client"

import { useState } from "react"
import Link from "next/link"
import { trpc } from "@/lib/trpc/client"
import { ClaimStatus } from "@prisma/client"
import { CLAIM_STATUS_LABELS } from "@/lib/constants/status-labels"
import { ClaimStatusBadge } from "./ClaimStatusBadge"
import { Input } from "@/components/ui/input"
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
import { Search, ChevronLeft, ChevronRight } from "lucide-react"

export function ClaimsTable() {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<ClaimStatus | "ALL">("ALL")
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState("")

  const { data, isLoading } = trpc.claim.list.useQuery({
    search: search || undefined,
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    page,
    limit: 20,
  })

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    setSearch(searchInput)
    setPage(1)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearch} className="flex gap-2 flex-1">
          <Input
            placeholder="ค้นหาเลขเคลม, ทะเบียน, ชื่อลูกค้า..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" variant="outline" size="icon">
            <Search className="size-4" />
          </Button>
        </form>
        <Select
          value={statusFilter}
          onValueChange={(v) => {
            setStatusFilter(v as ClaimStatus | "ALL")
            setPage(1)
          }}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="สถานะทั้งหมด" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">สถานะทั้งหมด</SelectItem>
            {Object.entries(CLAIM_STATUS_LABELS).map(([key, label]) => (
              <SelectItem key={key} value={key}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>เลขเคลม</TableHead>
              <TableHead>วันที่เปิด</TableHead>
              <TableHead>ทะเบียน</TableHead>
              <TableHead>รุ่นรถ</TableHead>
              <TableHead>ลูกค้า</TableHead>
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
              : data?.items.map((claim) => (
                  <TableRow key={claim.id} className="cursor-pointer hover:bg-muted/50">
                    <TableCell>
                      <Link href={`/claims/${claim.id}`} className="font-medium text-primary hover:underline">
                        {claim.claimNumber}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {toThaiDate(claim.openDate)}
                    </TableCell>
                    <TableCell className="font-medium">{claim.licensePlate}</TableCell>
                    <TableCell className="text-sm">
                      {claim.brand?.nameTh ?? claim.customBrand ?? "-"}{" "}
                      {claim.carModel?.nameTh ?? claim.customModel ?? ""}
                    </TableCell>
                    <TableCell className="text-sm">{claim.customerName ?? "-"}</TableCell>
                    <TableCell><ClaimStatusBadge status={claim.status} /></TableCell>
                  </TableRow>
                ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {isLoading
          ? Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-lg border bg-card p-4 space-y-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-48" />
              </div>
            ))
          : data?.items.map((claim) => (
              <Link key={claim.id} href={`/claims/${claim.id}`}>
                <div className="rounded-lg border bg-card p-4 space-y-2 hover:bg-muted/50">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{claim.claimNumber}</span>
                    <ClaimStatusBadge status={claim.status} />
                  </div>
                  <div className="text-sm text-muted-foreground">
                    ทะเบียน: <span className="text-foreground font-medium">{claim.licensePlate}</span>
                  </div>
                  {claim.customerName && (
                    <div className="text-sm text-muted-foreground">
                      ลูกค้า: {claim.customerName}
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground">{toThaiDate(claim.openDate)}</div>
                </div>
              </Link>
            ))}
      </div>

      {/* Pagination */}
      {data && data.pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            ทั้งหมด {data.total} รายการ
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="flex items-center text-sm px-2">
              {page} / {data.pages}
            </span>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
              disabled={page === data.pages}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
