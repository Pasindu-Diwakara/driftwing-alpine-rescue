// Generated from client game logic. Run npm run build after edits.
// Verification is synchronous. No client code or arbitrary script is evaluated.
export function verify(run){
 const node={options:[{}],style:{},classList:{toggle(){},remove(){}},setAttribute(){}}
 const $=()=>node,dialog={close(){}},prefs={assist:false}
 const stats=()=>{},resize=()=>{},beep=()=>{},setWeather=()=>{}
 let won=false
 function end(value){mode='end';won=value}
 const names='Amber Ridge|Echo Pass|Cedar Run|Sunset Gap|Copper Falls|Eagle Peak|Rain Valley|Moss Canyon|Cloud Forest|Flood Basin|Storm Crag|Thunder Pass|Frost Line|Crystal Lake|Ice Shelf|White Gorge|North Face|Glacier Run|Moonrise|Starfall|Night Watch|Dark Hollow|Aurora Pass|Last Light'.split('|')
const regions=['Sunset Range','Monsoon Valley','Frozen Heights','Midnight Peaks']
const jobs=['Rescue','Supply drop','Survey']
const levels=names.map((name,i)=>{
 let pts=[],a=160
 for(let j=0;j<5+Math.floor(i/4);j++){
 a+=j===0?220:355+(i*71+j*103)%193
 pts.push([a,245+(i*51+j*117+140)%176])
 }
 return [name,pts]
})
let world,cam,rocks,region,job,packs,shield,cool,boosting,boost,records={},screen=1000,clock=0,lastStats=0

const tiers=['Relaxed','Challenge','Ace']
let tier=0,limit=0,hazards=[],radius=36,failReason='',lastWarning=0
function campaign(i,k=tier){return k===0?records[i]:records[i]?.[tiers[k]]}
const stars=(i,k=tier)=>campaign(i,k)?.stars||0
const unlocked=i=>i===0||stars(i-1)>0
const bonus=()=>[0,25,60][tier]
function prepareRun(){
 toggle(tier===0&&prefs.assist)
 const progress=level/23
 if(tier)shield=fullShield=tier===2?1:Math.max(1,armor()-1)
 failReason='';lastWarning=0
 radius=tier===0?36:Math.round((tier===1?36:30)-progress*6)
 // Travel and compulsory hold time are budgeted separately.
 const travel=(pad.x-119)/136
 const slack=tier===1?2.22-progress*.76:1.68-progress*.52
 limit=tier?Math.ceil(travel*slack+targets.length*(job+(tier===1?1.05:.65))+3):0
 hazards=[]
 const count=tier===0?0:Math.min(targets.length,Math.floor(level/3)+(tier===2?2:0))
 for(let i=0;i<count;i++){
  const ix=Math.floor((i+.5)*targets.length/count)
  const a=targets[ix],b=targets[ix+1]||pad
  hazards.push({x:(a.x+b.x)*.5,phase:i*1.97+level*.7,rate:1.1+progress*.85+tier*.17})
 }
 $('#pilot').hidden=!!tier;$('#autoHint').hidden=!!tier
 $('#finishGuide').disabled=!!tier
 $('#runRules').hidden=false
 $('#runRules').textContent=tier?tiers[tier]+' · '+limit+'s · '+(tier===2?'One hit ends flight':fullShield+' hits')+(count?' · Dodge red drones':''):'Relaxed · No countdown'
 $('#timer').classList.toggle('timed',!!tier)
 $('#timer').classList.remove('urgent')
}
function hazardY(p){return 272+78*Math.sin(time*p.rate+p.phase)}

let w,h,d,bg,seed=5,level=0,x,y,vx,vy,energy,time,dist,targets,auto=false,mode,goal,trail,keys={},used,manual,wind,fx=[],audio,sound=false
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))

let pad,coins,loot,weather,fullShield,finishing

function terrain(a){
 let floor=530+16*Math.sin(a*.017)
 for(let [p,q] of levels[level][1])floor=Math.min(floor,q+31+Math.max(0,Math.abs(a-p)-41)*2.3)
 return Math.min(floor, pad?pad.y+34+Math.max(0,Math.abs(a-pad.x)-68)*1.8:600,353+Math.max(0,a-151)*1.7)
}
// Separate visual random stream keeps the terrain fixed across weather changes.

function init(){
 region=Math.floor(level/6);job=level%3;world=levels[level][1].at(-1)[0]+510;pad={x:world-125,y:315};cam=cool=0;shield=fullShield=armor();boost=100;boosting=false;keys={}
 mode='ready';x=119;y=288;vx=vy=time=dist=wind=0;energy=100;goal=null;trail=[];fx=[];used=manual=false
 targets=levels[level][1].map(([x,y])=>({x,y,done:false,hold:0}))
 packs=targets.slice(1).map((p,i)=>({x:(p.x+targets[i].x)/2,y:195+((level+i)*57)%145,taken:false}))
 prepareRun();setWeather();finishing=false;loot=0
 coins=targets.map((p,i)=>({x:p.x-140,y:215+(i*31+level*19)%90,taken:false}))
 $('#map').innerHTML='<div id="progress"></div>'+targets.map(p=>'<i style="left:'+100*p.x/pad.x+'%"></i>').join('')
 $('#finishGuide').hidden=true
 $('.mission').innerHTML='<i class="dot"></i>'.repeat(targets.length)+'<span id="rescued"></span>'
 $('#sector').textContent='MISSION '+String(level+1).padStart(2,'0')+' / 24 · '+tiers[tier].toUpperCase()
 $('#title').textContent=levels[level][0]
 $('#brief').textContent=['Reach the hikers at orange beacons.','Hover 1 second to drop each supply crate.','Scan each tower by hovering for 2 seconds.'][job]
 $('.hud').style.color=region===3?'#fff':'#102b34';$('#sector').style.color='inherit'
 $('#boost').hidden=true
 $('#launch').hidden=false;$('#notice').hidden=true;dialog.close();resize();stats()
}

function toggle(v){auto=!tier&&v;goal=null;$('#pilot').classList.toggle('on',auto);$('#pilot').setAttribute('aria-pressed',auto)}

function step(dt){
 time+=dt
 if(limit&&time>=limit){time=limit;failReason='Time’s up';stats();end(false);return}
 wind=(16+level*3)*Math.sin(time*1.6)+region*8*Math.cos(time*.7);cool=Math.max(0,cool-dt)
 if(tier)wind+=tier*(12+level*3.2)*Math.sin(time*2.8+level)
 let dx=+!!(keys.d||keys.arrowright)-!!(keys.a||keys.arrowleft),dy=+!!(keys.s||keys.arrowdown)-!!(keys.w||keys.arrowup)
 if(dx||dy)toggle(false)
 let aim=goal
 if(auto||goal===pad||targets.includes(goal)){
 if(auto)used=true;else manual=true
 const range=p=>Math.hypot(p.x-x,p.y-y)
 let p=auto?finishing?pad:targets.filter(p=>!p.done).sort((a,b)=>range(a)-range(b))[0]:goal
 let top=p.y
 for(let i=Math.min(x,p.x);i<=Math.max(x,p.x);i+=9)top=Math.min(top,terrain(i)-38)
 aim={x:y>top+28?x:p.x,y:top}
 }else manual=true
 if(aim){dx=(aim.x-x)/44;dy=(aim.y-y)/44}
 let norm=Math.max(1,Math.hypot(dx,dy))
 let turbo=!auto&&(boosting||keys.shift)&&boost>1
 boost=clamp(boost+dt*(turbo?-31:9*(1+.35*garage.parts[2])),0,100)
 let vmax=(turbo?215:auto?115:136)*speedFactor()
 let ease=1-Math.exp(-dt*8)
 vx+=(dx/norm*vmax+wind/8-vx)*ease;vy+=(dy/norm*vmax-vy)*ease
 x=clamp(x+vx*dt,14,world-14);y=clamp(y+vy*dt,130,590)
 if(cool<=0)for(const p of hazards){
  if(Math.hypot(p.x-x,hazardY(p)-y)<34){
   shield--;cool=1.6;beep(125);vx*=-.25;goal=null
   if(!shield)failReason='Drone collision'
   break
  }
 }
 if(y>terrain(x)-12){
 if(cool<=0){shield--;cool=1.6;beep(135)}
 y=terrain(x)-14;vy=-90;vx*=-.28;goal=null
 }
 cam+=(clamp(x-screen*.27,0,world-screen)-cam)*(1-Math.exp(-5*dt))
 let speed=Math.hypot(vx,vy);dist+=speed*dt;energy=Math.max(0,energy-dt*(.54+speed*.005+(turbo?.6:0))/endurance())
 trail.push([x,y]);if(trail.length>52)trail.shift()
 for(let p of coins)if(!p.taken&&Math.hypot(p.x-x,p.y-y)<38){p.taken=true;loot+=10;beep(1200)}
 for(let p of packs)if(!p.taken&&Math.hypot(p.x-x,p.y-y)<31){p.taken=true;energy=Math.min(100,energy+18);boost=100;beep(1040)}
 for(let p of targets)if(!p.done){
 if(Math.hypot(p.x-x,p.y-y)>=radius){p.hold=0;continue}
 p.hold+=dt
 if(p.hold<job)continue
 p.done=true;beep(720);for(let j=0;j<32;j++)fx.push([p.x,p.y,rand()*140-70,rand()*140-80,.65])
 }
 if(!finishing&&targets.every(p=>p.done)){
  finishing=true;$('#brief').textContent='All clear! Fly into the green finish zone.'
  if(goal&&targets.includes(goal))goal=null
  beep(890);stats()
 }
 fx=fx.filter(f=>{f[0]+=dt*f[2];f[1]+=dt*f[3];return(f[4]-=dt)>0})
 if(time-lastStats>.085||time<lastStats){
 lastStats=time
 let p=targets.find(p=>!p.done)
 $('#notice').textContent=(auto?'AI':'Manual')+' · '+Math.round(speed*.1)+' m/s · '+(p?(p.hold>0?'Hold '+Math.ceil((job-p.hold)*10)/10+'s':(p.x>x?'→ ':'← ')+Math.round(Math.hypot(p.x-x,p.y-y)*.1)+' m'):'Fly to green pad')
 stats()
 }
 if(shield<=0||energy<=0)end(false)
 else if(finishing&&Math.hypot(pad.x-x,pad.y-y)<43)end(true)
}

const models=[
 ['Kestrel','Balanced rescue drone',0,1,1,0],
 ['Swift','Lightweight racing frame',240,1.2,.96,0],
 ['Atlas','Armored long-range carrier',380,.95,1.28,1],
 ['Peregrine','High-speed rescue jet',650,1.28,1.15,1]
]
const paints=[
 ['Arctic','#f5f6ec','#ff7137',0],['Lagoon','#52fadd','#116f91',65],
 ['Solar','#ffbf32','#f65526',90],['Orchid','#d5acff','#8b36fd',110],
 ['Stealth','#47546a','#a0ff58',130],['Crimson','#ff5156','#ffe0a3',150]
]
const parts=[['Motors','+8% flight speed'],['Battery','+12% endurance'],['Turbo','+35% boost recovery']]
const garage=records.fleet??={coins:100,model:0,paint:0,models:[0],paints:[0],parts:[0,0,0]}
const model=()=>models[garage.model]
const speedFactor=()=>model()[3]*(1+.08*garage.parts[0])
const endurance=()=>model()[4]*(1+.12*garage.parts[1])
const armor=()=>3+model()[5]

 tier=run.tier;level=run.level;garage.model=run.model;garage.parts=run.parts
 init();mode='fly'
 if(run.ticks>limit*120)return false
 let index=0
 for(let tick=0;tick<run.ticks;tick++){
  let input=run.moves[index]
  if(input&&input[0]===tick){
   let [,mask,gx,gy]=input
   keys={a:mask&1,d:mask&2,w:mask&4,s:mask&8,shift:mask&16}
   goal=gx===null?null:{x:gx,y:gy}
   index++
  }
  step(1/120)
  if(mode==='end')return won&&tick+1===run.ticks&&index===run.moves.length
 }
 return false
}
