import { initTRPC, TRPCError } from "@trpc/server"
import superjson from "superjson"
import { ZodError } from "zod"
import type { Context, ProtectedContext } from "./context"

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    }
  },
})

export const createTRPCRouter = t.router
export const createCallerFactory = t.createCallerFactory

export const publicProcedure = t.procedure

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session?.user?.id) {
    throw new TRPCError({ code: "UNAUTHORIZED" })
  }
  return next({
    ctx: ctx as ProtectedContext,
  })
})

export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.session.user.role !== "ADMIN") {
    throw new TRPCError({ code: "FORBIDDEN" })
  }
  return next({ ctx })
})

export const supervisorProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!["ADMIN", "SUPERVISOR"].includes(ctx.session.user.role)) {
    throw new TRPCError({ code: "FORBIDDEN" })
  }
  return next({ ctx })
})

export const mechanicProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!["ADMIN", "MECHANIC", "SUPERVISOR"].includes(ctx.session.user.role)) {
    throw new TRPCError({ code: "FORBIDDEN" })
  }
  return next({ ctx })
})
