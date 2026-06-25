"use client"

import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { formatDate } from "@/lib/utils"
import { Loader2, Trash2, Save, Globe, Key, Sun, Moon, Shield } from "lucide-react"
import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

interface Profile {
  email: string | null
  full_name: string | null
  phone: string | null
  company: string | null
  role: string | null
  account_type: string | null
}

interface ApiKey {
  id: string
  label: string
  key: string
  created_at: string
}

interface IpWhitelistEntry {
  id: string
  ip_address: string
  label: string | null
  created_at: string
}

export default function SettingsPage() {
  const supabase = createClient()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const [fullName, setFullName] = useState("")
  const [phone, setPhone] = useState("")
  const [company, setCompany] = useState("")

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")

  const [newKeyLabel, setNewKeyLabel] = useState("")

  const [ipAddress, setIpAddress] = useState("")
  const [ipLabel, setIpLabel] = useState("")

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user!.id)
        .single()
      if (error) throw error
      return data as Profile
    },
    enabled: !!user,
  })

  const { data: apiKeys, isLoading: apiKeysLoading } = useQuery({
    queryKey: ["api_keys", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("api_keys")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
      if (error) throw error
      return data as ApiKey[]
    },
    enabled: !!user,
  })

  const { data: ipEntries, isLoading: ipLoading } = useQuery({
    queryKey: ["ip_whitelist", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ip_whitelist")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
      if (error) throw error
      return data as IpWhitelistEntry[]
    },
    enabled: !!user,
  })

  const saveProfileMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: fullName, phone, company })
        .eq("id", user!.id)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("Profile updated")
      queryClient.invalidateQueries({ queryKey: ["profile", user?.id] })
    },
    onError: () => {
      toast.error("Failed to update profile")
    },
  })

  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      if (!user?.email) throw new Error("No user email")
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      })
      if (verifyError) throw new Error("Current password is incorrect")
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("Password changed successfully")
      setCurrentPassword("")
      setNewPassword("")
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to change password")
    },
  })

  const generateKeyMutation = useMutation({
    mutationFn: async () => {
      const bytes = new Uint8Array(32)
      crypto.getRandomValues(bytes)
      const result = Array.from(bytes)
        .map((b) => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"[b % 62])
        .join("")
      const { error } = await supabase.from("api_keys").insert({
        user_id: user!.id,
        label: newKeyLabel,
        key: `sk_${result}`,
      })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("API key generated")
      setNewKeyLabel("")
      queryClient.invalidateQueries({ queryKey: ["api_keys", user?.id] })
    },
    onError: () => {
      toast.error("Failed to generate API key")
    },
  })

  const deleteKeyMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("api_keys").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("API key deleted")
      queryClient.invalidateQueries({ queryKey: ["api_keys", user?.id] })
    },
    onError: () => {
      toast.error("Failed to delete API key")
    },
  })

  const addIpMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("ip_whitelist").insert({
        user_id: user!.id,
        ip_address: ipAddress,
        label: ipLabel || null,
      })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("IP address added")
      setIpAddress("")
      setIpLabel("")
      queryClient.invalidateQueries({ queryKey: ["ip_whitelist", user?.id] })
    },
    onError: () => {
      toast.error("Failed to add IP address")
    },
  })

  const deleteIpMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("ip_whitelist").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success("IP address removed")
      queryClient.invalidateQueries({ queryKey: ["ip_whitelist", user?.id] })
    },
    onError: () => {
      toast.error("Failed to remove IP address")
    },
  })

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    saveProfileMutation.mutate()
  }

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentPassword || !newPassword) {
      toast.error("Please fill in both fields")
      return
    }
    changePasswordMutation.mutate()
  }

  const handleGenerateKey = () => {
    if (!user || !newKeyLabel) {
      toast.error("Please enter a label for the key")
      return
    }
    generateKeyMutation.mutate()
  }

  const handleDeleteKey = (id: string) => {
    deleteKeyMutation.mutate(id)
  }

  const handleAddIp = () => {
    if (!user || !ipAddress) {
      toast.error("Please enter an IP address")
      return
    }
    addIpMutation.mutate()
  }

  const handleDeleteIp = (id: string) => {
    deleteIpMutation.mutate(id)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">Manage your account and platform settings</p>
      </div>
      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="password">Password</TabsTrigger>
          <TabsTrigger value="api-keys">API Keys</TabsTrigger>
          <TabsTrigger value="ip-whitelist">IP Whitelist</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>Manage your profile information</CardDescription>
            </CardHeader>
            <CardContent>
              {profileLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : profile ? (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-sm font-medium">Email</p>
                      <p className="text-sm text-muted-foreground">{profile.email || "N/A"}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Role</p>
                      <p className="text-sm text-muted-foreground">{profile.role || "N/A"}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Account Type</p>
                      <p className="text-sm text-muted-foreground">{profile.account_type || "N/A"}</p>
                    </div>
                  </div>
                  <Separator />
                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div className="space-y-2">
                      <Label>Full Name</Label>
                      <Input placeholder="Your full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Phone</Label>
                      <Input placeholder="+91 9876543210" value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Company</Label>
                      <Input placeholder="Your company name" value={company} onChange={(e) => setCompany(e.target.value)} />
                    </div>
                    <Button type="submit" disabled={saveProfileMutation.isPending}>
                      {saveProfileMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      <Save className="mr-2 h-4 w-4" />
                      Save Changes
                    </Button>
                  </form>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No profile found</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="password" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>Update your account password</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="space-y-2">
                  <Label>Current Password</Label>
                  <Input
                    type="password"
                    placeholder="Enter your current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>New Password</Label>
                  <Input
                    type="password"
                    placeholder="Enter your new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={changePasswordMutation.isPending}>
                  {changePasswordMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  <Key className="mr-2 h-4 w-4" />
                  Change Password
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="api-keys" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>API Keys</CardTitle>
              <CardDescription>Manage your API keys for integrations</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={(e) => { e.preventDefault(); handleGenerateKey(); }} className="flex items-end gap-4">
                <div className="flex-1 space-y-2">
                  <Label>Label</Label>
                  <Input
                    placeholder="My API Key"
                    value={newKeyLabel}
                    onChange={(e) => setNewKeyLabel(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={generateKeyMutation.isPending}>
                  {generateKeyMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Generate Key
                </Button>
              </form>
              {apiKeysLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : apiKeys && apiKeys.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <Key className="h-8 w-8 mb-2 opacity-50" />
                  <p className="text-sm">No API keys found</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {apiKeys?.map((ak) => (
                    <div
                      key={ak.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{ak.label}</p>
                        <p className="text-xs text-muted-foreground font-mono">{ak.key.slice(0, 12)}...</p>
                        <p className="text-xs text-muted-foreground">{formatDate(ak.created_at)}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteKey(ak.id)}
                        disabled={deleteKeyMutation.isPending && deleteKeyMutation.variables === ak.id}
                      >
                        {deleteKeyMutation.isPending && deleteKeyMutation.variables === ak.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ip-whitelist" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>IP Whitelist</CardTitle>
              <CardDescription>Restrict access to specific IP addresses</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={(e) => { e.preventDefault(); handleAddIp(); }} className="flex items-end gap-4">
                <div className="flex-1 space-y-2">
                  <Label>IP Address</Label>
                  <Input
                    placeholder="192.168.1.1"
                    value={ipAddress}
                    onChange={(e) => setIpAddress(e.target.value)}
                  />
                </div>
                <div className="flex-1 space-y-2">
                  <Label>Label</Label>
                  <Input
                    placeholder="Office"
                    value={ipLabel}
                    onChange={(e) => setIpLabel(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={addIpMutation.isPending}>
                  {addIpMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  <Globe className="mr-2 h-4 w-4" />
                  Add IP
                </Button>
              </form>
              {ipLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : ipEntries && ipEntries.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <Shield className="h-8 w-8 mb-2 opacity-50" />
                  <p className="text-sm">No IP addresses whitelisted</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {ipEntries?.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{entry.ip_address}</p>
                        {entry.label && (
                          <p className="text-xs text-muted-foreground">{entry.label}</p>
                        )}
                        <p className="text-xs text-muted-foreground">{formatDate(entry.created_at)}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteIp(entry.id)}
                        disabled={deleteIpMutation.isPending && deleteIpMutation.variables === entry.id}
                      >
                        {deleteIpMutation.isPending && deleteIpMutation.variables === entry.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Customize the look and feel of the platform</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4 rounded-lg border p-4">
                <Sun className="h-5 w-5 text-muted-foreground" />
                <Moon className="h-5 w-5 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Theme toggling is handled by your browser or system settings via next-themes.
                  Use the theme toggle in the sidebar or top navigation to switch between light and dark mode.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
