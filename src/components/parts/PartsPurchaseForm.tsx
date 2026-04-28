"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { RepairType, LaborType, PurchaseChannel } from "@prisma/client"
import { trpc } from "@/lib/trpc/client"
import { REPAIR_TYPE_LABELS, LABOR_TYPE_LABELS, PURCHASE_CHANNEL_LABELS } from "@/lib/constants/repair-types"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Plus, Trash2, Check } from "lucide-react"

const partsSchema = z.object({
  repairTypes: z.array(z.nativeEnum(RepairType)).min(1, "เลือกอย่างน้อย 1 ประเภทงาน"),
  laborType: z.nativeEnum(LaborType),
  laborCost: z.number({ coerce: true }).min(0),
  notes: z.string().optional(),
  partsItems: z.array(z.object({
    partName: z.string().min(1, "กรุณากรอกชื่ออะไหล่"),
    quantity: z.number({ coerce: true }).int().positive("จำนวนต้องมากกว่า 0"),
    pricePerUnit: z.number({ coerce: true }).positive("ราคาต้องมากกว่า 0"),
    purchaseChannel: z.nativeEnum(PurchaseChannel),
    channelNote: z.string().optional(),
  })),
  otherItems: z.array(z.object({
    itemName: z.string().min(1, "กรุณากรอกชื่อรายการ"),
    price: z.number({ coerce: true }).min(0),
  })),
})

type PartsFormValues = z.infer<typeof partsSchema>

export function PartsPurchaseForm({ claimId }: { claimId: string }) {
  const router = useRouter()
  const utils = trpc.useUtils()

  const { data: existing, isLoading } = trpc.parts.getByClaimId.useQuery({ claimId })
  const { data: partsData } = trpc.parts.getByClaimId.useQuery({ claimId })

  const upsert = trpc.parts.upsert.useMutation({
    onSuccess: () => {
      toast.success("บันทึกข้อมูลอะไหล่สำเร็จ")
      utils.parts.getByClaimId.invalidate({ claimId })
    },
    onError: (err) => toast.error(err.message),
  })

  const markArrived = trpc.parts.markPartArrived.useMutation({
    onSuccess: () => utils.parts.getByClaimId.invalidate({ claimId }),
    onError: (err) => toast.error(err.message),
  })

  const form = useForm<PartsFormValues>({
    resolver: zodResolver(partsSchema),
    defaultValues: {
      repairTypes: [],
      laborType: LaborType.LUMP_SUM,
      laborCost: 0,
      partsItems: [{ partName: "", quantity: 1, pricePerUnit: 0, purchaseChannel: PurchaseChannel.PARTS_SHOP }],
      otherItems: [],
    },
  })

  const { fields: partsFields, append: appendPart, remove: removePart } = useFieldArray({
    control: form.control,
    name: "partsItems",
  })

  const { fields: otherFields, append: appendOther, remove: removeOther } = useFieldArray({
    control: form.control,
    name: "otherItems",
  })

  useEffect(() => {
    if (existing) {
      form.reset({
        repairTypes: existing.repairTypes as RepairType[],
        laborType: existing.laborType,
        laborCost: Number(existing.laborCost),
        notes: existing.notes ?? "",
        partsItems: existing.partsItems.map((p) => ({
          partName: p.partName,
          quantity: p.quantity,
          pricePerUnit: Number(p.pricePerUnit),
          purchaseChannel: p.purchaseChannel,
          channelNote: p.channelNote ?? "",
        })),
        otherItems: existing.otherItems.map((o) => ({
          itemName: o.itemName,
          price: Number(o.price),
        })),
      })
    }
  }, [existing])

  function onSubmit(values: PartsFormValues) {
    upsert.mutate({
      claimId,
      ...values,
      partsItems: values.partsItems.map((p, i) => ({ ...p, sequence: i + 1 })),
    })
  }

  const watchedParts = form.watch("partsItems")
  const watchedOther = form.watch("otherItems")
  const laborCost = form.watch("laborCost") || 0
  const partsTotal = watchedParts.reduce((s, p) => s + (Number(p.quantity) * Number(p.pricePerUnit)), 0)
  const otherTotal = watchedOther.reduce((s, o) => s + Number(o.price), 0)
  const grandTotal = partsTotal + otherTotal + Number(laborCost)

  if (isLoading) return <div className="text-center py-8 text-muted-foreground">กำลังโหลด...</div>

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {/* Repair types */}
        <Card>
          <CardHeader><CardTitle className="text-base">ประเภทงานซ่อม</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Object.entries(REPAIR_TYPE_LABELS).map(([key, label]) => {
                const checked = form.watch("repairTypes").includes(key as RepairType)
                return (
                  <label key={key} className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(v) => {
                        const current = form.getValues("repairTypes")
                        if (v) {
                          form.setValue("repairTypes", [...current, key as RepairType])
                        } else {
                          form.setValue("repairTypes", current.filter((r) => r !== key))
                        }
                      }}
                    />
                    <span className="text-sm">{label}</span>
                  </label>
                )
              })}
            </div>
            {form.formState.errors.repairTypes && (
              <p className="text-destructive text-sm mt-2">{form.formState.errors.repairTypes.message}</p>
            )}
          </CardContent>
        </Card>

        {/* Parts items */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">รายการอะไหล่</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => appendPart({ partName: "", quantity: 1, pricePerUnit: 0, purchaseChannel: PurchaseChannel.PARTS_SHOP })}
            >
              <Plus className="size-4" /> เพิ่ม
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {partsFields.map((field, index) => {
              const savedItem = existing?.partsItems[index]
              return (
                <div key={field.id} className="border rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground font-medium">รายการที่ {index + 1}</span>
                    <div className="flex items-center gap-2">
                      {savedItem && (
                        <Badge
                          variant="outline"
                          className={savedItem.hasArrived ? "text-green-700 border-green-700" : ""}
                          onClick={() => markArrived.mutate({ partItemId: savedItem.id, arrived: !savedItem.hasArrived })}
                          style={{ cursor: "pointer" }}
                        >
                          {savedItem.hasArrived ? <><Check className="size-3 mr-1" />มาแล้ว</> : "รอสินค้า"}
                        </Badge>
                      )}
                      {partsFields.length > 1 && (
                        <Button type="button" variant="ghost" size="icon" onClick={() => removePart(index)}>
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    <FormField
                      control={form.control}
                      name={`partsItems.${index}.partName`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">ชื่ออะไหล่</FormLabel>
                          <FormControl><Input placeholder="ชื่ออะไหล่" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`partsItems.${index}.purchaseChannel`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">ช่องทางซื้อ</FormLabel>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <FormControl><SelectTrigger><SelectValue>{PURCHASE_CHANNEL_LABELS[field.value as keyof typeof PURCHASE_CHANNEL_LABELS] ?? field.value}</SelectValue></SelectTrigger></FormControl>
                            <SelectContent>
                              {Object.entries(PURCHASE_CHANNEL_LABELS).map(([k, v]) => (
                                <SelectItem key={k} value={k}>{v}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`partsItems.${index}.quantity`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">จำนวน</FormLabel>
                          <FormControl><Input type="number" min={1} {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`partsItems.${index}.pricePerUnit`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">ราคาต่อหน่วย (บาท)</FormLabel>
                          <FormControl><Input type="number" min={0} step="0.01" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <p className="text-xs text-right text-muted-foreground">
                    รวม: {((watchedParts[index]?.quantity ?? 0) * (watchedParts[index]?.pricePerUnit ?? 0)).toLocaleString("th-TH")} บาท
                  </p>
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* Other items */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">รายการอื่นๆ</CardTitle>
            <Button type="button" variant="outline" size="sm"
              onClick={() => appendOther({ itemName: "", price: 0 })}>
              <Plus className="size-4" /> เพิ่ม
            </Button>
          </CardHeader>
          {otherFields.length > 0 && (
            <CardContent className="space-y-2">
              {otherFields.map((field, index) => (
                <div key={field.id} className="flex gap-2 items-end">
                  <FormField
                    control={form.control}
                    name={`otherItems.${index}.itemName`}
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormLabel className="text-xs">รายการ</FormLabel>
                        <FormControl><Input placeholder="ชื่อรายการ" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`otherItems.${index}.price`}
                    render={({ field }) => (
                      <FormItem className="w-32">
                        <FormLabel className="text-xs">ราคา (บาท)</FormLabel>
                        <FormControl><Input type="number" min={0} {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeOther(index)}>
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </CardContent>
          )}
        </Card>

        {/* Labor */}
        <Card>
          <CardHeader><CardTitle className="text-base">ค่าแรง</CardTitle></CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="laborType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ประเภทค่าแรง</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl><SelectTrigger><SelectValue>{LABOR_TYPE_LABELS[field.value as LaborType] ?? field.value}</SelectValue></SelectTrigger></FormControl>
                    <SelectContent>
                      {Object.entries(LABOR_TYPE_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="laborCost"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ค่าแรง (บาท)</FormLabel>
                  <FormControl><Input type="number" min={0} step="0.01" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Summary */}
        <Card className="bg-muted/30">
          <CardContent className="pt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">ค่าอะไหล่</span>
              <span>{partsTotal.toLocaleString("th-TH")} บาท</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">รายการอื่นๆ</span>
              <span>{otherTotal.toLocaleString("th-TH")} บาท</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">ค่าแรง</span>
              <span>{Number(laborCost).toLocaleString("th-TH")} บาท</span>
            </div>
            <Separator />
            <div className="flex justify-between font-bold">
              <span>รวมทั้งหมด</span>
              <span>{grandTotal.toLocaleString("th-TH")} บาท</span>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" disabled={upsert.isPending} className="flex-1 sm:flex-none">
            {upsert.isPending ? "กำลังบันทึก..." : "บันทึก"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.back()}>
            ย้อนกลับ
          </Button>
        </div>
      </form>
    </Form>
  )
}
