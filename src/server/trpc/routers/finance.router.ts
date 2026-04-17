import { createTRPCRouter, protectedProcedure, adminProcedure } from "../trpc"
import { z } from "zod"
import { InvoiceStatus, PaymentMethod } from "@prisma/client"
import { TRPCError } from "@trpc/server"

export const financeRouter = createTRPCRouter({
  getInvoiceByClaimId: protectedProcedure
    .input(z.object({ claimId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.invoice.findUnique({
        where: { claimId: input.claimId },
        include: {
          payments: {
            include: { recordedBy: { select: { id: true, name: true } } },
            orderBy: { paidAt: "desc" },
          },
          claim: { include: { brand: true, carModel: true, insuranceCompany: true } },
        },
      })
    }),

  listInvoices: protectedProcedure
    .input(
      z.object({
        status: z.nativeEnum(InvoiceStatus).optional(),
        page: z.number().default(1),
        limit: z.number().default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      const skip = (input.page - 1) * input.limit
      const where = input.status ? { status: input.status } : {}

      const [items, total] = await Promise.all([
        ctx.db.invoice.findMany({
          where,
          skip,
          take: input.limit,
          orderBy: { createdAt: "desc" },
          include: {
            claim: {
              select: {
                claimNumber: true,
                licensePlate: true,
                customerName: true,
                insuranceCompany: true,
              },
            },
            payments: { select: { amount: true } },
          },
        }),
        ctx.db.invoice.count({ where }),
      ])

      return { items, total, pages: Math.ceil(total / input.limit) }
    }),

  updateInvoice: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        discountAmount: z.number().min(0).optional(),
        vatRate: z.number().min(0).max(100).optional(),
        dueDate: z.date().optional(),
        notes: z.string().optional(),
        status: z.nativeEnum(InvoiceStatus).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, vatRate, discountAmount, ...rest } = input

      const invoice = await ctx.db.invoice.findUnique({ where: { id } })
      if (!invoice) throw new TRPCError({ code: "NOT_FOUND" })

      const subtotal =
        Number(invoice.partsTotal) +
        Number(invoice.laborCost) +
        Number(invoice.otherTotal)
      const discount = discountAmount ?? Number(invoice.discountAmount)
      const rate = vatRate ?? Number(invoice.vatRate)
      const vatAmount = (subtotal - discount) * (rate / 100)
      const grandTotal = subtotal - discount + vatAmount

      return ctx.db.invoice.update({
        where: { id },
        data: {
          ...rest,
          ...(discountAmount !== undefined && { discountAmount }),
          ...(vatRate !== undefined && { vatRate }),
          vatAmount,
          grandTotal,
        },
      })
    }),

  issueInvoice: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.invoice.update({
        where: { id: input.id },
        data: { status: InvoiceStatus.ISSUED, issuedAt: new Date() },
      })
    }),

  recordPayment: protectedProcedure
    .input(
      z.object({
        invoiceId: z.string(),
        amount: z.number().positive(),
        paymentMethod: z.nativeEnum(PaymentMethod),
        paidAt: z.date(),
        referenceNumber: z.string().optional(),
        note: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.$transaction(async (tx) => {
        const payment = await tx.payment.create({
          data: { ...input, recordedById: ctx.session!.user.id },
        })

        const invoice = await tx.invoice.findUnique({
          where: { id: input.invoiceId },
          include: { payments: true },
        })

        if (invoice) {
          const totalPaid = invoice.payments.reduce(
            (sum, p) => sum + Number(p.amount),
            0
          )
          const isPaid = totalPaid >= Number(invoice.grandTotal)
          const isPartial = totalPaid > 0 && !isPaid

          await tx.invoice.update({
            where: { id: input.invoiceId },
            data: {
              status: isPaid
                ? InvoiceStatus.PAID
                : isPartial
                ? InvoiceStatus.PARTIAL
                : invoice.status,
            },
          })
        }

        return payment
      })
    }),

  getReceivables: adminProcedure.query(async ({ ctx }) => {
    const outstanding = await ctx.db.invoice.findMany({
      where: {
        status: { in: [InvoiceStatus.ISSUED, InvoiceStatus.PARTIAL, InvoiceStatus.OVERDUE] },
        claim: { insuranceCompanyId: { not: null } },
      },
      include: {
        claim: { include: { insuranceCompany: true } },
        payments: { select: { amount: true } },
      },
    })

    const grouped = outstanding.reduce(
      (acc, inv) => {
        const company = inv.claim.insuranceCompany
        if (!company) return acc

        const paid = inv.payments.reduce((s, p) => s + Number(p.amount), 0)
        const owed = Number(inv.grandTotal) - paid
        const key = company.id

        if (!acc[key]) {
          acc[key] = {
            insurer: company,
            count: 0,
            totalOwed: 0,
            oldestDate: inv.createdAt,
          }
        }
        acc[key].count++
        acc[key].totalOwed += owed
        if (inv.createdAt < acc[key].oldestDate) {
          acc[key].oldestDate = inv.createdAt
        }
        return acc
      },
      {} as Record<
        number,
        {
          insurer: { id: number; nameTh: string; nameEn: string; shortCode: string }
          count: number
          totalOwed: number
          oldestDate: Date
        }
      >
    )

    return Object.values(grouped).sort((a, b) => b.totalOwed - a.totalOwed)
  }),
})
