"use client"

import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import { toast } from "sonner"
import { formatDate, downloadCsv } from "@/lib/utils"
import { Loader2, Download, Phone } from "lucide-react"

import { useQuery } from "@tanstack/react-query"

interface VoiceCampaign {
  id: string
  name: string
  total_calls: number
  delivered: number
  status: string
  created_at: string
}

export default function VoiceReportsPage() {
  const supabase = createClient()
  const user = useAuthStore((s) => s.user)

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ["voice_campaigns", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("voice_campaigns")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
      if (error) {
        toast.error("Failed to load voice campaigns")
        return []
      }
      return (data || []) as VoiceCampaign[]
    },
    enabled: !!user,
  })

  const handleExport = () => {
    downloadCsv(
      `voice-report-${new Date().toISOString().split("T")[0]}.csv`,
      ["Name", "Total Calls", "Delivered", "Status", "Created"],
      campaigns.map((c: VoiceCampaign) => [
        c.name,
        String(c.total_calls),
        String(c.delivered ?? 0),
        c.status,
        formatDate(c.created_at),
      ]),
    )
  }

  const statusVariant = (status: string) => {
    switch (status) {
      case "completed": return "secondary" as const
      case "in_progress": return "default" as const
      case "failed": return "destructive" as const
      case "pending": return "outline" as const
      default: return "outline" as const
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Voice Reports</h1>
          <p className="text-muted-foreground text-sm mt-1">View voice campaign delivery reports</p>
        </div>
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Voice Reports</h1>
        <p className="text-muted-foreground text-sm mt-1">View voice campaign delivery reports</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Campaign Reports</CardTitle>
          <CardDescription>{campaigns.length} campaign{campaigns.length !== 1 ? "s" : ""}</CardDescription>
          <div className="flex items-center gap-2 col-start-2 row-span-2 row-start-1 self-start justify-self-end">
            <Button variant="outline" size="sm" className="h-8 gap-1" onClick={handleExport}>
              <Download className="size-3" />
              Export
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {campaigns.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Phone className="h-12 w-12 mb-4 opacity-50" />
              <p>No voice campaigns found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Total Calls</TableHead>
                  <TableHead>Delivered</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {campaigns.map((campaign: VoiceCampaign) => (
                  <TableRow key={campaign.id}>
                    <TableCell className="font-medium">{campaign.name}</TableCell>
                    <TableCell>{campaign.total_calls}</TableCell>
                    <TableCell>{campaign.delivered ?? 0}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(campaign.status)}>{campaign.status}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(campaign.created_at)}</TableCell>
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
