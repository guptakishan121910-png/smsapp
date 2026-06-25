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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDate } from "@/lib/utils"
import { Users, Plus, Trash2, Upload, ChevronDown, ChevronRight, FileSpreadsheet, UserPlus, Loader2 } from "lucide-react"
import type { ContactGroup, Contact } from "@/types"

export default function ContactGroupsPage() {
  const supabase = createClient()
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()

  const [newName, setNewName] = useState("")
  const [newDesc, setNewDesc] = useState("")
  const [showCreate, setShowCreate] = useState(false)

  const [uploadText, setUploadText] = useState("")
  const [showUpload, setShowUpload] = useState<string | null>(null)

  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())
  const [groupContacts, setGroupContacts] = useState<Record<string, Contact[]>>({})

  const { data: queryGroups = [], isLoading } = useQuery({
    queryKey: ["contact_groups", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_groups")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
      if (error) throw error
      return data as ContactGroup[]
    },
    enabled: !!user,
  })

  const fetchContacts = async (groupId: string): Promise<Contact[]> => {
    const { data, error } = await supabase
      .from("contacts")
      .select("*")
      .eq("group_id", groupId)
      .order("created_at", { ascending: false })
    if (error) {
      toast.error(error.message)
      return []
    }
    return data || []
  }

  const toggleExpand = async (id: string) => {
    const wasExpanded = expandedIds.has(id)
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    if (!wasExpanded && !groupContacts[id]) {
      const contacts = await fetchContacts(id)
      setGroupContacts((prev) => ({ ...prev, [id]: contacts }))
    }
  }

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!user || !newName.trim()) return
      const { error } = await supabase.from("contact_groups").insert({
        user_id: user.id,
        name: newName.trim(),
        description: newDesc.trim() || null,
        contact_count: 0,
      })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("Group created")
      setNewName("")
      setNewDesc("")
      setShowCreate(false)
      queryClient.invalidateQueries({ queryKey: ["contact_groups", user?.id] })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("contact_groups").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("Group deleted")
      queryClient.invalidateQueries({ queryKey: ["contact_groups", user?.id] })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const parseAndUpload = (text: string): { number: string; name?: string }[] => {
    const lines = text.trim().split("\n").filter(Boolean)
    const contacts: { number: string; name?: string }[] = []
    for (const line of lines) {
      const parts = line.split(",").map((p) => p.trim())
      const number = parts[0]?.replace(/\D/g, "")
      if (number && number.length >= 10) {
        contacts.push({ number, name: parts[1] || undefined })
      }
    }
    return contacts
  }

  const uploadMutation = useMutation({
    mutationFn: async (groupId: string) => {
      if (!uploadText.trim()) return
      const parsed = parseAndUpload(uploadText)
      if (parsed.length === 0) throw new Error("No valid numbers found")
      const rows = parsed.map((c) => ({ group_id: groupId, number: c.number, name: c.name || null }))
      const { error } = await supabase.from("contacts").insert(rows)
      if (error) throw error
      await supabase.rpc("update_contact_count", { group_id: groupId })
    },
    onSuccess: () => {
      toast.success("Contacts uploaded")
      setUploadText("")
      setShowUpload(null)
      queryClient.invalidateQueries({ queryKey: ["contact_groups", user?.id] })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Contact Groups</h1>
          <p className="text-muted-foreground text-sm mt-1">Organize your contacts into groups</p>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Contact Groups</h1>
          <p className="text-muted-foreground text-sm mt-1">Organize your contacts into groups</p>
        </div>
        <Button onClick={() => setShowCreate(!showCreate)}>
          <Plus className="size-4" />
          New Group
        </Button>
      </div>

      {showCreate && (
        <Card>
          <CardHeader>
            <CardTitle>Create Contact Group</CardTitle>
          </CardHeader>
          <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate() }}>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="My Group" />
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

      {queryGroups.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Users className="h-12 w-12 mb-4 opacity-50" />
            <p>No contact groups yet</p>
            <p className="text-sm mt-1">Create your first group to get started</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {queryGroups.map((group) => {
            const contacts = groupContacts[group.id] ?? []
            const expanded = expandedIds.has(group.id)

            return (
              <Card key={group.id}>
                <CardHeader className="cursor-pointer" onClick={() => toggleExpand(group.id)}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {expanded ? <ChevronDown className="size-4 text-muted-foreground" /> : <ChevronRight className="size-4 text-muted-foreground" />}
                      <div>
                        <CardTitle>{group.name}</CardTitle>
                        {group.description && <CardDescription>{group.description}</CardDescription>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">{group.contact_count} contacts</span>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={(e) => {
                          e.stopPropagation()
                          setShowUpload(showUpload === group.id ? null : group.id)
                        }}
                      >
                        <Upload className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={(e) => {
                          e.stopPropagation()
                          if (confirm("Delete this group and all its contacts?")) deleteMutation.mutate(group.id)
                        }}
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                {showUpload === group.id && (
                  <CardContent className="border-t pt-4 space-y-3">
                    <Label>Upload Contacts</Label>
                    <p className="text-xs text-muted-foreground">One per line: number, name</p>
                    <form onSubmit={(e) => { e.preventDefault(); uploadMutation.mutate(group.id) }}>
                      <Textarea
                        value={uploadText}
                        onChange={(e) => setUploadText(e.target.value)}
                        placeholder="+919876543210, John Doe"
                        rows={5}
                      />
                      <div className="flex gap-2 mt-3">
                        <Button type="submit" disabled={uploadMutation.isPending || !uploadText.trim()}>
                          {uploadMutation.isPending && <Loader2 className="size-4 animate-spin" />}
                          <FileSpreadsheet className="size-4" />
                          Upload
                        </Button>
                        <Button variant="outline" type="button" onClick={() => { setShowUpload(null); setUploadText("") }}>
                          Cancel
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                )}

                {expanded && (
                  <CardContent className="border-t pt-0">
                    {contacts.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                        <UserPlus className="h-8 w-8 mb-2 opacity-50" />
                        <p className="text-sm">No contacts in this group</p>
                        <p className="text-xs mt-1">Upload contacts using the upload button</p>
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Number</TableHead>
                            <TableHead>Name</TableHead>
                            <TableHead>Added</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {contacts.map((c) => (
                            <TableRow key={c.id}>
                              <TableCell className="font-mono">{c.number}</TableCell>
                              <TableCell>{c.name || "-"}</TableCell>
                              <TableCell>{formatDate(c.created_at)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
