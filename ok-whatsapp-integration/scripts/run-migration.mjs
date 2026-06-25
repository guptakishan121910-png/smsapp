/**
 * Database Migration Script
 * 
 * Run this script to apply migrations to your Supabase database:
 *   node scripts/run-migration.mjs
 * 
 * Prerequisites:
 *   - Node.js 18+
 *   - PostgreSQL client access to your Supabase DB
 *   - Environment variables set in .env.local
 */

import { createClient } from "@supabase/supabase-js"
import { readFileSync } from "fs"
import { join, dirname } from "path"
import { fileURLToPath } from "url"

const __dirname = dirname(fileURLToPath(import.meta.url))

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing environment variables. Ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set.")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false },
})

async function runMigration() {
  console.log("Running migration...")
  
  const sql = readFileSync(join(__dirname, "..", "supabase", "migrations", "00001_init.sql"), "utf8")
  
  // Execute via Supabase REST API
  const { error } = await supabase.rpc("exec_sql", { sql })
  
  if (error) {
    console.error("Migration error:", error.message)
    process.exit(1)
  }
  
  console.log("Migration completed successfully!")
}

runMigration()
