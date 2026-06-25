"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { Label } from "@/components/ui/label"
import { Loader2, Plus, Trash2, Route } from "lucide-react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

interface SecondaryRoute {
  id: string
  name: string
  provider: string
  host: string
  port: number
  username: string | null
  password: string | null
  priority: number
  is_active: boolean
  created_at: string
}

export default function SecondaryRoutesPage() {
  const { user } = useAuthStore()
  const supabase = createClient()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    name: "", provider: "", host: "", port: "8080", username: "", password: "", priority: "1",
  })

  const { data: routes = [], isLoading } = useQuery({
    queryKey: ["secondary_routes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("secondary_routes")
        .select("*")
        .order("priority", { ascending: true })
      if (error) throw error
      return (data || []) as SecondaryRoute[]
    },
  })

  const createMutation = useMutation({
    mutationFn: async (formData: typeof form) => {
      const { error } = await supabase.from("secondary_routes").insert({
        name: formData.name,
        provider: formData.provider,
        host: formData.host,
        port: parseInt(formData.port),
        username: formData.username || null,
        password: formData.password || null,
        priority: parseInt(formData.priority),
        is_active: true,
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["secondary_routes"] })
      toast.success("Route created")
      setShowForm(false)
      setForm({ name: "", provider: "", host: "", port: "8080", username: "", password: "", priority: "1" })
    },
    onError: () => { toast.error("Failed to create route") },
  })

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("secondary_routes").update({ is_active: !is_active }).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["secondary_routes"] })
    },
    onError: () => { toast.error("Failed to update route") },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("secondary_routes").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["secondary_routes"] })
      toast.success("Route deleted")
    },
    onError: () => { toast.error("Failed to delete route") },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    createMutation.mutate(form)
  }

  function toggleActive(route: SecondaryRoute) {
    toggleMutation.mutate({ id: route.id, is_active: route.is_active })
  }

  function handleDelete(route: SecondaryRoute) {
    deleteMutation.mutate(route.id)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Secondary Routes</h1>
          <p className="text-muted-foreground text-sm mt-1">Configure secondary/fallback message routing</p>
        </div>
        {user?.role === "admin" && (
          <Button onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : <><Plus className="h-4 w-4 mr-2" /> Add Route</>}
          </Button>
        )}
      </div>

      {showForm && user?.role === "admin" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">New Secondary Route</CardTitle>
            <CardDescription>Add a new secondary/fallback message route</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input required placeholder="Route name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Provider</Label>
                <Input required placeholder="e.g. Twilio" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Host</Label>
                <Input required placeholder="sms.provider.com" value={form.host} onChange={(e) => setForm({ ...form, host: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Port</Label>
                <Input type="number" required value={form.port} onChange={(e) => setForm({ ...form, port: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Username</Label>
                <Input placeholder="API username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Password</Label>
                <Input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Input type="number" required min="1" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} />
              </div>
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  <Route className="h-4 w-4 mr-2" />
                  Create Route
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Secondary Routes</CardTitle>
          <CardDescription>{routes.length} route{routes.length !== 1 ? "s" : ""} configured</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              Loading routes...
            </div>
          ) : routes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Route className="h-12 w-12 mb-4 opacity-50" />
              <p>No secondary routes found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Name</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Provider</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Host</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Port</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Priority</th>
                    <th className="text-center py-3 px-2 font-medium text-muted-foreground">Active</th>
                    {user?.role === "admin" && (
                      <th className="text-center py-3 px-2 font-medium text-muted-foreground">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {routes.map((route) => (
                    <tr key={route.id} className="border-b border-border/30 hover:bg-accent/30 transition-colors">
                      <td className="py-3 px-2 font-medium">{route.name}</td>
                      <td className="py-3 px-2 text-muted-foreground">{route.provider}</td>
                      <td className="py-3 px-2 text-muted-foreground font-mono text-xs">{route.host}</td>
                      <td className="py-3 px-2 text-right font-mono">{route.port}</td>
                      <td className="py-3 px-2 text-right font-mono">{route.priority}</td>
                      <td className="py-3 px-2 text-center">
                        <Switch checked={route.is_active} onCheckedChange={() => toggleActive(route)} />
                      </td>
                      {user?.role === "admin" && (
                        <td className="py-3 px-2 text-center">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-red-400 hover:text-red-300"
                            onClick={() => handleDelete(route)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      )}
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
