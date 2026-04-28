"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { UserRole } from "@prisma/client"
import { trpc } from "@/lib/trpc/client"
import { USER_ROLE_LABELS } from "@/lib/constants/repair-types"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { Plus, UserX, UserCheck, Pencil } from "lucide-react"

type UserItem = {
  id: string
  name: string
  email: string
  role: string
  phone: string | null
  isActive: boolean
}

const createSchema = z.object({
  name: z.string().min(1, "กรุณากรอกชื่อ"),
  email: z.string().email("อีเมลไม่ถูกต้อง"),
  password: z.string().min(8, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร"),
  role: z.nativeEnum(UserRole),
  phone: z.string().optional(),
})

const editSchema = z.object({
  name: z.string().min(1, "กรุณากรอกชื่อ"),
  role: z.nativeEnum(UserRole),
  phone: z.string().optional(),
  newPassword: z.string().optional(),
})

type CreateForm = z.infer<typeof createSchema>
type EditForm = z.infer<typeof editSchema>

export function UserManagement() {
  const [createOpen, setCreateOpen] = useState(false)
  const [editUser, setEditUser] = useState<UserItem | null>(null)
  const utils = trpc.useUtils()

  const { data: users, isLoading } = trpc.user.list.useQuery()

  const createUser = trpc.user.create.useMutation({
    onSuccess: () => {
      toast.success("สร้างผู้ใช้งานสำเร็จ")
      setCreateOpen(false)
      utils.user.list.invalidate()
      createForm.reset()
    },
    onError: (err) => toast.error(err.message),
  })

  const updateUser = trpc.user.update.useMutation({
    onSuccess: () => {
      toast.success("อัปเดตสำเร็จ")
      utils.user.list.invalidate()
    },
    onError: (err) => toast.error(err.message),
  })

  const resetPassword = trpc.user.resetPassword.useMutation({
    onSuccess: () => toast.success("เปลี่ยนรหัสผ่านสำเร็จ"),
    onError: (err) => toast.error(err.message),
  })

  const createForm = useForm<CreateForm>({
    resolver: zodResolver(createSchema),
    defaultValues: { role: UserRole.MECHANIC },
  })

  const editForm = useForm<EditForm>({
    resolver: zodResolver(editSchema),
  })

  function openEdit(user: UserItem) {
    setEditUser(user)
    editForm.reset({
      name: user.name,
      role: user.role as UserRole,
      phone: user.phone ?? "",
      newPassword: "",
    })
  }

  async function onEditSubmit(values: EditForm) {
    if (!editUser) return
    await updateUser.mutateAsync({ id: editUser.id, name: values.name, role: values.role, phone: values.phone })
    if (values.newPassword && values.newPassword.length >= 8) {
      await resetPassword.mutateAsync({ id: editUser.id, newPassword: values.newPassword })
    }
    setEditUser(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" /> เพิ่มผู้ใช้งาน
        </Button>
      </div>

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>สร้างผู้ใช้งานใหม่</DialogTitle>
          </DialogHeader>
          <Form {...createForm}>
            <form onSubmit={createForm.handleSubmit((v) => createUser.mutate(v))} className="grid gap-3">
              <FormField control={createForm.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>ชื่อ-นามสกุล</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={createForm.control} name="email" render={({ field }) => (
                <FormItem>
                  <FormLabel>อีเมล</FormLabel>
                  <FormControl><Input type="email" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={createForm.control} name="password" render={({ field }) => (
                <FormItem>
                  <FormLabel>รหัสผ่าน</FormLabel>
                  <FormControl><Input type="password" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={createForm.control} name="role" render={({ field }) => (
                <FormItem>
                  <FormLabel>บทบาท</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl><SelectTrigger><SelectValue>{USER_ROLE_LABELS[field.value as keyof typeof USER_ROLE_LABELS] ?? field.value}</SelectValue></SelectTrigger></FormControl>
                    <SelectContent>
                      {Object.entries(USER_ROLE_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )} />
              <FormField control={createForm.control} name="phone" render={({ field }) => (
                <FormItem>
                  <FormLabel>โทรศัพท์</FormLabel>
                  <FormControl><Input placeholder="0812345678" {...field} /></FormControl>
                </FormItem>
              )} />
              <Button type="submit" disabled={createUser.isPending}>
                {createUser.isPending ? "กำลังสร้าง..." : "สร้างผู้ใช้งาน"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editUser} onOpenChange={(o) => { if (!o) setEditUser(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>แก้ไขผู้ใช้งาน</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="grid gap-3">
              <FormField control={editForm.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>ชื่อ-นามสกุล</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={editForm.control} name="role" render={({ field }) => (
                <FormItem>
                  <FormLabel>บทบาท</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl><SelectTrigger><SelectValue>{USER_ROLE_LABELS[field.value as keyof typeof USER_ROLE_LABELS] ?? field.value}</SelectValue></SelectTrigger></FormControl>
                    <SelectContent>
                      {Object.entries(USER_ROLE_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )} />
              <FormField control={editForm.control} name="phone" render={({ field }) => (
                <FormItem>
                  <FormLabel>โทรศัพท์</FormLabel>
                  <FormControl><Input placeholder="0812345678" {...field} /></FormControl>
                </FormItem>
              )} />
              <Separator />
              <FormField control={editForm.control} name="newPassword" render={({ field }) => (
                <FormItem>
                  <FormLabel>รหัสผ่านใหม่ <span className="text-muted-foreground font-normal">(เว้นว่างถ้าไม่เปลี่ยน)</span></FormLabel>
                  <FormControl><Input type="password" placeholder="อย่างน้อย 8 ตัวอักษร" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <Button type="submit" disabled={updateUser.isPending || resetPassword.isPending}>
                {updateUser.isPending || resetPassword.isPending ? "กำลังบันทึก..." : "บันทึก"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Card>
        <CardContent className="pt-4">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : (
            <div className="divide-y">
              {users?.map((user) => (
                <div key={user.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  </div>
                  <Badge variant="outline" className="shrink-0">
                    {USER_ROLE_LABELS[user.role as keyof typeof USER_ROLE_LABELS]}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={user.isActive ? "text-green-700 border-green-700 shrink-0" : "text-muted-foreground shrink-0"}
                  >
                    {user.isActive ? "ใช้งาน" : "ปิดใช้งาน"}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEdit(user as UserItem)}
                    title="แก้ไข"
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => updateUser.mutate({ id: user.id, isActive: !user.isActive })}
                    title={user.isActive ? "ปิดการใช้งาน" : "เปิดการใช้งาน"}
                  >
                    {user.isActive ? <UserX className="size-4" /> : <UserCheck className="size-4" />}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
