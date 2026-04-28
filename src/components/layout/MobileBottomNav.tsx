"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { ClipboardList, BarChart3, CreditCard, Users, Home } from "lucide-react"
import { cn } from "@/lib/utils"

const navItems = [
  { href: "/dashboard", label: "หน้าหลัก", icon: Home, roles: ["ADMIN", "SUPERVISOR", "MECHANIC"] },
  { href: "/claims", label: "ใบเคลม", icon: ClipboardList, roles: ["ADMIN", "SUPERVISOR", "MECHANIC"] },
  { href: "/finance", label: "การเงิน", icon: CreditCard, roles: ["ADMIN", "SUPERVISOR"] },
  { href: "/reports", label: "รายงาน", icon: BarChart3, roles: ["ADMIN", "SUPERVISOR"] },
  { href: "/users", label: "ผู้ใช้", icon: Users, roles: ["ADMIN"] },
]

export function MobileBottomNav() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const role = session?.user?.role ?? ""

  const visible = navItems.filter((item) => item.roles.includes(role))

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-background border-t z-50">
      <div className="flex">
        {visible.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-2 text-xs transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <item.icon className="size-5" />
              {item.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
