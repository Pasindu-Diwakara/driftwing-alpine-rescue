// Test the production entry point and Neon client against an isolated in-process
// Postgres. Replace only the HTTP transport. No requests go to a cloud database.
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { neonConfig } from '@neondatabase/serverless'
import scores from './api/scores.js'

export async function checkAdapter(run) {
 const db = new PGlite()
 const original=process.env.DATABASE_URL
 const oldFetch=neonConfig.fetchFunction
 let calls=0
 async function execute({query,params}){
   const result=await db.query(query,params)
   return {fields:result.fields,rows:result.rows.map(row=>result.fields.map(f=>String(row[f.name]))),rowCount:result.rows.length}
 }
 neonConfig.fetchFunction=async (url,init)=>{
   calls++
   const request=JSON.parse(init.body)
   if(request.queries){
     const results=[]
     for(const statement of request.queries)results.push(await execute(statement))
     return Response.json({results})
   }
   return Response.json(await execute(request))
 }
 const key=crypto.randomUUID()
 const endpoint='https://driftwing.example/api/scores?tier=1&level=0'
 const request=body=>new Request(endpoint,{method:body?'POST':'GET',headers:{'X-Pilot':key,'Origin':'https://driftwing.example','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})
 try{
  delete process.env.DATABASE_URL
  assert.equal((await scores.fetch(request())).status,503)
  process.env.DATABASE_URL='postgresql://test:local@ep-demo.example.invalid/test?sslmode=require'
  await import('./scripts/migrate.mjs?first')
  await import('./scripts/migrate.mjs?again')
  assert.equal((await scores.fetch(request())).status,200)
  const posted=await scores.fetch(request(run))
  assert.equal(posted.status,200)
  const result=await (await scores.fetch(request())).json()
  assert.equal(result.mine.ticks,run.ticks)
  assert.equal(result.rows.length,1)
  assert.equal(result.mine.rank,1)
  assert(calls>=6)
  console.log('Vercel handler and Neon driver passed with local Postgres transport')
 }finally{
  if(original===undefined)delete process.env.DATABASE_URL
  else process.env.DATABASE_URL=original
  neonConfig.fetchFunction=oldFetch
  await db.close()
 }
}
