import { ProfitReport } from "@/components/reports/ProfitReport"

export default function ProfitPage() {
  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <h1 className="text-xl font-bold">รายงานกำไร</h1>
      <ProfitReport />
    </div>
  )
}
