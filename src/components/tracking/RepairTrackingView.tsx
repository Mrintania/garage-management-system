"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"
import { trpc } from "@/lib/trpc/client"
import { ClaimStatus } from "@prisma/client"
import { CLAIM_STATUS_LABELS } from "@/lib/constants/status-labels"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { toThaiDateTime } from "@/lib/thai-date"
import { toast } from "sonner"
import { CheckCircle, Circle, ArrowRight } from "lucide-react"

const statusOrder: ClaimStatus[] = [
  "OPENED", "PURCHASING", "PARTS_ARRIVED", "IN_REPAIR",
  "COMPLETED", "SUPERVISOR_REVIEWED", "CUSTOMER_REVIEWED",
]

const nextTransitions: Partial<Record<ClaimStatus, { to: ClaimStatus; label: string; roles: string[] }>> = {
  PARTS_ARRIVED: { to: "IN_REPAIR", label: "เริ่มซ่อม", roles: ["ADMIN", "MECHANIC", "SUPERVISOR"] },
  IN_REPAIR: { to: "COMPLETED", label: "ซ่อมเสร็จ", roles: ["ADMIN", "MECHANIC", "SUPERVISOR"] },
  COMPLETED: { to: "SUPERVISOR_REVIEWED", label: "หัวหน้าประเมินแล้ว", roles: ["ADMIN", "SUPERVISOR"] },
}

export function RepairTrackingView({ claimId }: { claimId: string }) {
  const { data: session } = useSession()
  const [note, setNote] = useState("")
  const utils = trpc.useUtils()

  const { data: tracking, isLoading } = trpc.tracking.getByClaimId.useQuery({ claimId })

  const updateStatus = trpc.tracking.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("อัปเดตสถานะสำเร็จ")
      setNote("")
      utils.tracking.getByClaimId.invalidate({ claimId })
    },
    onError: (err) => toast.error(err.message),
  })

  if (isLoading) return (
    <div className="space-y-3">
      {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
    </div>
  )

  if (!tracking) return <p className="text-muted-foreground">ไม่พบข้อมูลการซ่อม</p>

  const currentIndex = statusOrder.indexOf(tracking.currentStatus)
  const role = session?.user?.role ?? ""
  const nextAction = nextTransitions[tracking.currentStatus]
  const canAct = nextAction && nextAction.roles.includes(role)

  return (
    <div className="space-y-4">
      {/* Timeline */}
      <Card>
        <CardHeader><CardTitle className="text-base">สถานะงานซ่อม</CardTitle></CardHeader>
        <CardContent>
          <div className="relative space-y-0">
            {statusOrder.map((status, index) => {
              const done = index <= currentIndex
              const current = index === currentIndex
              return (
                <div key={status} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className={`flex items-center justify-center size-6 rounded-full border-2 transition-colors ${
                      done ? "bg-primary border-primary" : "bg-background border-muted-foreground/30"
                    }`}>
                      {done && <CheckCircle className="size-4 text-primary-foreground" />}
                    </div>
                    {index < statusOrder.length - 1 && (
                      <div className={`w-0.5 h-10 ${done && index < currentIndex ? "bg-primary" : "bg-muted-foreground/20"}`} />
                    )}
                  </div>
                  <div className="pb-4 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-medium ${current ? "text-primary" : done ? "" : "text-muted-foreground"}`}>
                        {CLAIM_STATUS_LABELS[status]}
                      </span>
                      {current && <Badge className="text-xs py-0 h-5">ปัจจุบัน</Badge>}
                    </div>
                    {/* History for this status */}
                    {tracking.history
                      .filter((h) => h.toStatus === status)
                      .map((h) => (
                        <div key={h.id} className="mt-1 text-xs text-muted-foreground">
                          {toThaiDateTime(h.updatedAt)}
                          {h.updatedBy && ` · ${h.updatedBy.name}`}
                          {h.note && ` · ${h.note}`}
                        </div>
                      ))}
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Action */}
      {canAct && (
        <Card>
          <CardHeader><CardTitle className="text-base">อัปเดตสถานะ</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              placeholder="หมายเหตุ (ไม่บังคับ)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
            />
            <Button
              className="w-full sm:w-auto"
              size="lg"
              onClick={() => updateStatus.mutate({ claimId, toStatus: nextAction.to, note: note || undefined })}
              disabled={updateStatus.isPending}
            >
              <ArrowRight className="size-4" />
              {updateStatus.isPending ? "กำลังอัปเดต..." : nextAction.label}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
