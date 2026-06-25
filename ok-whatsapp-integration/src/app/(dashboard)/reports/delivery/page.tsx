"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDate, formatDateTime, downloadCsv } from "@/lib/utils"
import { toast } from "sonner"
import { Loader2, Download, Filter, Calendar, CheckCircle2, XCircle, Clock, Megaphone } from "lucide-react"
import type { Campaign, CampaignStatus, CampaignType } from "@/types"

const statusConfig: Record<CampaignStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "Pending", variant: "secondary" },
  running: { label: "Running", variant: "default" },
  completed: { label: "Completed", variant: "outline" },
  stopped: { label: "Stopped", variant: "outline" },
  failed: { label: "Failed", variant: "destructive" },
}

const typeConfig: Record<CampaignType, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  transactional: { label: "Transactional", variant: "default" },
  promotional: { label: "Promotional", variant: "secondary" },
  two_way: { label: "Two-Way", variant: "outline" },
  voice: { label: "Voice", variant: "secondary" },
  whatsapp: { label: "WhatsApp", variant: "default" },
}

export default function DeliveryReportPage() {
  const { user } = useAuthStore()
  const supabase = createClient()

  const [statusFilter, setStatusFilter] = useState("all")
  const [fromDate, setFromDate] = useState("")
  const [toDate, setToDate] = useState("")

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ["campaigns_delivery", user?.id, fromDate, toDate],
    queryFn: async () => {
      if (!user) return []
      let query = supabase
        .from("campaigns")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })

      if (fromDate) query = query.gte("created_at", fromDate)
      if (toDate) query = query.lte("created_at", toDate + "T23:59:59")

      const { data, error } = await query

      if (error) {
        toast.error("Failed to load delivery reports")
        return []
      }

      return (data as Campaign[]) ?? []
    },
    enabled: !!user,
  })

  const filtered = statusFilter === "all"
    ? campaigns
    : campaigns.filter((c) => c.status === statusFilter)

  const handleExport = () => {
    downloadCsv(
      `delivery-report-${new Date().toISOString().split("T")[0]}.csv`,
      ["Campaign Name", "Type", "Total", "Delivered", "Failed", "Pending", "Status", "Date"],
      filtered.map((c) => [
        c.name,
        c.type,
        String(c.total_messages),
        String(c.delivered),
        String(c.failed),
        String(c.pending),
        c.status,
        c.scheduled_at ? formatDateTime(c.scheduled_at) : formatDate(c.created_at),
      ]),
    )
  }

  const totals = {
    total: filtered.reduce((s, c) => s + c.total_messages, 0),
    delivered: filtered.reduce((s, c) => s + c.delivered, 0),
    failed: filtered.reduce((s, c) => s + c.failed, 0),
    pending: filtered.reduce((s, c) => s + c.pending, 0),
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Delivery Reports</h1>
        <p className="text-muted-foreground text-sm mt-1">View message delivery status reports</p>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground font-normal">Total Messages</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Megaphone className="size-4 text-muted-foreground" />
              <span className="text-2xl font-bold">{totals.total}</span>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground font-normal">Delivered</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-emerald-500" />
              <span className="text-2xl font-bold text-emerald-500">{totals.delivered}</span>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground font-normal">Failed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <XCircle className="size-4 text-destructive" />
              <span className="text-2xl font-bold text-destructive">{totals.failed}</span>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground font-normal">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="size-4 text-muted-foreground" />
              <span className="text-2xl font-bold text-muted-foreground">{totals.pending}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Campaign Delivery</CardTitle>
          <CardDescription>{filtered.length} campaign{filtered.length !== 1 ? "s" : ""}</CardDescription>
          <div className="flex items-center gap-2 col-start-2 row-span-2 row-start-1 self-start justify-self-end">
            <div className="flex items-center gap-2">
              <Calendar className="size-4 text-muted-foreground" />
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-8 w-36"
              />
              <span className="text-muted-foreground text-xs">to</span>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-8 w-36"
              />
            </div>
            <Select value={statusFilter} onValueChange={(v) => v !== null && setStatusFilter(v)}>
              <SelectTrigger className="h-8 w-32">
                <Filter className="size-3" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="running">Running</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="stopped">Stopped</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" className="h-8 gap-1" onClick={handleExport}>
              <Download className="size-3" />
              Export
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="size-6 animate-spin mr-2" />
              Loading delivery reports...
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Megaphone className="size-12 mb-4 opacity-50" />
              <p className="text-sm">No delivery reports found</p>
              <p className="text-xs mt-1">Try adjusting your date range or filters</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Campaign Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Delivered</TableHead>
                  <TableHead>Failed</TableHead>
                  <TableHead>Pending</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((campaign) => (
                  <TableRow key={campaign.id}>
                    <TableCell className="font-medium">{campaign.name}</TableCell>
                    <TableCell>
                      <Badge variant={typeConfig[campaign.type]?.variant ?? "secondary"}>
                        {typeConfig[campaign.type]?.label ?? campaign.type}
                      </Badge>
                    </TableCell>
                    <TableCell>{campaign.total_messages}</TableCell>
                    <TableCell>
                      <span className="text-emerald-500 font-medium">{campaign.delivered}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-destructive font-medium">{campaign.failed}</span>
                    </TableCell>
                    <TableCell>{campaign.pending}</TableCell>
                    <TableCell>
                      <Badge variant={statusConfig[campaign.status]?.variant ?? "secondary"}>
                        {statusConfig[campaign.status]?.label ?? campaign.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {campaign.scheduled_at ? formatDateTime(campaign.scheduled_at) : formatDate(campaign.created_at)}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" className="h-7 text-xs" disabled>
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
