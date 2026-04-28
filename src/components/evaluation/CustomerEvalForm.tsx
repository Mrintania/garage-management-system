"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { trpc } from "@/lib/trpc/client"
import { StarRating } from "./StarRating"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { CheckCircle } from "lucide-react"
import { toast } from "sonner"

const schema = z.object({
  repairDuration: z.number().int().min(1).max(5),
  repairDurationNote: z.string().optional(),
  repairQuality: z.number().int().min(1).max(5),
  repairQualityNote: z.string().optional(),
  priceFairness: z.number().int().min(1).max(5),
  priceFairnessNote: z.string().optional(),
  onTimeDelivery: z.number().int().min(1).max(5),
  onTimeDeliveryNote: z.string().optional(),
  otherFeedback: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

const criteria = [
  { key: "repairDuration" as const, noteKey: "repairDurationNote" as const, label: "ระยะเวลาซ่อม" },
  { key: "repairQuality" as const, noteKey: "repairQualityNote" as const, label: "คุณภาพงานซ่อม" },
  { key: "priceFairness" as const, noteKey: "priceFairnessNote" as const, label: "ความเป็นธรรมด้านราคา" },
  { key: "onTimeDelivery" as const, noteKey: "onTimeDeliveryNote" as const, label: "การส่งมอบงานตรงเวลา" },
]

export function CustomerEvalForm({ token }: { token: string }) {
  const [submitted, setSubmitted] = useState(false)

  const { data: tokenData, isLoading, error } = trpc.evaluation.validateCustomerToken.useQuery({ token })

  const submit = trpc.evaluation.submitCustomerEval.useMutation({
    onSuccess: () => setSubmitted(true),
    onError: (err) => toast.error(err.message),
  })

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      repairDuration: 5, repairQuality: 5, priceFairness: 5, onTimeDelivery: 5,
    },
  })

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
      </div>
    )
  }

  if (error || !tokenData) {
    return (
      <Card>
        <CardContent className="pt-6 text-center space-y-2">
          <p className="text-destructive font-medium">{error?.message ?? "ลิงก์ไม่ถูกต้อง"}</p>
          <p className="text-sm text-muted-foreground">กรุณาติดต่ออู่เพื่อขอลิงก์ใหม่</p>
        </CardContent>
      </Card>
    )
  }

  if (submitted) {
    return (
      <Card>
        <CardContent className="pt-10 pb-10 flex flex-col items-center gap-4 text-center">
          <CheckCircle className="size-16 text-green-500" />
          <h2 className="text-xl font-bold">ขอบคุณสำหรับการประเมิน!</h2>
          <p className="text-muted-foreground">ความคิดเห็นของคุณมีคุณค่ามากสำหรับเรา</p>
        </CardContent>
      </Card>
    )
  }

  const claim = tokenData.claim
  return (
    <form onSubmit={form.handleSubmit((v) => submit.mutate({ token, ...v }))} className="space-y-4">
      <Card>
        <CardContent className="pt-4 text-sm">
          <p className="text-muted-foreground">ทะเบียนรถ: <span className="font-medium text-foreground">{claim.licensePlate}</span></p>
          {(claim.brand || claim.customBrand) && (
            <p className="text-muted-foreground">รุ่น: <span className="font-medium text-foreground">
              {claim.brand?.nameTh ?? claim.customBrand} {claim.carModel?.nameTh ?? ""}
            </span></p>
          )}
        </CardContent>
      </Card>

      {criteria.map((c) => (
        <Card key={c.key}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">{c.label}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <StarRating
              value={form.watch(c.key)}
              onChange={(v) => form.setValue(c.key, v)}
              size="lg"
            />
            <Textarea
              placeholder="ความคิดเห็น (ไม่บังคับ)"
              rows={2}
              {...form.register(c.noteKey)}
              className="text-sm"
            />
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">ความคิดเห็นเพิ่มเติม</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="ความคิดเห็นอื่นๆ"
            rows={3}
            {...form.register("otherFeedback")}
          />
        </CardContent>
      </Card>

      <Button type="submit" className="w-full" size="lg" disabled={submit.isPending}>
        {submit.isPending ? "กำลังส่ง..." : "ส่งการประเมิน"}
      </Button>
    </form>
  )
}
