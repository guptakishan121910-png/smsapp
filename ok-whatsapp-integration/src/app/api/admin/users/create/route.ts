import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { createServerSupabaseClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient()
  const { data: { user: caller } } = await supabase.auth.getUser()
  if (!caller) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", caller.id)
    .single()

  if (!profile || (profile.role !== "admin" && profile.role !== "reseller")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { email, full_name, phone, role, account_type, credits } = await request.json()

  if (!email || !full_name) {
    return NextResponse.json({ error: "Email and full name are required" }, { status: 400 })
  }

  if (profile.role === "reseller" && role === "admin") {
    return NextResponse.json({ error: "Resellers cannot create admin users" }, { status: 403 })
  }

  const adminClient = createAdminClient()

  const tempPassword = Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map((b) => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*"[b % 72])
    .join("")

  const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
    email,
    password: tempPassword,
    email_confirm: true,
  })
  if (authError) {
    return NextResponse.json({ error: authError.message }, { status: 400 })
  }
  if (!authData.user) {
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 })
  }

  const { error: profileError } = await adminClient.from("profiles").insert({
    id: authData.user.id,
    email,
    full_name,
    phone: phone || null,
    role,
    account_type: account_type || "prepaid",
    credits: credits || 0,
    parent_id: profile.role === "reseller" ? caller.id : null,
  })
  if (profileError) {
    await adminClient.auth.admin.deleteUser(authData.user.id)
    return NextResponse.json({ error: profileError.message }, { status: 400 })
  }

  return NextResponse.json({
    success: true,
    user_id: authData.user.id,
    temp_password: tempPassword,
  })
}
