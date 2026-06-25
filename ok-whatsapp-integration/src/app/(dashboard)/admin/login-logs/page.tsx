"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Loader2, LogIn, Search, ChevronLeft, ChevronRight } from "lucide-react"
import { formatDateTime } from "@/lib/utils"

interface LoginLog {
  id: string
  user_id: string
  ip_address: string | null
  user_agent: string | null
  created_at: string
  profile: { email: string; full_name: string } | null
}

const PAGE_SIZE = 20

export default function LoginLogsPage() {
  const supabase = createClient()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(0)
  const [userFilter] = useState("all")

  const { data, isLoading } = useQuery({
    queryKey: ["login_logs", search, userFilter, page],
    queryFn: async () => {
      let query = supabase
        .from("login_logs")
        .select("*, profile:user_id(email, full_name)", { count: "exact" })

      if (search) {
        const escaped = search.replace(/[%_]/g, '\\$&')
        query = query.or(`ip_address.ilike.%${escaped}%,user_agent.ilike.%${escaped}%`)
      }
      if (userFilter && userFilter !== "all") {
        query = query.eq("user_id", userFilter)
      }

      const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)

      if (error) throw error
      return { data: (data || []) as LoginLog[], count: count ?? 0 }
    },
  })

  const logs = data?.data ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Login Logs</h1>
        <p className="text-muted-foreground text-sm mt-1">Monitor user authentication activity</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search IP or user agent..."
                className="pl-9"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(0) }}
              />
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>{totalCount} total logins</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              Loading logs...
            </div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <LogIn className="h-12 w-12 mb-4 opacity-50" />
              <p>No login logs found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">User</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">IP Address</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground hidden md:table-cell">User Agent</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b border-border/30 hover:bg-accent/30 transition-colors">
                      <td className="py-3 px-2">
                        <div className="font-medium text-xs">{log.profile?.email || log.user_id?.slice(0, 8)}</div>
                        {log.profile?.full_name && (
                          <div className="text-xs text-muted-foreground">{log.profile.full_name}</div>
                        )}
                      </td>
                      <td className="py-3 px-2 font-mono text-xs">{log.ip_address || "-"}</td>
                      <td className="py-3 px-2 text-xs text-muted-foreground hidden md:table-cell max-w-[300px] truncate">
                        {log.user_agent || "-"}
                      </td>
                      <td className="py-3 px-2 text-right text-xs text-muted-foreground whitespace-nowrap">
                        {formatDateTime(log.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-border/30 mt-4">
              <span className="text-xs text-muted-foreground">
                Page {page + 1} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
