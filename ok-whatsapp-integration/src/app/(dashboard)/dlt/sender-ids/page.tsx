"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDate } from "@/lib/utils"
import { IdCard, Plus, Loader2, Smartphone } from "lucide-react"
import type { SenderID } from "@/types"

export default function DltSenderIdsPage() {
  const supabase = createClient()
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()

  const [newSenderId, setNewSenderId] = useState("")
  const [showRequest, setShowRequest] = useState(false)

  const { data: senderIds = [], isLoading } = useQuery({
    queryKey: ["sender_ids", user?.id],
    queryFn: async () => {
      if (!user) return []
      const { data, error } = await supabase
        .from("sender_ids")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
      if (error) throw error
      return (data || []) as SenderID[]
    },
    enabled: !!user,
  })

  const requestMutation = useMutation({
    mutationFn: async (senderId: string) => {
      if (!user) throw new Error("Not authenticated")
      const { error } = await supabase.from("sender_ids").insert({
        user_id: user.id,
        sender_id: senderId,
        status: "pending",
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sender_ids"] })
      toast.success("Sender ID requested")
      setNewSenderId("")
      setShowRequest(false)
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to request sender ID")
    },
  })

  const requestSenderId = async () => {
    if (!newSenderId.trim()) return
    requestMutation.mutate(newSenderId.trim())
  }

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
          <h1 className="text-2xl font-bold tracking-tight">Sender IDs</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage DLT registered sender IDs</p>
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
          <h1 className="text-2xl font-bold tracking-tight">Sender IDs</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage DLT registered sender IDs</p>
        </div>
        <Button onClick={() => setShowRequest(!showRequest)}>
          <Plus className="size-4" />
          Request Sender ID
        </Button>
      </div>

      {showRequest && (
        <Card>
          <CardHeader>
            <CardTitle>Request New Sender ID</CardTitle>
          </CardHeader>
          <form onSubmit={(e) => { e.preventDefault(); requestSenderId(); }}>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="sender_id">Sender ID</Label>
                <Input id="sender_id" value={newSenderId} onChange={(e) => setNewSenderId(e.target.value)} placeholder="MYBRAND" maxLength={6} />
                <p className="text-xs text-muted-foreground">Up to 6 alphanumeric characters</p>
              </div>
              <Button type="submit" disabled={requestMutation.isPending || !newSenderId.trim()}>
                {requestMutation.isPending && <Loader2 className="size-4 animate-spin" />}
                <IdCard className="size-4" />
                Request
              </Button>
            </CardContent>
          </form>
        </Card>
      )}

      {senderIds.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Smartphone className="h-12 w-12 mb-4 opacity-50" />
            <p>No sender IDs requested</p>
            <p className="text-sm mt-1">Request your first DLT sender ID</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sender ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Requested</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {senderIds.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono font-medium">{s.sender_id}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(s.status)}>{s.status}</Badge>
                    </TableCell>
                    <TableCell>{formatDate(s.created_at)}</TableCell>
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
