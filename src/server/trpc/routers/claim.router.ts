import { createTRPCRouter, protectedProcedure, adminProcedure } from "../trpc"
import { z } from "zod"
import { ClaimStatus, InsuranceClass, PaymentType, VehicleType } from "@prisma/client"
import { TRPCError } from "@trpc/server"

const claimCreateSchema = z.object({
  claimNumber: z.string().min(1),
  openDate: z.date(),
  licensePlate: z.string().min(1),
  vehicleType: z.nativeEnum(VehicleType),
  insuranceClass: z.nativeEnum(InsuranceClass).optional(),
  paymentType: z.nativeEnum(PaymentType),
  brandId: z.number().optional(),
  modelId: z.number().optional(),
  customBrand: z.string().optional(),
  customModel: z.string().optional(),
  insuranceCompanyId: z.number().optional(),
  customerName: z.string().optional(),
  customerPhone: z.string().optional(),
  assignedMechanicId: z.string().optional(),
})

export const claimRouter = createTRPCRouter({
  list: protectedProcedure
    .input(
      z.object({
        status: z.nativeEnum(ClaimStatus).optional(),
        search: z.string().optional(),
        page: z.number().default(1),
        limit: z.number().default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      const skip = (input.page - 1) * input.limit
      const where = {
        ...(input.status && { status: input.status }),
        ...(input.search && {
          OR: [
            { claimNumber: { contains: input.search, mode: "insensitive" as const } },
            { licensePlate: { contains: input.search, mode: "insensitive" as const } },
            { customerName: { contains: input.search, mode: "insensitive" as const } },
          ],
        }),
      }

      const [items, total] = await Promise.all([
        ctx.db.claim.findMany({
          where,
          skip,
          take: input.limit,
          orderBy: { createdAt: "desc" },
          include: {
            brand: true,
            carModel: true,
            insuranceCompany: true,
            assignedMechanic: { select: { id: true, name: true } },
            createdBy: { select: { id: true, name: true } },
          },
        }),
        ctx.db.claim.count({ where }),
      ])

      return { items, total, pages: Math.ceil(total / input.limit) }
    }),

  byId: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const claim = await ctx.db.claim.findUnique({
        where: { id: input.id },
        include: {
          brand: true,
          carModel: true,
          insuranceCompany: true,
          createdBy: { select: { id: true, name: true } },
          assignedMechanic: { select: { id: true, name: true } },
          partsPurchase: {
            include: { partsItems: true, otherItems: true },
          },
          repairTracking: {
            include: {
              history: {
                include: { updatedBy: { select: { id: true, name: true } } },
                orderBy: { updatedAt: "asc" },
              },
            },
          },
          supervisorEvaluation: {
            include: { supervisor: { select: { id: true, name: true } } },
          },
          customerEvaluation: true,
          invoice: { include: { payments: true } },
        },
      })

      if (!claim) {
        throw new TRPCError({ code: "NOT_FOUND", message: "ไม่พบใบเคลม" })
      }

      return claim
    }),

  create: protectedProcedure
    .input(claimCreateSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.claim.findUnique({
        where: { claimNumber: input.claimNumber },
      })
      if (existing) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "เลขที่ใบเคลมนี้มีอยู่แล้ว",
        })
      }

      return ctx.db.$transaction(async (tx) => {
        const { brandId, modelId, insuranceCompanyId, assignedMechanicId, ...rest } = input
        const claim = await tx.claim.create({
          data: {
            ...rest,
            ...(brandId && { brandId }),
            ...(modelId && { modelId }),
            ...(insuranceCompanyId && { insuranceCompanyId }),
            ...(assignedMechanicId && { assignedMechanicId }),
            createdById: ctx.session.user.id,
            status: ClaimStatus.OPENED,
          },
        })

        await tx.repairTracking.create({
          data: {
            claimId: claim.id,
            currentStatus: ClaimStatus.OPENED,
          },
        })

        return claim
      })
    }),

  update: protectedProcedure
    .input(claimCreateSchema.partial().extend({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input
      return ctx.db.claim.update({ where: { id }, data })
    }),

  delete: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.claim.delete({ where: { id: input.id } })
    }),
})
