import assert from 'node:assert/strict'
import {handle} from './lib/scores.js'
import {database} from './scripts/database.mjs'
import runs from './test.cjs'
const {db,query}=await database()
const id=crypto.randomUUID(),other=crypto.randomUUID()
async function api(run,player=id,status=200){
 const body=JSON.stringify(run)
 const res=await handle(new Request('https://example.com/api/scores?tier='+(run?.tier??1)+'&level='+(run?.level??0),{method:run?'POST':'GET',headers:{Origin:'https://example.com','Content-Type':'application/json','Content-Length':String(body?.length||0),'X-Pilot':player},body}),query)
 assert.equal(res.status,status,JSON.stringify([run?.tier,run?.level]))
 return res.json()
}
assert.equal((await api()).rows.length,0)
for(const run of runs)assert.equal((await api(run)).mine.ticks,run.ticks)
const a=runs[0]
await api({...a,ticks:a.ticks-1},id,422)
await api({...a,tier:0},id,400)
await api(a,other,409)
await api(a)
const tie={...a,moves:[...a.moves,[a.ticks-1,...a.moves.at(-1).slice(1)]]}
assert.equal((await api(tie,other)).mine.rank,1)
assert.equal((await api()).rows.length,2)
const profile={action:'profile',name:'Pasindu Diwakara',avatar:1}
await api(profile)
await api(profile,other)
const shared=(await api(undefined,other)).rows
assert.equal(shared.length,2)
assert.notEqual(shared[0].pilot,shared[1].pilot)
assert(shared.every(row=>row.display_name===profile.name&&row.avatar===1))
await api({...profile,name:'පසිඳු'})
const renamed=(await api()).mine
assert.equal(renamed.ticks,a.ticks)
assert.equal(renamed.rank,1)
assert.equal(renamed.display_name,'පසිඳු')
assert.equal((await api(undefined,other)).mine.display_name,profile.name)
for(const name of ['<script>', '  ', 'x'.repeat(25), 'f.u.c.k'])await api({...profile,name},id,422)
await api({...profile,avatar:6},id,422)
await api({action:'profile',reset:true})
assert.equal((await api()).mine.display_name,null)
assert.equal((await api()).mine.ticks,a.ticks)
console.log('Profile tagging, filtering, rename, tied scores and reset passed')
console.log('Verified '+runs.length+' replays, duplicate rejection, tie handling, solo best and invalid timing')
for(let i=0;i<23;i++){
 await query('INSERT INTO public.driftwing_scores (difficulty,mission,pilot,ticks,drone,replay) VALUES (1,0,$1,$2,0,$3)',[String(i).padStart(16,'0'),600+i,String(i).padStart(64,'0')])
}
const crowded=await api()
assert.equal(crowded.rows.length,20)
assert.equal(crowded.mine.rank,24)
assert.equal(crowded.rows[0].ticks,600)
assert.equal(crowded.rows[19].ticks,619)
await db.close()
const {checkAdapter}=await import('./test-vercel.mjs')
await checkAdapter(a)
