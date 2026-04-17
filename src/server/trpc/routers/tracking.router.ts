import { createTRPCRouter, protectedProcedure, mechanicProcedure } from "../trpc"
import { z } from "zod"
import { ClaimStatus } from "@prisma/client"
import { TRPCError } from "@trpc/server"

// Allowed transitions per role
const transitions: Record<ClaimStatus, { to: ClaimStatus; roles: string[] }[]> = {
  OPENED: [{ to: ClaimStatus.PURCHASING, roles: ["ADMIN", "SUPERVISOR"] }],
  PURCHASING: [{ to: ClaimStatus.PARTS_ARRIVED, roles: ["ADMIN", "SUPERVISOR"] }],
  PARTS_ARRIVED: [{ to: ClaimStatus.IN_REPAIR, roles: ["ADMIN", "MECHANIC", "SUPERVISOR"] }],
  IN_REPAIR: [{ to: ClaimStatus.COMPLETED, roles: ["ADMIN", "MECHANIC", "SUPERVISOR"] }],
  COMPLETED: [{ to: ClaimStatus.SUPERVISOR_REVIEWED, roles: ["ADMIN", "SUPERVISOR"] }],
  SUPERVISOR_REVIEWED: [{ to: ClaimStatus.CUSTOMER_REVIEWED, roles: ["ADMIN"] }],
  CUSTOMER_REVIEWED: [],
}

export const trackingRouter = createTRPCRouter({
  getByClaimId: protectedProcedure
    .input(z.object({ claimId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.repairTracking.findUnique({
        where: { claimId: input.claimId },
        include: {
          history: {
            include: { updatedBy: { select: { id: true, name: true } } },
            orderBy: { updatedAt: "asc" },
          },
        },
      })
    }),

  updateStatus: mechanicProcedure
    .input(
      z.object({
        claimId: z.string(),
        toStatus: z.nativeEnum(ClaimStatus),
        note: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const claim = await ctx.db.claim.findUnique({
        where: { id: input.claimId },
      })

      if (!claim) {
        throw new TRPCError({ code: "NOT_FOUND", message: "ไม่พบใบเคลม" })
      }

      const role = ctx.session.user.role
      const allowed = transitions[claim.status]
      const validTransition = allowed?.find(
        (t) => t.to === input.toStatus && t.roles.includes(role)
      )

      if (!validTransition) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: `ไม่สามารถเปลี่ยนสถานะจาก ${claim.status} เป็น ${input.toStatus} ได้`,
        })
      }

      return ctx.db.$transaction(async (tx) => {
        const [updatedClaim, tracking] = await Promise.all([
          tx.claim.update({
            where: { id: input.claimId },
            data: {
              status: input.toStatus,
              ...(input.toStatus === ClaimStatus.COMPLETED && {
                repairTracking: { update: { completedAt: new Date() } },
              }),
            },
          }),
          tx.repairTracking.update({
            where: { claimId: input.claimId },
            data: {
              currentStatus: input.toStatus,
              ...(input.toStatus === ClaimStatus.COMPLETED && { completedAt: new Date() }),
            },
          }),
        ])

        await tx.trackingHistory.create({
          data: {
            repairTrackingId: tracking.id,
            fromStatus: claim.status,
            toStatus: input.toStatus,
            note: input.note,
            updatedById: ctx.session.user.id,
          },
        })

        // Auto-create invoice draft when COMPLETED
        if (input.toStatus === ClaimStatus.COMPLETED) {
          const purchase = await tx.partsPurchase.findUnique({
            where: { claimId: input.claimId },
            include: { partsItems: true, otherItems: true },
          })

          const partsTotal = purchase?.partsItems.reduce(
            (sum, item) => sum + Number(item.totalPrice),
            0
          ) ?? 0
          const otherTotal = purchase?.otherItems.reduce(
            (sum, item) => sum + Number(item.price),
            0
          ) ?? 0
          const laborCost = Number(purchase?.laborCost ?? 0)
          const grandTotal = partsTotal + otherTotal + laborCost

          const invoiceCount = await tx.invoice.count()
          const invoiceNumber = `INV-${String(invoiceCount + 1).padStart(6, "0")}`

          await tx.invoice.upsert({
            where: { claimId: input.claimId },
            create: {
              claimId: input.claimId,
              invoiceNumber,
              partsTotal,
              laborCost,
              otherTotal,
              grandTotal,
              status: "DRAFT",
            },
            update: { partsTotal, laborCost, otherTotal, grandTotal },
          })
        }

        return updatedClaim
      })
    }),
})
