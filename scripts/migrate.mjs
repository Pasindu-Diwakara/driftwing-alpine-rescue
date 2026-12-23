import { readFileSync } from 'node:fs'
import { neon } from '@neondatabase/serverless'

const url = process.env.DATABASE_URL?.trim()
if (!url) throw Error('Set DATABASE_URL in Vercel for Production, then redeploy.')
try {
  const sql = neon(url)
  const schema = readFileSync(new URL('../database/schema.sql', import.meta.url), 'utf8')
  const statements = schema.split(';').map(s => s.trim()).filter(Boolean)
  await sql.transaction(statements.map(statement => sql.query(statement, [])))
  await sql.query('SELECT difficulty,mission,pilot,ticks,drone,replay FROM public.driftwing_scores LIMIT 0', [])
  console.log('Neon leaderboard schema ready.')
} catch {
  console.error('Database setup failed. Check the Neon connection string, role permissions and project status. See docs/deployment.md.')
  process.exitCode = 1
}
