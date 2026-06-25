import { create } from "zustand"
import type { Profile, Permission } from "@/types"

interface AuthState {
  user: Profile | null
  permissions: Permission[]
  isLoading: boolean
  setUser: (user: Profile | null) => void
  setPermissions: (permissions: Permission[]) => void
  setLoading: (isLoading: boolean) => void
  reset: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  permissions: [],
  isLoading: true,
  setUser: (user) => set({ user }),
  setPermissions: (permissions) => set({ permissions }),
  setLoading: (isLoading) => set({ isLoading }),
  reset: () => set({ user: null, permissions: [], isLoading: false }),
}))
