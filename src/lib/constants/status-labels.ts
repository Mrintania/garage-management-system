import { ClaimStatus, InvoiceStatus } from "@prisma/client"

export const CLAIM_STATUS_LABELS: Record<ClaimStatus, string> = {
  OPENED: "เปิดใบเคลม",
  PURCHASING: "กำลังจัดซื้อ",
  PARTS_ARRIVED: "อะไหล่มาแล้ว",
  IN_REPAIR: "กำลังซ่อม",
  COMPLETED: "ซ่อมเสร็จ",
  SUPERVISOR_REVIEWED: "หัวหน้าประเมินแล้ว",
  CUSTOMER_REVIEWED: "ลูกค้าประเมินแล้ว",
}

export const CLAIM_STATUS_COLORS: Record<ClaimStatus, string> = {
  OPENED: "bg-gray-100 text-gray-800",
  PURCHASING: "bg-blue-100 text-blue-800",
  PARTS_ARRIVED: "bg-yellow-100 text-yellow-800",
  IN_REPAIR: "bg-orange-100 text-orange-800",
  COMPLETED: "bg-green-100 text-green-800",
  SUPERVISOR_REVIEWED: "bg-purple-100 text-purple-800",
  CUSTOMER_REVIEWED: "bg-emerald-100 text-emerald-800",
}

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  DRAFT: "ร่าง",
  ISSUED: "ออกใบแจ้งหนี้แล้ว",
  PARTIAL: "ชำระบางส่วน",
  PAID: "ชำระแล้ว",
  OVERDUE: "เกินกำหนด",
  VOID: "ยกเลิก",
}

export const INVOICE_STATUS_COLORS: Record<InvoiceStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  ISSUED: "bg-blue-100 text-blue-800",
  PARTIAL: "bg-yellow-100 text-yellow-800",
  PAID: "bg-green-100 text-green-800",
  OVERDUE: "bg-red-100 text-red-800",
  VOID: "bg-gray-100 text-gray-500",
}
