-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'MECHANIC', 'SUPERVISOR');

-- CreateEnum
CREATE TYPE "InsuranceClass" AS ENUM ('CLASS_1', 'CLASS_2P', 'CLASS_2', 'CLASS_3P', 'CLASS_3');

-- CreateEnum
CREATE TYPE "VehicleType" AS ENUM ('SEDAN_SMALL', 'SEDAN_MEDIUM', 'SEDAN_LARGE', 'PICKUP', 'SUV', 'VAN', 'TRUCK', 'MOTORCYCLE', 'OTHER');

-- CreateEnum
CREATE TYPE "PaymentType" AS ENUM ('CASH', 'INSURANCE_OWN', 'INSURANCE_THIRD', 'THIRD_PARTY');

-- CreateEnum
CREATE TYPE "RepairType" AS ENUM ('PAINT', 'ENGINE', 'SUSPENSION', 'INTERIOR', 'AC', 'DRIVE_SHAFT');

-- CreateEnum
CREATE TYPE "PurchaseChannel" AS ENUM ('SHOPEE', 'LAZADA', 'PARTS_SHOP', 'OTHER');

-- CreateEnum
CREATE TYPE "LaborType" AS ENUM ('LUMP_SUM', 'PER_PIECE');

-- CreateEnum
CREATE TYPE "ClaimStatus" AS ENUM ('OPENED', 'PURCHASING', 'PARTS_ARRIVED', 'IN_REPAIR', 'COMPLETED', 'SUPERVISOR_REVIEWED', 'CUSTOMER_REVIEWED');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('DRAFT', 'ISSUED', 'PARTIAL', 'PAID', 'OVERDUE', 'VOID');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'BANK_TRANSFER', 'INSURANCE_PAYMENT', 'OTHER');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "phone" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "car_brands" (
    "id" SERIAL NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameTh" TEXT NOT NULL,
    "logoUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "car_brands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "car_models" (
    "id" SERIAL NOT NULL,
    "brandId" INTEGER NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameTh" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "car_models_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurance_companies" (
    "id" SERIAL NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameTh" TEXT NOT NULL,
    "shortCode" TEXT NOT NULL,
    "logoUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "insurance_companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "claims" (
    "id" TEXT NOT NULL,
    "claimNumber" TEXT NOT NULL,
    "openDate" TIMESTAMP(3) NOT NULL,
    "licensePlate" TEXT NOT NULL,
    "vehicleType" "VehicleType" NOT NULL,
    "insuranceClass" "InsuranceClass",
    "paymentType" "PaymentType" NOT NULL,
    "brandId" INTEGER,
    "modelId" INTEGER,
    "customBrand" TEXT,
    "customModel" TEXT,
    "insuranceCompanyId" INTEGER,
    "customerName" TEXT,
    "customerPhone" TEXT,
    "createdById" TEXT NOT NULL,
    "assignedMechanicId" TEXT,
    "status" "ClaimStatus" NOT NULL DEFAULT 'OPENED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parts_purchases" (
    "id" TEXT NOT NULL,
    "claimId" TEXT NOT NULL,
    "repairTypes" "RepairType"[],
    "laborType" "LaborType" NOT NULL,
    "laborCost" DECIMAL(10,2) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parts_purchases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parts_items" (
    "id" TEXT NOT NULL,
    "partsPurchaseId" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "partName" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "pricePerUnit" DECIMAL(10,2) NOT NULL,
    "totalPrice" DECIMAL(10,2) NOT NULL,
    "purchaseChannel" "PurchaseChannel" NOT NULL,
    "channelNote" TEXT,
    "hasArrived" BOOLEAN NOT NULL DEFAULT false,
    "arrivedAt" TIMESTAMP(3),

    CONSTRAINT "parts_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "other_items" (
    "id" TEXT NOT NULL,
    "partsPurchaseId" TEXT NOT NULL,
    "itemName" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "other_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repair_trackings" (
    "id" TEXT NOT NULL,
    "claimId" TEXT NOT NULL,
    "currentStatus" "ClaimStatus" NOT NULL DEFAULT 'OPENED',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "repair_trackings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tracking_history" (
    "id" TEXT NOT NULL,
    "repairTrackingId" TEXT NOT NULL,
    "fromStatus" "ClaimStatus",
    "toStatus" "ClaimStatus" NOT NULL,
    "note" TEXT,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tracking_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "supervisor_evaluations" (
    "id" TEXT NOT NULL,
    "claimId" TEXT NOT NULL,
    "supervisorId" TEXT NOT NULL,
    "paintQuality" INTEGER NOT NULL,
    "paintQualityNote" TEXT,
    "panelAlignment" INTEGER NOT NULL,
    "panelAlignmentNote" TEXT,
    "colorMatching" INTEGER NOT NULL,
    "colorMatchingNote" TEXT,
    "cleanliness" INTEGER NOT NULL,
    "cleanlinessNote" TEXT,
    "partInstallation" INTEGER NOT NULL,
    "partInstallationNote" TEXT,
    "overallWorkmanship" INTEGER NOT NULL,
    "overallNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "supervisor_evaluations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_evaluations" (
    "id" TEXT NOT NULL,
    "claimId" TEXT NOT NULL,
    "repairDuration" INTEGER NOT NULL,
    "repairDurationNote" TEXT,
    "repairQuality" INTEGER NOT NULL,
    "repairQualityNote" TEXT,
    "priceFairness" INTEGER NOT NULL,
    "priceFairnessNote" TEXT,
    "onTimeDelivery" INTEGER NOT NULL,
    "onTimeDeliveryNote" TEXT,
    "otherFeedback" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_evaluations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_tokens" (
    "id" TEXT NOT NULL,
    "claimId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoices" (
    "id" TEXT NOT NULL,
    "claimId" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3),
    "dueDate" TIMESTAMP(3),
    "partsTotal" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "laborCost" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "otherTotal" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "discountAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "vatRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "vatAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "grandTotal" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'DRAFT',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL,
    "referenceNumber" TEXT,
    "note" TEXT,
    "recordedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "car_brands_nameEn_key" ON "car_brands"("nameEn");

-- CreateIndex
CREATE UNIQUE INDEX "car_models_brandId_nameEn_key" ON "car_models"("brandId", "nameEn");

-- CreateIndex
CREATE UNIQUE INDEX "insurance_companies_shortCode_key" ON "insurance_companies"("shortCode");

-- CreateIndex
CREATE UNIQUE INDEX "claims_claimNumber_key" ON "claims"("claimNumber");

-- CreateIndex
CREATE UNIQUE INDEX "parts_purchases_claimId_key" ON "parts_purchases"("claimId");

-- CreateIndex
CREATE UNIQUE INDEX "repair_trackings_claimId_key" ON "repair_trackings"("claimId");

-- CreateIndex
CREATE UNIQUE INDEX "supervisor_evaluations_claimId_key" ON "supervisor_evaluations"("claimId");

-- CreateIndex
CREATE UNIQUE INDEX "customer_evaluations_claimId_key" ON "customer_evaluations"("claimId");

-- CreateIndex
CREATE UNIQUE INDEX "customer_tokens_claimId_key" ON "customer_tokens"("claimId");

-- CreateIndex
CREATE UNIQUE INDEX "customer_tokens_token_key" ON "customer_tokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_claimId_key" ON "invoices"("claimId");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_invoiceNumber_key" ON "invoices"("invoiceNumber");

-- AddForeignKey
ALTER TABLE "car_models" ADD CONSTRAINT "car_models_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "car_brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claims" ADD CONSTRAINT "claims_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "car_brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claims" ADD CONSTRAINT "claims_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "car_models"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claims" ADD CONSTRAINT "claims_insuranceCompanyId_fkey" FOREIGN KEY ("insuranceCompanyId") REFERENCES "insurance_companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claims" ADD CONSTRAINT "claims_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claims" ADD CONSTRAINT "claims_assignedMechanicId_fkey" FOREIGN KEY ("assignedMechanicId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parts_purchases" ADD CONSTRAINT "parts_purchases_claimId_fkey" FOREIGN KEY ("claimId") REFERENCES "claims"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parts_items" ADD CONSTRAINT "parts_items_partsPurchaseId_fkey" FOREIGN KEY ("partsPurchaseId") REFERENCES "parts_purchases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "other_items" ADD CONSTRAINT "other_items_partsPurchaseId_fkey" FOREIGN KEY ("partsPurchaseId") REFERENCES "parts_purchases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repair_trackings" ADD CONSTRAINT "repair_trackings_claimId_fkey" FOREIGN KEY ("claimId") REFERENCES "claims"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tracking_history" ADD CONSTRAINT "tracking_history_repairTrackingId_fkey" FOREIGN KEY ("repairTrackingId") REFERENCES "repair_trackings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tracking_history" ADD CONSTRAINT "tracking_history_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supervisor_evaluations" ADD CONSTRAINT "supervisor_evaluations_claimId_fkey" FOREIGN KEY ("claimId") REFERENCES "claims"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supervisor_evaluations" ADD CONSTRAINT "supervisor_evaluations_supervisorId_fkey" FOREIGN KEY ("supervisorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_evaluations" ADD CONSTRAINT "customer_evaluations_claimId_fkey" FOREIGN KEY ("claimId") REFERENCES "claims"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_tokens" ADD CONSTRAINT "customer_tokens_claimId_fkey" FOREIGN KEY ("claimId") REFERENCES "claims"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_claimId_fkey" FOREIGN KEY ("claimId") REFERENCES "claims"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "invoices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
