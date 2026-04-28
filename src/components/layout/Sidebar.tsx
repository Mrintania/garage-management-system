"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { useSession } from "next-auth/react"
import {
  Wrench,
  ClipboardList,
  BarChart3,
  Users,
  CreditCard,
  LogOut,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

const navItems = [
  { href: "/dashboard", label: "ภาพรวม", icon: BarChart3, roles: ["ADMIN", "SUPERVISOR", "MECHANIC"] },
  { href: "/claims", label: "ใบเคลม", icon: ClipboardList, roles: ["ADMIN", "SUPERVISOR", "MECHANIC"] },
  { href: "/finance", label: "การเงิน", icon: CreditCard, roles: ["ADMIN", "SUPERVISOR"] },
  { href: "/reports", label: "รายงาน", icon: BarChart3, roles: ["ADMIN", "SUPERVISOR"] },
  { href: "/users", label: "ผู้ใช้งาน", icon: Users, roles: ["ADMIN"] },
]

export function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const role = session?.user?.role ?? ""

  const visible = navItems.filter((item) => item.roles.includes(role))

  return (
    <aside className="hidden lg:flex flex-col w-60 border-r bg-sidebar min-h-screen fixed left-0 top-0">
      <div className="flex items-center gap-3 px-6 py-5 border-b">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground">
          <Wrench className="size-4" />
        </div>
        <div>
          <p className="font-bold text-sm leading-none">GMS</p>
          <p className="text-xs text-muted-foreground">ระบบจัดการอู่</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {visible.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}
            >
              <item.icon className="size-4 shrink-0" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="px-3 py-4 border-t space-y-2">
        <div className="px-3 py-2">
          <p className="text-xs text-muted-foreground truncate">{session?.user?.name}</p>
          <p className="text-xs text-muted-foreground truncate">{session?.user?.email}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-3 text-muted-foreground"
          onClick={() => signOut({ callbackUrl: "/login" })}
        >
          <LogOut className="size-4" />
          ออกจากระบบ
        </Button>
      </div>
    </aside>
  )
}
