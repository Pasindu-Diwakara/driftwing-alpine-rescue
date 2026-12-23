import './verify-build.mjs'
if (process.env.VERCEL_ENV === 'production' || process.env.DATABASE_URL) {
  await import('./migrate.mjs')
} else {
  console.log('No Neon connection configured. Building game only for local or preview use.')
}
