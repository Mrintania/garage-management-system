"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { TransactionType } from "@prisma/client"
import { trpc } from "@/lib/trpc/client"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { Plus, Pencil, Trash2, TrendingUp, TrendingDown, Wallet, ChevronLeft, ChevronRight } from "lucide-react"
import { toThaiDate } from "@/lib/thai-date"
import { useSession } from "next-auth/react"

const INCOME_CATEGORIES = ["รายได้จากการซ่อม", "ค่าแรง", "ค่าอะไหล่", "รายได้อื่นๆ"]
const EXPENSE_CATEGORIES = ["ค่าน้ำ", "ค่าไฟ", "ค่าเช่า", "ค่าวัสดุสิ้นเปลือง", "ค่าเครื่องมือ", "ค่าจ้างพนักงาน", "ค่าขนส่ง", "ค่าโฆษณา", "ค่าใช้จ่ายอื่นๆ"]

const entrySchema = z.object({
  type: z.nativeEnum(TransactionType),
  category: z.string().min(1, "กรุณากรอกหมวดหมู่"),
  amount: z.number({ coerce: true }).positive("จำนวนเงินต้องมากกว่า 0"),
  description: z.string().optional(),
  date: z.string().min(1, "กรุณาเลือกวันที่"),
})

type EntryForm = z.infer<typeof entrySchema>

type LedgerEntry = {
  id: string
  type: TransactionType
  category: string
  amount: unknown
  description: string | null
  date: Date
  recordedBy: { name: string }
}

export function LedgerView() {
  const { data: session } = useSession()
  const isAdmin = session?.user?.role === "ADMIN"
  const [open, setOpen] = useState(false)
  const [editEntry, setEditEntry] = useState<LedgerEntry | null>(null)
  const [filterType, setFilterType] = useState<TransactionType | "ALL">("ALL")
  const [page, setPage] = useState(1)
  const utils = trpc.useUtils()

  const today = new Date()
  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split("T")[0]
  const lastOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split("T")[0]

  const { data, isLoading } = trpc.ledger.list.useQuery({
    type: filterType === "ALL" ? undefined : filterType,
    page,
    limit: 20,
  })

  const { data: summary } = trpc.ledger.summary.useQuery({
    startDate: firstOfMonth,
    endDate: lastOfMonth,
  })

  const create = trpc.ledger.create.useMutation({
    onSuccess: () => {
      toast.success("บันทึกรายการสำเร็จ")
      setOpen(false)
      utils.ledger.list.invalidate()
      utils.ledger.summary.invalidate()
      form.reset()
    },
    onError: (err) => toast.error(err.message),
  })

  const update = trpc.ledger.update.useMutation({
    onSuccess: () => {
      toast.success("แก้ไขสำเร็จ")
      setEditEntry(null)
      utils.ledger.list.invalidate()
      utils.ledger.summary.invalidate()
    },
    onError: (err) => toast.error(err.message),
  })

  const remove = trpc.ledger.delete.useMutation({
    onSuccess: () => {
      toast.success("ลบรายการสำเร็จ")
      utils.ledger.list.invalidate()
      utils.ledger.summary.invalidate()
    },
    onError: (err) => toast.error(err.message),
  })

  const form = useForm<EntryForm>({
    resolver: zodResolver(entrySchema),
    defaultValues: {
      type: TransactionType.INCOME,
      date: new Date().toISOString().split("T")[0],
    },
  })

  const editForm = useForm<EntryForm>({
    resolver: zodResolver(entrySchema),
  })

  const watchType = form.watch("type")
  const editWatchType = editForm.watch("type")

  function openEdit(entry: LedgerEntry) {
    setEditEntry(entry)
    editForm.reset({
      type: entry.type,
      category: entry.category,
      amount: Number(entry.amount),
      description: entry.description ?? "",
      date: new Date(entry.date).toISOString().split("T")[0],
    })
  }

  return (
    <div className="space-y-4">
      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-green-200">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="size-4 text-green-600" />
              <p className="text-xs text-muted-foreground">รายรับเดือนนี้</p>
            </div>
            <p className="text-lg font-bold text-green-700">
              {summary ? Number(summary.income).toLocaleString("th-TH") : "—"} ฿
            </p>
          </CardContent>
        </Card>
        <Card className="border-red-200">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 mb-1">
              <TrendingDown className="size-4 text-red-600" />
              <p className="text-xs text-muted-foreground">รายจ่ายเดือนนี้</p>
            </div>
            <p className="text-lg font-bold text-red-700">
              {summary ? Number(summary.expense).toLocaleString("th-TH") : "—"} ฿
            </p>
          </CardContent>
        </Card>
        <Card className={summary && summary.net >= 0 ? "border-blue-200" : "border-orange-200"}>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 mb-1">
              <Wallet className="size-4 text-blue-600" />
              <p className="text-xs text-muted-foreground">คงเหลือ</p>
            </div>
            <p className={`text-lg font-bold ${summary && summary.net >= 0 ? "text-blue-700" : "text-orange-700"}`}>
              {summary ? Number(summary.net).toLocaleString("th-TH") : "—"} ฿
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-3">
        <Select value={filterType} onValueChange={(v) => { setFilterType(v as TransactionType | "ALL"); setPage(1) }}>
          <SelectTrigger className="w-40">
            <SelectValue>
              {filterType === "ALL" ? "ทั้งหมด" : filterType === "INCOME" ? "รายรับ" : "รายจ่าย"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">ทั้งหมด</SelectItem>
            <SelectItem value="INCOME">รายรับ</SelectItem>
            <SelectItem value="EXPENSE">รายจ่าย</SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="size-4" /> เพิ่มรายการ
        </Button>
      </div>

      {/* List */}
      <Card>
        <CardContent className="pt-2">
          {isLoading ? (
            <div className="space-y-3 pt-2">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : data?.entries.length === 0 ? (
            <p className="text-center text-muted-foreground py-8 text-sm">ไม่มีรายการ</p>
          ) : (
            <div className="divide-y">
              {data?.entries.map((entry) => (
                <div key={entry.id} className="py-3 flex items-center gap-3">
                  <div className={`w-1 h-10 rounded-full shrink-0 ${entry.type === "INCOME" ? "bg-green-500" : "bg-red-500"}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm truncate">{entry.category}</p>
                      <Badge variant="outline" className={`text-[10px] shrink-0 ${entry.type === "INCOME" ? "border-green-600 text-green-700" : "border-red-600 text-red-700"}`}>
                        {entry.type === "INCOME" ? "รายรับ" : "รายจ่าย"}
                      </Badge>
                    </div>
                    {entry.description && <p className="text-xs text-muted-foreground truncate">{entry.description}</p>}
                    <p className="text-xs text-muted-foreground">{toThaiDate(entry.date)} · {entry.recordedBy.name}</p>
                  </div>
                  <p className={`font-semibold text-sm shrink-0 ${entry.type === "INCOME" ? "text-green-700" : "text-red-700"}`}>
                    {entry.type === "INCOME" ? "+" : "-"}{Number(entry.amount).toLocaleString("th-TH")} ฿
                  </p>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(entry as LedgerEntry)}>
                      <Pencil className="size-3.5" />
                    </Button>
                    {isAdmin && (
                      <Button variant="ghost" size="icon" onClick={() => remove.mutate({ id: entry.id })}>
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {data && data.pageCount > 1 && (
            <div className="flex items-center justify-between pt-3 border-t">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                <ChevronLeft className="size-4" />
              </Button>
              <p className="text-xs text-muted-foreground">หน้า {page} / {data.pageCount}</p>
              <Button variant="outline" size="sm" disabled={page === data.pageCount} onClick={() => setPage(p => p + 1)}>
                <ChevronRight className="size-4" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>เพิ่มรายการรายรับ/รายจ่าย</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit((v) => create.mutate(v))} className="grid gap-3">
              <FormField control={form.control} name="type" render={({ field }) => (
                <FormItem>
                  <FormLabel>ประเภท</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue>{field.value === "INCOME" ? "รายรับ" : "รายจ่าย"}</SelectValue>
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="INCOME">รายรับ</SelectItem>
                      <SelectItem value="EXPENSE">รายจ่าย</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )} />
              <FormField control={form.control} name="category" render={({ field }) => (
                <FormItem>
                  <FormLabel>หมวดหมู่</FormLabel>
                  <Select value={field.value ?? ""} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue>{field.value || "เลือกหมวดหมู่"}</SelectValue>
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(watchType === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map(c => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="amount" render={({ field }) => (
                <FormItem>
                  <FormLabel>จำนวนเงิน (บาท)</FormLabel>
                  <FormControl><Input type="number" min={0} step="0.01" placeholder="0.00" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="date" render={({ field }) => (
                <FormItem>
                  <FormLabel>วันที่</FormLabel>
                  <FormControl><Input type="date" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>รายละเอียด <span className="text-muted-foreground font-normal">(ไม่บังคับ)</span></FormLabel>
                  <FormControl><Input placeholder="รายละเอียดเพิ่มเติม" {...field} /></FormControl>
                </FormItem>
              )} />
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? "กำลังบันทึก..." : "บันทึก"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editEntry} onOpenChange={(o) => { if (!o) setEditEntry(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>แก้ไขรายการ</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit((v) => update.mutate({ id: editEntry!.id, ...v }))} className="grid gap-3">
              <FormField control={editForm.control} name="type" render={({ field }) => (
                <FormItem>
                  <FormLabel>ประเภท</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue>{field.value === "INCOME" ? "รายรับ" : "รายจ่าย"}</SelectValue>
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="INCOME">รายรับ</SelectItem>
                      <SelectItem value="EXPENSE">รายจ่าย</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )} />
              <FormField control={editForm.control} name="category" render={({ field }) => (
                <FormItem>
                  <FormLabel>หมวดหมู่</FormLabel>
                  <Select value={field.value ?? ""} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue>{field.value || "เลือกหมวดหมู่"}</SelectValue>
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(editWatchType === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map(c => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={editForm.control} name="amount" render={({ field }) => (
                <FormItem>
                  <FormLabel>จำนวนเงิน (บาท)</FormLabel>
                  <FormControl><Input type="number" min={0} step="0.01" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={editForm.control} name="date" render={({ field }) => (
                <FormItem>
                  <FormLabel>วันที่</FormLabel>
                  <FormControl><Input type="date" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={editForm.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>รายละเอียด <span className="text-muted-foreground font-normal">(ไม่บังคับ)</span></FormLabel>
                  <FormControl><Input placeholder="รายละเอียดเพิ่มเติม" {...field} /></FormControl>
                </FormItem>
              )} />
              <Button type="submit" disabled={update.isPending}>
                {update.isPending ? "กำลังบันทึก..." : "บันทึก"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
