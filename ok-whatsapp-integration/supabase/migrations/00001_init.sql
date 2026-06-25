-- NRT-SMS → OK WhatsApp Integration
-- Database Migration: Complete Schema

-- 1. Profiles (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT,
  company TEXT,
  role TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('admin', 'reseller', 'client', 'employee')),
  account_type TEXT NOT NULL DEFAULT 'prepaid' CHECK (account_type IN ('prepaid', 'postpaid')),
  credits BIGINT NOT NULL DEFAULT 0,
  parent_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP INDEX IF EXISTS idx_profiles_role;
CREATE INDEX idx_profiles_role ON public.profiles(role);
DROP INDEX IF EXISTS idx_profiles_parent;
CREATE INDEX idx_profiles_parent ON public.profiles(parent_id);

-- 2. Sender IDs
CREATE TABLE IF NOT EXISTS public.sender_ids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. DLT Templates
CREATE TABLE IF NOT EXISTS public.dlt_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  template_id TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  group_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. DLT Template Groups
CREATE TABLE IF NOT EXISTS public.dlt_template_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.dlt_templates DROP CONSTRAINT IF EXISTS fk_dlt_group;
ALTER TABLE public.dlt_templates ADD CONSTRAINT fk_dlt_group FOREIGN KEY (group_id) REFERENCES public.dlt_template_groups(id) ON DELETE SET NULL;

-- 5. Contact Groups
CREATE TABLE IF NOT EXISTS public.contact_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  contact_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Contacts
CREATE TABLE IF NOT EXISTS public.contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.contact_groups(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP INDEX IF EXISTS idx_contacts_group;
CREATE INDEX idx_contacts_group ON public.contacts(group_id);
DROP INDEX IF EXISTS idx_contacts_number;
CREATE INDEX idx_contacts_number ON public.contacts(number);

-- 7. Blacklist
CREATE TABLE IF NOT EXISTS public.blacklist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP INDEX IF EXISTS idx_blacklist_number;
CREATE INDEX idx_blacklist_number ON public.blacklist(number);

-- 8. Campaigns
CREATE TABLE IF NOT EXISTS public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('transactional', 'promotional', 'two_way', 'voice', 'whatsapp')),
  sender_id TEXT,
  template_id UUID,
  total_messages INT NOT NULL DEFAULT 0,
  delivered INT NOT NULL DEFAULT 0,
  failed INT NOT NULL DEFAULT 0,
  pending INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'stopped', 'failed')),
  priority INT NOT NULL DEFAULT 0,
  scheduled_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP INDEX IF EXISTS idx_campaigns_user;
CREATE INDEX idx_campaigns_user ON public.campaigns(user_id);
DROP INDEX IF EXISTS idx_campaigns_status;
CREATE INDEX idx_campaigns_status ON public.campaigns(status);
DROP INDEX IF EXISTS idx_campaigns_type;
CREATE INDEX idx_campaigns_type ON public.campaigns(type);

-- 9. Campaign Messages
CREATE TABLE IF NOT EXISTS public.campaign_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('submitted', 'sent', 'delivered', 'failed', 'pending')),
  error_code TEXT,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP INDEX IF EXISTS idx_messages_campaign;
CREATE INDEX idx_messages_campaign ON public.campaign_messages(campaign_id);
DROP INDEX IF EXISTS idx_messages_status;
CREATE INDEX idx_messages_status ON public.campaign_messages(status);

-- 10. Two-Way SMS
CREATE TABLE IF NOT EXISTS public.two_way_sms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sender_id TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  total_responses INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Two-Way Responses
CREATE TABLE IF NOT EXISTS public.two_way_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  two_way_id UUID NOT NULL REFERENCES public.two_way_sms(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  response TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Short Links
CREATE TABLE IF NOT EXISTS public.short_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  original_url TEXT NOT NULL,
  short_code TEXT NOT NULL UNIQUE,
  clicks INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. Voice Files
CREATE TABLE IF NOT EXISTS public.voice_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  duration INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'ready', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 14. Voice Campaigns
CREATE TABLE IF NOT EXISTS public.voice_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  voice_file_id UUID REFERENCES public.voice_files(id),
  total_calls INT NOT NULL DEFAULT 0,
  delivered INT DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  recipients JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 15. WhatsApp Accounts
CREATE TABLE IF NOT EXISTS public.wa_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  phone_number_id TEXT NOT NULL,
  business_account_id TEXT NOT NULL,
  access_token TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'inactive' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 16. WhatsApp Templates
CREATE TABLE IF NOT EXISTS public.wa_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'en',
  body TEXT NOT NULL,
  header TEXT,
  footer TEXT,
  buttons JSONB,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 17. WhatsApp Campaigns
CREATE TABLE IF NOT EXISTS public.wa_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  template_id UUID REFERENCES public.wa_templates(id),
  total_messages INT NOT NULL DEFAULT 0,
  delivered INT DEFAULT 0,
  read_count INT DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 18a. WhatsApp Campaign Messages (was missing - referenced by send page)
CREATE TABLE IF NOT EXISTS public.wa_campaign_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.wa_campaigns(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('submitted', 'sent', 'delivered', 'failed', 'pending', 'read')),
  error_code TEXT,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP INDEX IF EXISTS idx_wa_messages_campaign;
CREATE INDEX idx_wa_messages_campaign ON public.wa_campaign_messages(campaign_id);

-- 19. WhatsApp Media
CREATE TABLE IF NOT EXISTS public.wa_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  wa_media_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 19. WhatsApp QR Codes
CREATE TABLE IF NOT EXISTS public.wa_qr_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  qr_data TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 20. Credit Requests
CREATE TABLE IF NOT EXISTS public.credit_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount BIGINT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  notes TEXT,
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 21. Transactions (Credit Ledger)
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount BIGINT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('credit', 'debit')),
  description TEXT,
  reference_type TEXT,
  reference_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP INDEX IF EXISTS idx_transactions_user;
CREATE INDEX idx_transactions_user ON public.transactions(user_id);

-- 22. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP INDEX IF EXISTS idx_notifications_user;
CREATE INDEX idx_notifications_user ON public.notifications(user_id);
DROP INDEX IF EXISTS idx_notifications_unread;
CREATE INDEX idx_notifications_unread ON public.notifications(user_id, is_read);

-- 23. Login Logs
CREATE TABLE IF NOT EXISTS public.login_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 24. IP Whitelist
CREATE TABLE IF NOT EXISTS public.ip_whitelist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ip_address TEXT NOT NULL,
  label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 25. API Keys
CREATE TABLE IF NOT EXISTS public.api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 26. Primary Routes
CREATE TABLE IF NOT EXISTS public.primary_routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  host TEXT,
  port INT,
  username TEXT,
  password TEXT,
  priority INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 27. Secondary Routes
CREATE TABLE IF NOT EXISTS public.secondary_routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  host TEXT,
  port INT,
  username TEXT,
  password TEXT,
  priority INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 28. DLR Codes
CREATE TABLE IF NOT EXISTS public.dlr_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unknown',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 29. App Settings
CREATE TABLE IF NOT EXISTS public.app_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 30. Countries
CREATE TABLE IF NOT EXISTS public.countries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  dial_code TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- 31. Roles
CREATE TABLE IF NOT EXISTS public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 32. Permissions
CREATE TABLE IF NOT EXISTS public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  subject TEXT NOT NULL,
  description TEXT,
  UNIQUE(action, subject)
);

-- 33. Role Permissions
CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

-- 34. Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  resource_id TEXT,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP INDEX IF EXISTS idx_audit_logs_user;
CREATE INDEX idx_audit_logs_user ON public.audit_logs(user_id);
DROP INDEX IF EXISTS idx_audit_logs_action;
CREATE INDEX idx_audit_logs_action ON public.audit_logs(action);
DROP INDEX IF EXISTS idx_audit_logs_created;
CREATE INDEX idx_audit_logs_created ON public.audit_logs(created_at);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins view audit logs" ON public.audit_logs;
CREATE POLICY "Admins view audit logs" ON public.audit_logs FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

-- Insert default data
INSERT INTO public.app_settings (key, value) VALUES
  ('app_name', '"OK WhatsApp Integration"'),
  ('company_name', '"NewRise Telecom"'),
  ('support_email', '"support@ok-go.in"'),
  ('max_contacts_per_group', '50000'),
  ('max_campaign_messages', '100000'),
  ('default_delivery_report_days', '30'),
  ('whatsapp_api_version', '"v22.0"'),
  ('sms_encoding', '"GSM-7"')
ON CONFLICT (key) DO NOTHING;

-- Insert default roles
INSERT INTO public.roles (name, description) VALUES
  ('admin', 'Full system access'),
  ('reseller', 'Reseller with child user management'),
  ('client', 'End client with campaign management'),
  ('employee', 'Limited staff access')
ON CONFLICT (name) DO NOTHING;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sender_ids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dlt_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dlt_template_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blacklist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.two_way_sms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.two_way_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.short_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voice_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voice_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_campaign_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ip_whitelist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.primary_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secondary_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dlr_codes ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Users can only see their own data
DROP POLICY IF EXISTS "Users view own profile" ON public.profiles;
CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id OR auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users manage own campaigns" ON public.campaigns;
CREATE POLICY "Users manage own campaigns" ON public.campaigns FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own sender IDs" ON public.sender_ids;
CREATE POLICY "Users manage own sender IDs" ON public.sender_ids FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own templates" ON public.dlt_templates;
CREATE POLICY "Users manage own templates" ON public.dlt_templates FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own groups" ON public.dlt_template_groups;
CREATE POLICY "Users manage own groups" ON public.dlt_template_groups FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own contact groups" ON public.contact_groups;
CREATE POLICY "Users manage own contact groups" ON public.contact_groups FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own contacts" ON public.contacts;
CREATE POLICY "Users manage own contacts" ON public.contacts FOR ALL USING (auth.uid() IN (SELECT user_id FROM public.contact_groups WHERE id = group_id));
DROP POLICY IF EXISTS "Users manage own blacklist" ON public.blacklist;
CREATE POLICY "Users manage own blacklist" ON public.blacklist FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own two-way" ON public.two_way_sms;
CREATE POLICY "Users manage own two-way" ON public.two_way_sms FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own links" ON public.short_links;
CREATE POLICY "Users manage own links" ON public.short_links FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own voice files" ON public.voice_files;
CREATE POLICY "Users manage own voice files" ON public.voice_files FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own voice campaigns" ON public.voice_campaigns;
CREATE POLICY "Users manage own voice campaigns" ON public.voice_campaigns FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own WA accounts" ON public.wa_accounts;
CREATE POLICY "Users manage own WA accounts" ON public.wa_accounts FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own WA templates" ON public.wa_templates;
CREATE POLICY "Users manage own WA templates" ON public.wa_templates FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own WA campaigns" ON public.wa_campaigns;
CREATE POLICY "Users manage own WA campaigns" ON public.wa_campaigns FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own WA media" ON public.wa_media;
CREATE POLICY "Users manage own WA media" ON public.wa_media FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own WA QR" ON public.wa_qr_codes;
CREATE POLICY "Users manage own WA QR" ON public.wa_qr_codes FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own WA campaign messages" ON public.wa_campaign_messages;
CREATE POLICY "Users manage own WA campaign messages" ON public.wa_campaign_messages FOR ALL
  USING (auth.uid() IN (SELECT user_id FROM public.wa_campaigns WHERE id = campaign_id));
DROP POLICY IF EXISTS "Users manage own credits" ON public.credit_requests;
CREATE POLICY "Users manage own credits" ON public.credit_requests FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users view own transactions" ON public.transactions;
CREATE POLICY "Users view own transactions" ON public.transactions FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users view own notifications" ON public.notifications;
CREATE POLICY "Users view own notifications" ON public.notifications FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own IP whitelist" ON public.ip_whitelist;
CREATE POLICY "Users manage own IP whitelist" ON public.ip_whitelist FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users manage own API keys" ON public.api_keys;
CREATE POLICY "Users manage own API keys" ON public.api_keys FOR ALL USING (auth.uid() = user_id);

-- Admin-override SELECT policies (admins can view all rows across tables)
DROP POLICY IF EXISTS "Admins view all campaigns" ON public.campaigns;
CREATE POLICY "Admins view all campaigns" ON public.campaigns FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all campaign messages" ON public.campaign_messages;
CREATE POLICY "Admins view all campaign messages" ON public.campaign_messages FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all credit requests" ON public.credit_requests;
CREATE POLICY "Admins view all credit requests" ON public.credit_requests FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all transactions" ON public.transactions;
CREATE POLICY "Admins view all transactions" ON public.transactions FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all notifications" ON public.notifications;
CREATE POLICY "Admins view all notifications" ON public.notifications FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all WA campaigns" ON public.wa_campaigns;
CREATE POLICY "Admins view all WA campaigns" ON public.wa_campaigns FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all voice campaigns" ON public.voice_campaigns;
CREATE POLICY "Admins view all voice campaigns" ON public.voice_campaigns FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all profiles" ON public.profiles;
CREATE POLICY "Admins view all profiles" ON public.profiles FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all login logs" ON public.login_logs;
CREATE POLICY "Admins view all login logs" ON public.login_logs FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all contacts" ON public.contacts;
CREATE POLICY "Admins view all contacts" ON public.contacts FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all contact groups" ON public.contact_groups;
CREATE POLICY "Admins view all contact groups" ON public.contact_groups FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all blacklist" ON public.blacklist;
CREATE POLICY "Admins view all blacklist" ON public.blacklist FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all sender IDs" ON public.sender_ids;
CREATE POLICY "Admins view all sender IDs" ON public.sender_ids FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all DLT templates" ON public.dlt_templates;
CREATE POLICY "Admins view all DLT templates" ON public.dlt_templates FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all DLT groups" ON public.dlt_template_groups;
CREATE POLICY "Admins view all DLT groups" ON public.dlt_template_groups FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all two-way" ON public.two_way_sms;
CREATE POLICY "Admins view all two-way" ON public.two_way_sms FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all WA accounts" ON public.wa_accounts;
CREATE POLICY "Admins view all WA accounts" ON public.wa_accounts FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all WA templates" ON public.wa_templates;
CREATE POLICY "Admins view all WA templates" ON public.wa_templates FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all WA media" ON public.wa_media;
CREATE POLICY "Admins view all WA media" ON public.wa_media FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all WA QR" ON public.wa_qr_codes;
CREATE POLICY "Admins view all WA QR" ON public.wa_qr_codes FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all WA campaign messages" ON public.wa_campaign_messages;
CREATE POLICY "Admins view all WA campaign messages" ON public.wa_campaign_messages FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all IP whitelist" ON public.ip_whitelist;
CREATE POLICY "Admins view all IP whitelist" ON public.ip_whitelist FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));
DROP POLICY IF EXISTS "Admins view all API keys" ON public.api_keys;
CREATE POLICY "Admins view all API keys" ON public.api_keys FOR SELECT
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

-- Missing RLS policies (tables with RLS enabled but no policies)
DROP POLICY IF EXISTS "Users manage own campaign messages" ON public.campaign_messages;
CREATE POLICY "Users manage own campaign messages" ON public.campaign_messages FOR ALL
  USING (auth.uid() IN (SELECT user_id FROM public.campaigns WHERE id = campaign_id));

DROP POLICY IF EXISTS "Users manage own two-way responses" ON public.two_way_responses;
CREATE POLICY "Users manage own two-way responses" ON public.two_way_responses FOR ALL
  USING (auth.uid() IN (SELECT user_id FROM public.two_way_sms WHERE id = two_way_id));

DROP POLICY IF EXISTS "Users view own login logs" ON public.login_logs;
CREATE POLICY "Users view own login logs" ON public.login_logs FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins manage primary routes" ON public.primary_routes;
CREATE POLICY "Admins manage primary routes" ON public.primary_routes FOR ALL
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

DROP POLICY IF EXISTS "Admins manage secondary routes" ON public.secondary_routes;
CREATE POLICY "Admins manage secondary routes" ON public.secondary_routes FOR ALL
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

DROP POLICY IF EXISTS "Everyone can view DLR codes" ON public.dlr_codes;
CREATE POLICY "Everyone can view DLR codes" ON public.dlr_codes FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins manage DLR codes" ON public.dlr_codes;
CREATE POLICY "Admins manage DLR codes" ON public.dlr_codes FOR ALL
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

-- Enable RLS on tables that were missing it
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

-- RLS policies for newly enabled tables
DROP POLICY IF EXISTS "Everyone can view app settings" ON public.app_settings;
CREATE POLICY "Everyone can view app settings" ON public.app_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins manage app settings" ON public.app_settings;
CREATE POLICY "Admins manage app settings" ON public.app_settings FOR ALL
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

DROP POLICY IF EXISTS "Everyone can view countries" ON public.countries;
CREATE POLICY "Everyone can view countries" ON public.countries FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins manage countries" ON public.countries;
CREATE POLICY "Admins manage countries" ON public.countries FOR ALL
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

DROP POLICY IF EXISTS "Everyone can view roles" ON public.roles;
CREATE POLICY "Everyone can view roles" ON public.roles FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins manage roles" ON public.roles;
CREATE POLICY "Admins manage roles" ON public.roles FOR ALL
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

DROP POLICY IF EXISTS "Everyone can view permissions" ON public.permissions;
CREATE POLICY "Everyone can view permissions" ON public.permissions FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins manage permissions" ON public.permissions;
CREATE POLICY "Admins manage permissions" ON public.permissions FOR ALL
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

DROP POLICY IF EXISTS "Everyone can view role_permissions" ON public.role_permissions;
CREATE POLICY "Everyone can view role_permissions" ON public.role_permissions FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins manage role_permissions" ON public.role_permissions;
CREATE POLICY "Admins manage role_permissions" ON public.role_permissions FOR ALL
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

-- Atomic credit operations (prevents TOCTOU race condition)
CREATE OR REPLACE FUNCTION public.approve_credit_request(p_request_id UUID)
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_amount BIGINT;
  v_status TEXT;
  v_caller_role TEXT;
BEGIN
  SELECT role INTO v_caller_role FROM public.profiles WHERE id = auth.uid();
  IF v_caller_role IS NULL OR v_caller_role != 'admin' THEN
    RAISE EXCEPTION 'Only administrators can approve credit requests';
  END IF;
  SELECT user_id, amount, status INTO v_user_id, v_amount, v_status
  FROM public.credit_requests WHERE id = p_request_id;
  IF v_status IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF v_status != 'pending' THEN RAISE EXCEPTION 'Request is already %', v_status; END IF;
  UPDATE public.credit_requests SET status = 'approved', admin_notes = 'Approved', updated_at = now() WHERE id = p_request_id;
  UPDATE public.profiles SET credits = credits + v_amount WHERE id = v_user_id;
  INSERT INTO public.transactions (user_id, amount, type, description, reference_type, reference_id)
    VALUES (v_user_id, v_amount, 'credit', 'Credit request approved', 'credit_request', p_request_id::TEXT);
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.reject_credit_request(p_request_id UUID)
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_role TEXT;
BEGIN
  SELECT role INTO v_caller_role FROM public.profiles WHERE id = auth.uid();
  IF v_caller_role IS NULL OR v_caller_role != 'admin' THEN
    RAISE EXCEPTION 'Only administrators can reject credit requests';
  END IF;
  UPDATE public.credit_requests SET status = 'rejected', admin_notes = 'Rejected', updated_at = now()
  WHERE id = p_request_id AND status = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'Request not found or already processed'; END IF;
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;
