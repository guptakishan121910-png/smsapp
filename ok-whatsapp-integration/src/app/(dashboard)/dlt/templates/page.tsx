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
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { truncate } from "@/lib/utils"
import { Plus, Trash2, Loader2, FileText } from "lucide-react"
import type { DLTTemplate } from "@/types"

interface DLTGroup {
  id: string
  name: string
}

export default function DltTemplatesPage() {
  const supabase = createClient()
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()

  const [newTemplateId, setNewTemplateId] = useState("")
  const [newContent, setNewContent] = useState("")
  const [newCategory, setNewCategory] = useState("promotional")
  const [newGroupId, setNewGroupId] = useState("")
  const [showAdd, setShowAdd] = useState(false)

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ["dlt_templates", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("dlt_templates")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })

      if (error) throw error
      return (data || []) as DLTTemplate[]
    },
    enabled: !!user,
  })

  const { data: groups = [] } = useQuery({
    queryKey: ["dlt_template_groups", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("dlt_template_groups")
        .select("id, name")
        .eq("user_id", user!.id)

      return (data || []) as DLTGroup[]
    },
    enabled: !!user,
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!user || !newTemplateId.trim() || !newContent.trim()) return
      const { error } = await supabase.from("dlt_templates").insert({
        user_id: user.id,
        template_id: newTemplateId.trim(),
        content: newContent.trim(),
        category: newCategory,
        group_id: newGroupId || null,
        status: "pending",
      })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("DLT template added")
      setNewTemplateId("")
      setNewContent("")
      setNewCategory("promotional")
      setNewGroupId("")
      setShowAdd(false)
      queryClient.invalidateQueries({ queryKey: ["dlt_templates"] })
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("dlt_templates").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("Template deleted")
      queryClient.invalidateQueries({ queryKey: ["dlt_templates"] })
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const statusVariant = (status: string) => {
    switch (status) {
      case "approved": return "secondary" as const
      case "rejected": return "destructive" as const
      default: return "outline" as const
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">DLT Templates</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage DLT registered message templates</p>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">DLT Templates</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage DLT registered message templates</p>
        </div>
        <Button onClick={() => setShowAdd(!showAdd)}>
          <Plus className="size-4" />
          Add Template
        </Button>
      </div>

      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle>Add DLT Template</CardTitle>
          </CardHeader>
          <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(); }}>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="template_id">Template ID</Label>
                <Input id="template_id" value={newTemplateId} onChange={(e) => setNewTemplateId(e.target.value)} placeholder="DLT-TMPL-XXXX" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="content">Content</Label>
                <Textarea id="content" value={newContent} onChange={(e) => setNewContent(e.target.value)} placeholder="Message template content" rows={3} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="category">Category</Label>
                  <Select value={newCategory} onValueChange={(v) => v && setNewCategory(v)}>
                    <SelectTrigger id="category" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="promotional">Promotional</SelectItem>
                      <SelectItem value="transactional">Transactional</SelectItem>
                      <SelectItem value="service_implicit">Service Implicit</SelectItem>
                      <SelectItem value="service_explicit">Service Explicit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="group">Group</Label>
                  <Select value={newGroupId} onValueChange={(v) => v !== null && setNewGroupId(v)}>
                    <SelectTrigger id="group" className="w-full">
                      <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                      {groups.map((g) => (
                        <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button type="submit" disabled={createMutation.isPending || !newTemplateId.trim() || !newContent.trim()}>
                {createMutation.isPending && <Loader2 className="size-4 animate-spin" />}
                Add Template
              </Button>
            </CardContent>
          </form>
        </Card>
      )}

      {templates.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <FileText className="h-12 w-12 mb-4 opacity-50" />
            <p>No DLT templates found</p>
            <p className="text-sm mt-1">Add your first DLT registered template</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Template ID</TableHead>
                  <TableHead>Content</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Group</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {templates.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-mono text-xs">{t.template_id}</TableCell>
                    <TableCell className="max-w-xs">{truncate(t.content, 60)}</TableCell>
                    <TableCell className="capitalize">{t.category.replace(/_/g, " ")}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(t.status)}>{t.status}</Badge>
                    </TableCell>
                    <TableCell>{groups.find((g) => g.id === t.group_id)?.name || "-"}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon-xs" onClick={() => {
                        if (!confirm("Delete this DLT template?")) return
                        deleteMutation.mutate(t.id)
                      }}>
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
