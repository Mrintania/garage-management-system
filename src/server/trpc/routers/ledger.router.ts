import { z } from "zod"
import { createTRPCRouter, protectedProcedure, adminProcedure } from "../trpc"
import { TransactionType } from "@prisma/client"

export const ledgerRouter = createTRPCRouter({
  list: protectedProcedure
    .input(z.object({
      type: z.nativeEnum(TransactionType).optional(),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
      page: z.number().int().positive().default(1),
      limit: z.number().int().positive().default(20),
    }))
    .query(async ({ ctx, input }) => {
      const { type, startDate, endDate, page, limit } = input
      const where = {
        ...(type && { type }),
        ...(startDate || endDate ? {
          date: {
            ...(startDate && { gte: new Date(startDate) }),
            ...(endDate && { lte: new Date(endDate) }),
          },
        } : {}),
      }
      const [entries, total] = await Promise.all([
        ctx.db.ledgerEntry.findMany({
          where,
          include: { recordedBy: { select: { name: true } } },
          orderBy: [{ date: "desc" }, { createdAt: "desc" }],
          skip: (page - 1) * limit,
          take: limit,
        }),
        ctx.db.ledgerEntry.count({ where }),
      ])
      return { entries, total, pageCount: Math.ceil(total / limit) }
    }),

  summary: protectedProcedure
    .input(z.object({
      startDate: z.string().optional(),
      endDate: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const where = input.startDate || input.endDate ? {
        date: {
          ...(input.startDate && { gte: new Date(input.startDate) }),
          ...(input.endDate && { lte: new Date(input.endDate) }),
        },
      } : {}
      const result = await ctx.db.ledgerEntry.groupBy({
        by: ["type"],
        where,
        _sum: { amount: true },
      })
      const income = result.find(r => r.type === "INCOME")?._sum.amount ?? 0
      const expense = result.find(r => r.type === "EXPENSE")?._sum.amount ?? 0
      return { income: Number(income), expense: Number(expense), net: Number(income) - Number(expense) }
    }),

  create: protectedProcedure
    .input(z.object({
      type: z.nativeEnum(TransactionType),
      category: z.string().min(1, "กรุณากรอกหมวดหมู่"),
      amount: z.number({ coerce: true }).positive("จำนวนเงินต้องมากกว่า 0"),
      description: z.string().optional(),
      date: z.string().min(1, "กรุณาเลือกวันที่"),
    }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.ledgerEntry.create({
        data: {
          type: input.type,
          category: input.category,
          amount: input.amount,
          description: input.description,
          date: new Date(input.date),
          recordedById: ctx.session.user.id,
        },
      })
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.string(),
      type: z.nativeEnum(TransactionType).optional(),
      category: z.string().min(1).optional(),
      amount: z.number({ coerce: true }).positive().optional(),
      description: z.string().optional(),
      date: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const { id, date, ...rest } = input
      return ctx.db.ledgerEntry.update({
        where: { id },
        data: { ...rest, ...(date && { date: new Date(date) }) },
      })
    }),

  delete: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.ledgerEntry.delete({ where: { id: input.id } })
    }),
})
