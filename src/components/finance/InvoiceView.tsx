"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { PaymentMethod } from "@prisma/client"
import { trpc } from "@/lib/trpc/client"
import { InvoiceStatusBadge } from "./InvoiceStatusBadge"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { PAYMENT_METHOD_LABELS } from "@/lib/constants/repair-types"
import { toThaiDate, toThaiDateTime } from "@/lib/thai-date"

const paymentSchema = z.object({
  amount: z.number({ coerce: true }).positive("จำนวนเงินต้องมากกว่า 0"),
  paymentMethod: z.nativeEnum(PaymentMethod),
  paidAt: z.string().min(1),
  referenceNumber: z.string().optional(),
  note: z.string().optional(),
})

type PaymentForm = z.infer<typeof paymentSchema>

export function InvoiceView({ claimId }: { claimId: string }) {
  const [showPaymentForm, setShowPaymentForm] = useState(false)
  const utils = trpc.useUtils()

  const { data: invoice, isLoading } = trpc.finance.getInvoiceByClaimId.useQuery({ claimId })

  const recordPayment = trpc.finance.recordPayment.useMutation({
    onSuccess: () => {
      toast.success("บันทึกการชำระเงินสำเร็จ")
      setShowPaymentForm(false)
      utils.finance.getInvoiceByClaimId.invalidate({ claimId })
      form.reset()
    },
    onError: (err) => toast.error(err.message),
  })

  const issueInvoice = trpc.finance.issueInvoice.useMutation({
    onSuccess: () => {
      toast.success("ออกใบแจ้งหนี้แล้ว")
      utils.finance.getInvoiceByClaimId.invalidate({ claimId })
    },
    onError: (err) => toast.error(err.message),
  })

  const form = useForm<PaymentForm>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      paymentMethod: PaymentMethod.CASH,
      paidAt: new Date().toISOString().split("T")[0],
    },
  })

  if (isLoading) return <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>

  if (!invoice) {
    return (
      <Card>
        <CardContent className="pt-6 text-center text-muted-foreground">
          ยังไม่มีใบแจ้งหนี้ — สร้างอัตโนมัติเมื่องานซ่อมเสร็จ
        </CardContent>
      </Card>
    )
  }

  const totalPaid = invoice.payments.reduce((s, p) => s + Number(p.amount), 0)
  const remaining = Number(invoice.grandTotal) - totalPaid

  function onPaymentSubmit(v: PaymentForm) {
    recordPayment.mutate({ ...v, invoiceId: invoice!.id, paidAt: new Date(v.paidAt) })
  }

  return (
    <div className="space-y-4">
      {/* Invoice summary */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-base">{invoice.invoiceNumber}</CardTitle>
            {invoice.issuedAt && <p className="text-xs text-muted-foreground">{toThaiDate(invoice.issuedAt)}</p>}
          </div>
          <InvoiceStatusBadge status={invoice.status} />
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">ค่าอะไหล่</span>
            <span>{Number(invoice.partsTotal).toLocaleString("th-TH")} บาท</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">รายการอื่นๆ</span>
            <span>{Number(invoice.otherTotal).toLocaleString("th-TH")} บาท</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">ค่าแรง</span>
            <span>{Number(invoice.laborCost).toLocaleString("th-TH")} บาท</span>
          </div>
          {Number(invoice.discountAmount) > 0 && (
            <div className="flex justify-between text-destructive">
              <span>ส่วนลด</span>
              <span>-{Number(invoice.discountAmount).toLocaleString("th-TH")} บาท</span>
            </div>
          )}
          {Number(invoice.vatRate) > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">VAT {Number(invoice.vatRate)}%</span>
              <span>{Number(invoice.vatAmount).toLocaleString("th-TH")} บาท</span>
            </div>
          )}
          <Separator />
          <div className="flex justify-between font-bold">
            <span>รวมทั้งหมด</span>
            <span>{Number(invoice.grandTotal).toLocaleString("th-TH")} บาท</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">ชำระแล้ว</span>
            <span className="text-green-700">{totalPaid.toLocaleString("th-TH")} บาท</span>
          </div>
          {remaining > 0 && (
            <div className="flex justify-between font-semibold text-destructive">
              <span>ยังค้างชำระ</span>
              <span>{remaining.toLocaleString("th-TH")} บาท</span>
            </div>
          )}
        </CardContent>
      </Card>

      {invoice.status === "DRAFT" && (
        <Button onClick={() => issueInvoice.mutate({ id: invoice.id })} disabled={issueInvoice.isPending}>
          ออกใบแจ้งหนี้
        </Button>
      )}

      {/* Payments */}
      {invoice.payments.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">ประวัติการชำระ</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {invoice.payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium">{Number(p.amount).toLocaleString("th-TH")} บาท</p>
                  <p className="text-xs text-muted-foreground">
                    {PAYMENT_METHOD_LABELS[p.paymentMethod as keyof typeof PAYMENT_METHOD_LABELS]} · {toThaiDateTime(p.paidAt)}
                    {p.referenceNumber && ` · ${p.referenceNumber}`}
                  </p>
                </div>
                {p.recordedBy && <span className="text-xs text-muted-foreground">{p.recordedBy.name}</span>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Add payment */}
      {remaining > 0 && invoice.status !== "DRAFT" && (
        <>
          {!showPaymentForm ? (
            <Button onClick={() => setShowPaymentForm(true)} variant="outline">
              + บันทึกการชำระเงิน
            </Button>
          ) : (
            <Card>
              <CardHeader><CardTitle className="text-base">บันทึกการชำระเงิน</CardTitle></CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onPaymentSubmit)} className="grid gap-3">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <FormField
                        control={form.control}
                        name="amount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>จำนวนเงิน (บาท)</FormLabel>
                            <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="paymentMethod"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>วิธีชำระ</FormLabel>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <FormControl><SelectTrigger><SelectValue>{PAYMENT_METHOD_LABELS[field.value as PaymentMethod] ?? field.value}</SelectValue></SelectTrigger></FormControl>
                              <SelectContent>
                                {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
                                  <SelectItem key={k} value={k}>{v}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="paidAt"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>วันที่ชำระ</FormLabel>
                            <FormControl><Input type="date" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="referenceNumber"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>เลขอ้างอิง</FormLabel>
                            <FormControl><Input placeholder="เลขที่โอน/เลขกรมธรรม์" {...field} /></FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button type="submit" disabled={recordPayment.isPending}>
                        {recordPayment.isPending ? "กำลังบันทึก..." : "บันทึก"}
                      </Button>
                      <Button type="button" variant="outline" onClick={() => setShowPaymentForm(false)}>
                        ยกเลิก
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
