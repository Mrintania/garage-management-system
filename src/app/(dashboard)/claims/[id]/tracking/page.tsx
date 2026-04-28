import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { RepairTrackingView } from "@/components/tracking/RepairTrackingView"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function TrackingPage({ params }: PageProps) {
  const { id } = await params
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <Link href={`/claims/${id}`} className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
          <ArrowLeft className="size-4" />
        </Link>
        <h1 className="text-xl font-bold">ติดตามงานซ่อม</h1>
      </div>
      <RepairTrackingView claimId={id} />
    </div>
  )
}
