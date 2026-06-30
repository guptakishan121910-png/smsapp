# New Feature Roadmap
## MessageFlow — Features to Attract More Users

> This document outlines high-impact features that can be added to make MessageFlow more competitive, attract more paying users, and increase retention. Features are grouped by category and ordered by impact vs. effort.

---

## Priority 1 — Quick Wins (1–2 weeks each, high impact)

---

### 1.1 — WhatsApp Chatbot Builder (Drag and Drop)

**What it is:**
A visual flow builder where users can create automated WhatsApp reply flows. User sends a keyword → bot replies with a menu → user picks option → bot replies again.

**Why users want it:**
Most businesses need basic automated responses (order status, FAQs, booking confirmations). A no-code chatbot builder removes the need for a developer. This is the #1 requested feature in the messaging SaaS space.

**How to build it:**

Step 1: Create a `chatbot_flows` table:
```sql
CREATE TABLE chatbot_flows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  name TEXT NOT NULL,
  trigger_keyword TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE chatbot_nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  flow_id UUID REFERENCES chatbot_flows(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('message', 'menu', 'condition', 'end')),
  content JSONB NOT NULL,
  next_node_id UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

Step 2: Build a visual flow editor using React Flow (npm package):
```bash
npm install @xyflow/react
```

Step 3: Create a webhook handler at `/api/whatsapp/webhook` that:
- Receives incoming WhatsApp messages
- Looks up the user's active chatbot flow matching the keyword
- Sends the appropriate reply automatically

Step 4: Add a "Chatbots" section in the WhatsApp sidebar menu.

**Revenue impact:** High — chatbot features justify a premium plan tier.

---

### 1.2 — Excel / CSV Contact Import

**What it is:**
Let users upload a `.csv` or `.xlsx` file with phone numbers and names, which automatically creates contacts in a group.

**Why users want it:**
Right now, users have to add contacts one by one. Nobody does that for bulk messaging. CSV import is table stakes for any messaging platform.

**How to build it:**

Step 1: Install the xlsx parser:
```bash
npm install xlsx
```

Step 2: Create an upload API route at `src/app/api/contacts/import/route.ts`:
```typescript
import * as XLSX from "xlsx"

export async function POST(request: Request) {
  const formData = await request.formData()
  const file = formData.get("file") as File
  const groupId = formData.get("group_id") as string

  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer)
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json(sheet) as Record<string, string>[]

  const contacts = rows.map(row => ({
    group_id: groupId,
    number: String(row["phone"] || row["mobile"] || row["number"] || "").replace(/\D/g, ""),
    name: String(row["name"] || row["Name"] || ""),
  })).filter(c => c.number.length >= 10)

  // Insert in batches of 1000
  for (let i = 0; i < contacts.length; i += 1000) {
    await supabase.from("contacts").insert(contacts.slice(i, i + 1000))
  }

  return NextResponse.json({ imported: contacts.length })
}
```

Step 3: Add a drag-and-drop file upload UI in the Contacts → Groups page.

Step 4: Show a progress bar during import, and a summary when done ("1,247 contacts imported, 3 skipped — invalid numbers").

**Revenue impact:** Medium — removes the #1 friction point for new users uploading their customer lists.

---

### 1.3 — Campaign Scheduling

**What it is:**
Let users pick a future date and time to send a campaign, instead of sending immediately.

**Why users want it:**
Businesses want to send Diwali offers at 8am, not at 2am when they remember to set it up. Scheduling is essential for marketing use cases.

**How to build it:**

Step 1: The `campaigns` table already has a `scheduled_at` column — it just isn't used.

Step 2: Add a date-time picker to the SMS and WhatsApp send forms:
```typescript
import { Calendar } from "@/components/ui/calendar"

const [scheduleDate, setScheduleDate] = useState<Date | null>(null)

// In the form submit:
const scheduledAt = scheduleDate ? scheduleDate.toISOString() : null
await supabase.from("campaigns").insert({ ..., scheduled_at: scheduledAt, status: scheduledAt ? "pending" : "running" })
```

Step 3: Create a cron job (Supabase Edge Function or Vercel Cron) that runs every minute and checks for pending campaigns whose `scheduled_at` is in the past:
```typescript
// supabase/functions/process-scheduled/index.ts
const { data: campaigns } = await supabase
  .from("campaigns")
  .select("*")
  .eq("status", "pending")
  .lte("scheduled_at", new Date().toISOString())
  .not("scheduled_at", "is", null)

for (const campaign of campaigns ?? []) {
  // trigger send logic
  await supabase.from("campaigns").update({ status: "running" }).eq("id", campaign.id)
}
```

Step 4: Add a "Scheduled Campaigns" dashboard tab that shows upcoming campaigns with a cancel button.

---

### 1.4 — Real-Time Delivery Dashboard

**What it is:**
A live-updating screen that shows how many messages in a campaign have been sent, delivered, failed — updating in real time as it happens.

**Why users want it:**
Currently the dashboard is static — you have to refresh to see updates. Real-time status creates confidence that the platform is working.

**How to build it:**

Step 1: Use Supabase Realtime subscriptions:
```typescript
useEffect(() => {
  const channel = supabase
    .channel("campaign_messages")
    .on("postgres_changes", {
      event: "UPDATE",
      schema: "public",
      table: "campaign_messages",
      filter: `campaign_id=eq.${campaignId}`,
    }, (payload) => {
      // Update local state with new delivery status
      setMessages(prev => prev.map(m =>
        m.id === payload.new.id ? { ...m, ...payload.new } : m
      ))
    })
    .subscribe()

  return () => { supabase.removeChannel(channel) }
}, [campaignId])
```

Step 2: Show a live progress bar on the campaign detail page:
```
Sending: ████████████░░░░░░░░  60% complete
Delivered: 1,847   Failed: 12   Pending: 1,141
```

Step 3: Send a browser notification when the campaign completes.

---

## Priority 2 — Medium Effort, High Value (2–4 weeks each)

---

### 2.1 — Two-Way WhatsApp Inbox (Live Chat)

**What it is:**
A live inbox where businesses can see and reply to WhatsApp messages from their customers, just like a WhatsApp web interface inside the dashboard.

**Why users want it:**
WhatsApp Business is increasingly used for customer support. A built-in inbox means businesses don't need a separate tool.

**How to build it:**

Step 1: Create a `wa_conversations` table:
```sql
CREATE TABLE wa_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  contact_number TEXT NOT NULL,
  contact_name TEXT,
  last_message TEXT,
  last_message_at TIMESTAMPTZ,
  is_read BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'pending'))
);

CREATE TABLE wa_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES wa_conversations(id) ON DELETE CASCADE,
  direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  type TEXT NOT NULL DEFAULT 'text',
  content TEXT NOT NULL,
  status TEXT DEFAULT 'sent',
  wa_message_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

Step 2: Update the webhook handler to create/update conversations when messages arrive.

Step 3: Build a two-panel inbox UI:
- Left panel: list of conversations, sorted by most recent
- Right panel: chat thread for the selected conversation
- Compose box at the bottom to reply

Step 4: Use Supabase Realtime so new incoming messages appear instantly without refreshing.

---

### 2.2 — Template Variable Personalization

**What it is:**
Let users insert variables like `{{name}}`, `{{order_id}}`, `{{amount}}` in message templates, and upload a CSV that maps each phone number to its variable values. Each recipient gets a personalized message.

**Why users want it:**
"Hi John, your order #12345 is ready" converts much better than "Hi Customer, your order is ready." Personalization is one of the biggest drivers of campaign ROI.

**How to build it:**

Step 1: Detect variables in the message template:
```typescript
function extractVariables(template: string): string[] {
  const matches = template.match(/\{\{(\w+)\}\}/g) || []
  return matches.map(m => m.replace(/[{}]/g, ""))
}
// extractVariables("Hi {{name}}, your OTP is {{otp}}") → ["name", "otp"]
```

Step 2: If variables are detected in the campaign form, show a "Upload variable data" section where users upload a CSV with columns: `phone, name, otp, ...`

Step 3: When sending, replace variables for each recipient:
```typescript
function personalizeMessage(template: string, data: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => data[key] || `{{${key}}}`)
}
```

---

### 2.3 — Analytics and Reporting Dashboard

**What it is:**
A full analytics section with charts showing delivery rates, best sending times, campaign comparison, opt-out rates, credit consumption over time.

**Why users want it:**
Businesses need to prove ROI. Without data, they can't justify their messaging spend. Better analytics = longer retention.

**Features to include:**

- Delivery rate over time (line chart)
- Best time to send (heatmap of hour vs. day)
- Channel comparison — SMS vs. WhatsApp vs. Voice (grouped bar chart)
- Top performing campaigns (table with delivery %, click rate for short links)
- Credit consumption by week (area chart)
- Opt-out / blacklist growth (line chart)

**How to build it:**
Most data already exists in the `campaigns` and `campaign_messages` tables. Create aggregate queries in Supabase Edge Functions or PostgreSQL views:

```sql
CREATE VIEW campaign_summary AS
SELECT
  user_id,
  type,
  DATE_TRUNC('day', created_at) AS day,
  COUNT(*) AS total_campaigns,
  SUM(total_messages) AS total_messages,
  SUM(delivered) AS total_delivered,
  SUM(failed) AS total_failed,
  ROUND(SUM(delivered)::numeric / NULLIF(SUM(total_messages), 0) * 100, 2) AS delivery_rate
FROM campaigns
GROUP BY user_id, type, day;
```

---

### 2.4 — Email Channel Integration

**What it is:**
Add email as a fourth messaging channel. Users can send email campaigns using SMTP or an email API (SendGrid, Mailgun, AWS SES).

**Why users want it:**
Multi-channel customers have higher lifetime value. Offering email alongside SMS and WhatsApp makes MessageFlow a one-stop shop.

**How to build it:**

Step 1: Create an email campaigns table:
```sql
CREATE TABLE email_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_html TEXT NOT NULL,
  from_email TEXT NOT NULL,
  from_name TEXT NOT NULL,
  total_sent INT DEFAULT 0,
  opened INT DEFAULT 0,
  clicked INT DEFAULT 0,
  bounced INT DEFAULT 0,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);
```

Step 2: Add SendGrid integration:
```bash
npm install @sendgrid/mail
```

Step 3: Add an "Email" section to the sidebar with a rich text editor (using TipTap or Quill) for composing HTML emails.

Step 4: Track opens and clicks using tracking pixels and redirect URLs.

---

### 2.5 — Webhook Integration for Delivery Reports

**What it is:**
Let users configure a webhook URL where MessageFlow automatically POSTs delivery status updates for every message. This allows their own systems to react to delivery events.

**Why users want it:**
Developers who integrate MessageFlow into their own apps want to receive delivery callbacks, not poll an API.

**How to build it:**

Step 1: Add a `webhooks` table:
```sql
CREATE TABLE user_webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  url TEXT NOT NULL,
  events TEXT[] NOT NULL DEFAULT '{message.delivered,message.failed}',
  secret TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

Step 2: When a message delivery status changes, call the user's webhook:
```typescript
async function triggerWebhook(userId: string, event: string, data: Record<string, unknown>) {
  const { data: webhooks } = await supabase
    .from("user_webhooks")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .contains("events", [event])

  for (const wh of webhooks ?? []) {
    const signature = createHmacSignature(wh.secret, JSON.stringify(data))
    await fetch(wh.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Signature-256": signature,
      },
      body: JSON.stringify({ event, data, timestamp: Date.now() }),
    })
  }
}
```

---

## Priority 3 — Bigger Features (1–2 months each)

---

### 3.1 — Public REST API with Documentation

**What it is:**
A documented REST API that lets developers send messages, check delivery status, manage contacts, and query reports programmatically. Comes with an interactive API docs page (like Swagger/Postman).

**Why users want it:**
Developers and businesses want to send messages directly from their own apps (e-commerce order confirmations, OTPs, alerts). An API turns MessageFlow into a platform, not just a dashboard.

**Endpoints to build:**

```
POST   /api/v1/sms/send
POST   /api/v1/whatsapp/send
GET    /api/v1/campaigns
GET    /api/v1/campaigns/:id
GET    /api/v1/messages/:id/status
POST   /api/v1/contacts
GET    /api/v1/contacts
DELETE /api/v1/contacts/:id
GET    /api/v1/balance
```

**Authentication:** API keys in `Authorization: Bearer sk_xxx` header (once the key hashing fix from SEC-002 is done).

**Documentation:** Use Stoplight Elements or Swagger UI with an OpenAPI spec file.

---

### 3.2 — WhatsApp Catalogue and Product Messages

**What it is:**
Send WhatsApp messages with a product catalogue — images, descriptions, prices, and a "Buy Now" button. Customers can browse and order via WhatsApp.

**Why users want it:**
WhatsApp Commerce is growing fast in India and Southeast Asia. E-commerce businesses want to sell directly in the chat.

**What to build:**
- Product catalogue management UI
- Integration with Meta's product catalogue API
- Campaign type: "Catalogue Broadcast" that sends a catalogue message to a contact group

---

### 3.3 — Reseller White-Label Support

**What it is:**
Allow reseller accounts to fully rebrand the platform with their own logo, colors, domain, and custom SMTP for emails. Their clients see the reseller's brand, not MessageFlow.

**Why users want it:**
Resellers build a business on top of MessageFlow. White-label is the primary reason someone becomes a reseller instead of just a client.

**What to build:**
- Custom branding settings per reseller (logo URL, primary color, brand name, support email)
- Custom domain support via Vercel's domain API
- Branded login page based on the domain
- Branded email templates using the reseller's SMTP settings

---

### 3.4 — Mobile App (React Native)

**What it is:**
A mobile app version of the dashboard for iOS and Android, letting users monitor campaigns, view delivery reports, and send quick messages on the go.

**Why users want it:**
Business owners want to check "did my campaign go out?" while they're away from their desk.

**What to build:**
- Use Expo (React Native) to share business logic with the web app
- Key screens: Dashboard stats, Campaign list, Send message, Notifications
- Push notifications for campaign completion and low credit alerts

---

### 3.5 — AI-Powered Message Suggestions

**What it is:**
Integrate a language model API to help users write better SMS and WhatsApp messages. User describes what they want ("Diwali offer, 30% off shoes") and the AI generates 3 message options.

**Why users want it:**
Most small business owners struggle to write good marketing copy. AI assistance removes a major creative barrier.

**How to build it:**

Step 1: Add a "Generate with AI" button next to the message textarea.

Step 2: Call the Claude API (Anthropic):
```typescript
import Anthropic from "@anthropic-ai/sdk"

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const message = await client.messages.create({
  model: "claude-sonnet-4-6",
  max_tokens: 500,
  messages: [{
    role: "user",
    content: `Generate 3 WhatsApp marketing messages for: "${userDescription}".
    Each message must be under 160 characters. Be concise and compelling.
    Return as JSON array: ["message1", "message2", "message3"]`
  }]
})
```

Step 3: Show the 3 suggestions in a modal. User clicks one to insert it into the message field.

---

## Priority 4 — Platform Differentiators

---

### 4.1 — Link Tracking and Click Analytics

**What it is:**
When a user includes a link in their SMS, MessageFlow automatically converts it to a tracked short link. The campaign report then shows how many recipients clicked the link.

**The `short_links` table already exists** — just needs the tracking layer:
- Auto-shorten links in messages on send
- Log each click with timestamp, recipient number, and user agent
- Show click rate in campaign reports

---

### 4.2 — A/B Testing for Campaigns

**What it is:**
Let users send two versions of a message to a split of their contact list and see which one performs better (higher delivery rate, more clicks).

**What to build:**
- Split a contact group 50/50 automatically
- Run two campaign variants simultaneously
- After completion, declare a winner based on the selected metric
- Option to send the winning message to the remaining contacts

---

### 4.3 — SMS Opt-Out Management (STOP Keyword)

**What it is:**
When a recipient replies "STOP", "UNSUBSCRIBE", or similar keywords, automatically add them to the blacklist and never send them messages again.

**The `blacklist` table already exists** — just needs the two-way SMS webhook handler to detect opt-out keywords and add the number.

---

### 4.4 — Credit Auto-Recharge

**What it is:**
Let postpaid users set a minimum credit threshold. When their balance falls below it, the system automatically requests a top-up (if connected to a payment gateway).

**What to build:**
- "Auto-recharge" settings section per user
- Minimum balance threshold and recharge amount fields
- Payment gateway integration (Razorpay for India, Stripe for international)
- Trigger recharge when credit deduction causes balance to fall below threshold

---

### 4.5 — Multi-Language Dashboard

**What it is:**
Translate the entire dashboard UI into Hindi, Gujarati, Tamil, and other Indian languages — allowing non-English speaking business owners to use the platform comfortably.

**How to build:**
Use `next-intl` for internationalization:
```bash
npm install next-intl
```

Create message files for each language and wrap text with `t("key")`.

---

## Feature Comparison vs Competitors

| Feature | MessageFlow | MSG91 | Exotel | Gupshup |
|---|---|---|---|---|
| SMS Bulk | Yes | Yes | Yes | Yes |
| WhatsApp Cloud API | Yes | Yes | Partial | Yes |
| Voice Broadcast | Yes | No | Yes | No |
| Chatbot Builder | Roadmap | Yes | No | Yes |
| Live Inbox | Roadmap | No | No | Yes |
| CSV Import | Roadmap | Yes | Yes | Yes |
| AI Message Writing | Roadmap | No | No | No |
| White Label | Roadmap | No | No | Yes |
| Self-Hosted | Yes | No | No | No |
| Open Source | Yes | No | No | No |

**Key differentiators to focus on:**
1. Self-hosted (no vendor lock-in) — unique in this space
2. AI message suggestions — no competitor has this
3. Unified SMS + WhatsApp + Voice + Email in one dashboard
4. Affordable for small businesses (vs. per-message pricing of competitors)

---

## Implementation Timeline Suggestion

```
Month 1:
  - CSV Contact Import (Week 1–2)
  - Campaign Scheduling (Week 2–3)
  - Security fixes from README_SECURITY.md (Week 3–4)

Month 2:
  - Real-Time Delivery Dashboard (Week 1)
  - WhatsApp Chatbot Builder MVP (Week 2–4)

Month 3:
  - Template Variable Personalization (Week 1)
  - Two-Way WhatsApp Inbox MVP (Week 2–4)

Month 4:
  - Public REST API v1 (Week 1–3)
  - API Documentation (Week 3–4)

Month 5–6:
  - Analytics Dashboard
  - Email Channel
  - Webhook Integration

Month 7+:
  - White Label Support
  - Mobile App
  - AI Message Suggestions
  - A/B Testing
```

---

*Roadmap document — June 2026 | MessageFlow Personal Project*
