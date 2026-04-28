import { auth } from "@/server/auth"
import { NextResponse } from "next/server"

export default auth((req) => {
  const { nextUrl, auth: session } = req
  const isLoggedIn = !!session?.user
  const role = session?.user?.role as string | undefined

  // Public routes
  if (
    nextUrl.pathname.startsWith("/login") ||
    nextUrl.pathname.startsWith("/evaluate") ||
    nextUrl.pathname.startsWith("/api")
  ) {
    return NextResponse.next()
  }

  // Redirect unauthenticated
  if (!isLoggedIn) {
    return NextResponse.redirect(new URL("/login", nextUrl))
  }

  // Role-based route guards
  if (nextUrl.pathname.startsWith("/dashboard/users") && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", nextUrl))
  }

  if (
    nextUrl.pathname.startsWith("/dashboard/reports") &&
    role === "MECHANIC"
  ) {
    return NextResponse.redirect(new URL("/dashboard", nextUrl))
  }

  if (
    nextUrl.pathname.startsWith("/dashboard/finance") &&
    role === "MECHANIC"
  ) {
    return NextResponse.redirect(new URL("/dashboard", nextUrl))
  }

  return NextResponse.next()
})

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|public).*)"],
}
