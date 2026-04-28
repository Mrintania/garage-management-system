import { createTRPCRouter } from "./trpc"
import { referenceRouter } from "./routers/reference.router"
import { claimRouter } from "./routers/claim.router"
import { partsRouter } from "./routers/parts.router"
import { trackingRouter } from "./routers/tracking.router"
import { evaluationRouter } from "./routers/evaluation.router"
import { financeRouter } from "./routers/finance.router"
import { reportsRouter } from "./routers/reports.router"
import { userRouter } from "./routers/user.router"
import { ledgerRouter } from "./routers/ledger.router"

export const appRouter = createTRPCRouter({
  reference: referenceRouter,
  claim: claimRouter,
  parts: partsRouter,
  tracking: trackingRouter,
  evaluation: evaluationRouter,
  finance: financeRouter,
  ledger: ledgerRouter,
  reports: reportsRouter,
  user: userRouter,
})

export type AppRouter = typeof appRouter
