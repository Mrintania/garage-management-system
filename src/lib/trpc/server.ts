import "server-only"
import { createCallerFactory } from "@/server/trpc/trpc"
import { appRouter } from "@/server/trpc"
import { createTRPCContext } from "@/server/trpc/context"

const createCaller = createCallerFactory(appRouter)

export const api = createCaller(createTRPCContext)
