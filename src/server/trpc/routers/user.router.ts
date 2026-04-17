import { createTRPCRouter, adminProcedure, protectedProcedure } from "../trpc"
import { z } from "zod"
import { UserRole } from "@prisma/client"
import bcrypt from "bcryptjs"
import { TRPCError } from "@trpc/server"

export const userRouter = createTRPCRouter({
  list: adminProcedure.query(async ({ ctx }) => {
    return ctx.db.user.findMany({
      select: { id: true, name: true, email: true, role: true, phone: true, isActive: true, createdAt: true },
      orderBy: { name: "asc" },
    })
  }),

  mechanics: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.user.findMany({
      where: { role: UserRole.MECHANIC, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    })
  }),

  create: adminProcedure
    .input(
      z.object({
        name: z.string().min(1),
        email: z.string().email(),
        password: z.string().min(8),
        role: z.nativeEnum(UserRole),
        phone: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.user.findUnique({ where: { email: input.email } })
      if (existing) {
        throw new TRPCError({ code: "CONFLICT", message: "อีเมลนี้ถูกใช้แล้ว" })
      }
      const passwordHash = await bcrypt.hash(input.password, 12)
      return ctx.db.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash,
          role: input.role,
          phone: input.phone,
        },
        select: { id: true, name: true, email: true, role: true },
      })
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().min(1).optional(),
        role: z.nativeEnum(UserRole).optional(),
        phone: z.string().optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input
      return ctx.db.user.update({
        where: { id },
        data,
        select: { id: true, name: true, email: true, role: true, isActive: true },
      })
    }),

  resetPassword: adminProcedure
    .input(z.object({ id: z.string(), newPassword: z.string().min(8) }))
    .mutation(async ({ ctx, input }) => {
      const passwordHash = await bcrypt.hash(input.newPassword, 12)
      return ctx.db.user.update({
        where: { id: input.id },
        data: { passwordHash },
        select: { id: true },
      })
    }),
})
