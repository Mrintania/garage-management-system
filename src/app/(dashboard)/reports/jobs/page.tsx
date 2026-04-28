import { JobsReport } from "@/components/reports/JobsReport"

export default function JobsPage() {
  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <h1 className="text-xl font-bold">รายงานงานซ่อม</h1>
      <JobsReport />
    </div>
  )
}
