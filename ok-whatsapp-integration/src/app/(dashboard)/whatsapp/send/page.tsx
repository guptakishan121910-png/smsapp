"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Send, Loader2, Phone, Users, MessageSquare } from "lucide-react"
import type { WATemplate, ContactGroup } from "@/types"

const waFormSchema = z.object({
  name: z.string().min(1, "Campaign name is required"),
  template_id: z.string().optional(),
  message: z.string().min(1, "Message body is required"),
})

type WaFormData = z.infer<typeof waFormSchema>

export default function WhatsappSendPage() {
  const supabase = useMemo(() => createClient(), [])
  const user = useAuthStore((s) => s.user)
  const [templates, setTemplates] = useState<WATemplate[]>([])
  const [contactGroups, setContactGroups] = useState<ContactGroup[]>([])
  const [manualNumbers, setManualNumbers] = useState("")
  const [selectedGroupId, setSelectedGroupId] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)

  const form = useForm<WaFormData>({
    resolver: zodResolver(waFormSchema),
    defaultValues: {
      name: "",
      template_id: "",
      message: "",
    },
  })

  useEffect(() => {
    if (!user) return
    ;(async () => {
      try {
        const [templatesRes, groupsRes] = await Promise.all([
          supabase.from("wa_templates").select("*").eq("user_id", user.id),
          supabase.from("contact_groups").select("*").eq("user_id", user.id),
        ])
        if (templatesRes.data) setTemplates(templatesRes.data)
        if (groupsRes.data) setContactGroups(groupsRes.data)
      } catch {
        toast.error("Failed to load data")
      } finally {
        setLoading(false)
      }
    })()
  }, [user, supabase])

  const watchTemplateId = form.watch("template_id")

  const handleTemplateChange = (templateId: string | null) => {
    const id = templateId || ""
    form.setValue("template_id", id)
    if (!id) return
    const tmpl = templates.find((t) => t.id === id)
    if (tmpl) form.setValue("message", tmpl.body)
  }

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

  const onSubmit = async (data: WaFormData) => {
    if (!user) return
    const recipients = await getRecipients()
    if (recipients.length === 0) {
      toast.error("Add at least one recipient via manual entry or contact group")
      return
    }
    setIsSubmitting(true)
    try {
      const { data: campaign, error } = await supabase.from("wa_campaigns").insert({
        user_id: user.id,
        name: data.name,
        template_id: data.template_id || null,
        total_messages: recipients.length,
        status: "running",
      }).select().single()
      if (error) throw error

      const messages = recipients.map((number) => ({
        campaign_id: campaign.id,
        number,
        message: data.message,
        status: "pending" as const,
      }))
      const { error: msgError } = await supabase.from("wa_campaign_messages").insert(messages)
      if (msgError) throw msgError

      const res = await fetch("/api/whatsapp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaign_id: campaign.id,
          recipients,
          message: data.message,
        }),
      })
      const result = await res.json()

      if (!res.ok) {
        await supabase.from("wa_campaigns").update({ status: "pending" }).eq("id", campaign.id)
        toast.warning("Campaign saved. Server-side sending may not be configured.")
      } else {
        toast.success(`Campaign sent! ${result.sent} delivered, ${result.failed} failed.`)
      }

      form.reset()
      setManualNumbers("")
      setSelectedGroupId("")
    } catch {
      toast.error("Failed to create campaign")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Send WhatsApp Message</h1>
        <p className="text-muted-foreground text-sm mt-1">Create a new WhatsApp campaign</p>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">Campaign Details</CardTitle>
                <CardDescription>Configure your WhatsApp campaign</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Campaign Name</Label>
                  <Input id="name" placeholder="e.g. Order Confirmation" {...form.register("name")} />
                  {form.formState.errors.name && (
                    <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="template_id">Message Template</Label>
                  <Select value={watchTemplateId || "none"} onValueChange={handleTemplateChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a template" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No template (custom message)</SelectItem>
                      {templates.length === 0 && (
                        <SelectItem value="__empty" disabled>No templates found</SelectItem>
                      )}
                      {templates.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name} ({t.language})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Message Body</Label>
                  <Textarea
                    id="message"
                    placeholder="Type your WhatsApp message here..."
                    className="min-h-[120px]"
                    {...form.register("message")}
                  />
                  {form.formState.errors.message && (
                    <p className="text-xs text-destructive">{form.formState.errors.message.message}</p>
                  )}
                </div>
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
                        {contactGroups.length === 0 && (
                          <SelectItem value="__empty" disabled>No groups found</SelectItem>
                        )}
                        {contactGroups.map((g) => (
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
                  <span className="font-medium">
                    {manualNumbers.split(/[\n,]+/).filter((n) => n.trim()).length +
                      (selectedGroupId ? contactGroups.find((g) => g.id === selectedGroupId)?.contact_count || 0 : 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Template</span>
                  <span className="font-medium">
                    {watchTemplateId
                      ? templates.find((t) => t.id === watchTemplateId)?.name || "Custom"
                      : "Custom"}
                  </span>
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
