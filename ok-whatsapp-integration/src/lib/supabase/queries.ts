import { useCallback, useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/stores/auth-store"

function useSupabase() {
  return useMemo(() => createClient(), [])
}

interface QueryResult<T> {
  data: T | null
  loading: boolean
  error: string | null
  refetch: () => void
}

export function useSupabaseQuery<T>(
  tableName: string,
  options?: { userId?: string; orderBy?: string; orderAsc?: boolean; filterField?: string; filterValue?: string }
): QueryResult<T> {
  const supabase = useSupabase()
  const user = useAuthStore((s) => s.user)
  const uid = options?.userId ?? user?.id

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [tableName, uid, options?.orderBy, options?.orderAsc, options?.filterField, options?.filterValue],
    queryFn: async () => {
      if (!uid) return [] as T
      let query = supabase.from(tableName).select("*") as any
      if (options?.userId !== "__none__") {
        query = query.eq("user_id", uid)
      }
      if (options?.filterField && options?.filterValue !== undefined) {
        query = query.eq(options.filterField, options.filterValue)
      }
      query = query.order(options?.orderBy || "created_at", { ascending: options?.orderAsc ?? false })
      const { data: result, error: err } = await query
      if (err) throw err
      return (result || []) as T
    },
    enabled: !!uid,
  })

  return {
    data: data ?? null,
    loading: isLoading,
    error: error?.message ?? null,
    refetch,
  }
}

export function useSupabaseMutation<T extends Record<string, unknown>>(tableName: string) {
  const supabase = useSupabase()
  const user = useAuthStore((s) => s.user)

  const insert = useCallback(async (payload: T): Promise<{ data: T[] | null; error: string | null }> => {
    try {
      const { data, error } = await supabase.from(tableName).insert(payload).select()
      if (error) throw error
      return { data, error: null }
    } catch (err: any) {
      return { data: null, error: err.message || "Insert failed" }
    }
  }, [supabase, tableName])

  const update = useCallback(async (payload: Partial<T>, id: string): Promise<{ error: string | null }> => {
    try {
      const { error } = await supabase.from(tableName).update(payload as any).eq("id", id)
      if (error) throw error
      return { error: null }
    } catch (err: any) {
      return { error: err.message || "Update failed" }
    }
  }, [supabase, tableName])

  const remove = useCallback(async (id: string): Promise<{ error: string | null }> => {
    try {
      const { error } = await supabase.from(tableName).delete().eq("id", id)
      if (error) throw error
      return { error: null }
    } catch (err: any) {
      return { error: err.message || "Delete failed" }
    }
  }, [supabase, tableName])

  return { insert, update, remove }
}

export { useSupabase }