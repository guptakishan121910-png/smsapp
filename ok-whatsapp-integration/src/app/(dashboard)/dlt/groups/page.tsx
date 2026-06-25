"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDate } from "@/lib/utils"
import { Plus, Trash2, Loader2, Layers } from "lucide-react"

interface DLTGroup {
  id: string
  name: string
  description: string | null
  created_at: string
}

export default function DltGroupsPage() {
  const supabase = createClient()
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()

  const [newName, setNewName] = useState("")
  const [newDesc, setNewDesc] = useState("")
  const [showCreate, setShowCreate] = useState(false)

  const { data: groups = [], isLoading } = useQuery({
    queryKey: ["dlt_template_groups", user?.id],
    queryFn: async () => {
      if (!user) return []
      const { data, error } = await supabase
        .from("dlt_template_groups")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
      if (error) throw error
      return (data || []) as DLTGroup[]
    },
    enabled: !!user,
  })

  const createMutation = useMutation({
    mutationFn: async ({ name, description }: { name: string; description: string }) => {
      if (!user) throw new Error("Not authenticated")
      const { error } = await supabase.from("dlt_template_groups").insert({
        user_id: user.id,
        name,
        description: description || null,
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dlt_template_groups"] })
      toast.success("Template group created")
      setNewName("")
      setNewDesc("")
      setShowCreate(false)
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to create group")
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("dlt_template_groups").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dlt_template_groups"] })
      toast.success("Template group deleted")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to delete group")
    },
  })

  const createGroup = () => {
    if (!newName.trim()) return
    createMutation.mutate({ name: newName.trim(), description: newDesc.trim() })
  }

  const deleteGroup = (id: string) => {
    if (!confirm("Delete this template group?")) return
    deleteMutation.mutate(id)
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Template Groups</h1>
          <p className="text-muted-foreground text-sm mt-1">Organize DLT templates into groups</p>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Template Groups</h1>
          <p className="text-muted-foreground text-sm mt-1">Organize DLT templates into groups</p>
        </div>
        <Button onClick={() => setShowCreate(!showCreate)}>
          <Plus className="size-4" />
          New Group
        </Button>
      </div>

      {showCreate && (
        <Card>
          <CardHeader>
            <CardTitle>Create Template Group</CardTitle>
          </CardHeader>
          <form onSubmit={(e) => { e.preventDefault(); createGroup(); }}>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="OTP Templates" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="desc">Description</Label>
                <Textarea id="desc" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Optional description" />
              </div>
              <Button type="submit" disabled={createMutation.isPending || !newName.trim()}>
                {createMutation.isPending && <Loader2 className="size-4 animate-spin" />}
                Create
              </Button>
            </CardContent>
          </form>
        </Card>
      )}

      {groups.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Layers className="h-12 w-12 mb-4 opacity-50" />
            <p>No template groups yet</p>
            <p className="text-sm mt-1">Create your first DLT template group</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {groups.map((group) => (
            <Card key={group.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{group.name}</CardTitle>
                    {group.description && (
                      <CardDescription>{group.description}</CardDescription>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">Created {formatDate(group.created_at)}</p>
                  </div>
                  <Button variant="ghost" size="icon-xs" onClick={() => deleteGroup(group.id)}>
                    <Trash2 className="size-3.5 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
