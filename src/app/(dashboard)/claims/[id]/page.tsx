import { notFound } from "next/navigation"
import Link from "next/link"
import { db } from "@/server/db"
import { auth } from "@/server/auth"
import { ClaimStatusBadge } from "@/components/claims/ClaimStatusBadge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { toThaiDate } from "@/lib/thai-date"
import { VEHICLE_TYPE_LABELS, PAYMENT_TYPE_LABELS, INSURANCE_CLASS_LABELS } from "@/lib/constants/repair-types"
import { ArrowLeft, Package, Wrench, ClipboardCheck, FileText } from "lucide-react"
import { ClaimStatus } from "@prisma/client"

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function ClaimDetailPage({ params }: PageProps) {
  const { id } = await params
  const session = await auth()

  const claim = await db.claim.findUnique({
    where: { id },
    include: {
      brand: true,
      carModel: true,
      insuranceCompany: true,
      createdBy: { select: { name: true } },
      assignedMechanic: { select: { name: true } },
      partsPurchase: { include: { partsItems: true, otherItems: true } },
      repairTracking: true,
      supervisorEvaluation: true,
      customerEvaluation: true,
      invoice: true,
    },
  })

  if (!claim) notFound()

  const statusOrder: ClaimStatus[] = [
    "OPENED", "PURCHASING", "PARTS_ARRIVED", "IN_REPAIR",
    "COMPLETED", "SUPERVISOR_REVIEWED", "CUSTOMER_REVIEWED",
  ]
  const currentIndex = statusOrder.indexOf(claim.status)

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <div className="flex items-center gap-3">
        <Link href="/claims" className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
          <ArrowLeft className="size-4" />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold">{claim.claimNumber}</h1>
          <p className="text-sm text-muted-foreground">{toThaiDate(claim.openDate)}</p>
        </div>
        <ClaimStatusBadge status={claim.status} />
      </div>

      {/* Status flow */}
      <Card>
        <CardContent className="pt-4 pb-4">
          <div className="overflow-x-auto">
            <div className="flex items-start min-w-max gap-0">
              {statusOrder.map((s, i) => {
                const done = i <= currentIndex
                const isCurrent = i === currentIndex
                const statusLabels: Record<string, string> = {
                  OPENED: "เปิดใบเคลม",
                  PURCHASING: "สั่งซื้อ",
                  PARTS_ARRIVED: "อะไหล่มาแล้ว",
                  IN_REPAIR: "ซ่อม",
                  COMPLETED: "เสร็จสิ้น",
                  SUPERVISOR_REVIEWED: "ตรวจงาน",
                  CUSTOMER_REVIEWED: "ลูกค้ารับรถ",
                }
                return (
                  <div key={s} className="flex items-start">
                    <div className="flex flex-col items-center gap-1 w-16">
                      <div className={`w-3 h-3 rounded-full border-2 mt-0.5 ${
                        isCurrent ? "bg-primary border-primary" :
                        done ? "bg-primary border-primary" :
                        "bg-background border-muted-foreground/30"
                      }`} />
                      <p className={`text-[10px] text-center leading-tight ${
                        isCurrent ? "font-semibold text-primary" :
                        done ? "text-muted-foreground" :
                        "text-muted-foreground/50"
                      }`}>{statusLabels[s]}</p>
                    </div>
                    {i < statusOrder.length - 1 && (
                      <div className={`h-0.5 w-4 mt-1.5 ${i < currentIndex ? "bg-primary" : "bg-muted-foreground/20"}`} />
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Claim info */}
      <Card>
        <CardHeader><CardTitle className="text-base">ข้อมูลใบเคลม</CardTitle></CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-3 text-sm">
          <InfoRow label="ทะเบียนรถ" value={claim.licensePlate} />
          <InfoRow label="ประเภทรถ" value={VEHICLE_TYPE_LABELS[claim.vehicleType]} />
          <InfoRow
            label="ยี่ห้อ/รุ่น"
            value={`${claim.brand?.nameTh ?? claim.customBrand ?? "-"} ${claim.carModel?.nameTh ?? claim.customModel ?? ""}`}
          />
          <InfoRow label="ประเภทการชำระ" value={PAYMENT_TYPE_LABELS[claim.paymentType]} />
          {claim.insuranceClass && (
            <InfoRow label="ชั้นประกัน" value={INSURANCE_CLASS_LABELS[claim.insuranceClass]} />
          )}
          {claim.insuranceCompany && (
            <InfoRow label="บริษัทประกัน" value={claim.insuranceCompany.nameTh} />
          )}
          {claim.customerName && (
            <InfoRow label="ลูกค้า" value={claim.customerName} />
          )}
          {claim.customerPhone && (
            <InfoRow label="โทรศัพท์" value={claim.customerPhone} />
          )}
          <InfoRow label="สร้างโดย" value={claim.createdBy.name} />
          {claim.assignedMechanic && (
            <InfoRow label="ช่างที่รับผิดชอบ" value={claim.assignedMechanic.name} />
          )}
        </CardContent>
      </Card>

      {/* Module shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <ModuleCard
          href={`/claims/${id}/parts`}
          icon={<Package className="size-5" />}
          label="อะไหล่"
          done={currentIndex >= statusOrder.indexOf("PURCHASING")}
        />
        <ModuleCard
          href={`/claims/${id}/tracking`}
          icon={<Wrench className="size-5" />}
          label="ติดตามงาน"
          done={currentIndex >= statusOrder.indexOf("IN_REPAIR")}
        />
        <ModuleCard
          href={`/claims/${id}/evaluation`}
          icon={<ClipboardCheck className="size-5" />}
          label="ประเมิน"
          done={currentIndex >= statusOrder.indexOf("SUPERVISOR_REVIEWED")}
        />
        <ModuleCard
          href={`/claims/${id}/invoice`}
          icon={<FileText className="size-5" />}
          label="ใบแจ้งหนี้"
          done={!!claim.invoice}
        />
      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  )
}

function ModuleCard({ href, icon, label, done }: {
  href: string; icon: React.ReactNode; label: string; done: boolean
}) {
  return (
    <Link href={href}>
      <Card className={`hover:bg-muted/50 transition-colors cursor-pointer ${done ? "border-primary/50" : ""}`}>
        <CardContent className="pt-4 flex flex-col items-center gap-2 text-center">
          <div className={done ? "text-primary" : "text-muted-foreground"}>{icon}</div>
          <p className="text-xs font-medium">{label}</p>
          {done && <div className="w-1.5 h-1.5 rounded-full bg-primary" />}
        </CardContent>
      </Card>
    </Link>
  )
}
