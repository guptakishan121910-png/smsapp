"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"
import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDateTime, downloadCsv } from "@/lib/utils"
import { toast } from "sonner"
import { Loader2, Download, Calendar, TrendingDown, IndianRupee } from "lucide-react"

interface Transaction {
  id: string
  user_id: string
  type: string
  amount: number
  description: string | null
  reference: string | null
  created_at: string
}

export default function ConsumptionPage() {
  const { user } = useAuthStore()
  const supabase = createClient()

  const [fromDate, setFromDate] = useState("")
  const [toDate, setToDate] = useState("")

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ["transactions_debit", user?.id, fromDate, toDate],
    queryFn: async () => {
      if (!user) return []
      let query = supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .eq("type", "debit")
        .order("created_at", { ascending: false })

      if (fromDate) query = query.gte("created_at", fromDate)
      if (toDate) query = query.lte("created_at", toDate + "T23:59:59")

      const { data, error } = await query

      if (error) {
        toast.error("Failed to load consumption report")
        return []
      }

      return (data as Transaction[]) ?? []
    },
    enabled: !!user,
  })

  const totalConsumption = transactions.reduce((s, t) => s + Math.abs(t.amount), 0)

  const handleExport = () => {
    downloadCsv(
      `consumption-report-${new Date().toISOString().split("T")[0]}.csv`,
      ["Date", "Description", "Amount", "Reference"],
      transactions.map((t) => [
        formatDateTime(t.created_at),
        t.description ?? "",
        Math.abs(t.amount).toFixed(2),
        t.reference ?? "",
      ]),
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Consumption Report</h1>
        <p className="text-muted-foreground text-sm mt-1">Track credit and message consumption</p>
      </div>

      <Card size="sm">
        <CardHeader>
          <CardTitle className="text-sm text-muted-foreground font-normal">Total Consumption</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <IndianRupee className="size-4 text-destructive" />
            <span className="text-3xl font-bold text-destructive">{totalConsumption.toFixed(2)}</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {transactions.length} transaction{transactions.length !== 1 ? "s" : ""} this period
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>Debit transactions recorded in your account</CardDescription>
          <div className="flex items-center gap-2 col-start-2 row-span-2 row-start-1 self-start justify-self-end">
            <div className="flex items-center gap-2">
              <Calendar className="size-4 text-muted-foreground" />
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-8 w-36"
              />
              <span className="text-muted-foreground text-xs">to</span>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-8 w-36"
              />
            </div>
            <Button variant="outline" size="sm" className="h-8 gap-1" onClick={handleExport}>
              <Download className="size-3" />
              Export
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="size-6 animate-spin mr-2" />
              Loading consumption report...
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <TrendingDown className="size-12 mb-4 opacity-50" />
              <p className="text-sm">No consumption found</p>
              <p className="text-xs mt-1">No debit transactions recorded in this period</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Reference</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(tx.created_at)}
                    </TableCell>
                    <TableCell>{tx.description ?? "-"}</TableCell>
                    <TableCell>
                      <span className="text-destructive font-medium">
                        -{Math.abs(tx.amount).toFixed(2)}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground font-mono">
                      {tx.reference ?? "-"}
                    </TableCell>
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
