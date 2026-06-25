"use client"

import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { Label } from "@/components/ui/label"
import { Loader2, Plus, Trash2, Shield } from "lucide-react"
import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

interface DlrCode {
  id: string
  code: string
  description: string | null
  status: string
  created_at: string
}

export default function DlrCodesPage() {
  const { user } = useAuthStore()
  const supabase = createClient()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ code: "", description: "", status: "active" })

  const { data: codes = [], isLoading } = useQuery({
    queryKey: ["dlr_codes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("dlr_codes")
        .select("*")
        .order("code", { ascending: true })
      if (error) throw error
      return (data || []) as DlrCode[]
    },
  })

  const createMutation = useMutation({
    mutationFn: async (formData: typeof form) => {
      const { error } = await supabase.from("dlr_codes").insert({
        code: formData.code,
        description: formData.description || null,
        status: formData.status,
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dlr_codes"] })
      toast.success("DLR code created")
      setShowForm(false)
      setForm({ code: "", description: "", status: "active" })
    },
    onError: () => {
      toast.error("Failed to create DLR code")
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("dlr_codes").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dlr_codes"] })
      toast.success("DLR code deleted")
    },
    onError: () => {
      toast.error("Failed to delete DLR code")
    },
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    createMutation.mutate(form)
  }

  function handleDelete(code: DlrCode) {
    deleteMutation.mutate(code.id)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">DLR Codes</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage delivery report (DLR) codes</p>
        </div>
        {user?.role === "admin" && (
          <Button onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : <><Plus className="h-4 w-4 mr-2" /> Add Code</>}
          </Button>
        )}
      </div>

      {showForm && user?.role === "admin" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">New DLR Code</CardTitle>
            <CardDescription>Add a new delivery report code</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Code</Label>
                  <Input required placeholder="e.g. DELIVRD" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Input placeholder="e.g. active, inactive" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea placeholder="Description of this DLR code" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                <Shield className="h-4 w-4 mr-2" />
                Create Code
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">DLR Codes</CardTitle>
          <CardDescription>{codes.length} code{codes.length !== 1 ? "s" : ""} configured</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              Loading codes...
            </div>
          ) : codes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Shield className="h-12 w-12 mb-4 opacity-50" />
              <p>No DLR codes found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Code</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Description</th>
                    <th className="text-center py-3 px-2 font-medium text-muted-foreground">Status</th>
                    {user?.role === "admin" && (
                      <th className="text-center py-3 px-2 font-medium text-muted-foreground">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {codes.map((code) => (
                    <tr key={code.id} className="border-b border-border/30 hover:bg-accent/30 transition-colors">
                      <td className="py-3 px-2 font-mono font-medium">{code.code}</td>
                      <td className="py-3 px-2 text-muted-foreground">{code.description || "-"}</td>
                      <td className="py-3 px-2 text-center">
                        <Badge variant={code.status === "active" ? "secondary" : "outline"}>
                          {code.status}
                        </Badge>
                      </td>
                      {user?.role === "admin" && (
                        <td className="py-3 px-2 text-center">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-red-400 hover:text-red-300"
                            onClick={() => handleDelete(code)}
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
