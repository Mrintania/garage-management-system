import { SatisfactionReport } from "@/components/reports/SatisfactionReport"

export default function SatisfactionPage() {
  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <h1 className="text-xl font-bold">รายงานความพึงพอใจ</h1>
      <SatisfactionReport />
    </div>
  )
}
