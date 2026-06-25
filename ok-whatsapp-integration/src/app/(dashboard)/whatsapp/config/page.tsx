"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet"
import { Settings, Loader2, Plus, Eye, EyeOff } from "lucide-react"
import { formatDate } from "@/lib/utils"
import type { WAAccount } from "@/types"

export default function WhatsappConfigPage() {
  const supabase = createClient()
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()

  const [sheetOpen, setSheetOpen] = useState(false)
  const [phoneNumberId, setPhoneNumberId] = useState("")
  const [businessAccountId, setBusinessAccountId] = useState("")
  const [accessToken, setAccessToken] = useState("")
  const [showToken, setShowToken] = useState(false)

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ["wa_accounts", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wa_accounts")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
      if (error) {
        toast.error(error.message)
        return []
      }
      return (data || []) as WAAccount[]
    },
    enabled: !!user,
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!phoneNumberId.trim() || !businessAccountId.trim() || !accessToken.trim()) {
        throw new Error("All fields are required")
      }
      const { error } = await supabase.from("wa_accounts").insert({
        user_id: user!.id,
        phone_number_id: phoneNumberId.trim(),
        business_account_id: businessAccountId.trim(),
        access_token: accessToken.trim(),
        status: "active",
      })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("WhatsApp account added")
      setSheetOpen(false)
      setPhoneNumberId("")
      setBusinessAccountId("")
      setAccessToken("")
      queryClient.invalidateQueries({ queryKey: ["wa_accounts"] })
    },
    onError: (err) => {
      toast.error(err.message || "Failed to add account")
    },
  })

  const toggleMutation = useMutation({
    mutationFn: async (account: WAAccount) => {
      const newStatus = account.status === "active" ? "inactive" : "active"
      const { error } = await supabase
        .from("wa_accounts")
        .update({ status: newStatus })
        .eq("id", account.id)
      if (error) throw error
      return newStatus
    },
    onSuccess: () => {
      toast.success("Account status updated")
      queryClient.invalidateQueries({ queryKey: ["wa_accounts"] })
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to update status")
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    createMutation.mutate()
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
          <h1 className="text-2xl font-bold tracking-tight">WhatsApp Configuration</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage your WhatsApp Business accounts</p>
        </div>
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger render={<Button className="gap-2" />}>
            <Plus className="h-4 w-4" /> Add Account
          </SheetTrigger>
          <SheetContent side="right" className="w-full sm:max-w-lg">
            <SheetHeader>
              <SheetTitle>Add WhatsApp Account</SheetTitle>
              <SheetDescription>Connect your WhatsApp Business API account</SheetDescription>
            </SheetHeader>
            <form onSubmit={handleSubmit} className="space-y-4 p-4">
              <div className="space-y-2">
                <Label htmlFor="phone-number-id">Phone Number ID</Label>
                <Input id="phone-number-id" placeholder="e.g. 123456789012345" value={phoneNumberId} onChange={(e) => setPhoneNumberId(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="business-account-id">Business Account ID</Label>
                <Input id="business-account-id" placeholder="e.g. 123456789012345" value={businessAccountId} onChange={(e) => setBusinessAccountId(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="access-token">Access Token</Label>
                <div className="relative">
                  <Input id="access-token" type={showToken ? "text" : "password"} placeholder="Enter your permanent access token" value={accessToken} onChange={(e) => setAccessToken(e.target.value)} />
                  <Button type="button" variant="ghost" size="icon-sm" className="absolute right-1 top-1/2 -translate-y-1/2" onClick={() => setShowToken(!showToken)}>
                    {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <Button type="submit" className="w-full gap-2" disabled={createMutation.isPending}>
                {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {createMutation.isPending ? "Adding..." : "Add Account"}
              </Button>
            </form>
          </SheetContent>
        </Sheet>
      </div>

      {accounts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Settings className="h-12 w-12 mb-4 opacity-50" />
            <p>No WhatsApp accounts configured</p>
            <p className="text-xs mt-1">Add your first WhatsApp Business account to get started</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {accounts.map((acc) => (
            <Card key={acc.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-sm font-medium">{acc.phone_number_id}</CardTitle>
                    <CardDescription className="text-xs">BA ID: {acc.business_account_id}</CardDescription>
                  </div>
                  <Badge variant={acc.status === "active" ? "secondary" : "outline"}>{acc.status}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Active</span>
                  <Switch
                    checked={acc.status === "active"}
                    onCheckedChange={() => toggleMutation.mutate(acc)}
                    disabled={toggleMutation.isPending && toggleMutation.variables?.id === acc.id}
                  />
                </div>
                <p className="text-xs text-muted-foreground">Added {formatDate(acc.created_at)}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
