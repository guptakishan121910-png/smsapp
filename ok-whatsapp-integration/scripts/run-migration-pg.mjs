import { readFileSync } from "fs"
import { join, dirname } from "path"
import { fileURLToPath } from "url"
import pkg from "pg"
const { Client } = pkg

const __dirname = dirname(fileURLToPath(import.meta.url))

const migrations = ["00001_init.sql", "00002_seed_data.sql", "00003_wa_charges.sql"]

const DATABASE_URL = process.env.DATABASE_URL
if (!DATABASE_URL) {
  console.error("DATABASE_URL environment variable is required")
  console.error("Example:")
  console.error("  DATABASE_URL='postgresql://postgres:password@db.project.supabase.co:5432/postgres' node scripts/run-migration-pg.mjs")
  process.exit(1)
}

const client = new Client({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false },
})

try {
  await client.connect()
  console.log("Connected to database, running migrations...")

  for (const file of migrations) {
    const filePath = join(__dirname, "..", "supabase", "migrations", file)
    const sql = readFileSync(filePath, "utf8")
    console.log(`Running ${file}...`)
    await client.query(sql)
    console.log(`  ✓ ${file} completed`)
  }

  console.log("\nAll migrations completed successfully!")
} catch (err) {
  console.error("Migration error:", err.message)
  process.exit(1)
} finally {
  await client.end()
}
