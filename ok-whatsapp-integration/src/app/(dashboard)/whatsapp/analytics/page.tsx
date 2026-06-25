"use client"

import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts"
import {
  TrendingUp, MessageSquare, CheckCircle2, XCircle,
  Loader2, Send,
} from "lucide-react"
import { formatDate } from "@/lib/utils"
import type { WACampaign } from "@/types"

interface DateRange {
  label: string
  days: number | null
}

const RANGES: DateRange[] = [
  { label: "Daily", days: 1 },
  { label: "Weekly", days: 7 },
  { label: "Monthly", days: 30 },
  { label: "Custom", days: null },
]

const COLORS = ["#7C3AED", "#34D399", "#EF4444", "#F59E0B", "#3B82F6"]

function getDateRange(selected: DateRange): { from: string; to: string } {
  const to = new Date()
  if (selected.days === null) return { from: "", to: "" }
  const from = new Date(to)
  from.setDate(from.getDate() - selected.days)
  return { from: from.toISOString(), to: to.toISOString() }
}

export default function WhatsappAnalyticsPage() {
  const supabase = createClient()
  const user = useAuthStore((s) => s.user)
  const [selectedRange, setSelectedRange] = useState<DateRange>(RANGES[1])
  const [customFrom, setCustomFrom] = useState("")
  const [customTo, setCustomTo] = useState("")

  const dateFilter = useMemo(() => {
    if (selectedRange.days !== null) return getDateRange(selectedRange)
    if (customFrom && customTo) return { from: new Date(customFrom).toISOString(), to: new Date(customTo + "T23:59:59").toISOString() }
    return null
  }, [selectedRange, customFrom, customTo])

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ["wa_analytics", user?.id, dateFilter],
    queryFn: async () => {
      if (!user || !dateFilter) return []
      const query = supabase
        .from("wa_campaigns")
        .select("*, wa_campaign_messages(*)")
        .eq("user_id", user.id)
        .gte("created_at", dateFilter.from)
        .lte("created_at", dateFilter.to)
        .order("created_at", { ascending: false })
      const { data, error } = await query
      if (error) throw error
      return (data || []) as (WACampaign & { wa_campaign_messages: { status: string }[] })[]
    },
    enabled: !!user && !!dateFilter,
  })

  const metrics = useMemo(() => {
    const totalMessages = campaigns.reduce((s, c) => s + c.total_messages, 0)
    const delivered = campaigns.reduce((s, c) => s + (c.delivered || 0), 0)
    const totalFailed = campaigns.reduce((s, c) => {
      const failedMessages = (c.wa_campaign_messages || []).filter((m) => m.status === "failed").length
      return s + failedMessages
    }, 0)
    const read = campaigns.reduce((s, c) => s + (c.read_count || 0), 0)
    const pending = totalMessages - delivered - totalFailed

    const trendData = campaigns
      .slice()
      .reverse()
      .map((c) => ({
        name: formatDate(c.created_at),
        sent: c.total_messages,
        delivered: c.delivered || 0,
        failed: (c.wa_campaign_messages || []).filter((m) => m.status === "failed").length,
      }))

    const totalCampaigns = campaigns.length

    return { totalMessages, delivered, totalFailed, read, pending, trendData, totalCampaigns }
  }, [campaigns])

  const deliveryRate = metrics.totalMessages > 0
    ? ((metrics.delivered / metrics.totalMessages) * 100).toFixed(1)
    : "0.0"

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const statusPieData = [
    { name: "Delivered", value: metrics.delivered },
    { name: "Failed", value: metrics.totalFailed },
    { name: "Pending", value: Math.max(0, metrics.pending) },
  ].filter((d) => d.value > 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">WhatsApp Analytics</h1>
          <p className="text-muted-foreground text-sm mt-1">Track and analyze WhatsApp messaging performance</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {RANGES.map((r) => (
            <Button
              key={r.label}
              variant={selectedRange.label === r.label ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedRange(r)}
            >
              {r.label}
            </Button>
          ))}
        </div>
      </div>

      {selectedRange.label === "Custom" && (
        <div className="flex items-center gap-3">
          <div className="space-y-1">
            <Label className="text-xs">From</Label>
            <Input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="h-8 w-40" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">To</Label>
            <Input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="h-8 w-40" />
          </div>
        </div>
      )}

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        <Card size="sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-normal">Total Messages</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <MessageSquare className="size-4 text-muted-foreground" />
              <span className="text-xl font-bold">{metrics.totalMessages.toLocaleString()}</span>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-normal">Delivered</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-emerald-500" />
              <span className="text-xl font-bold text-emerald-500">{metrics.delivered.toLocaleString()}</span>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-normal">Failed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <XCircle className="size-4 text-destructive" />
              <span className="text-xl font-bold text-destructive">{metrics.totalFailed.toLocaleString()}</span>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-normal">Delivery Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <TrendingUp className="size-4 text-blue-500" />
              <span className="text-xl font-bold text-blue-500">{deliveryRate}%</span>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-normal">Campaigns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Send className="size-4 text-muted-foreground" />
              <span className="text-xl font-bold">{metrics.totalCampaigns}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Message Trend</CardTitle>
            <CardDescription>Sent vs delivered over time</CardDescription>
          </CardHeader>
          <CardContent>
            {metrics.trendData.length === 0 ? (
              <div className="flex items-center justify-center h-[250px] text-muted-foreground text-sm">No data for this period</div>
            ) : (
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 0.05)" />
                    <XAxis dataKey="name" stroke="oklch(1 0 0 / 0.3)" fontSize={11} />
                    <YAxis stroke="oklch(1 0 0 / 0.3)" fontSize={11} />
                    <Tooltip
                      contentStyle={{ background: "oklch(0.16 0.02 260)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: "8px", color: "#fff" }}
                    />
                    <Bar dataKey="sent" name="Sent" fill="#7C3AED" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="delivered" name="Delivered" fill="#34D399" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Delivery Status</CardTitle>
            <CardDescription>Breakdown of message delivery</CardDescription>
          </CardHeader>
          <CardContent>
            {statusPieData.length === 0 ? (
              <div className="flex items-center justify-center h-[250px] text-muted-foreground text-sm">No data for this period</div>
            ) : (
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusPieData}
                      cx="50%" cy="50%"
                      innerRadius={60} outerRadius={100}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {statusPieData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: "oklch(0.16 0.02 260)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: "8px", color: "#fff" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-4 text-xs text-muted-foreground">
                  {statusPieData.map((item, i) => (
                    <div key={item.name} className="flex items-center gap-1.5">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                      {item.name}: {item.value.toLocaleString()}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Campaign History</CardTitle>
          <CardDescription>{campaigns.length} campaign{campaigns.length !== 1 ? "s" : ""} in this period</CardDescription>
        </CardHeader>
        <CardContent>
          {campaigns.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Send className="h-12 w-12 mb-4 opacity-50" />
              <p>No campaigns found for this period</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Campaign</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Sent</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Delivered</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Read</th>
                    <th className="text-center py-3 px-2 font-medium text-muted-foreground">Status</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {campaigns.map((c) => (
                    <tr key={c.id} className="border-b border-border/30 hover:bg-accent/30 transition-colors">
                      <td className="py-3 px-2 font-medium">{c.name}</td>
                      <td className="py-3 px-2 text-right">{c.total_messages.toLocaleString()}</td>
                      <td className="py-3 px-2 text-right text-emerald-400">{c.delivered?.toLocaleString() || "0"}</td>
                      <td className="py-3 px-2 text-right text-blue-400">{c.read_count?.toLocaleString() || "0"}</td>
                      <td className="py-3 px-2 text-center">
                        <Badge variant={c.status === "completed" ? "secondary" : c.status === "running" ? "default" : "outline"}>
                          {c.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-2 text-muted-foreground">{formatDate(c.created_at)}</td>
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
