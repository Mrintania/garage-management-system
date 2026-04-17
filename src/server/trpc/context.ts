import { auth } from "@/server/auth"
import { db } from "@/server/db"
import type { Session } from "next-auth"

export type AuthUser = {
  id: string
  email: string
  name: string
  role: string
}

export type Context = {
  session: Session | null
  db: typeof db
}

export type ProtectedContext = Context & {
  session: Session & { user: AuthUser }
}

export async function createTRPCContext(): Promise<Context> {
  const session = await auth()
  return {
    session,
    db,
  }
}
