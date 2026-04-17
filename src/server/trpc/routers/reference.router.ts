import { createTRPCRouter, publicProcedure } from "../trpc"
import { z } from "zod"

export const referenceRouter = createTRPCRouter({
  carBrands: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.carBrand.findMany({
      where: { isActive: true },
      orderBy: { nameEn: "asc" },
    })
  }),

  carModels: publicProcedure
    .input(z.object({ brandId: z.number() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.carModel.findMany({
        where: { brandId: input.brandId, isActive: true },
        orderBy: { nameEn: "asc" },
      })
    }),

  insurers: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.insuranceCompany.findMany({
      where: { isActive: true },
      orderBy: { nameTh: "asc" },
    })
  }),
})
