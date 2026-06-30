# MessageFlow — Multi-Channel Messaging Platform

> A modern, self-hosted messaging SaaS built on Next.js 16, Supabase, and the Meta WhatsApp Cloud API. Send SMS, WhatsApp, and Voice messages — all from one dashboard.

---

## What Is This?

MessageFlow is a full-featured messaging platform you can run yourself or offer as a service to your own clients. It lets you and your users send bulk SMS, WhatsApp campaigns, voice broadcasts, and manage contacts — with a clean, modern dashboard.

Built as a personal project. Not affiliated with any telecom company.

---

## Features at a Glance

| Channel | What You Can Do |
|---|---|
| **SMS** | Bulk campaigns, transactional, two-way SMS, short links |
| **WhatsApp** | Text, template and media messages via Meta Cloud API |
| **Voice** | Upload audio files, broadcast voice calls |
| **DLT** | Indian DLT compliance — manage sender IDs and templates |
| **Reports** | Delivery reports, consumption analytics, scheduled reports |
| **Contacts** | Contact groups, blacklist management |
| **Billing** | Credit-based system with credit request workflows |
| **Admin** | Route management, roles, permissions, app settings |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Frontend | React 19, Tailwind CSS v4, shadcn/ui |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth with SSR session cookies |
| State | Zustand + TanStack React Query |
| Forms | React Hook Form + Zod |
| Charts | Recharts |
| WhatsApp | Meta Cloud API v22.0 |

---

## Prerequisites

Before you start, make sure you have:

- **Node.js** v18 or higher (v22 recommended)
- **npm** v9 or higher
- A **Supabase** account (free tier is fine to start)
- A **Meta Business** account (for WhatsApp features)
- A **Vercel** account (recommended for hosting)
- An **SMS provider** account (MSG91, Fast2SMS, Textlocal, or similar)

---

## Local Development Setup

### Step 1 — Clone and Install

```bash
git clone https://github.com/yourusername/messageflow.git
cd messageflow/ok-whatsapp-integration
npm install
```

### Step 2 — Create Your Supabase Project

1. Go to supabase.com and create a new project
2. Choose a strong database password and save it
3. Wait for the project to spin up (about 1 minute)

### Step 3 — Run the Database Migrations

In Supabase → SQL Editor, run these files in order:

1. Open `supabase/migrations/00001_init.sql` — copy and paste into SQL Editor → Run
2. Open `supabase/migrations/00002_seed_data.sql` — same
3. Open `supabase/migrations/00003_wa_charges.sql` — same

This creates all 34 tables, indexes, RLS policies, and seed data.

### Step 4 — Set Up Environment Variables

Create a file named `.env.local` inside `ok-whatsapp-integration/`:

```bash
# Get these from Supabase → Project Settings → API
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# Your deployed app URL (use http://localhost:3000 for local dev)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
ENCRYPTION_KEY=your_32_byte_hex_key_here

# SMS Gateway
SMS_GATEWAY_HOST=
SMS_GATEWAY_PORT=
SMS_GATEWAY_USERNAME=
SMS_GATEWAY_PASSWORD=
```

### Step 5 — Start the Dev Server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### Step 6 — Create Your Admin Account

1. Go to http://localhost:3000/register
2. Register with your email and password
3. Go to Supabase → Table Editor → `profiles`
4. Find your row and change `role` from `"client"` to `"admin"`
5. Reload the app — you now have full admin access

---

## Deploying to Vercel (Recommended)

### Step 1 — Push to GitHub

```bash
git add .
git commit -m "initial setup"
git push origin main
```

### Step 2 — Connect to Vercel

1. Go to vercel.com → New Project
2. Import your GitHub repository
3. Set the **Root Directory** to `ok-whatsapp-integration`
4. Set the **Framework Preset** to `Next.js`

### Step 3 — Add Environment Variables in Vercel

In Vercel → Project → Settings → Environment Variables, add all variables from your `.env.local` file. Change `NEXT_PUBLIC_APP_URL` to your actual Vercel domain.

### Step 4 — Deploy

Click Deploy. Your app will be live in about 2 minutes.

---

## Setting Up WhatsApp (Meta Cloud API)

### Step 1 — Create a Meta Developer App

1. Go to developers.facebook.com
2. Click My Apps → Create App
3. Choose **Business** as the app type
4. Fill in app name and business email

### Step 2 — Add WhatsApp Product

1. In your app dashboard, click Add Product
2. Find WhatsApp and click Set Up
3. Select or create a Business Account

### Step 3 — Get Your Credentials

From WhatsApp → Getting Started:
- **Phone Number ID** — copy this
- **WhatsApp Business Account ID** — copy this
- **Access Token** — copy this

### Step 4 — Enter Credentials in the App

1. Log in to your MessageFlow dashboard
2. Go to WhatsApp → Configuration
3. Click Add Account
4. Enter your Phone Number ID, Business Account ID, and Access Token

### Step 5 — Set Up Webhook (for delivery receipts)

1. In Meta app → WhatsApp → Configuration → Webhook
2. Callback URL: `https://yourdomain.com/api/whatsapp/webhook`
3. Verify Token: any random string — save it as `WA_WEBHOOK_SECRET` in env vars
4. Subscribe to: `messages`, `message_deliveries`, `message_reads`

---

## Setting Up SMS

Connect MSG91 (recommended for India):

### Step 1 — Get MSG91 Credentials

1. Sign up at msg91.com
2. Go to API → Auth Key → Copy your auth key
3. Complete DLT registration (mandatory in India)

### Step 2 — Add to Environment Variables

```bash
MSG91_AUTH_KEY=your_auth_key
MSG91_SENDER_ID=YOURID
```

### Step 3 — Update the SMS Gateway File

Open `src/lib/api/sms-gateway.ts` and replace the `send()` method body with your provider's API call.

---

## Project Structure

```
ok-whatsapp-integration/
├── src/
│   ├── app/
│   │   ├── (dashboard)/        All protected pages
│   │   │   ├── dashboard/      Main analytics dashboard
│   │   │   ├── sms/            SMS send, campaigns, two-way, short links
│   │   │   ├── whatsapp/       WA send, templates, config, media, analytics
│   │   │   ├── voice/          Voice upload, send, reports
│   │   │   ├── contacts/       Groups and blacklist
│   │   │   ├── dlt/            DLT templates, groups, sender IDs
│   │   │   ├── reports/        Delivery, detailed, consumption
│   │   │   ├── billing/        Credit requests
│   │   │   ├── users/          User management
│   │   │   ├── admin/          Routes, roles, settings, logs
│   │   │   ├── notifications/  Notification center
│   │   │   └── settings/       Profile, password, API keys, IP whitelist
│   │   ├── api/
│   │   │   ├── whatsapp/send/  WhatsApp send API route
│   │   │   └── admin/users/    Admin user creation route
│   │   ├── login/
│   │   ├── register/
│   │   └── forgot-password/
│   ├── components/
│   │   ├── auth-guard.tsx
│   │   ├── sidebar.tsx
│   │   ├── navbar.tsx
│   │   └── ui/                 shadcn/ui components
│   ├── lib/
│   │   ├── api/
│   │   │   ├── whatsapp-api.ts Meta WhatsApp Cloud API client
│   │   │   ├── sms-gateway.ts  SMS provider client (needs wiring)
│   │   │   └── voice-api.ts    Voice provider client (needs wiring)
│   │   └── supabase/           Supabase client setup
│   ├── stores/
│   │   ├── auth-store.ts       Zustand auth state
│   │   └── layout-store.ts     Zustand UI state
│   └── types/
│       ├── index.ts            Domain types
│       └── database.ts         Supabase generated types
└── supabase/
    └── migrations/             SQL migration files
```

---

## User Roles

| Role | What They Can Do |
|---|---|
| **admin** | Everything — all users, all data, all settings |
| **reseller** | Create and manage child users (clients), view their data |
| **client** | Manage their own campaigns, contacts, templates |
| **employee** | Limited access — read-only for most features |

---

## Available Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run start    # Start production server
npm run lint     # Run linter
```

---

## Common Issues

**"Cannot connect to Supabase"**
Check that your `.env.local` has the correct SUPABASE_URL and ANON_KEY.

**"Profile not found" after login**
Run the migration scripts in Supabase SQL Editor first.

**WhatsApp messages fail with "account not configured"**
Go to WhatsApp → Configuration and add your Meta credentials.

**Dashboard shows no data**
Select a date range (Daily / Weekly / Monthly) and create at least one campaign first.

---

## License

This project is for personal use.

---

*Built with Next.js, Supabase, and the Meta WhatsApp Cloud API*
