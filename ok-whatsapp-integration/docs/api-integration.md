# API Integration Guide

## Where to Connect Real APIs

### 1. SMS Gateway Provider
**File:** `src/lib/api/sms-gateway.ts`

| Method | Provider | Endpoint |
|--------|----------|----------|
| `send()` | Kannel/SMPP/HTTP | Configure in Primary Routes |
| `getDeliveryStatus()` | Provider DLR callback | Same as above |

**Setup:** Go to Admin > Routes > Primary Routes to configure.

### 2. WhatsApp Business API (Meta)
**File:** `src/lib/api/whatsapp-api.ts`

- Create a Meta Business Account
- Get Phone Number ID, Business Account ID, and Access Token
- Configure in WhatsApp > Configuration
- API calls go to `graph.facebook.com/v22.0/`

### 3. Voice Provider (Twilio/Exotel/Plivo)
**File:** `src/lib/api/voice-api.ts`

- Sign up for a voice provider
- Get API credentials
- Upload audio files and configure caller ID

### 4. Authentication
Handled by Supabase Auth (built-in). Configure:
- Email templates in Supabase Dashboard
- SMTP settings for custom email
- OAuth providers (Google, Facebook) if needed

### 5. File Storage
Supabase Storage handles all file uploads:
- Voice files
- WhatsApp media
- Campaign CSV files
- User documents

### 6. Real-time Updates
Supabase Realtime for:
- Campaign delivery status updates
- Notification alerts
- Dashboard live stats

## Environment Variables

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://fwzdeuegdlkoxttmgnnw.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...

# SMS Provider (add when ready)
SMS_PROVIDER_HOST=
SMS_PROVIDER_PORT=
SMS_PROVIDER_USERNAME=
SMS_PROVIDER_PASSWORD=

# WhatsApp (add per account in UI)
# No env vars needed - configured in-app

# Voice Provider (add when ready)
VOICE_PROVIDER_API_KEY=
VOICE_PROVIDER_API_SECRET=
```
