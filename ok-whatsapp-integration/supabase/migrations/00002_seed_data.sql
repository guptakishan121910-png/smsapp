-- Seed Data: Countries, DLR Codes, Permissions, and App Settings

-- Countries (all active countries with dial codes)
INSERT INTO public.countries (name, code, dial_code, is_active) VALUES
  ('Afghanistan', 'AF', '+93', true),
  ('Albania', 'AL', '+355', true),
  ('Algeria', 'DZ', '+213', true),
  ('Angola', 'AO', '+244', true),
  ('Argentina', 'AR', '+54', true),
  ('Armenia', 'AM', '+374', true),
  ('Australia', 'AU', '+61', true),
  ('Austria', 'AT', '+43', true),
  ('Azerbaijan', 'AZ', '+994', true),
  ('Bahrain', 'BH', '+973', true),
  ('Bangladesh', 'BD', '+880', true),
  ('Belarus', 'BY', '+375', true),
  ('Belgium', 'BE', '+32', true),
  ('Brazil', 'BR', '+55', true),
  ('Bulgaria', 'BG', '+359', true),
  ('Cambodia', 'KH', '+855', true),
  ('Canada', 'CA', '+1', true),
  ('Chile', 'CL', '+56', true),
  ('China', 'CN', '+86', true),
  ('Colombia', 'CO', '+57', true),
  ('Croatia', 'HR', '+385', true),
  ('Cyprus', 'CY', '+357', true),
  ('Czech Republic', 'CZ', '+420', true),
  ('Denmark', 'DK', '+45', true),
  ('Egypt', 'EG', '+20', true),
  ('Estonia', 'EE', '+372', true),
  ('Ethiopia', 'ET', '+251', true),
  ('Finland', 'FI', '+358', true),
  ('France', 'FR', '+33', true),
  ('Georgia', 'GE', '+995', true),
  ('Germany', 'DE', '+49', true),
  ('Ghana', 'GH', '+233', true),
  ('Greece', 'GR', '+30', true),
  ('Hong Kong', 'HK', '+852', true),
  ('Hungary', 'HU', '+36', true),
  ('Iceland', 'IS', '+354', true),
  ('India', 'IN', '+91', true),
  ('Indonesia', 'ID', '+62', true),
  ('Iran', 'IR', '+98', true),
  ('Iraq', 'IQ', '+964', true),
  ('Ireland', 'IE', '+353', true),
  ('Israel', 'IL', '+972', true),
  ('Italy', 'IT', '+39', true),
  ('Japan', 'JP', '+81', true),
  ('Jordan', 'JO', '+962', true),
  ('Kazakhstan', 'KZ', '+7', true),
  ('Kenya', 'KE', '+254', true),
  ('Kuwait', 'KW', '+965', true),
  ('Kyrgyzstan', 'KG', '+996', true),
  ('Laos', 'LA', '+856', true),
  ('Latvia', 'LV', '+371', true),
  ('Lebanon', 'LB', '+961', true),
  ('Libya', 'LY', '+218', true),
  ('Lithuania', 'LT', '+370', true),
  ('Luxembourg', 'LU', '+352', true),
  ('Malaysia', 'MY', '+60', true),
  ('Maldives', 'MV', '+960', true),
  ('Mauritius', 'MU', '+230', true),
  ('Mexico', 'MX', '+52', true),
  ('Monaco', 'MC', '+377', true),
  ('Mongolia', 'MN', '+976', true),
  ('Morocco', 'MA', '+212', true),
  ('Myanmar', 'MM', '+95', true),
  ('Nepal', 'NP', '+977', true),
  ('Netherlands', 'NL', '+31', true),
  ('New Zealand', 'NZ', '+64', true),
  ('Nigeria', 'NG', '+234', true),
  ('Norway', 'NO', '+47', true),
  ('Oman', 'OM', '+968', true),
  ('Pakistan', 'PK', '+92', true),
  ('Palestine', 'PS', '+970', true),
  ('Philippines', 'PH', '+63', true),
  ('Poland', 'PL', '+48', true),
  ('Portugal', 'PT', '+351', true),
  ('Qatar', 'QA', '+974', true),
  ('Romania', 'RO', '+40', true),
  ('Russia', 'RU', '+7', true),
  ('Saudi Arabia', 'SA', '+966', true),
  ('Serbia', 'RS', '+381', true),
  ('Singapore', 'SG', '+65', true),
  ('Slovakia', 'SK', '+421', true),
  ('Slovenia', 'SI', '+386', true),
  ('South Africa', 'ZA', '+27', true),
  ('South Korea', 'KR', '+82', true),
  ('Spain', 'ES', '+34', true),
  ('Sri Lanka', 'LK', '+94', true),
  ('Sweden', 'SE', '+46', true),
  ('Switzerland', 'CH', '+41', true),
  ('Taiwan', 'TW', '+886', true),
  ('Tajikistan', 'TJ', '+992', true),
  ('Tanzania', 'TZ', '+255', true),
  ('Thailand', 'TH', '+66', true),
  ('Tunisia', 'TN', '+216', true),
  ('Turkey', 'TR', '+90', true),
  ('Turkmenistan', 'TM', '+993', true),
  ('Uganda', 'UG', '+256', true),
  ('Ukraine', 'UA', '+380', true),
  ('United Arab Emirates', 'AE', '+971', true),
  ('United Kingdom', 'GB', '+44', true),
  ('United States', 'US', '+1', true),
  ('Uzbekistan', 'UZ', '+998', true),
  ('Venezuela', 'VE', '+58', true),
  ('Vietnam', 'VN', '+84', true),
  ('Yemen', 'YE', '+967', true)
ON CONFLICT (code) DO NOTHING;

-- DLR Codes (standard SMS delivery codes)
INSERT INTO public.dlr_codes (code, description, status) VALUES
  ('DELIVRD', 'Message delivered successfully', 'active'),
  ('UNDELIV', 'Message delivery failed', 'active'),
  ('EXPIRED', 'Message validity period expired', 'active'),
  ('DELETED', 'Message deleted by operator', 'active'),
  ('UNDELIV-001', 'Invalid number', 'active'),
  ('UNDELIV-002', 'Network error', 'active'),
  ('UNDELIV-003', 'Handset busy', 'active'),
  ('UNDELIV-004', 'Number on DND', 'active'),
  ('UNDELIV-005', 'Operator rejected', 'active'),
  ('UNDELIV-006', 'Insufficient balance', 'active'),
  ('UNDELIV-007', 'Route not available', 'active'),
  ('UNDELIV-008', 'Content rejected', 'active'),
  ('UNKNOWN', 'Unknown status', 'active'),
  ('REJECTD', 'Message rejected by operator', 'active'),
  ('ACCEPTD', 'Message accepted by operator', 'active'),
  ('ENROUTE', 'Message in transit', 'active'),
  ('PENDING', 'Message pending delivery', 'active'),
  ('SUBMITD', 'Message submitted to operator', 'active'),
  ('FAILED-001', 'Invalid sender ID', 'active'),
  ('FAILED-002', 'Duplicate message ID', 'active')
ON CONFLICT (code) DO NOTHING;

-- Permissions (from live app NRT-SMS permission model)
INSERT INTO public.permissions (action, subject, description) VALUES
  ('dashboard-view', 'all', 'View dashboard'),
  ('view-login-log', 'all', 'View login logs'),
  ('setting-view', 'all', 'View settings'),
  ('primary-route-list', 'all', 'List primary routes'),
  ('primary-route-view', 'all', 'View primary route'),
  ('primary-route-create', 'all', 'Create primary route'),
  ('primary-route-edit', 'all', 'Edit primary route'),
  ('primary-route-delete', 'all', 'Delete primary route'),
  ('check-primary-route-connection', 'all', 'Check primary route connection'),
  ('secondary-route-list', 'all', 'List secondary routes'),
  ('secondary-route-create', 'all', 'Create secondary route'),
  ('secondary-route-edit', 'all', 'Edit secondary route'),
  ('secondary-route-delete', 'all', 'Delete secondary route'),
  ('secondary-route-view', 'all', 'View secondary route'),
  ('dlrcode-list', 'all', 'List DLR codes'),
  ('dlrcode-delete', 'all', 'Delete DLR code'),
  ('dlrcode-edit', 'all', 'Edit DLR code'),
  ('dlrcode-create', 'all', 'Create DLR code'),
  ('dlrcode-view', 'all', 'View DLR code'),
  ('dlrcode-action', 'all', 'Action on DLR code'),
  ('role-list', 'all', 'List roles'),
  ('role-create', 'all', 'Create role'),
  ('role-edit', 'all', 'Edit role'),
  ('role-delete', 'all', 'Delete role'),
  ('app-setting', 'all', 'Manage app settings'),
  ('assign-route-to-user', 'all', 'Assign route to user'),
  ('users-list', 'all', 'List users'),
  ('user-ddl-list', 'all', 'User dropdown list'),
  ('user-access-document', 'all', 'Access user documents'),
  ('upload-documents', 'all', 'Upload documents'),
  ('user-account-log', 'all', 'View user account log'),
  ('user-credit-reverse', 'all', 'Reverse user credits'),
  ('user-credit-add', 'all', 'Add credits to user'),
  ('user-route-setting', 'all', 'Manage user route settings'),
  ('user-change-api-key', 'all', 'Change user API key'),
  ('user-change-password', 'all', 'Change user password'),
  ('user-action', 'all', 'Perform actions on users'),
  ('user-delete', 'all', 'Delete user'),
  ('user-edit', 'all', 'Edit user'),
  ('user-create', 'all', 'Create user'),
  ('user-view', 'all', 'View user'),
  ('set-user-ratio', 'all', 'Set user ratio'),
  ('edit-profile', 'all', 'Edit own profile'),
  ('send-sms', 'all', 'Send SMS'),
  ('two-ways-sms', 'all', 'Two-way SMS'),
  ('dlt-template-list', 'all', 'List DLT templates'),
  ('is-visible-dlt-template-group', 'all', 'View DLT template groups'),
  ('dlt-template-view', 'all', 'View DLT template'),
  ('dlt-template-create', 'all', 'Create DLT template'),
  ('dlt-template-edit', 'all', 'Edit DLT template'),
  ('dlt-template-delete', 'all', 'Delete DLT template'),
  ('dlt-template-action', 'all', 'Action on DLT templates'),
  ('sender-id-list', 'all', 'List sender IDs'),
  ('sender-id-view', 'all', 'View sender ID'),
  ('sender-id-create', 'all', 'Create sender ID'),
  ('sender-id-edit', 'all', 'Edit sender ID'),
  ('sender-id-delete', 'all', 'Delete sender ID'),
  ('sender-id-action', 'all', 'Action on sender IDs'),
  ('phone-book-list', 'all', 'List phone book'),
  ('phone-book-delete', 'all', 'Delete phone book entry'),
  ('phone-book-edit', 'all', 'Edit phone book entry'),
  ('phone-book-view', 'all', 'View phone book entry'),
  ('phone-book-create', 'all', 'Create phone book entry'),
  ('blacklist', 'all', 'Manage blacklist'),
  ('credit-request', 'all', 'Manage credit requests'),
  ('reports', 'all', 'View reports'),
  ('detailed-report', 'all', 'View detailed report'),
  ('invalid-series', 'all', 'View invalid series'),
  ('admin-operation', 'all', 'Admin operations'),
  ('kannel-status-page', 'all', 'View Kannel status'),
  ('admin-manage-campaign-status', 'all', 'Manage campaign status'),
  ('update-pending-status', 'all', 'Update pending status'),
  ('voice-sms', 'all', 'Send voice SMS'),
  ('voice-file-process', 'all', 'Process voice files'),
  ('bulk-voice-file-action', 'all', 'Bulk voice file actions'),
  ('sync-voice-template-to-vendor', 'all', 'Sync voice templates'),
  ('voice-file-list', 'all', 'List voice files'),
  ('voice-upload-create', 'all', 'Upload voice file'),
  ('voice-upload-view', 'all', 'View voice upload'),
  ('voice-upload-delete', 'all', 'Delete voice upload'),
  ('whatsapp-sms', 'all', 'Send WhatsApp message'),
  ('whatsapp-file-upload', 'all', 'Upload WhatsApp file'),
  ('whatsapp-configurations', 'all', 'WhatsApp configurations'),
  ('whatsapp-configuration-delete', 'all', 'Delete WhatsApp configuration'),
  ('whatsapp-configuration-edit', 'all', 'Edit WhatsApp configuration'),
  ('whatsapp-configuration-view', 'all', 'View WhatsApp configuration'),
  ('wa-debug-token', 'all', 'Debug WhatsApp token'),
  ('wa-subscribed-apps', 'all', 'WhatsApp subscribed apps'),
  ('whatsapp-allot-request-credit-line', 'all', 'Allot WhatsApp credit line'),
  ('whatsapp-configuration-create', 'all', 'Create WhatsApp configuration'),
  ('whatsapp-template-list', 'all', 'List WhatsApp templates'),
  ('whatsapp-template-delete', 'all', 'Delete WhatsApp template'),
  ('whatsapp-template-edit', 'all', 'Edit WhatsApp template'),
  ('whatsapp-template-view', 'all', 'View WhatsApp template'),
  ('whatsapp-template-create', 'all', 'Create WhatsApp template'),
  ('whatsapp-get-analytics', 'all', 'WhatsApp analytics'),
  ('whatsapp-get-conversation-analytics', 'all', 'WhatsApp conversation analytics'),
  ('whatsapp-get-template-analytics', 'all', 'WhatsApp template analytics'),
  ('whatsapp-qrcode-list', 'all', 'List WhatsApp QR codes'),
  ('whatsapp-qrcode-create', 'all', 'Create WhatsApp QR code'),
  ('whatsapp-qrcode-delete', 'all', 'Delete WhatsApp QR code'),
  ('whatsapp-sms-charge', 'all', 'WhatsApp charges list'),
  ('whatsapp-sms-charge-create', 'all', 'Create WhatsApp charge')
ON CONFLICT (action, subject) DO NOTHING;

-- Assign all permissions to admin role
DO $$
DECLARE
  admin_role_id UUID;
  perm_record RECORD;
BEGIN
  SELECT id INTO admin_role_id FROM public.roles WHERE name = 'admin';
  
  FOR perm_record IN SELECT id FROM public.permissions LOOP
    INSERT INTO public.role_permissions (role_id, permission_id)
    VALUES (admin_role_id, perm_record.id)
    ON CONFLICT DO NOTHING;
  END LOOP;
END $$;

-- Assign core permissions to reseller role
DO $$
DECLARE
  reseller_role_id UUID;
BEGIN
  SELECT id INTO reseller_role_id FROM public.roles WHERE name = 'reseller';
  
  INSERT INTO public.role_permissions (role_id, permission_id)
  SELECT reseller_role_id, id FROM public.permissions 
  WHERE action IN (
    'dashboard-view', 'setting-view', 'edit-profile',
    'send-sms', 'two-ways-sms',
    'dlt-template-list', 'is-visible-dlt-template-group', 'dlt-template-view', 'dlt-template-create', 'dlt-template-edit', 'dlt-template-delete',
    'sender-id-list', 'sender-id-view', 'sender-id-create', 'sender-id-edit',
    'phone-book-list', 'phone-book-view', 'phone-book-create', 'phone-book-edit', 'phone-book-delete',
    'blacklist',
    'credit-request', 'reports', 'detailed-report',
    'voice-sms', 'voice-file-list', 'voice-upload-create', 'voice-upload-view',
    'whatsapp-sms', 'whatsapp-file-upload', 'whatsapp-configurations', 'whatsapp-configuration-view',
    'whatsapp-template-list', 'whatsapp-template-view', 'whatsapp-template-create', 'whatsapp-template-edit',
    'user-ddl-list', 'users-list', 'user-view', 'user-create', 'user-edit',
    'whatsapp-qrcode-list', 'whatsapp-qrcode-create',
    'whatsapp-sms-charge'
  )
  ON CONFLICT DO NOTHING;
END $$;

-- Assign basic permissions to client role
DO $$
DECLARE
  client_role_id UUID;
BEGIN
  SELECT id INTO client_role_id FROM public.roles WHERE name = 'client';
  
  INSERT INTO public.role_permissions (role_id, permission_id)
  SELECT client_role_id, id FROM public.permissions 
  WHERE action IN (
    'dashboard-view', 'setting-view', 'edit-profile',
    'send-sms',
    'dlt-template-list', 'dlt-template-view', 'dlt-template-create', 'dlt-template-edit',
    'sender-id-list', 'sender-id-view', 'sender-id-create',
    'phone-book-list', 'phone-book-view', 'phone-book-create', 'phone-book-edit',
    'blacklist',
    'credit-request', 'reports',
    'voice-sms', 'voice-file-list',
    'whatsapp-sms', 'whatsapp-configurations', 'whatsapp-configuration-view',
    'whatsapp-template-list', 'whatsapp-template-view', 'whatsapp-template-create',
    'whatsapp-qrcode-list'
  )
  ON CONFLICT DO NOTHING;
END $$;

-- Assign limited permissions to employee role
DO $$
DECLARE
  employee_role_id UUID;
BEGIN
  SELECT id INTO employee_role_id FROM public.roles WHERE name = 'employee';
  
  INSERT INTO public.role_permissions (role_id, permission_id)
  SELECT employee_role_id, id FROM public.permissions 
  WHERE action IN (
    'dashboard-view', 'edit-profile',
    'send-sms',
    'dlt-template-list', 'dlt-template-view',
    'sender-id-list', 'sender-id-view',
    'phone-book-list', 'phone-book-view',
    'blacklist',
    'reports',
    'whatsapp-sms', 'whatsapp-template-list', 'whatsapp-template-view'
  )
  ON CONFLICT DO NOTHING;
END $$;

-- Add additional app settings
INSERT INTO public.app_settings (key, value) VALUES
  ('default_sms_price', '{"per_segment": 0.05, "per_character": 0.001}'),
  ('whatsapp_pricing', '{"marketing": 0.08, "utility": 0.05, "authentication": 0.03, "service": 0.04}'),
  ('voice_pricing', '{"per_call": 0.10, "per_minute": 0.50}'),
  ('smtp_config', '{"host": "", "port": 587, "username": "", "password": "", "from_email": "noreply@ok-go.in"}'),
  ('rate_limits', '{"sms_per_second": 50, "whatsapp_per_second": 30, "voice_per_minute": 10}'),
  ('dlt_config', '{"principal_entity_id": "", "enable_dlt_check": true}'),
  ('branding', '{"logo_url": "", "favicon_url": "", "primary_color": "#7C3AED"}'),
  ('maintenance_mode', 'false'),
  ('two_factor_auth', 'false'),
  ('default_language', '"en"'),
  ('timezone', '"Asia/Kolkata"'),
  ('currency', '"INR"'),
  ('date_format', '"DD/MM/YYYY"'),
  ('pagination_limit', '50'),
  ('max_file_size_mb', '10'),
  ('session_timeout_minutes', '60')
ON CONFLICT (key) DO NOTHING;

-- Sample primary route
INSERT INTO public.primary_routes (name, provider, host, port, username, password, priority, is_active)
VALUES ('Kannel Primary', 'Kannel', 'sms.provider.com', 13013, 'kannel_user', 'kannel_pass', 1, true);

-- Sample secondary route (fallback)
INSERT INTO public.secondary_routes (name, provider, host, port, username, password, priority, is_active)
VALUES ('HTTP API Fallback', 'HTTP', 'api.fallback.com', 8080, 'api_user', 'api_pass', 1, true);
