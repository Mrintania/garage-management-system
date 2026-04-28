"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { VehicleType, InsuranceClass, PaymentType } from "@prisma/client"
import { trpc } from "@/lib/trpc/client"
import { VEHICLE_TYPE_LABELS, INSURANCE_CLASS_LABELS, PAYMENT_TYPE_LABELS } from "@/lib/constants/repair-types"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"

const claimSchema = z.object({
  claimNumber: z.string().min(1, "กรุณากรอกเลขที่ใบเคลม"),
  openDate: z.string().min(1, "กรุณาเลือกวันที่"),
  licensePlate: z.string().min(1, "กรุณากรอกทะเบียนรถ"),
  vehicleType: z.nativeEnum(VehicleType),
  paymentType: z.nativeEnum(PaymentType),
  insuranceClass: z.nativeEnum(InsuranceClass).optional(),
  brandId: z.number().optional(),
  modelId: z.number().optional(),
  customBrand: z.string().optional(),
  customModel: z.string().optional(),
  insuranceCompanyId: z.number().optional(),
  customerName: z.string().optional(),
  customerPhone: z.string().optional(),
})

type ClaimFormValues = z.infer<typeof claimSchema>

export function ClaimFormNew() {
  const router = useRouter()
  const [selectedBrandId, setSelectedBrandId] = useState<number | null>(null)

  const { data: brands } = trpc.reference.carBrands.useQuery()
  const { data: models } = trpc.reference.carModels.useQuery(
    { brandId: selectedBrandId! },
    { enabled: selectedBrandId !== null }
  )
  const { data: insurers } = trpc.reference.insurers.useQuery()

  const createClaim = trpc.claim.create.useMutation({
    onSuccess: (claim) => {
      toast.success("สร้างใบเคลมสำเร็จ")
      router.push(`/claims/${claim.id}`)
    },
    onError: (err) => {
      toast.error(err.message)
    },
  })

  const form = useForm<ClaimFormValues>({
    resolver: zodResolver(claimSchema),
    defaultValues: {
      claimNumber: "",
      openDate: new Date().toISOString().split("T")[0],
      licensePlate: "",
      vehicleType: VehicleType.SEDAN_MEDIUM,
      paymentType: PaymentType.CASH,
    },
  })

  const paymentType = form.watch("paymentType")
  const needsInsurance = paymentType === "INSURANCE_OWN" || paymentType === "INSURANCE_THIRD" || paymentType === "THIRD_PARTY"

  function onSubmit(values: ClaimFormValues) {
    createClaim.mutate({
      ...values,
      openDate: new Date(values.openDate),
    })
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="claimNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>เลขที่ใบเคลม *</FormLabel>
                    <FormControl>
                      <Input placeholder="เช่น CLM-2025-001" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="openDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>วันที่เปิดใบเคลม *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="licensePlate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>เลขทะเบียนรถ *</FormLabel>
                  <FormControl>
                    <Input placeholder="เช่น กก 1234 กรุงเทพ" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="vehicleType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ประเภทรถ *</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue>{VEHICLE_TYPE_LABELS[field.value as VehicleType] ?? field.value}</SelectValue>
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(VEHICLE_TYPE_LABELS).map(([k, v]) => (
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
                name="paymentType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ประเภทการชำระ *</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue>{PAYMENT_TYPE_LABELS[field.value as PaymentType] ?? field.value}</SelectValue>
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(PAYMENT_TYPE_LABELS).map(([k, v]) => (
                          <SelectItem key={k} value={k}>{v}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {needsInsurance && (
              <div className="grid sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="insuranceClass"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ชั้นประกัน</FormLabel>
                      <Select value={field.value ?? ""} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue>{field.value ? INSURANCE_CLASS_LABELS[field.value as InsuranceClass] : "เลือกชั้นประกัน"}</SelectValue>
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.entries(INSURANCE_CLASS_LABELS).map(([k, v]) => (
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
                  name="insuranceCompanyId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>บริษัทประกัน</FormLabel>
                      <Select
                        value={field.value?.toString() ?? ""}
                        onValueChange={(v) => field.onChange(v ? Number(v) : undefined)}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue>{insurers?.find(i => i.id === field.value)?.nameTh ?? "เลือกบริษัทประกัน"}</SelectValue>
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {insurers?.map((ins) => (
                            <SelectItem key={ins.id} value={ins.id.toString()}>
                              {ins.nameTh}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            {/* Car brand/model */}
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="brandId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ยี่ห้อรถ</FormLabel>
                    <Select
                      value={field.value?.toString() ?? ""}
                      onValueChange={(v) => {
                        const id = v ? Number(v) : undefined
                        field.onChange(id)
                        setSelectedBrandId(id ?? null)
                        form.setValue("modelId", undefined)
                      }}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue>{brands?.find(b => b.id === field.value)?.nameTh ?? "เลือกยี่ห้อ"}</SelectValue>
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {brands?.map((b) => (
                          <SelectItem key={b.id} value={b.id.toString()}>
                            {b.nameTh}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="modelId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>รุ่น</FormLabel>
                    <Select
                      value={field.value?.toString() ?? ""}
                      onValueChange={(v) => field.onChange(v ? Number(v) : undefined)}
                      disabled={!selectedBrandId}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue>{models?.find(m => m.id === field.value)?.nameTh ?? "เลือกรุ่น"}</SelectValue>
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {models?.map((m) => (
                          <SelectItem key={m.id} value={m.id.toString()}>
                            {m.nameTh}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Customer info */}
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="customerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ชื่อลูกค้า</FormLabel>
                    <FormControl>
                      <Input placeholder="ชื่อ-นามสกุล" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="customerPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>เบอร์โทรศัพท์</FormLabel>
                    <FormControl>
                      <Input placeholder="0812345678" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={createClaim.isPending} className="flex-1 sm:flex-none">
                {createClaim.isPending ? "กำลังสร้าง..." : "สร้างใบเคลม"}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.back()}>
                ยกเลิก
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}
