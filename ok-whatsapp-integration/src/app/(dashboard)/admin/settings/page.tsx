"use client"

import { useState, useMemo } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Loader2, Save, RefreshCw } from "lucide-react"

interface AppSetting {
  id: string
  key: string
  value: unknown
  updated_at: string
}

const settingsMeta: Record<string, { label: string; type: "text" | "json" | "boolean" | "number"; description: string }> = {
  app_name: { label: "Application Name", type: "text", description: "Brand name shown in the UI" },
  company_name: { label: "Company Name", type: "text", description: "Your company or organization name" },
  support_email: { label: "Support Email", type: "text", description: "Email address for user support requests" },
  default_sms_price: { label: "Default SMS Price", type: "json", description: "Pricing per segment and per character" },
  whatsapp_pricing: { label: "WhatsApp Pricing", type: "json", description: "Pricing per WhatsApp category (marketing, utility, etc)" },
  voice_pricing: { label: "Voice Pricing", type: "json", description: "Pricing per call and per minute" },
  smtp_config: { label: "SMTP Configuration", type: "json", description: "Email server settings for transactional emails" },
  rate_limits: { label: "Rate Limits", type: "json", description: "API rate limits per channel" },
  dlt_config: { label: "DLT Configuration", type: "json", description: "Distributed Ledger Technology compliance settings" },
  branding: { label: "Branding", type: "json", description: "Logo URL, favicon, primary color" },
  maintenance_mode: { label: "Maintenance Mode", type: "boolean", description: "Enable maintenance mode to block user access" },
  two_factor_auth: { label: "Two-Factor Authentication", type: "boolean", description: "Require 2FA for all user logins" },
  default_language: { label: "Default Language", type: "text", description: "Default locale for the application" },
  timezone: { label: "Timezone", type: "text", description: "Default timezone for date/time display" },
  currency: { label: "Currency", type: "text", description: "Default currency for billing" },
  date_format: { label: "Date Format", type: "text", description: "Format string for date display" },
  pagination_limit: { label: "Pagination Limit", type: "number", description: "Default items per page" },
  max_file_size_mb: { label: "Max File Size (MB)", type: "number", description: "Maximum upload file size in megabytes" },
  session_timeout_minutes: { label: "Session Timeout (Minutes)", type: "number", description: "User session idle timeout" },
  max_contacts_per_group: { label: "Max Contacts Per Group", type: "number", description: "Maximum contacts allowed per group" },
  max_campaign_messages: { label: "Max Campaign Messages", type: "number", description: "Maximum messages per campaign" },
  default_delivery_report_days: { label: "Default DLR Retention (Days)", type: "number", description: "Days to retain delivery reports" },
  sms_encoding: { label: "SMS Encoding", type: "text", description: "Default SMS character encoding" },
  whatsapp_api_version: { label: "WhatsApp API Version", type: "text", description: "Meta WhatsApp Cloud API version" },
}

export default function AppSettingsPage() {
  const supabase = createClient()
  const { user } = useAuthStore()
  const queryClient = useQueryClient()
  const [dirtyValues, setDirtyValues] = useState<Record<string, string>>({})

  const { data: settings, isLoading } = useQuery({
    queryKey: ["app_settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("app_settings").select("*").order("key")
      if (error) throw error
      return data as AppSetting[]
    },
  })

  const editedValues = useMemo(() => {
    if (!settings) return {}
    const values: Record<string, string> = {}
    settings.forEach((s) => {
      const meta = settingsMeta[s.key]
      const val = s.value
      if (meta?.type === "boolean") {
        values[s.key] = val === true || val === "true" ? "true" : "false"
      } else if (meta?.type === "json" && typeof val === "object") {
        values[s.key] = JSON.stringify(val, null, 2)
      } else {
        values[s.key] = String(typeof val === "string" ? val.replace(/^"|"$/g, "") : val)
      }
    })
    return { ...values, ...dirtyValues }
  }, [settings, dirtyValues])

  const updateMutation = useMutation({
    mutationFn: async ({ key, rawValue }: { key: string; rawValue: string }) => {
      const meta = settingsMeta[key]
      let value: unknown = rawValue

      if (meta?.type === "boolean") {
        value = rawValue === "true"
      } else if (meta?.type === "number") {
        value = Number(rawValue)
      } else if (meta?.type === "json") {
        value = JSON.parse(rawValue)
      } else {
        value = typeof rawValue === "string" ? rawValue : String(rawValue)
      }

      const { error } = await supabase
        .from("app_settings")
        .update({ value: JSON.stringify(value) })
        .eq("key", key)
      if (error) throw error
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["app_settings"] })
      toast.success(`${settingsMeta[variables.key]?.label || variables.key} updated`)
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to update setting")
    },
  })

  const handleSave = (key: string) => {
    const rawValue = editedValues[key]
    const meta = settingsMeta[key]

    if (meta?.type === "json") {
      try {
        JSON.parse(rawValue)
      } catch {
        toast.error("Invalid JSON format")
        return
      }
    }

    updateMutation.mutate({ key, rawValue })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">App Settings</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage global application configuration</p>
        </div>
        {user?.role === "admin" && (
          <Button variant="outline" className="gap-2" onClick={() => queryClient.invalidateQueries({ queryKey: ["app_settings"] })}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {settings?.map((setting) => {
          const meta = settingsMeta[setting.key] || {
            label: setting.key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
            type: "text" as const,
            description: "",
          }
          return (
            <Card key={setting.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-sm font-medium">{meta.label}</CardTitle>
                    <CardDescription className="text-xs">{meta.description}</CardDescription>
                  </div>
                  <Badge variant="outline" className="text-[10px] font-mono">{setting.key}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {meta.type === "boolean" ? (
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={editedValues[setting.key] === "true"}
                        onCheckedChange={(checked) => {
                          setDirtyValues((prev) => ({ ...prev, [setting.key]: checked ? "true" : "false" }))
                        }}
                      />
                      <span className="text-sm text-muted-foreground">
                        {editedValues[setting.key] === "true" ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                  ) : meta.type === "json" ? (
                    <Textarea
                      className="font-mono text-xs min-h-[100px]"
                      value={editedValues[setting.key] || ""}
                      onChange={(e) => setDirtyValues((prev) => ({ ...prev, [setting.key]: e.target.value }))}
                    />
                  ) : (
                    <Input
                      type={meta.type === "number" ? "number" : "text"}
                      value={editedValues[setting.key] || ""}
                      onChange={(e) => setDirtyValues((prev) => ({ ...prev, [setting.key]: e.target.value }))}
                    />
                  )}
                  {user?.role === "admin" && (
                    <Button
                      size="sm"
                      className="gap-1"
                      onClick={() => handleSave(setting.key)}
                      disabled={updateMutation.isPending && updateMutation.variables?.key === setting.key}
                    >
                      {updateMutation.isPending && updateMutation.variables?.key === setting.key ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      Save
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
