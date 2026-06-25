"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"
import { formatDate } from "@/lib/utils"
import { toast } from "sonner"
import {
  Search,
  StopCircle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  TrendingUp,
  Megaphone,
  Filter,
} from "lucide-react"
import type { Campaign, CampaignStatus } from "@/types"

const statusConfig: Record<CampaignStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" | "ghost" | "link"; icon: typeof Clock }> = {
  pending: { label: "Pending", variant: "secondary", icon: Clock },
  running: { label: "Running", variant: "default", icon: TrendingUp },
  completed: { label: "Completed", variant: "outline", icon: CheckCircle2 },
  stopped: { label: "Stopped", variant: "ghost", icon: XCircle },
  failed: { label: "Failed", variant: "destructive", icon: XCircle },
}

export default function SmsCampaignsPage() {
  const { user } = useAuthStore()
  const supabase = createClient()
  const queryClient = useQueryClient()

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")

  const { data: campaigns = [], isLoading, refetch } = useQuery({
    queryKey: ["campaigns", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaigns")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })

      if (error) {
        toast.error("Failed to load campaigns")
        return []
      }
      return (data as Campaign[]) ?? []
    },
    enabled: !!user,
  })

  const stopMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("campaigns")
        .update({ status: "stopped" })
        .eq("id", id)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaigns"] })
      toast.success("Campaign stopped")
    },
    onError: () => {
      toast.error("Failed to stop campaign")
    },
  })

  const filtered = campaigns.filter((c) => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === "all" || c.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const stats = {
    total: campaigns.length,
    running: campaigns.filter((c) => c.status === "running").length,
    completed: campaigns.filter((c) => c.status === "completed").length,
    failed: campaigns.filter((c) => c.status === "failed").length,
  }

  const StatusBadge = ({ status }: { status: CampaignStatus }) => {
    const config = statusConfig[status]
    const Icon = config.icon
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
        <h1 className="text-2xl font-bold tracking-tight">SMS Campaigns</h1>
        <p className="text-muted-foreground text-sm mt-1">Manage your SMS campaigns</p>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground font-normal">Total Campaigns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Megaphone className="size-4 text-muted-foreground" />
              <span className="text-2xl font-bold">{stats.total}</span>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground font-normal">Running</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <TrendingUp className="size-4 text-blue-500" />
              <span className="text-2xl font-bold text-blue-500">{stats.running}</span>
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground font-normal">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-green-500" />
              <span className="text-2xl font-bold text-green-500">{stats.completed}</span>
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
              <span className="text-2xl font-bold text-destructive">{stats.failed}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Campaigns</CardTitle>
          <CardDescription>
            {filtered.length} campaign{filtered.length !== 1 ? "s" : ""}
          </CardDescription>
          <div className="flex items-center gap-2 col-start-2 row-span-2 row-start-1 self-start justify-self-end">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search campaigns..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-8 w-48"
              />
            </div>
            <Select value={statusFilter} onValueChange={(v) => v !== null && setStatusFilter(v)}>
              <SelectTrigger className="h-8 w-36">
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
            <Button variant="outline" size="sm" className="h-8" onClick={() => refetch()} disabled={isLoading}>
              <RefreshCw className={`size-3 ${isLoading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="size-6 animate-spin mr-2" />
              Loading campaigns...
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Megaphone className="size-12 mb-4 opacity-50" />
              <p className="text-sm">No campaigns found</p>
              <p className="text-xs mt-1">
                {search || statusFilter !== "all"
                  ? "Try adjusting your search or filter"
                  : "Create your first campaign to get started"}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Delivered</TableHead>
                  <TableHead>Failed</TableHead>
                  <TableHead>Pending</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((campaign) => {
                  const progress =
                    campaign.total_messages > 0
                      ? Math.round(
                          ((campaign.delivered + campaign.failed) / campaign.total_messages) * 100
                        )
                      : 0
                  return (
                    <TableRow key={campaign.id}>
                      <TableCell className="font-medium">{campaign.name}</TableCell>
                      <TableCell>
                        <StatusBadge status={campaign.status} />
                      </TableCell>
                      <TableCell className="min-w-[140px]">
                        <div className="space-y-1">
                          <Progress value={progress} />
                          <div className="text-xs text-muted-foreground text-center">{progress}%</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-green-500">{campaign.delivered}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-destructive">{campaign.failed}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-muted-foreground">{campaign.pending}</span>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {formatDate(campaign.created_at)}
                      </TableCell>
                      <TableCell>
                        {campaign.status === "running" && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs gap-1"
                            onClick={() => stopMutation.mutate(campaign.id)}
                            disabled={stopMutation.isPending && stopMutation.variables === campaign.id}
                          >
                            {stopMutation.isPending && stopMutation.variables === campaign.id ? (
                              <Loader2 className="size-3 animate-spin" />
                            ) : (
                              <StopCircle className="size-3" />
                            )}
                            Stop
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
