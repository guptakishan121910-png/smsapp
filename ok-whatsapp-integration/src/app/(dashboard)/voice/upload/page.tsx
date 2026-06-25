"use client"

import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"

import { toast } from "sonner"
import { formatDate } from "@/lib/utils"
import { Loader2, FileAudio, Trash2 } from "lucide-react"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

interface VoiceFile {
  id: string
  name: string
  duration: number | null
  status: string
  storage_path: string | null
  created_at: string
}

export default function VoiceUploadPage() {
  const supabase = createClient()
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()

  const { data: files = [], isLoading } = useQuery({
    queryKey: ["voice_files", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("voice_files")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
      if (error) {
        toast.error("Failed to load voice files")
        throw error
      }
      return (data || []) as VoiceFile[]
    },
    enabled: !!user,
  })

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const filePath = `${user!.id}/${Date.now()}_${file.name}`
      const { error: uploadError } = await supabase.storage
        .from("voice-files")
        .upload(filePath, file)
      if (uploadError) throw uploadError

      const { error } = await supabase.from("voice_files").insert({
        user_id: user!.id,
        name: file.name,
        duration: 0,
        status: "processing",
        storage_path: filePath,
      })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("Voice file uploaded")
      queryClient.invalidateQueries({ queryKey: ["voice_files"] })
    },
    onError: () => {
      toast.error("Failed to upload voice file")
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("voice_files").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("Voice file deleted")
      queryClient.invalidateQueries({ queryKey: ["voice_files"] })
    },
    onError: () => {
      toast.error("Failed to delete voice file")
    },
  })

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return
    uploadMutation.mutate(file)
  }

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id)
  }

  const statusVariant = (status: string) => {
    switch (status) {
      case "processing": return "outline" as const
      case "ready": return "secondary" as const
      case "failed": return "destructive" as const
      default: return "outline" as const
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Upload Voice Files</h1>
          <p className="text-muted-foreground text-sm mt-1">Upload audio files for voice campaigns</p>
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
        <h1 className="text-2xl font-bold tracking-tight">Upload Voice Files</h1>
        <p className="text-muted-foreground text-sm mt-1">Upload audio files for voice campaigns</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Upload New File</CardTitle>
          <CardDescription>Select an audio file to upload</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Input
              type="file"
              accept="audio/*"
              onChange={handleUpload}
              disabled={uploadMutation.isPending}
            />
            {uploadMutation.isPending && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Voice Files</CardTitle>
          <CardDescription>{files.length} file{files.length !== 1 ? "s" : ""}</CardDescription>
        </CardHeader>
        <CardContent>
          {files.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <FileAudio className="h-12 w-12 mb-4 opacity-50" />
              <p>No voice files found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {files.map((file) => (
                <div key={file.id} className="flex items-center justify-between rounded-lg border p-4">
                  <div className="flex items-center gap-4">
                    <FileAudio className="h-8 w-8 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{file.name}</p>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        {file.duration && <span>{file.duration}s</span>}
                        <Badge variant={statusVariant(file.status)}>{file.status}</Badge>
                        <span>{formatDate(file.created_at)}</span>
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(file.id)}
                    disabled={deleteMutation.isPending}
                  >
                    {deleteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
