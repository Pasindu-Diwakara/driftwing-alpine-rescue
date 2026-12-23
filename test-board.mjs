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
