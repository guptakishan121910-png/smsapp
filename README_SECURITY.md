# Security Audit Report
## Project: Multi-Channel Messaging Platform (WhatsApp + SMS + Voice)
### Audit Date: June 27, 2026
### Audited By: Internal Code Review

---

## Executive Summary

A full source code security audit was performed on the entire Next.js 16 application including all API routes, authentication flows, database schema, RLS policies, middleware, and client-side components. A total of **21 security issues** were identified across 4 severity levels.

| Severity | Count |
|---|---|
| CRITICAL | 5 |
| HIGH | 7 |
| MEDIUM | 6 |
| LOW | 3 |

**Bottom line:** The platform must not be launched in its current state. The 5 CRITICAL issues must be resolved before any users or real data are onboarded.

---

## CRITICAL SEVERITY ISSUES

---

### SEC-001 — Authentication Middleware Is Broken (Auth Bypass)

**File:** `src/proxy.ts`
**Risk:** Any unauthenticated person can access dashboard pages and API routes directly.

**What is wrong:**
Next.js only loads middleware from a file named `middleware.ts` (in `src/` or the project root) that exports a function named `middleware`. The current file is named `proxy.ts` and exports a function named `proxy`. Next.js completely ignores this file, meaning the server-side authentication guard is never executed. The only protection in place is a client-side `AuthGuard` React component, which can be bypassed by making direct HTTP requests.

**Proof of impact:**
```bash
# This request bypasses all authentication:
curl -X POST https://yourapp.com/api/whatsapp/send \
  -H "Content-Type: application/json" \
  -d '{"campaign_id":"any","recipients":["9999999999"],"message":"test"}'
```

**Fix — Step by Step:**

Step 1: Create a new file at `ok-whatsapp-integration/src/middleware.ts`

```typescript
import { updateSession } from "@/lib/supabase/middleware"
import type { NextRequest } from "next/server"

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/.*|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
```

Step 2: Delete `src/proxy.ts`

Step 3: Redeploy the application.

Step 4: Test by opening an incognito browser window and navigating to `/dashboard` — you should be redirected to `/login`.

---

### SEC-002 — API Keys Stored in Plaintext in the Database

**File:** `src/app/(dashboard)/settings/page.tsx` (line 143)
**Risk:** A database breach exposes every user's API keys instantly. Keys cannot be revoked without deleting them.

**What is wrong:**
When a user generates an API key, it is stored as `sk_XXXXXX` in the `api_keys` table in plaintext. A database dump, a compromised Supabase account, or a rogue employee can read and use all API keys without any resistance.

**Fix — Step by Step:**

Step 1: Install the bcrypt library:
```bash
npm install bcryptjs
npm install --save-dev @types/bcryptjs
```

Step 2: In the key generation mutation, hash before storing:
```typescript
import bcrypt from "bcryptjs"

const mutationFn = async () => {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  const raw = Array.from(bytes)
    .filter(b => b < 248)
    .slice(0, 32)
    .map(b => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"[b % 62])
    .join("")
  const fullKey = `sk_${raw}`
  const hash = await bcrypt.hash(fullKey, 12)

  const { error } = await supabase.from("api_keys").insert({
    user_id: user!.id,
    label: newKeyLabel,
    key: hash,         // store the hash
    key_prefix: fullKey.slice(0, 10), // store first 10 chars to show user
  })
  if (error) throw error

  // Show the full key ONCE to the user right here in UI state
  setJustCreatedKey(fullKey)
}
```

Step 3: Add a `key_prefix` column to the `api_keys` table in Supabase:
```sql
ALTER TABLE public.api_keys ADD COLUMN IF NOT EXISTS key_prefix TEXT;
```

Step 4: In the UI, show the full key in a modal with a "Copy and close" button. After closing, only show the prefix `sk_xxxx...`.

---

### SEC-003 — WhatsApp Access Token Stored in Plaintext

**File:** `src/app/(dashboard)/whatsapp/config/page.tsx` (line 54)
**Risk:** Anyone with DB read access can impersonate your users on WhatsApp, send messages, access business account data.

**What is wrong:**
The Meta WhatsApp Cloud API access token is stored directly in the `wa_accounts` table as plain text. This token has the permission to send messages on behalf of your user's WhatsApp Business account.

**Fix — Step by Step:**

Step 1: Add an encryption utility at `src/lib/crypto.ts`:
```typescript
const ALGORITHM = "AES-GCM"
const KEY_LENGTH = 256

async function getEncryptionKey(): Promise<CryptoKey> {
  const rawKey = process.env.ENCRYPTION_KEY! // 32-byte hex string
  const keyBuffer = Buffer.from(rawKey, "hex")
  return crypto.subtle.importKey("raw", keyBuffer, ALGORITHM, false, ["encrypt", "decrypt"])
}

export async function encrypt(text: string): Promise<string> {
  const key = await getEncryptionKey()
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encoded = new TextEncoder().encode(text)
  const ciphertext = await crypto.subtle.encrypt({ name: ALGORITHM, iv }, key, encoded)
  const combined = new Uint8Array(iv.byteLength + ciphertext.byteLength)
  combined.set(iv, 0)
  combined.set(new Uint8Array(ciphertext), iv.byteLength)
  return Buffer.from(combined).toString("base64")
}

export async function decrypt(encoded: string): Promise<string> {
  const key = await getEncryptionKey()
  const combined = Buffer.from(encoded, "base64")
  const iv = combined.slice(0, 12)
  const ciphertext = combined.slice(12)
  const plain = await crypto.subtle.decrypt({ name: ALGORITHM, iv }, key, ciphertext)
  return new TextDecoder().decode(plain)
}
```

Step 2: Generate a 32-byte hex encryption key:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Step 3: Add to `.env.local`:
```
ENCRYPTION_KEY=your_generated_32_byte_hex_key
```

Step 4: In the WA config API route (move this to a server route, not client-side), encrypt before saving:
```typescript
import { encrypt } from "@/lib/crypto"
const encryptedToken = await encrypt(accessToken)
await supabase.from("wa_accounts").insert({ ..., access_token: encryptedToken })
```

Step 5: In `/api/whatsapp/send/route.ts`, decrypt before using:
```typescript
import { decrypt } from "@/lib/crypto"
const token = await decrypt(waAccount.access_token)
```

---

### SEC-004 — Temporary Password Returned in HTTP Response

**File:** `src/app/api/admin/users/create/route.ts` (line 66)
**Risk:** The temporary password is visible in browser network DevTools, server logs, load balancer logs, and any HTTP proxies between client and server.

**What is wrong:**
```typescript
return NextResponse.json({
  success: true,
  user_id: authData.user.id,
  temp_password: tempPassword,  // ← SECURITY FLAW
})
```

**Fix — Step by Step:**

Step 1: Remove `temp_password` from the response entirely.

Step 2: Use Supabase's built-in invite system which sends a secure link via email:
```typescript
// Replace createUser + password with inviteUserByEmail
const { data: authData, error: authError } = await adminClient.auth.admin.inviteUserByEmail(email, {
  data: {
    full_name,
    phone: phone || null,
    role,
  },
  redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
})
```

Step 3: Update the response:
```typescript
return NextResponse.json({
  success: true,
  user_id: authData.user.id,
  message: "An invitation email has been sent to the user.",
})
```

Step 4: The user clicks the link in their email, sets their own password, and is automatically logged in.

---

### SEC-005 — No Credit Check Before Sending WhatsApp Messages

**File:** `src/app/api/whatsapp/send/route.ts`
**Risk:** Users can send unlimited paid WhatsApp messages at zero cost, burning your Meta API quota and revenue.

**What is wrong:**
The send API route never checks the user's credit balance before dispatching messages. A user with 0 credits can send 10,000 messages.

**Fix — Step by Step:**

Step 1: Add a credit check + atomic deduction at the top of the POST handler:
```typescript
// Get cost per message for this user's category
const { data: charge } = await supabase
  .from("wa_charges")
  .select("amount")
  .eq("category", "utility")
  .eq("is_active", true)
  .single()

const costPerMessage = charge?.amount ?? 1
const totalCost = recipients.length * costPerMessage

// Check balance
const { data: profile } = await supabase
  .from("profiles")
  .select("credits, account_type")
  .eq("id", user.id)
  .single()

if (profile?.account_type === "prepaid" && (profile.credits < totalCost)) {
  return NextResponse.json(
    { error: `Insufficient credits. Required: ${totalCost}, Available: ${profile.credits}` },
    { status: 402 }
  )
}

// Deduct credits before sending (prevents race conditions)
const { error: deductError } = await supabase.rpc("deduct_credits", {
  p_user_id: user.id,
  p_amount: totalCost,
})
if (deductError) {
  return NextResponse.json({ error: "Failed to process credits" }, { status: 400 })
}
```

Step 2: Add a stored procedure to deduct atomically:
```sql
CREATE OR REPLACE FUNCTION public.deduct_credits(p_user_id UUID, p_amount BIGINT)
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET credits = credits - p_amount
  WHERE id = p_user_id AND credits >= p_amount;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Insufficient credits';
  END IF;

  INSERT INTO public.transactions (user_id, amount, type, description)
  VALUES (p_user_id, p_amount, 'debit', 'WhatsApp campaign message cost');

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;
```

---

## HIGH SEVERITY ISSUES

---

### SEC-006 — No Rate Limiting on WhatsApp Send API

**File:** `src/app/api/whatsapp/send/route.ts` (line 45)
**Risk:** A single authenticated user can trigger sending to unlimited recipients in one request, causing API abuse, Meta throttling, and server memory exhaustion.

**Fix:**
```typescript
// At the top of the POST handler, after parsing:
const MAX_RECIPIENTS_PER_REQUEST = 500
if (!Array.isArray(recipients) || recipients.length > MAX_RECIPIENTS_PER_REQUEST) {
  return NextResponse.json(
    { error: `Maximum ${MAX_RECIPIENTS_PER_REQUEST} recipients per request` },
    { status: 400 }
  )
}
```

For Meta's 80 msg/sec rate limit, batch sends:
```typescript
const BATCH_SIZE = 50
const BATCH_DELAY_MS = 700 // ~71 messages/sec, safely under limit

for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
  const batch = recipients.slice(i, i + BATCH_SIZE)
  await Promise.allSettled(batch.map(number => waService.sendMessage(...)))
  if (i + BATCH_SIZE < recipients.length) {
    await new Promise(resolve => setTimeout(resolve, BATCH_DELAY_MS))
  }
}
```

---

### SEC-007 — IP Whitelist Feature Is UI-Only, Never Enforced

**File:** `src/app/(dashboard)/settings/page.tsx` (IP Whitelist tab)
**Risk:** Users believe their account is restricted to specific IPs, but it is not. False sense of security.

**Fix — enforce in middleware:**
```typescript
// In src/middleware.ts, after session check:
if (user) {
  const { data: whitelist } = await supabase
    .from("ip_whitelist")
    .select("ip_address")
    .eq("user_id", user.id)

  if (whitelist && whitelist.length > 0) {
    const requestIp = request.ip || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    const isAllowed = whitelist.some(entry => entry.ip_address === requestIp)
    if (!isAllowed) {
      return NextResponse.json({ error: "Access denied from this IP address" }, { status: 403 })
    }
  }
}
```

---

### SEC-008 — API Keys Generated But Never Validated

**File:** `src/app/(dashboard)/settings/page.tsx` (API Keys tab)
**Risk:** Users expect API key authentication to work. It does not. Third-party integrations built by users will silently fail.

**Fix:**
Create a helper that validates incoming API keys:
```typescript
// src/lib/auth/validate-api-key.ts
import { createAdminClient } from "@/lib/supabase/admin"
import bcrypt from "bcryptjs"

export async function validateApiKey(key: string): Promise<string | null> {
  const supabase = createAdminClient()
  const prefix = key.slice(0, 10)

  const { data: keys } = await supabase
    .from("api_keys")
    .select("key, user_id")
    .eq("key_prefix", prefix)

  for (const record of keys ?? []) {
    if (await bcrypt.compare(key, record.key)) {
      return record.user_id
    }
  }
  return null
}
```

---

### SEC-009 — Open Public Registration

**File:** `src/app/register/page.tsx`
**Risk:** Anyone can create an account and use your platform to send SMS/WhatsApp messages.

**Fix — add an invite-only toggle:**
```typescript
// Check if open registration is allowed
const { data: setting } = await supabase
  .from("app_settings")
  .select("value")
  .eq("key", "allow_public_registration")
  .single()

if (!setting?.value) {
  return NextResponse.json({ error: "Registration is by invitation only" }, { status: 403 })
}
```

Add `allow_public_registration` to `app_settings` with default value `false`.

---

### SEC-010 — Password Change Uses Full Re-Login (Side Effect)

**File:** `src/app/(dashboard)/settings/page.tsx` (line 118)

**Fix:**
```typescript
// Don't re-login, just update the password directly.
// Supabase requires a recent session for this automatically.
const changePasswordMutation = useMutation({
  mutationFn: async () => {
    if (newPassword.length < 8) throw new Error("Password must be at least 8 characters")
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw error
  },
})
```

---

### SEC-011 — User Enumeration via Auth Error Messages

**Files:** `src/app/login/page.tsx`, `src/app/register/page.tsx`

**Fix:**
```typescript
// In login handler, replace:
toast.error(error.message)

// With:
toast.error("Invalid email or password. Please try again.")

// In register handler, replace:
toast.error(authError.message)

// With:
toast.error("If this email is not already registered, your account has been created.")
```

---

### SEC-012 — Modulo Bias in Cryptographic Key Generation

**Files:** `src/app/api/admin/users/create/route.ts` (line 34), `src/app/(dashboard)/settings/page.tsx` (line 139)

**Fix — use rejection sampling:**
```typescript
function secureRandomString(length: number, charset: string): string {
  const limit = Math.floor(256 / charset.length) * charset.length
  const result: string[] = []
  while (result.length < length) {
    const bytes = crypto.getRandomValues(new Uint8Array(length * 2))
    for (const b of bytes) {
      if (b < limit && result.length < length) {
        result.push(charset[b % charset.length])
      }
    }
  }
  return result.join("")
}

const CHARSET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*"
const tempPassword = secureRandomString(16, CHARSET)
```

---

## MEDIUM SEVERITY ISSUES

---

### SEC-013 — No HTTP Security Headers

**File:** `ok-whatsapp-integration/next.config.ts`

**Fix — add to `next.config.ts`:**
```typescript
const nextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob:",
              "connect-src 'self' https://*.supabase.co https://graph.facebook.com",
              "font-src 'self'",
              "frame-ancestors 'none'",
            ].join("; "),
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ]
  },
}
```

---

### SEC-014 — Weak Password Policy (6 Characters Minimum)

**File:** `src/app/register/page.tsx` (line 126)

**Fix:**
Step 1: In Supabase Dashboard → Authentication → Policies → set minimum password length to **8**.

Step 2: Update the register form validation:
```typescript
import { z } from "zod"

const passwordSchema = z.string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Must contain at least one uppercase letter")
  .regex(/[0-9]/, "Must contain at least one number")
```

---

### SEC-015 — Audit Log Table Exists But Is Never Written To

**Tables:** `public.audit_logs`

**Fix — add an audit helper:**
```typescript
// src/lib/audit.ts
import { createAdminClient } from "@/lib/supabase/admin"

export async function auditLog(
  userId: string,
  action: string,
  resource: string,
  resourceId?: string,
  details?: Record<string, unknown>,
  ipAddress?: string
) {
  const supabase = createAdminClient()
  await supabase.from("audit_logs").insert({
    user_id: userId,
    action,
    resource,
    resource_id: resourceId ?? null,
    details: details ?? null,
    ip_address: ipAddress ?? null,
  })
}
```

Use it in critical places:
```typescript
// In admin user create route:
await auditLog(caller.id, "create", "user", authData.user.id, { email, role })

// In credit approval:
await auditLog(callerId, "approve", "credit_request", requestId, { amount })

// In WA send:
await auditLog(user.id, "send", "wa_campaign", campaign.id, { recipients: recipients.length })
```

---

### SEC-016 — Auth Guard Re-fetches Profile on Every Page Navigation

**File:** `src/components/auth-guard.tsx` (line 17)

**Fix:**
```typescript
useEffect(() => {
  // Only run once on mount, not on every pathname change
  const supabase = createClient()
  supabase.auth.getUser().then(({ data: { user } }) => {
    if (!user) {
      router.replace("/login")
      setLoading(false)
      setIsChecking(false)
      return
    }
    supabase.from("profiles").select("*").eq("id", user.id).single()
      .then(({ data: profile }) => {
        if (profile) setUser(profile)
        setLoading(false)
        setIsChecking(false)
      })
  })

  // Listen for sign out only
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") {
      router.replace("/login")
    }
  })
  return () => subscription.unsubscribe()
}, []) // ← empty dependency array, run once
```

---

### SEC-017 — No Request Body Size Limit

**File:** `src/app/api/whatsapp/send/route.ts`

**Fix — add at the top of every API route:**
```typescript
const MAX_BODY_SIZE = 1024 * 1024 // 1MB
const contentLength = request.headers.get("content-length")
if (contentLength && parseInt(contentLength) > MAX_BODY_SIZE) {
  return NextResponse.json({ error: "Request body too large" }, { status: 413 })
}
```

---

### SEC-018 — SMS Gateway Credentials in Plaintext

**Tables:** `public.primary_routes`, `public.secondary_routes`

**Fix:**
Move credentials out of the database entirely. Store them as environment variables:
```
SMS_GATEWAY_HOST=smpp.yourprovider.com
SMS_GATEWAY_PORT=2775
SMS_GATEWAY_USERNAME=youruser
SMS_GATEWAY_PASSWORD=yourpassword
```

Reference them by name in the DB (`provider = "env:PRIMARY_GATEWAY"`) and resolve at runtime:
```typescript
const host = process.env[`${route.provider}_HOST`]
const password = process.env[`${route.provider}_PASSWORD`]
```

---

## LOW SEVERITY ISSUES

---

### SEC-019 — Admin Navigation Shown to All Roles

**File:** `src/components/sidebar.tsx` (line 114)

**Fix:**
```typescript
const navItems = getNavItemsForRole(user?.role)

function getNavItemsForRole(role?: string): NavItem[] {
  const base = [ /* dashboard, sms, whatsapp, contacts, reports, billing, notifications, settings */ ]
  if (role === "admin") {
    base.push({ title: "Administration", href: "/admin", icon: Shield, children: [...] })
  }
  if (role === "admin" || role === "reseller") {
    base.push({ title: "Users", href: "/users", icon: Users })
  }
  return base
}
```

---

### SEC-020 — No CSRF Protection on State-Changing Routes

**Fix:**
For API routes, verify the `Origin` header:
```typescript
const origin = request.headers.get("origin")
const allowedOrigins = [process.env.NEXT_PUBLIC_APP_URL!]
if (!origin || !allowedOrigins.includes(origin)) {
  return NextResponse.json({ error: "Forbidden" }, { status: 403 })
}
```

---

### SEC-021 — Raw Internal Error Messages in API Responses

**File:** `src/app/api/admin/users/create/route.ts` (line 44)

**Fix:**
```typescript
if (authError) {
  console.error("User creation error:", authError) // log internally
  return NextResponse.json({ error: "Failed to create user. Please try again." }, { status: 400 })
}
```

---

## Fix Priority Order (Recommended Sequence)

```
Week 1 — Before any launch:
  ✅ SEC-001: Fix middleware
  ✅ SEC-004: Remove temp_password from response
  ✅ SEC-005: Add credit check on WA send
  ✅ SEC-009: Disable open registration
  ✅ SEC-006: Add recipient limit to send API

Week 2 — Before first paying users:
  ✅ SEC-002: Hash API keys
  ✅ SEC-003: Encrypt WA access tokens
  ✅ SEC-013: Add security headers
  ✅ SEC-014: Strengthen password policy
  ✅ SEC-011: Fix error message user enumeration

Week 3 — Ongoing hardening:
  ✅ SEC-007: Enforce IP whitelist in middleware
  ✅ SEC-008: Validate API keys in routes
  ✅ SEC-015: Write to audit logs
  ✅ SEC-018: Move gateway credentials to env vars
  ✅ SEC-019: Role-based sidebar navigation

Ongoing:
  ✅ SEC-012: Fix modulo bias in key generation
  ✅ SEC-010: Fix password change flow
  ✅ SEC-016: Fix auth guard re-fetch
  ✅ SEC-017: Add body size limits
  ✅ SEC-020: Add CSRF origin check
  ✅ SEC-021: Sanitize error messages
```

---

## Environment Variables Checklist

Ensure ALL of these are set before deployment:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Encryption (generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
ENCRYPTION_KEY=

# App
NEXT_PUBLIC_APP_URL=https://yourdomain.com

# SMS Gateway (instead of storing in DB)
PRIMARY_GATEWAY_HOST=
PRIMARY_GATEWAY_PORT=
PRIMARY_GATEWAY_USERNAME=
PRIMARY_GATEWAY_PASSWORD=
```

---

*Report generated: June 27, 2026 | Classification: Internal Use Only*
