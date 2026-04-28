import Link from "next/link"
import { Plus } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { ClaimsTable } from "@/components/claims/ClaimsTable"
import { cn } from "@/lib/utils"

export default function ClaimsPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">ใบเคลม</h1>
        <Link href="/claims/new" className={cn(buttonVariants({ size: "sm" }))}>
          <Plus className="size-4" />
          สร้างใบเคลม
        </Link>
      </div>
      <ClaimsTable />
    </div>
  )
}
