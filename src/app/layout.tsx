import type { Metadata } from "next"
import "./globals.css"
import { TRPCProvider } from "@/lib/trpc/provider"
import { SessionProvider } from "next-auth/react"
import { auth } from "@/server/auth"
import { Sarabun } from "next/font/google"
import { cn } from "@/lib/utils"
import { Toaster } from "@/components/ui/sonner"

const sarabun = Sarabun({
  subsets: ["latin", "thai"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
})

export const metadata: Metadata = {
  title: "GMS - ระบบจัดการอู่ซ่อมรถ",
  description: "ระบบจัดการอู่ซ่อมรถยนต์ครบวงจร",
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const session = await auth()

  return (
    <html lang="th" className={cn("h-full", sarabun.variable)}>
      <body className="min-h-full flex flex-col antialiased">
        <SessionProvider session={session}>
          <TRPCProvider>{children}</TRPCProvider>
          <Toaster richColors position="top-right" />
        </SessionProvider>
      </body>
    </html>
  )
}
