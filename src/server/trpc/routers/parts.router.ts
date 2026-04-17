import { createTRPCRouter, protectedProcedure } from "../trpc"
import { z } from "zod"
import { ClaimStatus, LaborType, PurchaseChannel, RepairType } from "@prisma/client"

const partsItemSchema = z.object({
  id: z.string().optional(),
  sequence: z.number().int().positive(),
  partName: z.string().min(1),
  quantity: z.number().int().positive(),
  pricePerUnit: z.number().positive(),
  purchaseChannel: z.nativeEnum(PurchaseChannel),
  channelNote: z.string().optional(),
})

const otherItemSchema = z.object({
  id: z.string().optional(),
  itemName: z.string().min(1),
  price: z.number().min(0),
})

const partsPurchaseUpsertSchema = z.object({
  claimId: z.string(),
  repairTypes: z.array(z.nativeEnum(RepairType)).min(1),
  laborType: z.nativeEnum(LaborType),
  laborCost: z.number().min(0),
  notes: z.string().optional(),
  partsItems: z.array(partsItemSchema),
  otherItems: z.array(otherItemSchema),
})

export const partsRouter = createTRPCRouter({
  getByClaimId: protectedProcedure
    .input(z.object({ claimId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.partsPurchase.findUnique({
        where: { claimId: input.claimId },
        include: {
          partsItems: { orderBy: { sequence: "asc" } },
          otherItems: true,
        },
      })
    }),

  upsert: protectedProcedure
    .input(partsPurchaseUpsertSchema)
    .mutation(async ({ ctx, input }) => {
      const { claimId, partsItems, otherItems, ...purchaseData } = input

      return ctx.db.$transaction(async (tx) => {
        const existing = await tx.partsPurchase.findUnique({
          where: { claimId },
        })

        let purchase
        if (existing) {
          await tx.partsItem.deleteMany({ where: { partsPurchaseId: existing.id } })
          await tx.otherItem.deleteMany({ where: { partsPurchaseId: existing.id } })

          purchase = await tx.partsPurchase.update({
            where: { claimId },
            data: {
              ...purchaseData,
              laborCost: purchaseData.laborCost,
              partsItems: {
                create: partsItems.map((item) => ({
                  sequence: item.sequence,
                  partName: item.partName,
                  quantity: item.quantity,
                  pricePerUnit: item.pricePerUnit,
                  totalPrice: item.quantity * item.pricePerUnit,
                  purchaseChannel: item.purchaseChannel,
                  channelNote: item.channelNote,
                })),
              },
              otherItems: {
                create: otherItems,
              },
            },
            include: { partsItems: true, otherItems: true },
          })
        } else {
          purchase = await tx.partsPurchase.create({
            data: {
              claimId,
              ...purchaseData,
              laborCost: purchaseData.laborCost,
              partsItems: {
                create: partsItems.map((item) => ({
                  sequence: item.sequence,
                  partName: item.partName,
                  quantity: item.quantity,
                  pricePerUnit: item.pricePerUnit,
                  totalPrice: item.quantity * item.pricePerUnit,
                  purchaseChannel: item.purchaseChannel,
                  channelNote: item.channelNote,
                })),
              },
              otherItems: {
                create: otherItems,
              },
            },
            include: { partsItems: true, otherItems: true },
          })

          // Update claim status to PURCHASING
          const claim = await tx.claim.findUnique({ where: { id: claimId } })
          if (claim?.status === ClaimStatus.OPENED) {
            await tx.claim.update({
              where: { id: claimId },
              data: { status: ClaimStatus.PURCHASING },
            })
            await tx.repairTracking.update({
              where: { claimId },
              data: { currentStatus: ClaimStatus.PURCHASING },
            })
            const tracking = await tx.repairTracking.findUnique({ where: { claimId } })
            if (tracking) {
              await tx.trackingHistory.create({
                data: {
                  repairTrackingId: tracking.id,
                  fromStatus: ClaimStatus.OPENED,
                  toStatus: ClaimStatus.PURCHASING,
                  note: "เริ่มจัดซื้ออะไหล่",
                  updatedById: ctx.session.user.id,
                },
              })
            }
          }
        }

        return purchase
      })
    }),

  markPartArrived: protectedProcedure
    .input(z.object({ partItemId: z.string(), arrived: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.$transaction(async (tx) => {
        const partItem = await tx.partsItem.update({
          where: { id: input.partItemId },
          data: {
            hasArrived: input.arrived,
            arrivedAt: input.arrived ? new Date() : null,
          },
        })

        // Check if all parts arrived
        const purchase = await tx.partsPurchase.findUnique({
          where: { id: partItem.partsPurchaseId },
          include: { partsItems: true },
        })

        if (purchase && input.arrived) {
          const allArrived = purchase.partsItems.every((p) => p.hasArrived)
          if (allArrived) {
            const claim = await tx.claim.findUnique({
              where: { id: purchase.claimId },
            })
            if (claim?.status === ClaimStatus.PURCHASING) {
              await tx.claim.update({
                where: { id: purchase.claimId },
                data: { status: ClaimStatus.PARTS_ARRIVED },
              })
              await tx.repairTracking.update({
                where: { claimId: purchase.claimId },
                data: { currentStatus: ClaimStatus.PARTS_ARRIVED },
              })
              const tracking = await tx.repairTracking.findUnique({
                where: { claimId: purchase.claimId },
              })
              if (tracking) {
                await tx.trackingHistory.create({
                  data: {
                    repairTrackingId: tracking.id,
                    fromStatus: ClaimStatus.PURCHASING,
                    toStatus: ClaimStatus.PARTS_ARRIVED,
                    note: "อะไหล่ครบทั้งหมด",
                    updatedById: ctx.session.user.id,
                  },
                })
              }
            }
          }
        }

        return partItem
      })
    }),
})
