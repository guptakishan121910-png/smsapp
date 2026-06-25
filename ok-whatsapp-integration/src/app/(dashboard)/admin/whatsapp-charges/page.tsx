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
import {
  Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet"
import { Loader2, DollarSign, Plus, Trash2 } from "lucide-react"


interface WaCharge {
  id: string
  category: string
  amount: number
  description: string | null
  is_active: boolean
  created_at: string
}

export default function WhatsAppChargesPage() {
  const supabase = createClient()
  const { user } = useAuthStore()
  const queryClient = useQueryClient()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [formCategory, setFormCategory] = useState("")
  const [formAmount, setFormAmount] = useState("")
  const [formDescription, setFormDescription] = useState("")

  const { data: charges = [], isLoading } = useQuery({
    queryKey: ["wa_charges"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wa_charges")
        .select("*")
        .order("category")
      if (error) {
        if (error.message?.includes("does not exist")) return []
        throw error
      }
      return (data || []) as WaCharge[]
    },
  })

  const createMutation = useMutation({
    mutationFn: async (formData: { category: string; amount: number; description: string | null }) => {
      const { data, error } = await supabase
        .from("wa_charges")
        .insert({
          category: formData.category,
          amount: formData.amount,
          description: formData.description,
          is_active: true,
        })
        .select()
        .single()
      if (error) {
        if (error.message?.includes("does not exist")) {
          throw new Error("The wa_charges table doesn't exist yet. Run the seed migration first.")
        }
        throw error
      }
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wa_charges"] })
      toast.success("Charge created")
      setSheetOpen(false)
      resetForm()
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to create charge")
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("wa_charges").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wa_charges"] })
      toast.success("Charge deleted")
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to delete charge")
    },
  })

  const resetForm = () => {
    setFormCategory("")
    setFormAmount("")
    setFormDescription("")
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formCategory.trim() || !formAmount.trim()) {
      toast.error("Category and amount are required")
      return
    }
    createMutation.mutate({
      category: formCategory.trim(),
      amount: parseFloat(formAmount),
      description: formDescription.trim() || null,
    })
  }

  const handleDelete = (charge: WaCharge) => {
    deleteMutation.mutate(charge.id)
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
          <h1 className="text-2xl font-bold tracking-tight">WhatsApp Charges</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage per-category WhatsApp message pricing</p>
        </div>
        {user?.role === "admin" && (
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger render={<Button className="gap-2" onClick={() => resetForm()} />}>
              <Plus className="h-4 w-4" /> Add Charge
            </SheetTrigger>
            <SheetContent side="right" className="w-full sm:max-w-lg">
              <SheetHeader>
                <SheetTitle>Add WhatsApp Charge</SheetTitle>
                <SheetDescription>Set pricing for a WhatsApp message category</SheetDescription>
              </SheetHeader>
              <form onSubmit={handleSubmit} className="space-y-4 p-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Input
                    id="category"
                    placeholder="e.g. marketing, utility"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount (per message)</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.001"
                    placeholder="e.g. 0.08"
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="desc">Description (optional)</Label>
                  <Input
                    id="desc"
                    placeholder="Description of this charge"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full gap-2" disabled={createMutation.isPending}>
                  {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {createMutation.isPending ? "Adding..." : "Add Charge"}
                </Button>
              </form>
            </SheetContent>
          </Sheet>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Charge Configuration</CardTitle>
          <CardDescription>{charges.length} charge{charges.length !== 1 ? "s" : ""} configured</CardDescription>
        </CardHeader>
        <CardContent>
          {charges.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <DollarSign className="h-12 w-12 mb-4 opacity-50" />
              <p>No WhatsApp charges configured</p>
              <p className="text-xs mt-1">Add pricing for each WhatsApp message category</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Category</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Amount</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground hidden sm:table-cell">Description</th>
                    <th className="text-center py-3 px-2 font-medium text-muted-foreground">Status</th>
                    {user?.role === "admin" && (
                      <th className="text-center py-3 px-2 font-medium text-muted-foreground">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {charges.map((charge) => (
                    <tr key={charge.id} className="border-b border-border/30 hover:bg-accent/30 transition-colors">
                      <td className="py-3 px-2 font-medium capitalize">{charge.category}</td>
                      <td className="py-3 px-2 text-right font-mono">₹{charge.amount.toFixed(3)}</td>
                      <td className="py-3 px-2 text-muted-foreground text-xs hidden sm:table-cell">
                        {charge.description || "-"}
                      </td>
                      <td className="py-3 px-2 text-center">
                        <Badge variant={charge.is_active ? "secondary" : "outline"}>
                          {charge.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      {user?.role === "admin" && (
                        <td className="py-3 px-2 text-center">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-red-400 hover:text-red-300"
                            onClick={() => handleDelete(charge)}
                            disabled={deleteMutation.isPending}
                          >
                            {deleteMutation.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
