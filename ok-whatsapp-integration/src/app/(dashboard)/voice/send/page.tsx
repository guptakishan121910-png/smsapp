"use client"

import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"

import { Loader2 } from "lucide-react"
import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

interface VoiceFile {
  id: string
  name: string
}

export default function VoiceSendPage() {
  const supabase = createClient()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const [campaignName, setCampaignName] = useState("")
  const [selectedFile, setSelectedFile] = useState("")
  const [manualNumbers, setManualNumbers] = useState("")

  const { data: voiceFiles = [], isLoading: loadingFiles } = useQuery({
    queryKey: ["voice_files_ready", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("voice_files")
        .select("id, name")
        .eq("user_id", user!.id)
        .eq("status", "ready")
      if (error) {
        toast.error("Failed to load voice files")
        throw error
      }
      return (data || []) as VoiceFile[]
    },
    enabled: !!user,
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      const numbers = manualNumbers.split("\n").map((n) => n.trim()).filter((n) => n.length > 0)
      const { error } = await supabase.from("voice_campaigns").insert({
        user_id: user!.id,
        name: campaignName,
        voice_file_id: selectedFile,
        total_calls: numbers.length,
        status: "pending",
        recipients: numbers,
      })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("Voice campaign created successfully")
      setCampaignName("")
      setSelectedFile("")
      setManualNumbers("")
      queryClient.invalidateQueries({ queryKey: ["voice_campaigns"] })
    },
    onError: () => {
      toast.error("Failed to create voice campaign")
    },
  })

  const recipientCount = manualNumbers
    .split("\n")
    .map((n) => n.trim())
    .filter((n) => n.length > 0).length

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !campaignName || !selectedFile || recipientCount === 0) {
      toast.error("Please fill in all fields and add at least one number")
      return
    }
    createMutation.mutate()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Send Voice Calls</h1>
        <p className="text-muted-foreground text-sm mt-1">Create a voice call campaign</p>
      </div>
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Campaign Details</CardTitle>
            <CardDescription>Configure your voice call campaign</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Campaign Name</Label>
              <Input
                placeholder="My Voice Campaign"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Voice File</Label>
              {loadingFiles ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading voice files...
                </div>
              ) : voiceFiles.length === 0 ? (
                <p className="text-sm text-muted-foreground">No ready voice files found. Upload one first.</p>
              ) : (
                <Select value={selectedFile} onValueChange={(v) => v !== null && setSelectedFile(v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a voice file" />
                  </SelectTrigger>
                  <SelectContent>
                    {voiceFiles.map((vf) => (
                      <SelectItem key={vf.id} value={vf.id}>{vf.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="space-y-2">
              <Label>Recipient Numbers</Label>
              <Textarea
                placeholder="+1234567890&#10;+9876543210"
                value={manualNumbers}
                onChange={(e) => setManualNumbers(e.target.value)}
                rows={5}
              />
              <p className="text-xs text-muted-foreground">
                Enter one phone number per line
              </p>
            </div>
          </CardContent>
        </Card>
        {recipientCount > 0 && (
          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Recipients: <span className="font-medium text-foreground">{recipientCount}</span>
              </p>
            </CardContent>
          </Card>
        )}
        <div className="mt-6 flex justify-end">
          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {createMutation.isPending ? "Creating..." : "Create Campaign"}
          </Button>
        </div>
      </form>
    </div>
  )
}
