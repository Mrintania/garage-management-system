import { ClaimFormNew } from "@/components/claims/ClaimFormNew"

export default function NewClaimPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h1 className="text-xl font-bold">สร้างใบเคลมใหม่</h1>
      <ClaimFormNew />
    </div>
  )
}
