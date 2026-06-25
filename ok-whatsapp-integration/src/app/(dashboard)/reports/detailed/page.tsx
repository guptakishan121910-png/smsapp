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
import { formatDateTime, downloadCsv } from "@/lib/utils"
import { toast } from "sonner"
import { Loader2, Download, Filter, Calendar, ChevronLeft, ChevronRight, CheckCircle2, XCircle, Clock, FileSearch } from "lucide-react"
import type { Campaign } from "@/types"

interface CampaignMessage {
  id: string
  campaign_id: string
  number: string
  message: string
  status: string
  error_code: string | null
  delivered_at: string | null
  created_at: string
}

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  delivered: { label: "Delivered", variant: "secondary" },
  failed: { label: "Failed", variant: "destructive" },
  pending: { label: "Pending", variant: "outline" },
  sent: { label: "Sent", variant: "outline" },
  submitted: { label: "Submitted", variant: "outline" },
}

export default function DetailedReportPage() {
  const { user } = useAuthStore()
  const supabase = createClient()

  const [campaignId, setCampaignId] = useState("all")
  const [fromDate, setFromDate] = useState("")
  const [toDate, setToDate] = useState("")
  const [offset, setOffset] = useState(0)
  const pageSize = 50

  const { data: campaigns = [] } = useQuery({
    queryKey: ["campaigns_names", user?.id],
    queryFn: async () => {
      if (!user) return []
      const { data } = await supabase
        .from("campaigns")
        .select("id, name")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
      return (data ?? []) as Campaign[]
    },
    enabled: !!user,
  })

  const { data: messagesData, isLoading } = useQuery({
    queryKey: ["campaign_messages", user?.id, campaignId, fromDate, toDate, offset],
    queryFn: async () => {
      if (!user) return { data: [], hasMore: false }
      let query = supabase
        .from("campaign_messages")
        .select("*")
        .order("created_at", { ascending: false })
        .range(offset, offset + pageSize - 1)
      if (campaignId !== "all") query = query.eq("campaign_id", campaignId)
      if (fromDate) query = query.gte("created_at", fromDate)
      if (toDate) query = query.lte("created_at", toDate + "T23:59:59")
      const { data, error } = await query
      if (error) {
        toast.error("Failed to load detailed reports")
        return { data: [], hasMore: false }
      }
      const messages = (data ?? []) as CampaignMessage[]
      return { data: messages, hasMore: messages.length === pageSize }
    },
    enabled: !!user,
  })

  const messages = messagesData?.data ?? []
  const hasMore = messagesData?.hasMore ?? false

  const handleExport = () => {
    downloadCsv(
      `detailed-report-${new Date().toISOString().split("T")[0]}.csv`,
      ["Number", "Message", "Status", "Error Code", "Delivered At", "Created At"],
      messages.map((m) => [
        m.number,
        m.message,
        m.status,
        m.error_code ?? "",
        m.delivered_at ? formatDateTime(m.delivered_at) : "",
        formatDateTime(m.created_at),
      ]),
    )
  }

  const handlePrev = () => {
    setOffset((o) => Math.max(0, o - pageSize))
  }

  const handleNext = () => {
    setOffset((o) => o + pageSize)
  }

  const StatusBadge = ({ status }: { status: string }) => {
    const config = statusConfig[status] ?? { label: status, variant: "outline" as const }
    const Icon = status === "delivered" ? CheckCircle2 : status === "failed" ? XCircle : Clock
    return (
      <Badge variant={config.variant} className="gap-1">
        <Icon className="size-3" />
        {config.label}
      </Badge>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Detailed Reports</h1>
        <p className="text-muted-foreground text-sm mt-1">View detailed delivery logs</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Delivery Logs</CardTitle>
          <CardDescription>Showing {messages.length} log{messages.length !== 1 ? "s" : ""}</CardDescription>
          <div className="flex items-center gap-2 col-start-2 row-span-2 row-start-1 self-start justify-self-end">
            <div className="flex items-center gap-2">
              <Calendar className="size-4 text-muted-foreground" />
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => { setFromDate(e.target.value); setOffset(0) }}
                className="h-8 w-36"
              />
              <span className="text-muted-foreground text-xs">to</span>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => { setToDate(e.target.value); setOffset(0) }}
                className="h-8 w-36"
              />
            </div>
            <Select value={campaignId} onValueChange={(v) => { if (v !== null) { setCampaignId(v); setOffset(0) } }}>
              <SelectTrigger className="h-8 w-44">
                <Filter className="size-3" />
                <SelectValue placeholder="All Campaigns" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Campaigns</SelectItem>
                {campaigns.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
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
              Loading delivery logs...
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <FileSearch className="size-12 mb-4 opacity-50" />
              <p className="text-sm">No delivery logs found</p>
              <p className="text-xs mt-1">Try adjusting your filters</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Number</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Error Code</TableHead>
                    <TableHead>Delivered At</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {messages.map((msg) => (
                    <TableRow key={msg.id}>
                      <TableCell className="font-mono text-xs">{msg.number}</TableCell>
                      <TableCell className="max-w-[200px] truncate text-muted-foreground text-xs">
                        {msg.message}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={msg.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {msg.error_code ?? "-"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {msg.delivered_at ? formatDateTime(msg.delivered_at) : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex items-center justify-between mt-4">
                <p className="text-sm text-muted-foreground">
                  Showing {offset + 1} to {offset + messages.length}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1"
                    disabled={offset === 0}
                    onClick={handlePrev}
                  >
                    <ChevronLeft className="size-3" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1"
                    disabled={!hasMore}
                    onClick={handleNext}
                  >
                    Next
                    <ChevronRight className="size-3" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
