"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDate } from "@/lib/utils"
import { Ban, Plus, Trash2, Loader2, PhoneOff } from "lucide-react"

interface BlacklistEntry {
  id: string
  number: string
  reason: string | null
  created_at: string
}

export default function BlacklistPage() {
  const supabase = createClient()
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()

  const [newNumber, setNewNumber] = useState("")
  const [newReason, setNewReason] = useState("")
  const [showAdd, setShowAdd] = useState(false)

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["blacklist", user?.id],
    queryFn: async () => {
      if (!user) return []
      const { data, error } = await supabase
        .from("blacklist")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
      if (error) throw error
      return (data || []) as BlacklistEntry[]
    },
    enabled: !!user,
  })

  const addMutation = useMutation({
    mutationFn: async ({ number, reason }: { number: string; reason: string }) => {
      if (!user) throw new Error("Not authenticated")
      const cleaned = number.trim().replace(/\D/g, "")
      if (cleaned.length < 10) throw new Error("Invalid phone number")
      const { error } = await supabase.from("blacklist").insert({
        user_id: user.id,
        number: cleaned,
        reason: reason.trim() || null,
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["blacklist"] })
      toast.success("Number blacklisted")
      setNewNumber("")
      setNewReason("")
      setShowAdd(false)
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to blacklist number")
    },
  })

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("blacklist").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["blacklist"] })
      toast.success("Removed from blacklist")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to remove from blacklist")
    },
  })

  const addEntry = async () => {
    if (!newNumber.trim()) return
    addMutation.mutate({ number: newNumber, reason: newReason })
  }

  const removeEntry = (id: string) => {
    removeMutation.mutate(id)
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Blacklist</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage blacklisted contacts</p>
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
          <h1 className="text-2xl font-bold tracking-tight">Blacklist</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage blacklisted contacts</p>
        </div>
        <Button onClick={() => setShowAdd(!showAdd)}>
          <Plus className="size-4" />
          Add Number
        </Button>
      </div>

      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle>Blacklist Number</CardTitle>
          </CardHeader>
          <form onSubmit={(e) => { e.preventDefault(); addEntry(); }}>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="number">Phone Number</Label>
                <Input id="number" value={newNumber} onChange={(e) => setNewNumber(e.target.value)} placeholder="+919876543210" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="reason">Reason (optional)</Label>
                <Textarea id="reason" value={newReason} onChange={(e) => setNewReason(e.target.value)} placeholder="Why this number is blacklisted" />
              </div>
              <Button type="submit" disabled={addMutation.isPending || !newNumber.trim()}>
                {addMutation.isPending && <Loader2 className="size-4 animate-spin" />}
                <Ban className="size-4" />
                Blacklist
              </Button>
            </CardContent>
          </form>
        </Card>
      )}

      {entries.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <PhoneOff className="h-12 w-12 mb-4 opacity-50" />
            <p>No blacklisted numbers</p>
            <p className="text-sm mt-1">Add numbers to prevent them from receiving messages</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Number</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Added</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-mono">{entry.number}</TableCell>
                    <TableCell>{entry.reason || "-"}</TableCell>
                    <TableCell>{formatDate(entry.created_at)}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon-xs" onClick={() => removeEntry(entry.id)}>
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
