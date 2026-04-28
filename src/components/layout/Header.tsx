"use client"

import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { signOut } from "next-auth/react"
import { LogOut, User } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

const pageLabels: Record<string, string> = {
  "/dashboard": "ภาพรวม",
  "/claims": "ใบเคลม",
  "/finance": "การเงิน",
  "/reports": "รายงาน",
  "/users": "ผู้ใช้งาน",
}

function getPageLabel(pathname: string): string {
  for (const [key, label] of Object.entries(pageLabels)) {
    if (pathname === key || pathname.startsWith(key + "/")) return label
  }
  return "GMS"
}

export function Header() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const initials = session?.user?.name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) ?? "U"

  return (
    <header className="h-14 border-b flex items-center justify-between px-4 bg-background sticky top-0 z-40">
      <h2 className="font-semibold text-sm lg:text-base">{getPageLabel(pathname)}</h2>
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Avatar className="size-8">
            <AvatarFallback className="text-xs bg-primary text-primary-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel>
            <p className="font-medium truncate">{session?.user?.name}</p>
            <p className="text-xs text-muted-foreground font-normal truncate">{session?.user?.email}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/login" })}>
            <LogOut className="size-4" />
            ออกจากระบบ
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
