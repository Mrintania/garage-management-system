import { Badge } from "@/components/ui/badge"
import { INVOICE_STATUS_LABELS, INVOICE_STATUS_COLORS } from "@/lib/constants/status-labels"
import { cn } from "@/lib/utils"
import type { InvoiceStatus } from "@prisma/client"

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const label = INVOICE_STATUS_LABELS[status] ?? status
  const color = INVOICE_STATUS_COLORS[status] ?? ""
  return <Badge className={cn(color, "border-0")}>{label}</Badge>
}
