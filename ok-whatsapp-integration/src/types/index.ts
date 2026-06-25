export type UserRole = "admin" | "reseller" | "client" | "employee"
export type AccountType = "prepaid" | "postpaid"
export type CampaignType = "transactional" | "promotional" | "two_way" | "voice" | "whatsapp"
export type MessagePriority = "normal" | "medium" | "fast" | "instant"
export type CampaignStatus = "pending" | "running" | "completed" | "stopped" | "failed"
export type MessageStatus = "submitted" | "sent" | "delivered" | "failed" | "pending"

export interface Profile {
  id: string
  email: string
  full_name: string
  phone?: string
  company?: string
  role: UserRole
  account_type: AccountType
  credits: number
  parent_id?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Permission {
  action: string
  subject: string
}

export interface SenderID {
  id: string
  sender_id: string
  status: "pending" | "approved" | "rejected"
  created_at: string
}

export interface DLTTemplate {
  id: string
  template_id: string
  content: string
  category: string
  status: "pending" | "approved" | "rejected"
  group_id?: string
  created_at: string
}

export interface Campaign {
  id: string
  name: string
  type: CampaignType
  status: CampaignStatus
  total_messages: number
  delivered: number
  failed: number
  pending: number
  sender_id?: string
  template_id?: string
  created_at: string
  scheduled_at?: string
  completed_at?: string
}

export interface Contact {
  id: string
  group_id: string
  number: string
  name?: string
  created_at: string
}

export interface ContactGroup {
  id: string
  name: string
  description?: string
  contact_count: number
  created_at: string
}

export interface WAAccount {
  id: string
  phone_number_id: string
  business_account_id: string
  access_token: string
  status: "active" | "inactive"
  created_at: string
}

export interface WATemplate {
  id: string
  name: string
  category: string
  language: string
  body: string
  header?: string
  footer?: string
  buttons?: string
  status: "pending" | "approved" | "rejected"
  created_at: string
}

export interface VoiceFile {
  id: string
  name: string
  url: string
  duration: number
  status: "processing" | "ready" | "failed"
  created_at: string
}

export interface CreditRequest {
  id: string
  user_id: string
  amount: number
  status: "pending" | "approved" | "rejected"
  notes?: string
  created_at: string
}

export interface Notification {
  id: string
  title: string
  message: string
  is_read: boolean
  created_at: string
}

export interface WaCharge {
  id: string
  category: string
  amount: number
  description: string | null
  is_active: boolean
  created_at: string
}

export interface WACampaign {
  id: string
  user_id: string
  name: string
  template_id: string | null
  total_messages: number
  delivered: number | null
  read_count: number | null
  status: string
  created_at: string
  updated_at: string
}

export interface WACampaignMessage {
  id: string
  campaign_id: string
  number: string
  message: string | null
  status: string
  error_code: string | null
  delivered_at: string | null
  created_at: string
}

export interface DashboardStats {
  total_campaigns: number
  total_messages: number
  delivered_messages: number
  failed_messages: number
  pending_messages: number
  credit_balance: number
  active_users?: number
  whatsapp_campaigns?: number
  voice_campaigns?: number
}
