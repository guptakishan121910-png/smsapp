# Alternative: Run migration via psql

If the automated script doesn't work, run the migration directly using `psql`:

## Option 1: Using psql (recommended)

```bash
# Replace YOUR_PASSWORD with your project's database password from Supabase Dashboard → Project Settings → Database
psql "postgresql://postgres:YOUR_PASSWORD@db.fwzdeuegdlkoxttmgnnw.supabase.co:5432/postgres" -f supabase/migrations/00001_init.sql
```

## Option 2: Using Supabase Dashboard

1. Go to https://supabase.com/dashboard/project/fwzdeuegdlkoxttmgnnw
2. Navigate to **SQL Editor**
3. Open `supabase/migrations/00001_init.sql`
4. Paste and run

## Option 3: Using the Node.js script

```bash
# Install dependencies
npm install

# Run migration
node scripts/run-migration.mjs
```

Note: The `exec_sql` function must be enabled in your Supabase project first.
