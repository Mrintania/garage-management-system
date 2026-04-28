import { Badge } from "@/components/ui/badge"
import { CLAIM_STATUS_LABELS, CLAIM_STATUS_COLORS } from "@/lib/constants/status-labels"
import { cn } from "@/lib/utils"
import type { ClaimStatus } from "@prisma/client"

interface ClaimStatusBadgeProps {
  status: ClaimStatus
  className?: string
}

export function ClaimStatusBadge({ status, className }: ClaimStatusBadgeProps) {
  const label = CLAIM_STATUS_LABELS[status] ?? status
  const color = CLAIM_STATUS_COLORS[status] ?? "bg-gray-100 text-gray-700"

  return (
    <Badge className={cn(color, "border-0", className)}>
      {label}
    </Badge>
  )
}
