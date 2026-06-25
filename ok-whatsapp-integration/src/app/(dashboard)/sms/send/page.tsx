"use client"

import { useState, useEffect, useCallback } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { useQuery } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Send, Loader2, Phone, Users } from "lucide-react"
import type { SenderID, ContactGroup } from "@/types"

const smsFormSchema = z.object({
  name: z.string().min(1, "Campaign name is required"),
  sender_id: z.string().optional(),
  message: z.string().min(1, "Message is required").max(918, "Message too long (max 918 chars)"),
  priority: z.enum(["normal", "medium", "fast", "instant"]),
  scheduled_at: z.string().optional(),
})

type SmsFormData = z.infer<typeof smsFormSchema>

export default function SmsSendPage() {
  const supabase = createClient()
  const user = useAuthStore((s) => s.user)

  const { data: senderIds } = useQuery({
    queryKey: ["sender_ids", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("sender_ids").select("*").eq("user_id", user!.id).eq("status", "approved")
      return (data ?? []) as SenderID[]
    },
    enabled: !!user,
  })

  const { data: contactGroups } = useQuery({
    queryKey: ["contact_groups", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("contact_groups").select("*").eq("user_id", user!.id)
      return (data ?? []) as ContactGroup[]
    },
    enabled: !!user,
  })

  const [manualNumbers, setManualNumbers] = useState("")
  const [selectedGroupId, setSelectedGroupId] = useState("")
  const [useScheduling, setUseScheduling] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [recipientCount, setRecipientCount] = useState(0)

  const form = useForm<SmsFormData>({
    resolver: zodResolver(smsFormSchema),
    defaultValues: {
      name: "",
      sender_id: "",
      message: "",
      priority: "normal",
      scheduled_at: "",
    },
  })

  const watchMessage = form.watch("message")
  const charCount = watchMessage?.length || 0
  const smsCount = charCount === 0 ? 0 : Math.ceil(charCount / 160)

  const getRecipients = useCallback(async () => {
    const numbers = manualNumbers
      .split(/[\n,]+/)
      .map((n) => n.trim())
      .filter((n) => /^\d{10,15}$/.test(n))
    if (selectedGroupId && selectedGroupId !== "none") {
      const { data } = await supabase.from("contacts").select("number").eq("group_id", selectedGroupId)
      if (data) {
        data.forEach((c) => { if (!numbers.includes(c.number)) numbers.push(c.number) })
      }
    }
    return numbers
  }, [manualNumbers, selectedGroupId, supabase])

  useEffect(() => {
    let cancelled = false
    getRecipients().then((numbers) => {
      if (!cancelled) setRecipientCount(numbers.length)
    })
    return () => { cancelled = true }
  }, [manualNumbers, selectedGroupId, getRecipients])

  const onSubmit = async (data: SmsFormData) => {
    if (!user) return
    const recipients = await getRecipients()
    if (recipients.length === 0) {
      toast.error("Add at least one recipient via manual entry or contact group")
      return
    }
    setIsSubmitting(true)
    try {
      const { data: campaign, error } = await supabase.from("campaigns").insert({
        user_id: user.id,
        name: data.name,
        type: "promotional",
        sender_id: data.sender_id || null,
        total_messages: recipients.length,
        status: data.scheduled_at ? "pending" : "running",
        priority: ["normal", "medium", "fast", "instant"].indexOf(data.priority),
        scheduled_at: data.scheduled_at || null,
      }).select().single()
      if (error) throw error
      const messages = recipients.map((number) => ({
        campaign_id: campaign.id,
        number,
        message: data.message,
        status: "pending" as const,
      }))
      const { error: msgError } = await supabase.from("campaign_messages").insert(messages)
      if (msgError) throw msgError
      toast.success(`Campaign created! ${recipients.length} messages queued.`)
      form.reset()
      setManualNumbers("")
      setSelectedGroupId("")
      setUseScheduling(false)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to create campaign")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Send SMS</h1>
        <p className="text-muted-foreground text-sm mt-1">Create a new SMS campaign</p>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Campaign Details</CardTitle>
                <CardDescription>Configure your SMS campaign</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Campaign Name</Label>
                  <Input id="name" placeholder="e.g. Summer Sale Promo" {...form.register("name")} />
                  {form.formState.errors.name && (
                    <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sender_id">Sender ID</Label>
                  <Select
                    value={form.watch("sender_id") || "none"}
                    onValueChange={(v) => form.setValue("sender_id", v === "none" || v === null ? "" : v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select sender ID" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Default</SelectItem>
                      {senderIds?.map((s) => (
                        <SelectItem key={s.id} value={s.sender_id}>{s.sender_id}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    placeholder="Type your message here..."
                    className="min-h-[120px]"
                    {...form.register("message")}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{charCount} / 918</span>
                    <span>{smsCount} SMS segment{smsCount > 1 ? "s" : ""}</span>
                  </div>
                  {form.formState.errors.message && (
                    <p className="text-xs text-destructive">{form.formState.errors.message.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select
                    value={form.watch("priority")}
                    onValueChange={(v: string | null) => { if (v) form.setValue("priority", v as "normal" | "medium" | "fast" | "instant") }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="fast">Fast</SelectItem>
                      <SelectItem value="instant">Instant</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-2">
                  <Switch id="schedule" checked={useScheduling} onCheckedChange={setUseScheduling} />
                  <Label htmlFor="schedule">Schedule for later</Label>
                </div>

                {useScheduling && (
                  <div className="space-y-2">
                    <Label htmlFor="scheduled_at">Schedule Date & Time</Label>
                    <Input id="scheduled_at" type="datetime-local" {...form.register("scheduled_at")} />
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Recipients</CardTitle>
                <CardDescription>Choose your target audience</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Tabs defaultValue="manual">
                  <TabsList className="w-full">
                    <TabsTrigger value="manual" className="flex-1"><Phone className="h-3.5 w-3.5 mr-1" />Manual</TabsTrigger>
                    <TabsTrigger value="group" className="flex-1"><Users className="h-3.5 w-3.5 mr-1" />Group</TabsTrigger>
                  </TabsList>
                  <TabsContent value="manual" className="space-y-2 pt-4">
                    <Label>Phone Numbers</Label>
                    <Textarea
                      placeholder="Enter numbers (comma or newline separated)&#10;e.g. 9876543210, 9876543211"
                      className="min-h-[100px]"
                      value={manualNumbers}
                      onChange={(e) => setManualNumbers(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      {manualNumbers.split(/[\n,]+/).filter((n) => n.trim()).length} number(s) entered
                    </p>
                  </TabsContent>
                  <TabsContent value="group" className="space-y-2 pt-4">
                    <Label>Contact Group</Label>
                    <Select value={selectedGroupId} onValueChange={(v) => v !== null && setSelectedGroupId(v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a group" />
                      </SelectTrigger>
                      <SelectContent>
                        {contactGroups?.map((g) => (
                          <SelectItem key={g.id} value={g.id}>
                            {g.name} ({g.contact_count})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Recipients</span>
                  <span className="font-medium">{recipientCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">SMS Segments</span>
                  <span className="font-medium">{smsCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Priority</span>
                  <span className="font-medium capitalize">{form.watch("priority")}</span>
                </div>
              </CardContent>
            </Card>

            <Button type="submit" className="w-full gap-2" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {isSubmitting ? "Creating..." : "Send Campaign"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
