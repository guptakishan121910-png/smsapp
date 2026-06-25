import { NextResponse } from "next/server"
import { createServerSupabaseClient } from "@/lib/supabase/server"
import { WhatsAppApiService } from "@/lib/api/whatsapp-api"

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { campaign_id, recipients, message } = await request.json()

  if (!campaign_id || !recipients?.length || !message) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
  }

  const { data: campaign } = await supabase
    .from("wa_campaigns")
    .select("*")
    .eq("id", campaign_id)
    .eq("user_id", user.id)
    .single()

  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 })
  }

  const { data: waAccount } = await supabase
    .from("wa_accounts")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle()

  if (!waAccount?.phone_number_id || !waAccount?.access_token) {
    return NextResponse.json({ error: "WhatsApp account not configured" }, { status: 400 })
  }

  const waService = new WhatsAppApiService({
    phoneNumberId: waAccount.phone_number_id,
    businessAccountId: waAccount.business_account_id,
    accessToken: waAccount.access_token,
  })

  const results = await Promise.allSettled(
    recipients.map(async (number: string) => {
      try {
        await waService.sendMessage({
          type: "text",
          to: number,
          text: { body: message },
        })
        return { number, status: "sent" as const }
      } catch {
        return { number, status: "failed" as const }
      }
    })
  )

  const sentNumbers: string[] = []
  const failedNumbers: string[] = []

  for (const r of results) {
    if (r.status === "fulfilled") {
      if (r.value.status === "sent") sentNumbers.push(r.value.number)
      else failedNumbers.push(r.value.number)
    }
  }

  if (sentNumbers.length > 0) {
    await supabase
      .from("wa_campaign_messages")
      .update({ status: "sent" })
      .eq("campaign_id", campaign_id)
      .in("number", sentNumbers)
  }
  if (failedNumbers.length > 0) {
    await supabase
      .from("wa_campaign_messages")
      .update({ status: "failed" })
      .eq("campaign_id", campaign_id)
      .in("number", failedNumbers)
  }

  const sent = sentNumbers.length
  const failed = failedNumbers.length
  const finalStatus = failed === 0 ? "completed" : sent > 0 ? "failed" : "failed"
  await supabase
    .from("wa_campaigns")
    .update({ status: finalStatus })
    .eq("id", campaign_id)

  return NextResponse.json({ sent, failed, total: recipients.length })
}
