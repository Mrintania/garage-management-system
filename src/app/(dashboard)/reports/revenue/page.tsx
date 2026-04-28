import { RevenueReport } from "@/components/reports/RevenueReport"

export default function RevenuePage() {
  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <h1 className="text-xl font-bold">รายงานรายได้</h1>
      <RevenueReport />
    </div>
  )
}
