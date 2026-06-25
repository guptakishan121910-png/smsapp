export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; email: string; full_name: string; phone: string | null; company: string | null; role: string; account_type: string; credits: number; parent_id: string | null; is_active: boolean; created_at: string; updated_at: string }
        Insert: { id: string; email: string; full_name?: string; phone?: string | null; company?: string | null; role?: string; account_type?: string; credits?: number; parent_id?: string | null; is_active?: boolean; created_at?: string; updated_at?: string }
        Update: { id?: string; email?: string; full_name?: string; phone?: string | null; company?: string | null; role?: string; account_type?: string; credits?: number; parent_id?: string | null; is_active?: boolean; created_at?: string; updated_at?: string }
      }
      campaigns: {
        Row: { id: string; user_id: string; name: string; type: string; sender_id: string | null; template_id: string | null; total_messages: number; delivered: number; failed: number; pending: number; status: string; priority: number | null; scheduled_at: string | null; completed_at: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; name: string; type: string; sender_id?: string | null; template_id?: string | null; total_messages?: number; delivered?: number; failed?: number; pending?: number; status?: string; priority?: number | null; scheduled_at?: string | null; completed_at?: string | null; created_at?: string; updated_at?: string }
        Update: { id?: string; user_id?: string; name?: string; type?: string; sender_id?: string | null; template_id?: string | null; total_messages?: number; delivered?: number; failed?: number; pending?: number; status?: string; priority?: number | null; scheduled_at?: string | null; completed_at?: string | null; created_at?: string; updated_at?: string }
      }
      campaign_messages: {
        Row: { id: string; campaign_id: string; number: string; message: string; status: string; error_code: string | null; delivered_at: string | null; created_at: string }
        Insert: { id?: string; campaign_id: string; number: string; message: string; status?: string; error_code?: string | null; delivered_at?: string | null; created_at?: string }
        Update: { id?: string; campaign_id?: string; number?: string; message?: string; status?: string; error_code?: string | null; delivered_at?: string | null; created_at?: string }
      }
      sender_ids: {
        Row: { id: string; user_id: string; sender_id: string; status: string; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; sender_id: string; status?: string; created_at?: string; updated_at?: string }
        Update: { id?: string; user_id?: string; sender_id?: string; status?: string; created_at?: string; updated_at?: string }
      }
      contact_groups: {
        Row: { id: string; user_id: string; name: string; description: string | null; contact_count: number; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; name: string; description?: string | null; contact_count?: number; created_at?: string; updated_at?: string }
        Update: { id?: string; user_id?: string; name?: string; description?: string | null; contact_count?: number; created_at?: string; updated_at?: string }
      }
      contacts: {
        Row: { id: string; group_id: string; number: string; name: string | null; created_at: string }
        Insert: { id?: string; group_id: string; number: string; name?: string | null; created_at?: string }
        Update: { id?: string; group_id?: string; number?: string; name?: string | null; created_at?: string }
      }
      blacklist: {
        Row: { id: string; user_id: string; number: string; reason: string | null; created_at: string }
        Insert: { id?: string; user_id: string; number: string; reason?: string | null; created_at?: string }
        Update: { id?: string; user_id?: string; number?: string; reason?: string | null; created_at?: string }
      }
      two_way_sms: {
        Row: { id: string; user_id: string; name: string; sender_id: string | null; message: string; status: string; total_responses: number; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; name: string; sender_id?: string | null; message: string; status?: string; total_responses?: number; created_at?: string; updated_at?: string }
        Update: { id?: string; user_id?: string; name?: string; sender_id?: string | null; message?: string; status?: string; total_responses?: number; created_at?: string; updated_at?: string }
      }
      two_way_responses: {
        Row: { id: string; two_way_id: string; number: string; response: string; created_at: string }
        Insert: { id?: string; two_way_id: string; number: string; response: string; created_at?: string }
        Update: { id?: string; two_way_id?: string; number?: string; response?: string; created_at?: string }
      }
      short_links: {
        Row: { id: string; user_id: string; original_url: string; short_code: string; clicks: number; created_at: string }
        Insert: { id?: string; user_id: string; original_url: string; short_code: string; clicks?: number; created_at?: string }
        Update: { id?: string; user_id?: string; original_url?: string; short_code?: string; clicks?: number; created_at?: string }
      }
      wa_accounts: {
        Row: { id: string; user_id: string; phone_number_id: string; business_account_id: string; access_token: string; status: string; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; phone_number_id: string; business_account_id: string; access_token: string; status?: string; created_at?: string; updated_at?: string }
        Update: { id?: string; user_id?: string; phone_number_id?: string; business_account_id?: string; access_token?: string; status?: string; created_at?: string; updated_at?: string }
      }
      wa_templates: {
        Row: { id: string; user_id: string; name: string; category: string; language: string; body: string; header: string | null; footer: string | null; buttons: string | null; status: string; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; name: string; category: string; language: string; body: string; header?: string | null; footer?: string | null; buttons?: string | null; status?: string; created_at?: string; updated_at?: string }
        Update: { id?: string; user_id?: string; name?: string; category?: string; language?: string; body?: string; header?: string | null; footer?: string | null; buttons?: string | null; status?: string; created_at?: string; updated_at?: string }
      }
      wa_campaigns: {
        Row: { id: string; user_id: string; name: string; template_id: string | null; total_messages: number; delivered: number; read_count: number; status: string; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; name: string; template_id?: string | null; total_messages?: number; delivered?: number; read_count?: number; status?: string; created_at?: string; updated_at?: string }
        Update: { id?: string; user_id?: string; name?: string; template_id?: string | null; total_messages?: number; delivered?: number; read_count?: number; status?: string; created_at?: string; updated_at?: string }
      }
      wa_media: {
        Row: { id: string; user_id: string; name: string; type: string; storage_path: string; wa_media_id: string | null; created_at: string }
        Insert: { id?: string; user_id: string; name: string; type: string; storage_path: string; wa_media_id?: string | null; created_at?: string }
        Update: { id?: string; user_id?: string; name?: string; type?: string; storage_path?: string; wa_media_id?: string | null; created_at?: string }
      }
      wa_qr_codes: {
        Row: { id: string; user_id: string; label: string; qr_data: string | null; status: string; created_at: string }
        Insert: { id?: string; user_id: string; label: string; qr_data?: string | null; status?: string; created_at?: string }
        Update: { id?: string; user_id?: string; label?: string; qr_data?: string | null; status?: string; created_at?: string }
      }
      voice_files: {
        Row: { id: string; user_id: string; name: string; duration: number | null; status: string; storage_path: string | null; created_at: string }
        Insert: { id?: string; user_id: string; name: string; duration?: number | null; status?: string; storage_path?: string | null; created_at?: string }
        Update: { id?: string; user_id?: string; name?: string; duration?: number | null; status?: string; storage_path?: string | null; created_at?: string }
      }
      voice_campaigns: {
        Row: { id: string; user_id: string; name: string; voice_file_id: string; total_calls: number; delivered: number | null; status: string; recipients: Json; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; name: string; voice_file_id: string; total_calls?: number; delivered?: number | null; status?: string; recipients?: Json; created_at?: string; updated_at?: string }
        Update: { id?: string; user_id?: string; name?: string; voice_file_id?: string; total_calls?: number; delivered?: number | null; status?: string; recipients?: Json; created_at?: string; updated_at?: string }
      }
      dlt_templates: {
        Row: { id: string; user_id: string; template_id: string; content: string; category: string; group_id: string | null; status: string; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; template_id: string; content: string; category: string; group_id?: string | null; status?: string; created_at?: string; updated_at?: string }
        Update: { id?: string; user_id?: string; template_id?: string; content?: string; category?: string; group_id?: string | null; status?: string; created_at?: string; updated_at?: string }
      }
      dlt_template_groups: {
        Row: { id: string; user_id: string; name: string; description: string | null; created_at: string }
        Insert: { id?: string; user_id: string; name: string; description?: string | null; created_at?: string }
        Update: { id?: string; user_id?: string; name?: string; description?: string | null; created_at?: string }
      }
      notifications: {
        Row: { id: string; user_id: string; title: string; message: string; is_read: boolean; created_at: string }
        Insert: { id?: string; user_id: string; title: string; message: string; is_read?: boolean; created_at?: string }
        Update: { id?: string; user_id?: string; title?: string; message?: string; is_read?: boolean; created_at?: string }
      }
      api_keys: {
        Row: { id: string; user_id: string; label: string; key: string; created_at: string }
        Insert: { id?: string; user_id: string; label: string; key: string; created_at?: string }
        Update: { id?: string; user_id?: string; label?: string; key?: string; created_at?: string }
      }
      ip_whitelist: {
        Row: { id: string; user_id: string; ip_address: string; label: string | null; created_at: string }
        Insert: { id?: string; user_id: string; ip_address: string; label?: string | null; created_at?: string }
        Update: { id?: string; user_id?: string; ip_address?: string; label?: string | null; created_at?: string }
      }
      transactions: {
        Row: { id: string; user_id: string; type: string; amount: number; description: string | null; reference: string | null; created_at: string }
        Insert: { id?: string; user_id: string; type: string; amount: number; description?: string | null; reference?: string | null; created_at?: string }
        Update: { id?: string; user_id?: string; type?: string; amount?: number; description?: string | null; reference?: string | null; created_at?: string }
      }
      credit_requests: {
        Row: { id: string; user_id: string; amount: number; status: string; notes: string | null; admin_notes: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; amount: number; status?: string; notes?: string | null; admin_notes?: string | null; created_at?: string; updated_at?: string }
        Update: { id?: string; user_id?: string; amount?: number; status?: string; notes?: string | null; admin_notes?: string | null; created_at?: string; updated_at?: string }
      }
      roles: {
        Row: { id: string; name: string; description: string | null; created_at: string }
        Insert: { id?: string; name: string; description?: string | null; created_at?: string }
        Update: { id?: string; name?: string; description?: string | null; created_at?: string }
      }
      permissions: {
        Row: { id: string; action: string; subject: string; description: string | null; created_at: string }
        Insert: { id?: string; action: string; subject: string; description?: string | null; created_at?: string }
        Update: { id?: string; action?: string; subject?: string; description?: string | null; created_at?: string }
      }
      role_permissions: {
        Row: { id: string; role_id: string; permission_id: string; created_at: string }
        Insert: { id?: string; role_id: string; permission_id: string; created_at?: string }
        Update: { id?: string; role_id?: string; permission_id?: string; created_at?: string }
      }
      login_logs: {
        Row: { id: string; user_id: string; ip_address: string | null; user_agent: string | null; created_at: string }
        Insert: { id?: string; user_id: string; ip_address?: string | null; user_agent?: string | null; created_at?: string }
        Update: { id?: string; user_id?: string; ip_address?: string | null; user_agent?: string | null; created_at?: string }
      }
      primary_routes: {
        Row: { id: string; name: string; provider: string; host: string; port: number; username: string | null; password: string | null; priority: number; is_active: boolean; created_at: string; updated_at: string }
        Insert: { id?: string; name: string; provider: string; host: string; port: number; username?: string | null; password?: string | null; priority: number; is_active?: boolean; created_at?: string; updated_at?: string }
        Update: { id?: string; name?: string; provider?: string; host?: string; port?: number; username?: string | null; password?: string | null; priority?: number; is_active?: boolean; created_at?: string; updated_at?: string }
      }
      secondary_routes: {
        Row: { id: string; name: string; provider: string; host: string; port: number; username: string | null; password: string | null; priority: number; is_active: boolean; created_at: string; updated_at: string }
        Insert: { id?: string; name: string; provider: string; host: string; port: number; username?: string | null; password?: string | null; priority: number; is_active?: boolean; created_at?: string; updated_at?: string }
        Update: { id?: string; name?: string; provider?: string; host?: string; port?: number; username?: string | null; password?: string | null; priority?: number; is_active?: boolean; created_at?: string; updated_at?: string }
      }
      dlr_codes: {
        Row: { id: string; code: string; description: string; status: string; created_at: string }
        Insert: { id?: string; code: string; description: string; status?: string; created_at?: string }
        Update: { id?: string; code?: string; description?: string; status?: string; created_at?: string }
      }
      app_settings: {
        Row: { id: string; key: string; value: Json; created_at: string; updated_at: string }
        Insert: { id?: string; key: string; value: Json; created_at?: string; updated_at?: string }
        Update: { id?: string; key?: string; value?: Json; created_at?: string; updated_at?: string }
      }
      countries: {
        Row: { id: string; name: string; code: string; dial_code: string; is_active: boolean }
        Insert: { id?: string; name: string; code: string; dial_code: string; is_active?: boolean }
        Update: { id?: string; name?: string; code?: string; dial_code?: string; is_active?: boolean }
      }
      wa_charges: {
        Row: { id: string; category: string; amount: number; description: string | null; is_active: boolean; created_at: string; updated_at: string }
        Insert: { id?: string; category: string; amount: number; description?: string | null; is_active?: boolean; created_at?: string; updated_at?: string }
        Update: { id?: string; category?: string; amount?: number; description?: string | null; is_active?: boolean; created_at?: string; updated_at?: string }
      }
      wa_campaign_messages: {
        Row: { id: string; campaign_id: string; number: string; message: string | null; status: string; error_code: string | null; delivered_at: string | null; created_at: string }
        Insert: { id?: string; campaign_id: string; number: string; message?: string | null; status?: string; error_code?: string | null; delivered_at?: string | null; created_at?: string }
        Update: { id?: string; campaign_id?: string; number?: string; message?: string | null; status?: string; error_code?: string | null; delivered_at?: string | null; created_at?: string }
      }
      audit_logs: {
        Row: { id: string; user_id: string; action: string; resource: string; resource_id: string | null; details: Json | null; ip_address: string | null; created_at: string }
        Insert: { id?: string; user_id: string; action: string; resource: string; resource_id?: string | null; details?: Json | null; ip_address?: string | null; created_at?: string }
        Update: { id?: string; user_id?: string; action?: string; resource?: string; resource_id?: string | null; details?: Json | null; ip_address?: string | null; created_at?: string }
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
  }
}
