import { MechanicsReport } from "@/components/reports/MechanicsReport"

export default function MechanicsPage() {
  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <h1 className="text-xl font-bold">รายงานประสิทธิภาพช่าง</h1>
      <MechanicsReport />
    </div>
  )
}
