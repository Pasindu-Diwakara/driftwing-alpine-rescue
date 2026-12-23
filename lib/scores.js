import {normalizePilot} from './profile.js'
import {verify} from './replay.js'
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
const route=r=>r&&int(r.tier,1,2)&&int(r.level,0,23)
function valid(r){
 if(!route(r)||!int(r.model,0,3)||!int(r.ticks,600,14400)||!Array.isArray(r.parts)||r.parts.length!==3||!r.parts.every(v=>int(v,0,3)))return false
 if(!Array.isArray(r.moves)||!r.moves.length||r.moves.length>r.ticks||r.moves[0]?.[0]!==0)return false
 let last=-1
 for(const a of r.moves){
  if(!Array.isArray(a)||a.length!==4||!int(a[0],last+1,r.ticks-1)||!int(a[1],0,31))return false
  last=a[0]
  if(a[2]===null&&a[3]===null)continue
  if(![a[2],a[3]].every(n=>Number.isFinite(n)&&Math.abs(n)<20000))return false
 }
 return true
}
export const json=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'no-store'}})
async function digest(s){
 let bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))
 return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')
}
export async function handle(req, query){
 const u=new URL(req.url)
 let r={tier:Number(u.searchParams.get('tier')),level:Number(u.searchParams.get('level'))}
 if(!route(r)||!u.searchParams.get('level')?.trim())return json({error:'Choose a valid route.'},400)
 const key=req.headers.get('X-Pilot')||''
 const pilot=/^[a-f0-9-]{36}$/.test(key)?(await digest(key)).slice(0,16):null
 let submitted
 if(req.method==='POST'){
  if(!pilot||req.headers.get('origin')!==u.origin||req.headers.get('content-type')?.split(';')[0]!=='application/json')return json({error:'Open the game to post a time.'},403)
  const size=Number(req.headers.get('Content-Length'))
  if(size>950000)return json({error:'Flight data unavailable.'},413)
  const body=await req.text();if(body.length>950000)return json({},413)
  let data;try{data=JSON.parse(body)}catch{return json({},400)}
  if(data?.action==='profile'){
   if(data.reset===true){
    await query('DELETE FROM public.driftwing_profiles WHERE pilot=$1',[pilot])
    return json({pilot,profile:null})
   }
   const name=normalizePilot(data.name)
   if(!name||!int(data.avatar,0,5))return json({error:'Try another name. Use 1–24 letters or numbers, with spaces, dots, hyphens, underscores or apostrophes.'},422)
   await query(`INSERT INTO public.driftwing_profiles (pilot,display_name,avatar)
     VALUES ($1,$2,$3) ON CONFLICT (pilot) DO UPDATE
     SET display_name=EXCLUDED.display_name,avatar=EXCLUDED.avatar`,[pilot,name,data.avatar])
   return json({pilot,profile:{name,avatar:data.avatar}})
  }
  if(!valid(data)||data.level!==r.level||data.tier!==r.tier||!verify(data))return json({error:'Could not verify this flight. Please fly again.'},422)
  submitted=data.ticks
  const fingerprint=await digest(JSON.stringify([r.tier,r.level,data.model,data.parts,data.moves]))
  // A single conditional upsert prevents a slower concurrent run replacing a best.
  try {
   await query(`INSERT INTO public.driftwing_scores AS s
      (difficulty,mission,pilot,ticks,drone,replay)
      VALUES ($1,$2,$3,$4,$5,$6)
      ON CONFLICT (difficulty,mission,pilot) DO UPDATE
      SET ticks=EXCLUDED.ticks, drone=EXCLUDED.drone, replay=EXCLUDED.replay
      WHERE EXCLUDED.ticks<s.ticks`,
      [r.tier,r.level,pilot,data.ticks,data.model,fingerprint])
  } catch(error) {
   if(error.code==='23505')return json({error:'This flight was already posted.'},409)
   throw error
  }
 }else if(req.method!=='GET')return json({},405)
 // RANK gives tied times equal positions. The pilot key breaks display ties only.
 const board=await query(`WITH ranked AS (
    SELECT pilot,ticks,drone,
      (rank() OVER (ORDER BY ticks))::integer AS rank,
      row_number() OVER (ORDER BY ticks,pilot) AS display_order
    FROM public.driftwing_scores WHERE difficulty=$1 AND mission=$2
   )
   SELECT pilot,ticks,drone,rank,display_name,avatar FROM ranked LEFT JOIN public.driftwing_profiles USING (pilot)
   WHERE display_order<=20 OR pilot=$3 ORDER BY display_order`,
   [r.tier,r.level,pilot])
 const mine=board.find(row=>row.pilot===pilot)??null
 if(submitted&&(!mine||mine.ticks>submitted))return json({error:'This flight was already posted.'},409)
 return json({pilot,rows:board.slice(0,20),mine})
}
