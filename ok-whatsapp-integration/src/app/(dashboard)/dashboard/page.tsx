"use client"

import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area,
} from "recharts"
import {
  Send, TrendingUp,
  CheckCircle2, Clock, Loader2,
} from "lucide-react"
import { formatDate } from "@/lib/utils"

interface DateRange { label: string; days: number | null }
const RANGES: DateRange[] = [
  { label: "Daily", days: 1 },
  { label: "Weekly", days: 7 },
  { label: "Monthly", days: 30 },
  { label: "Custom", days: null },
]
const COLORS = ["#7C3AED", "#34D399", "#3B82F6", "#F59E0B"]

function getDateRange(selected: DateRange) {
  const to = new Date()
  if (selected.days === null) return { from: "", to: "" }
  const from = new Date(to)
  from.setDate(from.getDate() - selected.days)
  return { from: from.toISOString(), to: to.toISOString() }
}

interface CampaignRow {
  id: string; name: string; type: string; total_messages: number
  delivered: number; failed: number; pending: number; status: string
  created_at: string; scheduled_at: string | null
}

interface DeliveryItem {
  created_at: string
  total_messages: number
  delivered: number
  failed: number
}

export default function DashboardPage() {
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

  const { data: campaigns = [], isLoading: campaignsLoading } = useQuery({
    queryKey: ["dashboard_campaigns", user?.id, dateFilter],
    queryFn: async () => {
      if (!user || !dateFilter) return []
      const query = supabase
        .from("campaigns")
        .select("*")
        .eq("user_id", user.id)
        .gte("created_at", dateFilter.from)
        .lte("created_at", dateFilter.to)
        .order("created_at", { ascending: false })
      const { data } = await query
      return (data || []) as CampaignRow[]
    },
    enabled: !!user && !!dateFilter,
  })

  const { data: waCampaigns = [] } = useQuery({
    queryKey: ["dashboard_wa", user?.id, dateFilter],
    queryFn: async () => {
      if (!user || !dateFilter) return []
      const query = supabase
        .from("wa_campaigns")
        .select("*")
        .eq("user_id", user.id)
        .gte("created_at", dateFilter.from)
        .lte("created_at", dateFilter.to)
      const { data } = await query
      return (data || []) as { id: string; name: string; total_messages: number; delivered: number | null; status: string; created_at: string }[]
    },
    enabled: !!user && !!dateFilter,
  })

  const { data: profile } = useQuery({
    queryKey: ["dashboard_profile", user?.id],
    queryFn: async () => {
      if (!user) return null
      const { data } = await supabase.from("profiles").select("credits").eq("id", user.id).single()
      return data as { credits: number } | null
    },
    enabled: !!user,
  })

  const stats = useMemo(() => {
    const totalMessages = campaigns.reduce((s, c) => s + c.total_messages, 0)
    const delivered = campaigns.reduce((s, c) => s + c.delivered, 0)
    const failed = campaigns.reduce((s, c) => s + c.failed, 0)
    const pending = campaigns.reduce((s, c) => s + c.pending, 0)
    const activeCampaigns = campaigns.filter((c) => c.status === "running" || c.status === "pending").length
    const totalSms = campaigns.filter((c) => c.type !== "whatsapp" && c.type !== "voice").reduce((s, c) => s + c.total_messages, 0)
    const totalWa = waCampaigns.reduce((s, c) => s + c.total_messages, 0)
    return { totalMessages, delivered, failed, pending, activeCampaigns, totalSms, totalWa, creditBalance: profile?.credits || 0 }
  }, [campaigns, waCampaigns, profile])

  const deliveryData = useMemo(() => {
    const all: DeliveryItem[] = [...campaigns, ...waCampaigns.map((c) => ({ ...c, type: "whatsapp", delivered: c.delivered || 0, failed: 0, pending: 0, scheduled_at: null }))]
    const grouped: Record<string, { sent: number; delivered: number; failed: number }> = {}
    for (const c of all) {
      const key = formatDate(c.created_at)
      if (!grouped[key]) grouped[key] = { sent: 0, delivered: 0, failed: 0 }
      grouped[key].sent += c.total_messages
      grouped[key].delivered += c.delivered || 0
      grouped[key].failed += c.failed || 0
    }
    return Object.entries(grouped).slice(-7).map(([name, v]) => ({ name, ...v }))
  }, [campaigns, waCampaigns])

  const campaignTypeData = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const c of campaigns) { counts[c.type] = (counts[c.type] || 0) + c.total_messages }
    if (waCampaigns.length > 0) counts["whatsapp"] = (counts["whatsapp"] || 0) + waCampaigns.reduce((s, c) => s + c.total_messages, 0)
    return Object.entries(counts).map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }))
  }, [campaigns, waCampaigns])

  const recentCampaigns = useMemo(() => {
    const smsList = campaigns.slice(0, 5).map((c) => ({
      name: c.name, type: c.type, sent: c.total_messages, delivered: c.delivered, status: c.status,
    }))
    const waList = waCampaigns.slice(0, 5).map((c) => ({
      name: c.name, type: "whatsapp", sent: c.total_messages, delivered: c.delivered || 0, status: c.status,
    }))
    return [...smsList, ...waList].slice(0, 5)
  }, [campaigns, waCampaigns])

  if (campaignsLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const statCards = [
    { title: "Total Messages", value: stats.totalMessages.toLocaleString(), change: `${stats.totalSms + stats.totalWa} this period`, icon: Send, color: "from-violet-500 to-indigo-500" },
    { title: "Delivered", value: stats.delivered.toLocaleString(), change: `${((stats.delivered / (stats.totalMessages || 1)) * 100).toFixed(1)}% rate`, icon: CheckCircle2, color: "from-emerald-500 to-teal-500" },
    { title: "Active Campaigns", value: String(stats.activeCampaigns), change: `${campaigns.length} total`, icon: TrendingUp, color: "from-blue-500 to-cyan-500" },
    { title: "Credit Balance", value: stats.creditBalance.toLocaleString(), change: user?.account_type || "prepaid", icon: Clock, color: "from-amber-500 to-orange-500" },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Overview of your messaging platform</p>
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

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title} className="relative overflow-hidden group">
            <div className={`absolute inset-0 opacity-[0.03] bg-gradient-to-br ${stat.color}`} />
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
              <div className={`h-9 w-9 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                <stat.icon className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground mt-1">
                <span className="text-emerald-400 font-medium">{stat.change}</span>
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Delivery Trend</CardTitle>
            <CardDescription>Message delivery over time</CardDescription>
          </CardHeader>
          <CardContent>
            {deliveryData.length === 0 ? (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground text-sm">No data for this period</div>
            ) : (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={deliveryData}>
                    <defs>
                      <linearGradient id="sentGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="deliveredGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#34D399" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#34D399" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 0.05)" />
                    <XAxis dataKey="name" stroke="oklch(1 0 0 / 0.3)" fontSize={12} />
                    <YAxis stroke="oklch(1 0 0 / 0.3)" fontSize={12} />
                    <Tooltip
                      contentStyle={{ background: "oklch(0.16 0.02 260)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: "8px", color: "#fff" }}
                    />
                    <Area type="monotone" dataKey="sent" stroke="#7C3AED" fill="url(#sentGradient)" strokeWidth={2} />
                    <Area type="monotone" dataKey="delivered" stroke="#34D399" fill="url(#deliveredGradient)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Campaign Distribution</CardTitle>
            <CardDescription>By campaign type</CardDescription>
          </CardHeader>
          <CardContent>
            {campaignTypeData.length === 0 ? (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground text-sm">No data for this period</div>
            ) : (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={campaignTypeData} cx="50%" cy="50%" innerRadius={70} outerRadius={110} paddingAngle={4} dataKey="value">
                      {campaignTypeData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: "oklch(0.16 0.02 260)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: "8px", color: "#fff" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-4 text-xs text-muted-foreground">
                  {campaignTypeData.map((item, index) => (
                    <div key={item.name} className="flex items-center gap-1.5">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                      {item.name}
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
          <CardTitle className="text-sm font-medium">Recent Campaigns</CardTitle>
          <CardDescription>Latest messaging campaigns</CardDescription>
        </CardHeader>
        <CardContent>
          {recentCampaigns.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Send className="h-12 w-12 mb-4 opacity-50" />
              <p>No campaigns yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Campaign</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Type</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Sent</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Delivered</th>
                    <th className="text-center py-3 px-2 font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentCampaigns.map((c, i) => (
                    <tr key={i} className="border-b border-border/30 hover:bg-accent/30 transition-colors">
                      <td className="py-3 px-2 font-medium">{c.name}</td>
                      <td className="py-3 px-2 text-muted-foreground capitalize">{c.type}</td>
                      <td className="py-3 px-2 text-right">{c.sent.toLocaleString()}</td>
                      <td className="py-3 px-2 text-right text-emerald-400">{c.delivered.toLocaleString()}</td>
                      <td className="py-3 px-2 text-center">
                        <Badge variant={c.status === "completed" ? "secondary" : c.status === "running" ? "default" : "outline"}>
                          {c.status}
                        </Badge>
                      </td>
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
