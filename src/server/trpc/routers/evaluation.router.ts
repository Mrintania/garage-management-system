import { createTRPCRouter, protectedProcedure, supervisorProcedure, publicProcedure } from "../trpc"
import { z } from "zod"
import { ClaimStatus } from "@prisma/client"
import { TRPCError } from "@trpc/server"

const ratingSchema = z.number().int().min(1).max(5)

const supervisorEvalSchema = z.object({
  claimId: z.string(),
  paintQuality: ratingSchema,
  paintQualityNote: z.string().optional(),
  panelAlignment: ratingSchema,
  panelAlignmentNote: z.string().optional(),
  colorMatching: ratingSchema,
  colorMatchingNote: z.string().optional(),
  cleanliness: ratingSchema,
  cleanlinessNote: z.string().optional(),
  partInstallation: ratingSchema,
  partInstallationNote: z.string().optional(),
  overallWorkmanship: ratingSchema,
  overallNote: z.string().optional(),
})

const customerEvalSchema = z.object({
  token: z.string(),
  repairDuration: ratingSchema,
  repairDurationNote: z.string().optional(),
  repairQuality: ratingSchema,
  repairQualityNote: z.string().optional(),
  priceFairness: ratingSchema,
  priceFairnessNote: z.string().optional(),
  onTimeDelivery: ratingSchema,
  onTimeDeliveryNote: z.string().optional(),
  otherFeedback: z.string().optional(),
})

export const evaluationRouter = createTRPCRouter({
  getSupervisorEval: protectedProcedure
    .input(z.object({ claimId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.supervisorEvaluation.findUnique({
        where: { claimId: input.claimId },
        include: { supervisor: { select: { id: true, name: true } } },
      })
    }),

  submitSupervisorEval: supervisorProcedure
    .input(supervisorEvalSchema)
    .mutation(async ({ ctx, input }) => {
      const { claimId, ...evalData } = input

      const claim = await ctx.db.claim.findUnique({ where: { id: claimId } })
      if (!claim) {
        throw new TRPCError({ code: "NOT_FOUND", message: "ไม่พบใบเคลม" })
      }
      if (claim.status !== ClaimStatus.COMPLETED) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "สถานะงานต้องเป็น COMPLETED ก่อนประเมิน",
        })
      }

      return ctx.db.$transaction(async (tx) => {
        const evaluation = await tx.supervisorEvaluation.upsert({
          where: { claimId },
          create: { claimId, supervisorId: ctx.session.user.id, ...evalData },
          update: { ...evalData },
        })

        await tx.claim.update({
          where: { id: claimId },
          data: { status: ClaimStatus.SUPERVISOR_REVIEWED },
        })
        const tracking = await tx.repairTracking.findUnique({ where: { claimId } })
        if (tracking) {
          await tx.repairTracking.update({
            where: { claimId },
            data: { currentStatus: ClaimStatus.SUPERVISOR_REVIEWED },
          })
          await tx.trackingHistory.create({
            data: {
              repairTrackingId: tracking.id,
              fromStatus: ClaimStatus.COMPLETED,
              toStatus: ClaimStatus.SUPERVISOR_REVIEWED,
              note: "หัวหน้างานประเมินเสร็จสิ้น",
              updatedById: ctx.session.user.id,
            },
          })
        }

        return evaluation
      })
    }),

  generateCustomerToken: protectedProcedure
    .input(z.object({ claimId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const claim = await ctx.db.claim.findUnique({ where: { id: input.claimId } })
      if (!claim || claim.status !== ClaimStatus.SUPERVISOR_REVIEWED) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "ต้องผ่านการประเมินจากหัวหน้างานก่อน",
        })
      }

      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 7)

      return ctx.db.customerToken.upsert({
        where: { claimId: input.claimId },
        create: { claimId: input.claimId, expiresAt },
        update: { expiresAt, usedAt: null },
      })
    }),

  validateCustomerToken: publicProcedure
    .input(z.object({ token: z.string() }))
    .query(async ({ ctx, input }) => {
      const tokenRecord = await ctx.db.customerToken.findUnique({
        where: { token: input.token },
        include: {
          claim: {
            include: {
              brand: true,
              carModel: true,
            },
          },
        },
      })

      if (!tokenRecord) {
        throw new TRPCError({ code: "NOT_FOUND", message: "ลิงก์ไม่ถูกต้อง" })
      }
      if (tokenRecord.usedAt) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "ลิงก์นี้ถูกใช้งานแล้ว" })
      }
      if (new Date() > tokenRecord.expiresAt) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "ลิงก์หมดอายุแล้ว" })
      }

      return tokenRecord
    }),

  submitCustomerEval: publicProcedure
    .input(customerEvalSchema)
    .mutation(async ({ ctx, input }) => {
      const { token, ...evalData } = input

      const tokenRecord = await ctx.db.customerToken.findUnique({
        where: { token },
      })

      if (!tokenRecord || tokenRecord.usedAt || new Date() > tokenRecord.expiresAt) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "ลิงก์ไม่ถูกต้องหรือหมดอายุ" })
      }

      return ctx.db.$transaction(async (tx) => {
        const evaluation = await tx.customerEvaluation.create({
          data: { claimId: tokenRecord.claimId, ...evalData },
        })

        await tx.customerToken.update({
          where: { token },
          data: { usedAt: new Date() },
        })

        await tx.claim.update({
          where: { id: tokenRecord.claimId },
          data: { status: ClaimStatus.CUSTOMER_REVIEWED },
        })

        const tracking = await tx.repairTracking.findUnique({
          where: { claimId: tokenRecord.claimId },
        })
        if (tracking) {
          await tx.repairTracking.update({
            where: { claimId: tokenRecord.claimId },
            data: { currentStatus: ClaimStatus.CUSTOMER_REVIEWED },
          })
          await tx.trackingHistory.create({
            data: {
              repairTrackingId: tracking.id,
              fromStatus: ClaimStatus.SUPERVISOR_REVIEWED,
              toStatus: ClaimStatus.CUSTOMER_REVIEWED,
              note: "ลูกค้าประเมินเสร็จสิ้น",
              // No user for customer-initiated update
            },
          })
        }

        return evaluation
      })
    }),

  getCustomerEval: protectedProcedure
    .input(z.object({ claimId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.customerEvaluation.findUnique({
        where: { claimId: input.claimId },
      })
    }),
})
