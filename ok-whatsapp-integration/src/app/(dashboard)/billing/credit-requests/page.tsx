"use client"

import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { formatDate } from "@/lib/utils"
import { Label } from "@/components/ui/label"
import { Loader2, CheckCircle2, XCircle, CreditCard, Plus } from "lucide-react"
import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

interface CreditRequest {
  id: string
  user_id: string
  amount: number
  status: "pending" | "approved" | "rejected"
  notes: string | null
  admin_notes: string | null
  created_at: string
  user_email?: string
  user_name?: string
}

export default function CreditRequestsPage() {
  const { user } = useAuthStore()
  const supabase = createClient()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ amount: "", notes: "" })

  const isAdmin = user?.role === "admin"

  const {
    data: requests = [],
    isLoading,
  } = useQuery<CreditRequest[]>({
    queryKey: ["credit_requests", user?.id],
    queryFn: async () => {
      if (!user) return []
      const query = supabase
        .from("credit_requests")
        .select("*")
        .order("created_at", { ascending: false })
      if (!isAdmin) {
        query.eq("user_id", user.id)
      }
      const { data, error } = await query
      if (error) throw error

      const items: CreditRequest[] = (data || []).map((r) => ({
        id: r.id,
        user_id: r.user_id,
        amount: r.amount,
        status: r.status as CreditRequest["status"],
        notes: r.notes,
        admin_notes: r.admin_notes,
        created_at: r.created_at,
      }))

      if (isAdmin && items.length > 0) {
        const userIds = [...new Set(items.map((r) => r.user_id))]
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, email, full_name")
          .in("id", userIds)
        const profileMap = new Map((profiles || []).map((p: { id: string; email: string; full_name: string }) => [p.id, p]))
        for (const req of items) {
          const p = profileMap.get(req.user_id)
          if (p) {
            req.user_email = p.email
            req.user_name = p.full_name
          }
        }
      }
      return items
    },
    enabled: !!user,
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated")
      const { error } = await supabase.from("credit_requests").insert({
        user_id: user.id,
        amount: parseInt(form.amount, 10) || 0,
        notes: form.notes || null,
        status: "pending",
      })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("Credit request submitted")
      setShowForm(false)
      setForm({ amount: "", notes: "" })
      queryClient.invalidateQueries({ queryKey: ["credit_requests"] })
    },
    onError: () => {
      toast.error("Failed to submit request")
    },
  })

  const approveMutation = useMutation({
    mutationFn: async (req: CreditRequest) => {
      const { error } = await supabase.rpc("approve_credit_request", {
        p_request_id: req.id,
      })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("Request approved, credits added")
      queryClient.invalidateQueries({ queryKey: ["credit_requests"] })
    },
    onError: () => {
      toast.error("Failed to approve request")
    },
  })

  const rejectMutation = useMutation({
    mutationFn: async (req: CreditRequest) => {
      const { error } = await supabase.rpc("reject_credit_request", {
        p_request_id: req.id,
      })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("Request rejected")
      queryClient.invalidateQueries({ queryKey: ["credit_requests"] })
    },
    onError: () => {
      toast.error("Failed to reject request")
    },
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    createMutation.mutate()
  }

  const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    pending: "outline",
    approved: "secondary",
    rejected: "destructive",
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Credit Requests</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage credit purchase requests</p>
        </div>
        {!isAdmin && (
          <Button onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : <><Plus className="h-4 w-4 mr-2" /> New Request</>}
          </Button>
        )}
      </div>

      {showForm && !isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Request Credits</CardTitle>
            <CardDescription>Submit a request to purchase credits</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Amount</Label>
                <Input
                  type="number"
                  required
                  min="1"
                  placeholder="Enter credit amount"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  placeholder="Optional notes for your request"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                <CreditCard className="h-4 w-4 mr-2" />
                Submit Request
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            {isAdmin ? "All Requests" : "My Requests"}
          </CardTitle>
          <CardDescription>
            {requests.length} request{requests.length !== 1 ? "s" : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              Loading requests...
            </div>
          ) : requests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <CreditCard className="h-12 w-12 mb-4 opacity-50" />
              <p>No credit requests found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    {isAdmin && (
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground">User</th>
                    )}
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Amount</th>
                    <th className="text-center py-3 px-2 font-medium text-muted-foreground">Status</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Notes</th>
                    {isAdmin && (
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground">Admin Notes</th>
                    )}
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Date</th>
                    {isAdmin && (
                      <th className="text-center py-3 px-2 font-medium text-muted-foreground">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {requests.map((req) => (
                    <tr key={req.id} className="border-b border-border/30 hover:bg-accent/30 transition-colors">
                      {isAdmin && (
                        <td className="py-3 px-2">
                          <div className="font-medium">{req.user_name || "Unknown"}</div>
                          <div className="text-xs text-muted-foreground">{req.user_email}</div>
                        </td>
                      )}
                      <td className="py-3 px-2 text-right font-mono">{req.amount.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center">
                        <Badge variant={statusVariant[req.status] || "outline"}>{req.status}</Badge>
                      </td>
                      <td className="py-3 px-2 text-muted-foreground max-w-[200px] truncate">
                        {req.notes || "-"}
                      </td>
                      {isAdmin && (
                        <td className="py-3 px-2 text-muted-foreground max-w-[200px] truncate">
                          {req.admin_notes || "-"}
                        </td>
                      )}
                      <td className="py-3 px-2 text-muted-foreground whitespace-nowrap">
                        {formatDate(req.created_at)}
                      </td>
                      {isAdmin && req.status === "pending" && (
                        <td className="py-3 px-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-emerald-400 hover:text-emerald-300"
                              onClick={() => approveMutation.mutate(req)}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-red-400 hover:text-red-300"
                              onClick={() => rejectMutation.mutate(req)}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      )}
                      {isAdmin && req.status !== "pending" && (
                        <td className="py-3 px-2 text-center text-muted-foreground text-xs">-</td>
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
