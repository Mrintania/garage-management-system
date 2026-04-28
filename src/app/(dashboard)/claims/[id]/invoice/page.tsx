import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { InvoiceView } from "@/components/finance/InvoiceView"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function InvoicePage({ params }: PageProps) {
  const { id } = await params
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <Link href={`/claims/${id}`} className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
          <ArrowLeft className="size-4" />
        </Link>
        <h1 className="text-xl font-bold">ใบแจ้งหนี้</h1>
      </div>
      <InvoiceView claimId={id} />
    </div>
  )
}
