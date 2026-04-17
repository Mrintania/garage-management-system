import { RepairType, VehicleType, PurchaseChannel, LaborType, PaymentType, InsuranceClass } from "@prisma/client"

export const REPAIR_TYPE_LABELS: Record<RepairType, string> = {
  PAINT: "ซ่อมสี",
  ENGINE: "ซ่อมเครื่องยนต์",
  SUSPENSION: "ซ่อมช่วงล่าง",
  INTERIOR: "ซ่อมภายใน",
  AC: "ซ่อมแอร์",
  DRIVE_SHAFT: "ซ่อมไดร์สตราท",
}

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  SEDAN_SMALL: "รถเก๋งขนาดเล็ก",
  SEDAN_MEDIUM: "รถเก๋งขนาดกลาง",
  SEDAN_LARGE: "รถเก๋งขนาดใหญ่",
  PICKUP: "รถกระบะ",
  SUV: "รถ SUV",
  VAN: "รถตู้/แวน",
  TRUCK: "รถบรรทุก",
  MOTORCYCLE: "รถมอเตอร์ไซค์",
  OTHER: "อื่นๆ",
}

export const PURCHASE_CHANNEL_LABELS: Record<PurchaseChannel, string> = {
  SHOPEE: "Shopee",
  LAZADA: "Lazada",
  PARTS_SHOP: "ร้านอะไหล่",
  OTHER: "อื่นๆ",
}

export const LABOR_TYPE_LABELS: Record<LaborType, string> = {
  LUMP_SUM: "เหมา",
  PER_PIECE: "แยกชิ้น",
}

export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  CASH: "สด",
  INSURANCE_OWN: "ประกัน (รถประกัน - ฝ่ายผิด)",
  INSURANCE_THIRD: "ประกัน (รถคู่กรณี - ฝ่ายถูก)",
  THIRD_PARTY: "คู่กรณี",
}

export const INSURANCE_CLASS_LABELS: Record<InsuranceClass, string> = {
  CLASS_1: "ชั้น 1",
  CLASS_2P: "ชั้น 2+",
  CLASS_2: "ชั้น 2",
  CLASS_3P: "ชั้น 3+",
  CLASS_3: "ชั้น 3",
}

export const USER_ROLE_LABELS = {
  ADMIN: "ผู้ดูแลระบบ",
  MECHANIC: "ช่าง",
  SUPERVISOR: "หัวหน้างาน",
}

export const PAYMENT_METHOD_LABELS = {
  CASH: "เงินสด",
  BANK_TRANSFER: "โอนเงิน",
  INSURANCE_PAYMENT: "ประกันชำระ",
  OTHER: "อื่นๆ",
}
