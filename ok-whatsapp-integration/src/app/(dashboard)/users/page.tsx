"use client"

import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { toast } from "sonner"
import { formatDate } from "@/lib/utils"
import { Loader2, Plus, UserPlus } from "lucide-react"
import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Label } from "@/components/ui/label"
import type { Profile } from "@/types"

export default function UsersPage() {
  const { user } = useAuthStore()
  const supabase = createClient()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    email: "",
    full_name: "",
    phone: "",
    role: "client",
    account_type: "prepaid",
    credits: 0,
  })

  const { data: profiles = [], isLoading } = useQuery({
    queryKey: ["profiles", user?.id, user?.role],
    queryFn: async () => {
      if (!user) return []
      let query = supabase.from("profiles").select("*").order("created_at", { ascending: false })
      if (user.role === "reseller") {
        query = query.eq("parent_id", user.id)
      }
      if (user.role === "client") {
        query = query.eq("id", user.id)
      }
      const { data, error } = await query
      if (error) throw error
      return (data as Profile[]) || []
    },
    enabled: !!user,
  })

  const toggleMutation = useMutation({
    mutationFn: async (profile: Profile) => {
      const { error } = await supabase
        .from("profiles")
        .update({ is_active: !profile.is_active })
        .eq("id", profile.id)
      if (error) throw error
      return profile
    },
    onSuccess: (profile) => {
      toast.success(`User ${profile.is_active ? "deactivated" : "activated"}`)
      queryClient.invalidateQueries({ queryKey: ["profiles"] })
    },
    onError: () => {
      toast.error("Failed to update user status")
    },
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated")
      const res = await fetch("/api/admin/users/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email,
          full_name: form.full_name,
          phone: form.phone || null,
          role: form.role,
          account_type: form.account_type,
          credits: form.credits,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to create user")
      toast.success(`User created. Temporary password: ${data.temp_password}`)
    },
    onSuccess: () => {
      setShowForm(false)
      setForm({ email: "", full_name: "", phone: "", role: "client", account_type: "prepaid", credits: 0 })
      queryClient.invalidateQueries({ queryKey: ["profiles"] })
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to create user")
    },
  })

  const canManage = user?.role === "admin" || user?.role === "reseller"

  function handleAddUser(e: React.FormEvent) {
    e.preventDefault()
    createMutation.mutate()
  }

  const roleBadgeVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    admin: "destructive",
    reseller: "secondary",
    client: "default",
    employee: "outline",
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage platform users and permissions</p>
        </div>
        {canManage && (
          <Button onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : <><Plus className="h-4 w-4 mr-2" /> Add User</>}
          </Button>
        )}
      </div>

      {showForm && canManage && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">New User</CardTitle>
            <CardDescription>Create a new platform user</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddUser} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  required
                  placeholder="user@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input
                  required
                  placeholder="John Doe"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input
                  placeholder="+91 9999999999"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={form.role} onValueChange={(v) => v && setForm({ ...form, role: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="client">Client</SelectItem>
                    <SelectItem value="employee">Employee</SelectItem>
                    {user?.role === "admin" && <SelectItem value="reseller">Reseller</SelectItem>}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Account Type</Label>
                <Select value={form.account_type} onValueChange={(v) => v && setForm({ ...form, account_type: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="prepaid">Prepaid</SelectItem>
                    <SelectItem value="postpaid">Postpaid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Initial Credits</Label>
                <Input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.credits}
                  onChange={(e) => setForm({ ...form, credits: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  <UserPlus className="h-4 w-4 mr-2" />
                  Create User
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">All Users</CardTitle>
          <CardDescription>
            {user?.role === "reseller" ? "Users under your account" : "All platform users"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              Loading users...
            </div>
          ) : profiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <UserPlus className="h-12 w-12 mb-4 opacity-50" />
              <p>No users found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Name</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Email</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Phone</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Role</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Account Type</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Credits</th>
                    <th className="text-center py-3 px-2 font-medium text-muted-foreground">Active</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {profiles.map((profile) => (
                    <tr key={profile.id} className="border-b border-border/30 hover:bg-accent/30 transition-colors">
                      <td className="py-3 px-2 font-medium">{profile.full_name || "-"}</td>
                      <td className="py-3 px-2 text-muted-foreground">{profile.email}</td>
                      <td className="py-3 px-2 text-muted-foreground">{profile.phone || "-"}</td>
                      <td className="py-3 px-2">
                        <Badge variant={roleBadgeVariant[profile.role] || "outline"}>
                          {profile.role}
                        </Badge>
                      </td>
                      <td className="py-3 px-2 text-muted-foreground capitalize">{profile.account_type}</td>
                      <td className="py-3 px-2 text-right font-mono">{profile.credits.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center">
                        <Switch
                          checked={profile.is_active}
                          onCheckedChange={() => toggleMutation.mutate(profile)}
                          disabled={profile.id === user?.id}
                        />
                      </td>
                      <td className="py-3 px-2 text-muted-foreground">{formatDate(profile.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
