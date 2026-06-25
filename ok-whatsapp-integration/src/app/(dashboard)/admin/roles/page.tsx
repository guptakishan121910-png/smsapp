"use client"

import { useState, useMemo } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Shield, Loader2, Plus, Pencil, Trash2, Users } from "lucide-react"
import { formatDate } from "@/lib/utils"

interface Role {
  id: string
  name: string
  description: string | null
  created_at: string
}

interface Permission {
  id: string
  action: string
  subject: string
  description: string | null
}

interface RolePermissionRow {
  permission_id: string
}

const permissionGroups: Record<string, string> = {
  dashboard: "Dashboard",
  primary: "Primary Routes",
  secondary: "Secondary Routes",
  dlrcode: "DLR Codes",
  role: "Role Management",
  app: "App Settings",
  user: "User Management",
  profile: "Profile",
  sms: "SMS",
  dlt: "DLT Templates",
  sender: "Sender IDs",
  phone: "Phone Book",
  blacklist: "Blacklist",
  credit: "Credit",
  report: "Reports",
  admin: "Admin Operations",
  voice: "Voice SMS",
  whatsapp: "WhatsApp",
  wa: "WhatsApp",
}

function getGroup(action: string): string {
  const prefix = action.split("-")[0]
  return permissionGroups[prefix] || "Other"
}

export default function RolesPage() {
  const supabase = createClient()
  const queryClient = useQueryClient()
  const { user } = useAuthStore()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<Role | null>(null)
  const [formName, setFormName] = useState("")
  const [formDescription, setFormDescription] = useState("")
  const [toggledPerms, setToggledPerms] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState("")

  const rolesQuery = useQuery({
    queryKey: ["roles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("roles").select("*").order("name")
      if (error) throw error
      return data as Role[]
    },
  })

  const permissionsQuery = useQuery({
    queryKey: ["permissions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("permissions").select("*").order("action")
      if (error) throw error
      return data as Permission[]
    },
  })

  const rolePermsQuery = useQuery({
    queryKey: ["role_permissions", editingRole?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("role_permissions")
        .select("permission_id")
        .eq("role_id", editingRole!.id)
      if (error) throw error
      return data as RolePermissionRow[]
    },
    enabled: !!editingRole,
    staleTime: Infinity,
    select: (data) => new Set(data.map((rp) => rp.permission_id)),
  })

  const selectedPerms = useMemo(() => {
    const base = rolePermsQuery.data ?? new Set<string>()
    if (toggledPerms.size === 0) return base
    const result = new Set(base)
    for (const id of toggledPerms) {
      if (result.has(id)) result.delete(id)
      else result.add(id)
    }
    return result
  }, [rolePermsQuery.data, toggledPerms])

  const openCreateSheet = () => {
    setEditingRole(null)
    setFormName("")
    setFormDescription("")
    setToggledPerms(new Set())
    setSheetOpen(true)
  }

  const openEditSheet = (role: Role) => {
    setEditingRole(role)
    setFormName(role.name)
    setFormDescription(role.description || "")
    setSheetOpen(true)
  }

  const togglePermission = (permId: string) => {
    setToggledPerms((prev) => {
      const next = new Set(prev)
      if (next.has(permId)) next.delete(permId)
      else next.add(permId)
      return next
    })
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!formName.trim()) throw new Error("Role name is required")
      if (editingRole) {
        const { error: updateError } = await supabase
          .from("roles")
          .update({ name: formName.trim(), description: formDescription.trim() || null })
          .eq("id", editingRole.id)
        if (updateError) throw updateError

        const { error: delError } = await supabase
          .from("role_permissions")
          .delete()
          .eq("role_id", editingRole.id)
        if (delError) throw delError

        if (selectedPerms.size > 0) {
          const perms = Array.from(selectedPerms).map((pid) => ({
            role_id: editingRole.id,
            permission_id: pid,
          }))
          const { error: insError } = await supabase.from("role_permissions").insert(perms)
          if (insError) throw insError
        }
      } else {
        const { data: newRole, error: createError } = await supabase
          .from("roles")
          .insert({ name: formName.trim(), description: formDescription.trim() || null })
          .select()
          .single()
        if (createError) throw createError

        if (selectedPerms.size > 0 && newRole) {
          const perms = Array.from(selectedPerms).map((pid) => ({
            role_id: newRole.id,
            permission_id: pid,
          }))
          const { error: insError } = await supabase.from("role_permissions").insert(perms)
          if (insError) throw insError
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] })
      queryClient.invalidateQueries({ queryKey: ["role_permissions"] })
      setSheetOpen(false)
      toast.success(editingRole ? "Role updated" : "Role created")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to save role")
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (roleId: string) => {
      await supabase.from("role_permissions").delete().eq("role_id", roleId)
      const { error } = await supabase.from("roles").delete().eq("id", roleId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] })
      queryClient.invalidateQueries({ queryKey: ["role_permissions"] })
      toast.success("Role deleted")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to delete role")
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim()) {
      toast.error("Role name is required")
      return
    }
    saveMutation.mutate()
  }

  const handleDelete = (roleId: string) => {
    deleteMutation.mutate(roleId)
  }

  const permissions = permissionsQuery.data ?? []
  const groupedPermissions = permissions.reduce<Record<string, Permission[]>>((acc, perm) => {
    const group = getGroup(perm.action)
    if (!acc[group]) acc[group] = []
    acc[group].push(perm)
    return acc
  }, {})

  const filteredGroups = Object.entries(groupedPermissions).filter(([group, perms]) =>
    !searchQuery || group.toLowerCase().includes(searchQuery.toLowerCase()) ||
    perms.some((p) => p.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  if (rolesQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Role Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage roles and assign permissions</p>
        </div>
        {user?.role === "admin" && (
          <Button onClick={openCreateSheet} className="gap-2">
            <Plus className="h-4 w-4" /> Add Role
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {(rolesQuery.data ?? []).map((role) => (
          <Card key={role.id} className="relative">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Shield className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-medium capitalize">{role.name}</CardTitle>
                    <CardDescription className="text-xs">
                      {role.description || "No description"}
                    </CardDescription>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">Created {formatDate(role.created_at)}</p>
              <div className="flex gap-2 mt-3">
                <Button variant="outline" size="sm" className="gap-1" onClick={() => openEditSheet(role)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                {role.name !== "admin" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1 text-red-400 hover:text-red-300"
                    onClick={() => handleDelete(role.id)}
                    disabled={deleteMutation.isPending && deleteMutation.variables === role.id}
                  >
                    {deleteMutation.isPending && deleteMutation.variables === role.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    Delete
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>{editingRole ? "Edit Role" : "New Role"}</SheetTitle>
            <SheetDescription>
              {editingRole ? "Update role details and permissions" : "Create a new role with custom permissions"}
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit} className="space-y-4 p-4 flex flex-col h-full">
            <div className="space-y-2">
              <Label htmlFor="role-name">Role Name</Label>
              <Input id="role-name" placeholder="e.g. manager" value={formName} onChange={(e) => setFormName(e.target.value)} className="capitalize" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role-desc">Description</Label>
              <Textarea id="role-desc" placeholder="Role description" value={formDescription} onChange={(e) => setFormDescription(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label>Permissions</Label>
              <Input
                placeholder="Search permissions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="mb-2"
              />
              <ScrollArea className="h-[400px] rounded-md border p-4">
                {filteredGroups.map(([group, perms]) => (
                  <div key={group} className="mb-4">
                    <h4 className="text-sm font-semibold text-muted-foreground mb-2">{group}</h4>
                    <div className="grid gap-2">
                      {perms.map((perm) => (
                        <label
                          key={perm.id}
                          className="flex items-start gap-3 rounded-md border p-2 hover:bg-accent/50 cursor-pointer transition-colors"
                        >
                          <Checkbox
                            checked={selectedPerms.has(perm.id)}
                            onCheckedChange={() => togglePermission(perm.id)}
                            className="mt-0.5"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">{perm.action.replace(/-/g, " ")}</p>
                            {perm.description && (
                              <p className="text-xs text-muted-foreground">{perm.description}</p>
                            )}
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
                {filteredGroups.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-8">No permissions match your search</p>
                )}
              </ScrollArea>
            </div>

            <Button type="submit" className="w-full gap-2 mt-auto" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {saveMutation.isPending ? "Saving..." : editingRole ? "Update Role" : "Create Role"}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  )
}
