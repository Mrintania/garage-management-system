import { createTRPCRouter, protectedProcedure } from "../trpc"
import { z } from "zod"
import { ClaimStatus } from "@prisma/client"

const dateRangeInput = z.object({
  startDate: z.date(),
  endDate: z.date(),
})

export const reportsRouter = createTRPCRouter({
  revenueSummary: protectedProcedure
    .input(dateRangeInput)
    .query(async ({ ctx, input }) => {
      const invoices = await ctx.db.invoice.findMany({
        where: {
          status: "PAID",
          issuedAt: { gte: input.startDate, lte: input.endDate },
        },
        include: {
          payments: true,
          claim: { select: { paymentType: true } },
        },
      })

      const total = invoices.reduce((sum, inv) => sum + Number(inv.grandTotal), 0)

      const byPaymentType = invoices.reduce(
        (acc, inv) => {
          const type = inv.claim.paymentType
          acc[type] = (acc[type] ?? 0) + Number(inv.grandTotal)
          return acc
        },
        {} as Record<string, number>
      )

      return { total, byPaymentType, count: invoices.length }
    }),

  profitSummary: protectedProcedure
    .input(dateRangeInput)
    .query(async ({ ctx, input }) => {
      const invoices = await ctx.db.invoice.findMany({
        where: {
          status: "PAID",
          issuedAt: { gte: input.startDate, lte: input.endDate },
        },
      })

      const revenue = invoices.reduce((sum, inv) => sum + Number(inv.grandTotal), 0)
      const cost = invoices.reduce(
        (sum, inv) =>
          sum + Number(inv.partsTotal) + Number(inv.laborCost) + Number(inv.otherTotal),
        0
      )
      const grossProfit = revenue - cost
      const margin = revenue > 0 ? (grossProfit / revenue) * 100 : 0

      return { revenue, cost, grossProfit, margin }
    }),

  jobStats: protectedProcedure
    .input(dateRangeInput)
    .query(async ({ ctx, input }) => {
      const claims = await ctx.db.claim.findMany({
        where: { createdAt: { gte: input.startDate, lte: input.endDate } },
        include: {
          repairTracking: true,
          partsPurchase: true,
        },
      })

      const byStatus = Object.values(ClaimStatus).map((status) => ({
        status,
        count: claims.filter((c) => c.status === status).length,
      }))

      const repairTypeCounts: Record<string, number> = {}
      for (const claim of claims) {
        for (const type of claim.partsPurchase?.repairTypes ?? []) {
          repairTypeCounts[type] = (repairTypeCounts[type] ?? 0) + 1
        }
      }

      const completedClaims = claims.filter(
        (c) => c.repairTracking?.completedAt && c.repairTracking.startedAt
      )
      const avgRepairDays =
        completedClaims.length > 0
          ? completedClaims.reduce((sum, c) => {
              const days =
                (c.repairTracking!.completedAt!.getTime() -
                  c.repairTracking!.startedAt.getTime()) /
                (1000 * 60 * 60 * 24)
              return sum + days
            }, 0) / completedClaims.length
          : 0

      return {
        total: claims.length,
        byStatus,
        byRepairType: Object.entries(repairTypeCounts).map(([type, count]) => ({
          type,
          count,
        })),
        avgRepairDays: Math.round(avgRepairDays * 10) / 10,
      }
    }),

  mechanicStats: protectedProcedure
    .input(dateRangeInput)
    .query(async ({ ctx, input }) => {
      const mechanics = await ctx.db.user.findMany({
        where: { role: "MECHANIC", isActive: true },
      })

      const stats = await Promise.all(
        mechanics.map(async (mechanic) => {
          const claims = await ctx.db.claim.findMany({
            where: {
              assignedMechanicId: mechanic.id,
              createdAt: { gte: input.startDate, lte: input.endDate },
            },
            include: { repairTracking: true, supervisorEvaluation: true },
          })

          const completed = claims.filter(
            (c) => c.status === ClaimStatus.COMPLETED || c.status === ClaimStatus.SUPERVISOR_REVIEWED || c.status === ClaimStatus.CUSTOMER_REVIEWED
          )

          const avgDays =
            completed.length > 0
              ? completed.reduce((sum, c) => {
                  if (!c.repairTracking?.completedAt) return sum
                  return (
                    sum +
                    (c.repairTracking.completedAt.getTime() -
                      c.repairTracking.startedAt.getTime()) /
                      (1000 * 60 * 60 * 24)
                  )
                }, 0) / completed.length
              : 0

          const evalsWithScores = claims
            .filter((c) => c.supervisorEvaluation)
            .map((c) => c.supervisorEvaluation!)

          const avgEvalScore =
            evalsWithScores.length > 0
              ? evalsWithScores.reduce(
                  (sum, e) =>
                    sum +
                    (e.paintQuality +
                      e.panelAlignment +
                      e.colorMatching +
                      e.cleanliness +
                      e.partInstallation +
                      e.overallWorkmanship) /
                      6,
                  0
                ) / evalsWithScores.length
              : null

          return {
            mechanic: { id: mechanic.id, name: mechanic.name },
            jobCount: claims.length,
            completedCount: completed.length,
            avgDays: Math.round(avgDays * 10) / 10,
            avgEvalScore: avgEvalScore ? Math.round(avgEvalScore * 10) / 10 : null,
          }
        })
      )

      return stats.sort((a, b) => b.completedCount - a.completedCount)
    }),

  satisfactionTrend: protectedProcedure
    .input(dateRangeInput)
    .query(async ({ ctx, input }) => {
      const [supervisorEvals, customerEvals] = await Promise.all([
        ctx.db.supervisorEvaluation.findMany({
          where: { createdAt: { gte: input.startDate, lte: input.endDate } },
        }),
        ctx.db.customerEvaluation.findMany({
          where: { submittedAt: { gte: input.startDate, lte: input.endDate } },
        }),
      ])

      const supervisorAvg =
        supervisorEvals.length > 0
          ? {
              paintQuality:
                supervisorEvals.reduce((s, e) => s + e.paintQuality, 0) /
                supervisorEvals.length,
              panelAlignment:
                supervisorEvals.reduce((s, e) => s + e.panelAlignment, 0) /
                supervisorEvals.length,
              colorMatching:
                supervisorEvals.reduce((s, e) => s + e.colorMatching, 0) /
                supervisorEvals.length,
              cleanliness:
                supervisorEvals.reduce((s, e) => s + e.cleanliness, 0) /
                supervisorEvals.length,
              partInstallation:
                supervisorEvals.reduce((s, e) => s + e.partInstallation, 0) /
                supervisorEvals.length,
              overallWorkmanship:
                supervisorEvals.reduce((s, e) => s + e.overallWorkmanship, 0) /
                supervisorEvals.length,
            }
          : null

      const customerAvg =
        customerEvals.length > 0
          ? {
              repairDuration:
                customerEvals.reduce((s, e) => s + e.repairDuration, 0) /
                customerEvals.length,
              repairQuality:
                customerEvals.reduce((s, e) => s + e.repairQuality, 0) /
                customerEvals.length,
              priceFairness:
                customerEvals.reduce((s, e) => s + e.priceFairness, 0) /
                customerEvals.length,
              onTimeDelivery:
                customerEvals.reduce((s, e) => s + e.onTimeDelivery, 0) /
                customerEvals.length,
            }
          : null

      return {
        supervisorCount: supervisorEvals.length,
        customerCount: customerEvals.length,
        supervisorAvg,
        customerAvg,
      }
    }),
})
