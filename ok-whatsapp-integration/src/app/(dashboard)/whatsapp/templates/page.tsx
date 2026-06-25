"use client"

import { useState, type FormEvent } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet"
import { FileText, Loader2, Plus, Pencil, Trash2 } from "lucide-react"
import { formatDate } from "@/lib/utils"
import type { WATemplate } from "@/types"

const categories = ["Marketing", "Utility", "Authentication"]
const languages = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "gu", label: "Gujarati" },
  { value: "bn", label: "Bengali" },
  { value: "ta", label: "Tamil" },
  { value: "te", label: "Telugu" },
  { value: "mr", label: "Marathi" },
  { value: "kn", label: "Kannada" },
  { value: "ml", label: "Malayalam" },
  { value: "pa", label: "Punjabi" },
]

const statusVariant: Record<string, "outline" | "secondary" | "destructive"> = {
  pending: "outline",
  approved: "secondary",
  rejected: "destructive",
}

export default function WhatsappTemplatesPage() {
  const supabase = createClient()
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<WATemplate | null>(null)

  const [formName, setFormName] = useState("")
  const [formCategory, setFormCategory] = useState("Marketing")
  const [formLanguage, setFormLanguage] = useState("en")
  const [formBody, setFormBody] = useState("")
  const [formHeader, setFormHeader] = useState("")
  const [formFooter, setFormFooter] = useState("")
  const [formButtons, setFormButtons] = useState("")

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ["wa_templates", user?.id],
    queryFn: async () => {
      if (!user) return []
      const { data, error } = await supabase.from("wa_templates").select("*").eq("user_id", user.id).order("created_at", { ascending: false })
      if (error) throw error
      return data || []
    },
    enabled: !!user,
  })

  const resetForm = () => {
    setFormName("")
    setFormCategory("Marketing")
    setFormLanguage("en")
    setFormBody("")
    setFormHeader("")
    setFormFooter("")
    setFormButtons("")
    setEditingTemplate(null)
  }

  const openCreateSheet = () => {
    resetForm()
    setSheetOpen(true)
  }

  const openEditSheet = (tmpl: WATemplate) => {
    setEditingTemplate(tmpl)
    setFormName(tmpl.name)
    setFormCategory(tmpl.category)
    setFormLanguage(tmpl.language)
    setFormBody(tmpl.body)
    setFormHeader(tmpl.header || "")
    setFormFooter(tmpl.footer || "")
    setFormButtons(tmpl.buttons || "")
    setSheetOpen(true)
  }

  const createMutation = useMutation({
    mutationFn: async (payload: Omit<WATemplate, 'id' | 'created_at'> & { user_id: string }) => {
      if (editingTemplate) {
        const { error } = await supabase.from("wa_templates").update(payload).eq("id", editingTemplate.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from("wa_templates").insert(payload)
        if (error) throw error
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wa_templates"] })
      setSheetOpen(false)
      resetForm()
      toast.success(editingTemplate ? "Template updated" : "Template created")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to save template")
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("wa_templates").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wa_templates"] })
      toast.success("Template deleted")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to delete template")
    },
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (!formName.trim() || !formBody.trim()) {
      toast.error("Name and body are required")
      return
    }
    const payload = {
      user_id: user.id,
      name: formName.trim(),
      category: formCategory,
      language: formLanguage,
      body: formBody.trim(),
      status: "pending" as const,
      ...(formHeader.trim() ? { header: formHeader.trim() } : {}),
      ...(formFooter.trim() ? { footer: formFooter.trim() } : {}),
      ...(formButtons.trim() ? { buttons: formButtons.trim() } : {}),
    }
    createMutation.mutate(payload)
  }

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id)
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
          <h1 className="text-2xl font-bold tracking-tight">WhatsApp Templates</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage your WhatsApp message templates</p>
        </div>
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger render={<Button className="gap-2" />}>
            <Plus className="h-4 w-4" /> Add Template
          </SheetTrigger>
          <SheetContent side="right" className="w-full sm:max-w-lg">
            <SheetHeader>
              <SheetTitle>{editingTemplate ? "Edit Template" : "New Template"}</SheetTitle>
              <SheetDescription>
                {editingTemplate ? "Update your WhatsApp message template" : "Create a new WhatsApp message template"}
              </SheetDescription>
            </SheetHeader>
            <form onSubmit={handleSubmit} className="space-y-4 p-4 flex-1 overflow-y-auto">
              <div className="space-y-2">
                <Label htmlFor="form-name">Template Name</Label>
                <Input id="form-name" placeholder="e.g. order_confirmation" value={formName} onChange={(e) => setFormName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="form-category">Category</Label>
                <Select value={formCategory} onValueChange={(v) => v && setFormCategory(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="form-language">Language</Label>
                <Select value={formLanguage} onValueChange={(v) => v && setFormLanguage(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {languages.map((l) => (
                      <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="form-body">Body <span className="text-destructive">*</span></Label>
                <Textarea id="form-body" placeholder="Template body content" className="min-h-[100px]" value={formBody} onChange={(e) => setFormBody(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="form-header">Header (optional)</Label>
                <Input id="form-header" placeholder="Header text" value={formHeader} onChange={(e) => setFormHeader(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="form-footer">Footer (optional)</Label>
                <Input id="form-footer" placeholder="Footer text" value={formFooter} onChange={(e) => setFormFooter(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="form-buttons">Buttons (optional)</Label>
                <Textarea id="form-buttons" placeholder='One per line, e.g.&#10;Visit Website&#10;Call Support' className="min-h-[60px]" value={formButtons} onChange={(e) => setFormButtons(e.target.value)} />
              </div>
              <Button type="submit" className="w-full gap-2" disabled={createMutation.isPending}>
                {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {createMutation.isPending ? "Saving..." : editingTemplate ? "Update Template" : "Create Template"}
              </Button>
            </form>
          </SheetContent>
        </Sheet>
      </div>

      {templates.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <FileText className="h-12 w-12 mb-4 opacity-50" />
            <p>No WhatsApp templates found</p>
            <p className="text-xs mt-1">Create your first template to get started</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {templates.map((tmpl) => (
            <Card key={tmpl.id} className="relative">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-sm font-medium">{tmpl.name}</CardTitle>
                    <CardDescription className="text-xs">{tmpl.language.toUpperCase()}</CardDescription>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon-sm" onClick={() => openEditSheet(tmpl)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => handleDelete(tmpl.id)} disabled={deleteMutation.isPending && deleteMutation.variables === tmpl.id}>
                      {deleteMutation.isPending && deleteMutation.variables === tmpl.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2 flex-wrap">
                  <Badge variant={statusVariant[tmpl.status] || "outline"}>{tmpl.status}</Badge>
                  <Badge variant="default">{tmpl.category}</Badge>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-3">{tmpl.body}</p>
                {tmpl.header && <p className="text-xs text-muted-foreground"><span className="font-medium">Header:</span> {tmpl.header}</p>}
                {tmpl.footer && <p className="text-xs text-muted-foreground"><span className="font-medium">Footer:</span> {tmpl.footer}</p>}
                <p className="text-xs text-muted-foreground">Created {formatDate(tmpl.created_at)}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
