"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { trpc } from "@/lib/trpc/client"
import { StarRating } from "./StarRating"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { QrCode, Check } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"

const supervisorSchema = z.object({
  paintQuality: z.number().int().min(1).max(5),
  paintQualityNote: z.string().optional(),
  panelAlignment: z.number().int().min(1).max(5),
  panelAlignmentNote: z.string().optional(),
  colorMatching: z.number().int().min(1).max(5),
  colorMatchingNote: z.string().optional(),
  cleanliness: z.number().int().min(1).max(5),
  cleanlinessNote: z.string().optional(),
  partInstallation: z.number().int().min(1).max(5),
  partInstallationNote: z.string().optional(),
  overallWorkmanship: z.number().int().min(1).max(5),
  overallNote: z.string().optional(),
})

type SupervisorForm = z.infer<typeof supervisorSchema>

const supervisorCriteria = [
  { key: "paintQuality" as const, noteKey: "paintQualityNote" as const, label: "คุณภาพงานสี" },
  { key: "panelAlignment" as const, noteKey: "panelAlignmentNote" as const, label: "ความตรงของแผ่นตัวถัง" },
  { key: "colorMatching" as const, noteKey: "colorMatchingNote" as const, label: "ความตรงของสี" },
  { key: "cleanliness" as const, noteKey: "cleanlinessNote" as const, label: "ความสะอาด" },
  { key: "partInstallation" as const, noteKey: "partInstallationNote" as const, label: "การติดตั้งอะไหล่" },
  { key: "overallWorkmanship" as const, noteKey: "overallNote" as const, label: "คุณภาพงานโดยรวม" },
]

export function EvaluationView({ claimId }: { claimId: string }) {
  const { data: session } = useSession()
  const [tokenUrl, setTokenUrl] = useState<string | null>(null)
  const role = session?.user?.role ?? ""
  const isSupervisor = role === "ADMIN" || role === "SUPERVISOR"
  const utils = trpc.useUtils()

  const { data: supervisorEval, isLoading: loadingSupEval } = trpc.evaluation.getSupervisorEval.useQuery({ claimId })
  const { data: customerEval, isLoading: loadingCustEval } = trpc.evaluation.getCustomerEval.useQuery({ claimId })

  const submitSupervisor = trpc.evaluation.submitSupervisorEval.useMutation({
    onSuccess: () => {
      toast.success("บันทึกการประเมินสำเร็จ")
      utils.evaluation.getSupervisorEval.invalidate({ claimId })
    },
    onError: (err) => toast.error(err.message),
  })

  const generateToken = trpc.evaluation.generateCustomerToken.useMutation({
    onSuccess: (data) => {
      const url = `${window.location.origin}/evaluate/${data.token}`
      setTokenUrl(url)
    },
    onError: (err) => toast.error(err.message),
  })

  const form = useForm<SupervisorForm>({
    resolver: zodResolver(supervisorSchema),
    defaultValues: {
      paintQuality: 5, panelAlignment: 5, colorMatching: 5,
      cleanliness: 5, partInstallation: 5, overallWorkmanship: 5,
    },
  })

  function onSubmit(values: SupervisorForm) {
    submitSupervisor.mutate({ claimId, ...values })
  }

  if (loadingSupEval || loadingCustEval) {
    return <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
  }

  return (
    <div className="space-y-4">
      {/* Supervisor evaluation */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">ประเมินโดยหัวหน้างาน</CardTitle>
          {supervisorEval && <Badge className="bg-green-100 text-green-800 border-0"><Check className="size-3 mr-1" />ประเมินแล้ว</Badge>}
        </CardHeader>
        <CardContent>
          {supervisorEval ? (
            <div className="space-y-3">
              {supervisorCriteria.map((c) => (
                <div key={c.key} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{c.label}</span>
                  <StarRating value={supervisorEval[c.key]} onChange={() => {}} readOnly size="sm" />
                </div>
              ))}
              <p className="text-xs text-muted-foreground mt-2">
                ประเมินโดย {supervisorEval.supervisor?.name}
              </p>
            </div>
          ) : isSupervisor ? (
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {supervisorCriteria.map((c) => (
                <div key={c.key} className="space-y-1">
                  <p className="text-sm font-medium">{c.label}</p>
                  <StarRating
                    value={form.watch(c.key)}
                    onChange={(v) => form.setValue(c.key, v)}
                    size="lg"
                  />
                  <Textarea
                    placeholder="หมายเหตุ"
                    rows={1}
                    {...form.register(c.noteKey)}
                    className="text-sm"
                  />
                </div>
              ))}
              <Button type="submit" disabled={submitSupervisor.isPending}>
                {submitSupervisor.isPending ? "กำลังบันทึก..." : "บันทึกการประเมิน"}
              </Button>
            </form>
          ) : (
            <p className="text-sm text-muted-foreground">รอหัวหน้างานประเมิน</p>
          )}
        </CardContent>
      </Card>

      {/* Customer evaluation */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">ประเมินโดยลูกค้า</CardTitle>
          {customerEval && <Badge className="bg-green-100 text-green-800 border-0"><Check className="size-3 mr-1" />ประเมินแล้ว</Badge>}
        </CardHeader>
        <CardContent>
          {customerEval ? (
            <div className="space-y-2 text-sm">
              {[
                { label: "ระยะเวลาซ่อม", value: customerEval.repairDuration },
                { label: "คุณภาพงานซ่อม", value: customerEval.repairQuality },
                { label: "ความเป็นธรรมด้านราคา", value: customerEval.priceFairness },
                { label: "ส่งมอบตรงเวลา", value: customerEval.onTimeDelivery },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="text-muted-foreground">{item.label}</span>
                  <StarRating value={item.value} onChange={() => {}} readOnly size="sm" />
                </div>
              ))}
              {customerEval.otherFeedback && (
                <p className="text-muted-foreground mt-2 italic">"{customerEval.otherFeedback}"</p>
              )}
            </div>
          ) : supervisorEval && isSupervisor ? (
            <div className="space-y-3">
              {tokenUrl ? (
                <div className="flex flex-col items-center gap-3">
                  <QRCodeSVG value={tokenUrl} size={180} />
                  <p className="text-xs text-muted-foreground text-center break-all">{tokenUrl}</p>
                </div>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => generateToken.mutate({ claimId })}
                  disabled={generateToken.isPending}
                >
                  <QrCode className="size-4" />
                  {generateToken.isPending ? "กำลังสร้าง..." : "สร้าง QR สำหรับลูกค้า"}
                </Button>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">รอประเมินจากลูกค้า</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
