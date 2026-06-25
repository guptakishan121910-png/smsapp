"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { formatDateTime, downloadCsv } from "@/lib/utils"
import { toast } from "sonner"
import { Loader2, Download, Calendar, XCircle, CalendarClock } from "lucide-react"
import type { Campaign, CampaignStatus } from "@/types"

const statusConfig: Record<CampaignStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "Pending", variant: "secondary" },
  running: { label: "Running", variant: "default" },
  completed: { label: "Completed", variant: "outline" },
  stopped: { label: "Stopped", variant: "outline" },
  failed: { label: "Failed", variant: "destructive" },
}

export default function ScheduledCampaignsPage() {
  const { user } = useAuthStore()
  const supabase = createClient()
  const queryClient = useQueryClient()

  const { data: campaigns = [], isLoading } = useQuery<Campaign[]>({
    queryKey: ["campaigns_scheduled", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaigns")
        .select("*")
        .eq("user_id", user!.id)
        .not("scheduled_at", "is", null)
        .order("scheduled_at", { ascending: true })

      if (error) {
        toast.error("Failed to load scheduled campaigns")
        return []
      }

      return (data as Campaign[]) ?? []
    },
    enabled: !!user,
  })

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("campaigns")
        .update({ scheduled_at: null })
        .eq("id", id)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaigns_scheduled"] })
      toast.success("Schedule cancelled")
    },
    onError: () => {
      toast.error("Failed to cancel schedule")
    },
  })

  const handleExport = () => {
    downloadCsv(
      `scheduled-report-${new Date().toISOString().split("T")[0]}.csv`,
      ["Campaign Name", "Status", "Total Messages", "Scheduled At"],
      campaigns.map((c) => [
        c.name,
        c.status,
        String(c.total_messages),
        c.scheduled_at ? formatDateTime(c.scheduled_at) : "",
      ]),
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Scheduled Reports</h1>
        <p className="text-muted-foreground text-sm mt-1">View scheduled campaigns</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="size-6 animate-spin mr-2" />
          Loading scheduled campaigns...
        </div>
      ) : campaigns.length === 0 ? (
        <Card>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <CalendarClock className="size-12 mb-4 opacity-50" />
              <p className="text-sm">No scheduled campaigns found</p>
              <p className="text-xs mt-1">Scheduled campaigns will appear here</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex justify-end mb-4">
            <Button variant="outline" size="sm" className="h-8 gap-1" onClick={handleExport}>
              <Download className="size-3" />
              Export
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {campaigns.map((campaign) => (
            <Card key={campaign.id}>
              <CardHeader>
                <CardTitle className="text-base">{campaign.name}</CardTitle>
                <CardDescription className="flex items-center gap-1">
                  <Calendar className="size-3" />
                  {campaign.scheduled_at ? formatDateTime(campaign.scheduled_at) : "-"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={statusConfig[campaign.status]?.variant ?? "secondary"}>
                        {statusConfig[campaign.status]?.label ?? campaign.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {campaign.total_messages} message{campaign.total_messages !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 text-destructive"
                    onClick={() => cancelMutation.mutate(campaign.id)}
                    disabled={cancelMutation.isPending && cancelMutation.variables === campaign.id}
                  >
                    {cancelMutation.isPending && cancelMutation.variables === campaign.id ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : (
                      <XCircle className="size-3" />
                    )}
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </>
      )}
    </div>
  )
}
