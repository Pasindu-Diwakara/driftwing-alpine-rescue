import { neon } from '@neondatabase/serverless'
import { handle, json } from '../lib/scores.js'

export default {
  async fetch(request) {
    const url = process.env.DATABASE_URL?.trim()
    if (!url) return json({error:'Leaderboard is not configured on this deployment.'},503)
    try {
      const sql = neon(url)
      return await handle(request, (statement, args) => sql.query(statement, args))
    } catch (e) {
      console.error('Leaderboard request failed', e.code || 'database unavailable')
      return json({error:'Leaderboard unavailable. Please retry.'},503)
    }
  }
}
