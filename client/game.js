const $=s=>document.querySelector(s),canvas=$('canvas'),c=canvas.getContext('2d'),dialog=$('dialog')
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
try{records=JSON.parse(localStorage.getItem('dw2'))||{}}catch{}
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
function drawHazards(X,Y,k){
 for(const p of hazards){
  let a=X(p.x),b=Y(hazardY(p))
  if(a<-60||a>w+60)continue
  c.save()
  c.setLineDash([4,6]);path([[a,Y(194)],[a,Y(350)]],'#ff5d60c9',2);c.setLineDash([])
  c.translate(a,b)
  c.beginPath();c.ellipse(0,0,34*w/screen,34*h/600,0,0,Math.PI*2)
  c.fillStyle='#ff373733';c.fill();c.strokeStyle='#ff5356';c.lineWidth=2;c.stroke()
  c.scale(k,k)
  path([[-24,-9],[0,0],[24,-9]],'#391624',6)
  for(let s of [-1,1])path([[s*22-10,-11],[s*22+10,-11]],'#ff4942',3)
  path([[0,-16],[17,0],[0,16],[-17,0]],'#521329')
  path([[0,-13],[14,0],[0,13],[-14,0]],'#ff393b')
  c.fillStyle='white';c.font='bold 18px Arial';c.textAlign='center';c.fillText('!',0,6)
  c.restore()
 }
}
let w,h,d,bg,seed=5,level=0,x,y,vx,vy,energy,time,dist,targets,auto=false,mode,goal,trail,keys={},used,manual,wind,fx=[],audio,sound=false
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
function circle(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function path(points,color,line=0){c.beginPath();points.forEach(([a,b])=>c.lineTo(a,b));if(line){c.lineWidth=line;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}}
function pine(a,b,s,color){
 c.fillStyle=color;c.fillRect(a-s*.018,b-s,s*.036,s)
 for(let j=1;j<=9;j++){let r=s*j*.022,t=b-s+s*j*.09;path([[a,t-s*.2],[a-r,t],[a,t-r*.3],[a+r,t]],color)}
}
let pad,coins,loot,weather,fullShield,finishing
function setWeather(){
 weather=prefs.weather==='Auto'?['Clear','Rain','Snow','Clear'][region]:prefs.weather
 $('#weatherPick').value=prefs.weather
 $('#weatherPick').options[0].textContent='Auto · '+['Clear','Rain','Snow','Clear'][region]
}
function terrain(a){
 let floor=530+16*Math.sin(a*.017)
 for(let [p,q] of levels[level][1])floor=Math.min(floor,q+31+Math.max(0,Math.abs(a-p)-41)*2.3)
 return Math.min(floor, pad?pad.y+34+Math.max(0,Math.abs(a-pad.x)-68)*1.8:600,353+Math.max(0,a-151)*1.7)
}
// Separate visual random stream keeps the terrain fixed across weather changes.
function randomStream(state){
 return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
}
let precipitation=[]
function prepareWeather(snow){
 const random=randomStream(924713+level*173+(snow?7:0))
 const count=clamp(Math.round(w*h/(snow?2100:1360)),140,1120)
 const scale=prefs.quality==='High'?1:.67
 precipitation=Array.from({length:3},(_,layer)=>{
  const amount=Math.round(count*scale*[.48,.34,.18][layer])
  return Array.from({length:amount},()=>{
   const z=(layer+random())/3
   return {u:random(),v:random(),z,phase:random()*6.283,rate:.48+random()*1.2,
    speed:snow?21+z*58+random()*19:440+z*560+random()*130,
    size:snow?.6+z*z*2.7+random()*.38:5+z*14+random()*4,
    drift:snow?8+random()*20:.18+random()*.045}
  })
 })
}
// Layered value noise is rendered only when scenery changes.
function overcast(snow){
 const random=randomStream(32171+level*709)
 const night=region===3
 let g=c.createLinearGradient(0,0,0,h*.6)
 let colors=night?(snow?['#192c50','#536f98','#9daecb']:['#081528','#253d56','#60788b']):
 snow?['#92b5d6','#dcecf7','#f5fcff']:['#273f58','#678299','#bacbd0']
 colors.forEach((color,i)=>g.addColorStop(i*.5,color))
 c.fillStyle=g;c.fillRect(0,0,w,h)
 const tile=document.createElement('canvas'),tc=tile.getContext('2d')
 c.save();c.imageSmoothingEnabled=true
 for(let octave=0;octave<6;octave++){
  tile.width=6<<octave;tile.height=10<<octave
  let im=tc.createImageData(tile.width,tile.height)
  for(let i=0;i<im.data.length;i+=4){
   const v=random(),q=snow?215:164
   im.data[i]=q;im.data[i+1]=q+16;im.data[i+2]=q+31;im.data[i+3]=v*v*255
  }
  tc.putImageData(im,0,0);c.globalAlpha=(snow?.46:.6)*Math.pow(.62,octave);c.drawImage(tile,0,0,w,h*.62)
 }
 c.restore()
}
function drawWeather(t,snow){
 const wrap=(v,size)=>v-size*Math.floor(v/size)
 const gust=Math.sin(t*.81)*.038+Math.sin(t*1.73)*.014
 c.save();c.lineCap='round'
 for(let layer=0;layer<3;layer++){
  const particles=precipitation[layer]
  c.beginPath()
  for(const p of particles){
   const y0=wrap(p.v*(h+60)+t*p.speed,h+60)-30
   let dx=snow?t*(p.drift-29)+Math.sin(t*p.rate+p.phase)*p.drift+Math.sin(t*.51)*27:
    -t*p.speed*p.drift+p.speed*(.047*Math.cos(t*.81)+.008*Math.cos(t*1.73))
   let x0=wrap(p.u*(w+90)+dx-cam*w/screen*(.08+p.z*.37),w+90)-45
   if(snow){
    let y1=y0+Math.sin(p.phase+t*1.6)*4
    c.moveTo(x0+p.size,y1);c.arc(x0,y1,p.size,0,Math.PI*2)
   }else{
    c.moveTo(x0,y0);c.lineTo(x0-p.size*(p.drift+gust),y0+p.size)
   }
  }
  if(snow){
   c.fillStyle=['#f3faff9c','#ffffffda','#ffffffef'][layer];c.fill()
   if(layer===2){c.strokeStyle='#ffffff32';c.lineWidth=3;c.stroke()}
  }else{
   c.strokeStyle=['#c0dfff44','#cceaff70','#e3f6ff94'][layer]
   c.lineWidth=[.7,1,1.3][layer];c.stroke()
  }
 }
 if(!snow&&!prefs.motion){
  c.beginPath()
  for(const p of precipitation[1]){
   let age=(p.phase+t*1.6)%1
   if(age>.26)continue
   let a=cam+p.u*screen,b=terrain(a)
   if(Math.abs(terrain(a-4)-terrain(a+4))>5)continue
   let u=p.u*w,v=b*h/600,r=age*19
   c.moveTo(u-r,v-Math.sin(age*12)*3);c.lineTo(u-r*.4,v)
   c.moveTo(u+r,v-Math.sin(age*12)*2);c.lineTo(u+r*.5,v)
  }
  c.strokeStyle='#ccedff99';c.lineWidth=1;c.stroke()
 }
 c.restore()
}

function scenery(){
 seed=73+level
 let g=c.createLinearGradient(0,0,0,h)
 const flight=$('#home').hidden,phase=flight?level%6:0
 const snow=flight&&weather==='Snow',rain=flight&&weather==='Rain',wet=snow||rain
 if(flight){
  $('.hud').style.color=region===3||rain?'#fff':'#102b34'
  $('.hud').style.textShadow=region===3||rain?'0 1px 4px #08223899':'none'
 }
 if(wet){
  prepareWeather(snow);overcast(snow)
 }else{
 const palette=[
 ['#85bdca','#ffdfb1','#ffac78'],['#99a2cf','#ffd3d6','#ff967e'],
 ['#54b9c4','#c4eee3','#f4ce82'],['#9f90d5','#ffbe99','#db737c'],
 ['#86c4e7','#e8f1ff','#84d2dd'],['#d4a295','#ffe198','#ff855b']
 ][phase]
 ;[...palette,'#547889','#0b2632'].forEach((v,i)=>g.addColorStop([0,.32,.53,.77,1][i],v))
 c.fillStyle=g;c.fillRect(0,0,w,h)
 let a=w*[.735,.48,.62,.37,.79,.53][phase],b=h*[.29,.33,.2,.29,.24,.36][phase],r=Math.min(w*.09,h*.106)*(1+phase*.04)
 g=c.createRadialGradient(a,b,0,a,b,3*r);g.addColorStop(0,'#ffffd9');g.addColorStop(1,'#ffbd6200');circle(a,b,3*r,g);circle(a,b,r,'#fffad5')
 for(let i=0;i<38;i++){let u=rand()*w,v=(.1+rand()*.34)*h,s=rand()*w*.17;path([[u-s,v],[u,v-rand()*6],[u+s*.7,v],[u+s,v+2]],'#fffbe74a')}
 }
 for(let j=0;j<4;j++){
 let col=snow?['#bdcfdf','#92afc8','#688ca7','#41657f'][j]:rain?['#849aa7','#627e8f','#425f75','#263f56'][j]:['#c49385','#947e80','#576b79','#274957'][j],pts=[]
 let z=0
 for(let i=-5;i<=w+6;i+=4){
 z=z*.9+rand()*7-3.5
 let t=i/w+level*.161,l=h*(.39+j*.093+.056*Math.sin(t*(13+phase)+j*5)+.033*Math.sin(t*26+j*2)+.012*Math.sin(t*58))+z
 pts.push([i,l]);if(j>=2)pine(i,l+4,6+rand()*j*5,col)
 }
 path([...pts,[w,h],[0,h]],col)
 if(snow&&j<2){
  const ridge=pts.map(([u,v],i)=>[u,v+7+11*(1+Math.sin(i*.23+j))+6*Math.cos(i*1.39)])
  path([...pts,...ridge.reverse()],j?'#dbeefa':'#f1f9ff')
 }
 for(let i=1;i<pts.length;i+=4){let [u,v]=pts[i];path([[u,v],pts[Math.min(i+4,pts.length-1)],[u-30,v+rand()*70]],wet?'#deefff24':'#ffdeab17')}
 let fog=c.createLinearGradient(0,h*(.32+j*.09),0,h*(.55+j*.09));fog.addColorStop(0,wet?'#c6e1ef00':'#ffd7ab00');fog.addColorStop(1,wet?'#c6e1ef69':'#ffd7ab68');c.fillStyle=fog;c.fillRect(0,0,w,h)
 }
 if(region&&(!wet||region===3)){
 c.fillStyle=['','#14516e70','#99dcff55','#101942b8'][region];c.fillRect(0,0,w,h)
 if(region===3&&!wet)for(let i=0;i<105;i++)circle(w*rand(),h*rand()*.36,rand()*1.5,'#ffffffaa')
 }
 if(flight){
  let haze={Rain:'#10344b21',Snow:'#eaf6ff12',Fog:'#bdd3ce65',Clear:'#ffffff00'}
  c.fillStyle=haze[weather];c.fillRect(0,0,w,h)
  if(phase===1||phase===4){
   for(let i=0;i<7;i++){
    let u=w*(.06+i*.15),v=h*(.51+.045*Math.sin(i)),z=h*(.08+.045*rand())
    path([[u,v],[u,v+z]],'#40556899',3)
    for(let n=0;n<3;n++){let a=n*2.094+i;path([[u,v],[u+z*.6*Math.cos(a),v+z*.6*Math.sin(a)]],'#415566aa',2)}
   }
  }
  if(phase===2||phase===5){
   for(let i=0;i<45;i++){let u=w*i/44,v=h*(.6-.14*rand());c.fillStyle='#31506880';c.fillRect(u,v,w/42,h*.24);for(let j=0;j<4;j++)c.fillStyle='#ffd99399',c.fillRect(u+4,v+6+j*7,3,2)}
  }
  if(region===3&&!wet)for(let j=0;j<55;j++){
   let u=w*(.3+j*.012),v=h*(.23+.04*Math.sin(j*.15+phase))
   let aurora=c.createLinearGradient(0,v-h*.16,0,v);aurora.addColorStop(0,'#72ffdc00');aurora.addColorStop(1,'#74ffdc39');c.fillStyle=aurora;c.fillRect(u,v-h*.16,w*.012,h*.16)
  }
 }
 bg=document.createElement('canvas');bg.width=canvas.width;bg.height=canvas.height;bg.getContext('2d').drawImage(canvas,0,0)
 if(!$('#home').hidden)return
 rocks=document.createElement('canvas');rocks.width=Math.min(8500,Math.ceil(world*w/screen*d));rocks.height=canvas.height
 paintRocks(rocks.getContext('2d'),world*w/screen)
}
function paintRocks(c,width){
 const snow=weather==='Snow',rain=weather==='Rain'

 
 const path=(pts,col,n=0)=>{c.beginPath();pts.forEach(([a,b])=>c.lineTo(a,b));if(n){c.lineWidth=n;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}}
 const pine=(u,v,r,col)=>{
  for(let i=5;i>=1;i--){
   let apex=v-r+(i-1)*r*.16,base=v-r+i*r*.2,span=r*i*.04
   path([[u,apex],[u-span,base],[u+span,base]],snow?'#274960':col)
   if(snow){
    let y=apex+(base-apex)*.65
    path([[u,apex],[u-span*.73,y],[u,y-span*.22],[u+span*.73,y]],i===1?'#fff':'#c9e2f2')
   }
  }
 }
 c.setTransform(rocks.width/width,0,0,d,0,0)
 let g,rock=[],s=w/screen
 for(let i=0;i<=world;i+=2){
 let u=i*s,v=terrain(i)*h/600
 rock.push([u,v]);if(i%6===0&&(i<78||i>160)&&Math.abs(i-pad.x)>70&&targets.every(p=>Math.abs(i-p.x)>43))pine(u,v+6,Math.min(w,h)*(.018+rand()*.085),'#163743')
 }
 path([...rock,[width,h],[0,h]],snow?'#395a73':'#112f3b')
 for(let i=0;i<rock.length-9;i+=7){let [u,v]=rock[i];path([[u,v],...rock.slice(i+1,i+8),[u+rand()*40-20,v+rand()*180]],snow?(i%2?'#57768e':'#47647b'):i%2?'#294651':'#193944')}
 if(snow){
  const bottom=rock.map(([u,v],i)=>[u,v+6+2*Math.sin(u*.095)+3*Math.sin(i*.27)])
  path([...rock,...bottom.reverse()],'#d7eaf6')
  path(rock,'#f8fdff',5)
 }else path(rock,rain?'#7cabb8':'#52716d',3)
 g=c.createLinearGradient(0,h*.62,0,h);g.addColorStop(0,'#081e2900');g.addColorStop(1,'#061722');c.fillStyle=g;c.fillRect(0,0,width,h)
 for(let i=0;i<width/18;i++)pine(rand()*width,h+15,24+rand()*h*.18,'#071d27')
}
function resize(){w=canvas.clientWidth;h=canvas.clientHeight;cam=clamp(cam,0,world-clamp(w/h*600,560,1150));screen=clamp(w/h*600,560,1150);d=prefs.quality==="High"?Math.min(devicePixelRatio,1.5):.8;canvas.width=w*d;canvas.height=h*d;c.setTransform(d,0,0,d,0,0);scenery()}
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
function stats(){
 $('#progress').style.width=(Math.min(100,100*x/pad.x))+'%'
 $('#reserves').textContent='◆'.repeat(shield)+'◇'.repeat(fullShield-shield)+'  ·  ⚡ '+Math.round(boost)+'%'
 $('#bank').textContent='● '+garage.coins+'   +'+loot
 
 let guide=$('#finishGuide')
 guide.classList.toggle('open',finishing)
 guide.textContent=finishing?'⚑ FINISH  '+(pad.x>=x?'→ ':'← ')+Math.ceil(Math.hypot(pad.x-x,pad.y-y)/10)+' m':'⚑ Finish '+Math.ceil(Math.hypot(pad.x-x,pad.y-y)/10)+' m · '+targets.filter(p=>!p.done).length+' left'
 guide.title=tier?'Manual flight':finishing?'Fly to finish':'Fly to next objective'
 document.querySelectorAll('#map i').forEach((el,i)=>el.classList.toggle('done',targets[i].done))
 let n=targets.filter(p=>p.done).length
 $('#rescued').textContent=n+' / '+targets.length+[' hikers rescued',' supplies delivered',' towers scanned'][job]
 document.querySelectorAll('.dot').forEach((el,i)=>el.classList.toggle('lit',i<n))
 $('#battery').textContent=Math.ceil(energy)+'%';$('#charge').setAttribute('width',energy*.14)
 const seconds=limit?Math.max(0,Math.ceil(limit-time)):Math.floor(time)
 $('#timer').classList.toggle('urgent',!!limit&&seconds<=10)
 if(limit&&seconds<=5&&seconds>0&&seconds!==lastWarning){beep(380);lastWarning=seconds}
 $('#timer').textContent=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
}
let flightInputs=[],flightTicks=0
function start(){flightInputs=[];flightTicks=0;$('#runRules').hidden=true;mode='fly';$('#finishGuide').hidden=false;$('#boost').hidden=false;$('#launch').hidden=true;$('#notice').hidden=false;beep(430)}
function toggle(v){auto=!tier&&v;goal=null;$('#pilot').classList.toggle('on',auto);$('#pilot').setAttribute('aria-pressed',auto)}
function modal(title,body,action,fn,restart=true){
 view='default';$('.extra').innerHTML='';dialog.scrollTop=0;$('h2').textContent=title;$('p').innerHTML=body;$('#again').hidden=!restart;$('#ok').textContent=action;$('#ok').onclick=()=>{dialog.close();fn()};dialog.showModal()
}
$('#campaign').onclick=()=>{
 let prev=mode;mode='map';keys={};boosting=false
 let html=''
 regions.forEach((r,j)=>{
 html+=r+'<div class="grid">'
 for(let i=j*6;i<j*6+6;i++)html+='<button class="'+(i===level?'selected':'')+'" data-id="'+i+'" title="'+names[i]+' · '+jobs[i%3]+'" '+(unlocked(i)?'':'disabled')+'>'+(i+1)+'<span>'+(unlocked(i)?'★'.repeat(stars(i))+'☆'.repeat(3-stars(i)):'—')+'</span></button>'
 html+='</div>'
 })
 modal(tiers[tier]+' missions',html+'Complete a mission to unlock the next one.','Back',()=>mode=prev,false)
 document.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{enter(+b.dataset.id)})
}
function end(win){
 mode='end';beep(win?920:120)
 const base=records[level]??={}
 let entry=tier?(base[tiers[tier]]??={}):base,first=!entry.stars
 let name=used?(manual?'Mixed':'AI'):'Manual',score=time.toFixed(2),r=entry.landing??={},award=1+Number(shield===fullShield)+Number(!used&&energy>25)
 let payout=win?loot+40+bonus()+award*10+(first?50:0):0
 if(win){r[name]=Math.min(r[name]||Infinity,time);entry.stars=Math.max(award,entry.stars||0);garage.coins+=payout;saveGame()}
 let report=(win?'<span style="color:#ffae47;font-size:25px">'+'★'.repeat(award)+'☆'.repeat(3-award)+'</span><br>':'')+name+' flight · '+score+' s · '+Math.round(dist*.1)+' m<br>'+Math.ceil(energy)+'% battery left · '+(fullShield-shield)+' impacts<br><br>Best manual · '+(r.Manual?r.Manual.toFixed(2)+' s':'—')+'<br>Best AI · '+(r.AI?r.AI.toFixed(2)+' s':'—')
 report=(win?'<strong style="color:#77ffdc">⚑ Landed · +'+payout+' coins</strong><br>Pickups '+loot+' · Flight '+(40+bonus()+award*10)+(first?' · First win 50':'')+'<br>':'')+report+'<br>Balance · '+garage.coins+' coins'
 report='<strong>'+tiers[tier]+' · '+names[level]+'</strong><br>'+(limit?(time>=limit?'Deadline missed':Math.max(0,limit-time).toFixed(1)+' s remaining')+'<br>':'')+report
 if(tier)report=report.replace(/<br>Best AI · [^<]+/,'')
 if(win&&level===23){
  const total=names.reduce((n,_,i)=>n+stars(i),0)
  report='<div class="victory">🏆<br>'+['Rescue pilot','Mountain commander','Ace of the Alps'][tier]+'</div>All 24 '+tiers[tier]+' missions cleared · '+total+' / 72 stars<br><br>'+report
 }
 modal(win?(level===23?'Campaign complete':'Mission complete'):failReason?failReason:energy<=0?'Battery depleted':'Drone damaged',report,win?(level===23?'Play from start':'Next mission'):'Try again',()=>{if(win)level=(level+1)%24;enter(level)},win)
 view='end';$('.extra').innerHTML='<button id="endShop">Drone garage</button><button id="backHome">Main menu</button>';$('#endShop').onclick=()=>{home();shop()};$('#backHome').onclick=home
 if(win&&tier&&typeof offerScore==='function')offerScore()
}
function captureInput(){
 const mask=Number(!!(keys.a||keys.arrowleft))+2*!!(keys.d||keys.arrowright)+4*!!(keys.w||keys.arrowup)+8*!!(keys.s||keys.arrowdown)+16*!!(boosting||keys.shift)
 const prev=flightInputs.at(-1),u=goal?.x??null,v=goal?.y??null
 if(!prev||prev[1]!==mask||prev[2]!==u||prev[3]!==v)flightInputs.push([flightTicks,mask,u,v])
 flightTicks++
}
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
function draw(t){
 if(prefs.motion)t=0
 c.drawImage(bg,-cam/world*w*.11,0,w*1.12,h)
 c.drawImage(rocks,cam/world*rocks.width,0,screen/world*rocks.width,rocks.height,0,0,w,h)
 const X=a=>(a-cam)*w/screen,Y=a=>a*h/600,k=clamp(Math.min(w/950,h/520),.65,1.6)
 if(weather==='Rain'||weather==='Snow')drawWeather(t,weather==='Snow')
 else{
 for(let j=0;j<7;j++){let u=w*.43+((j*39+t*9)%(w*.19)),v=h*.25+Math.sin(j*12)*28;path([[u-6,v-3],[u,v],[u+5,v-3]],'#394b50',1.4)}
 for(let j=0;j<(prefs.motion?0:52);j++){let u=(j*313+t*22)%w,v=(j*197)%h*.6+h*.4;circle(u,v+Math.sin(t+j)*6,1.3,'#ffdf9990')}
 }
 if(weather==='Fog')for(let j=0;j<4;j++){
  let z=h*(.35+j*.12+.035*Math.sin(t*.38+j)),g=c.createLinearGradient(0,z-h*.1,0,z+h*.1)
  g.addColorStop(0,'#e7faff00');g.addColorStop(.5,'#e7faff64');g.addColorStop(1,'#e7faff00');c.fillStyle=g;c.fillRect(0,z-h*.1,w,h*.2)
 }
 drawHazards(X,Y,k)
 for(let p of coins)if(!p.taken&&X(p.x)>-30&&X(p.x)<w+30){
  c.save();c.translate(X(p.x),Y(p.y)+3*Math.sin(t*3));c.scale(k,k);c.shadowBlur=12;c.shadowColor='#ffb900'
  circle(0,0,13,'#ffe891');circle(0,0,10,'#e38a12');circle(0,0,8,'#ffc43b')
  c.fillStyle='#965309';c.font='bold 14px Arial';c.textAlign='center';c.fillText('C',0,5);c.restore()
 }
 if(X(pad.x)<w+95){
  c.save();c.translate(X(pad.x),Y(pad.y+34))
  let hue=finishing?'#66ffcc':'#d4dfe6',width=Math.max(40,w/screen*65)
  let halo=c.createLinearGradient(0,-100,0,0);halo.addColorStop(0,'#62ffda00');halo.addColorStop(1,finishing?'#58ffdac9':'#ddecff33')
  c.fillStyle=halo;c.fillRect(-width,-100,2*width,100)
  c.fillStyle='#0b2635';c.fillRect(-width,-6,2*width,17)
  path([[-width,-5],[width,-5]],hue,4)
  for(let n=0;n<14;n++)for(let j=0;j<2;j++)if((n+j)%2===0){c.fillStyle='white';c.fillRect(-width+n*width/7,j*5,width/7,5)}
  let pos=-Math.max(60,86*h/600)
  c.fillStyle='#092a39';c.fillRect(-55,pos-16,110,30);c.textAlign='center';c.font='bold 14px monospace';c.fillStyle=hue;c.fillText(finishing?'⚑ FINISH':'⚑ LOCKED',0,pos+4)
  if(finishing){let z=pos+27+Math.sin(5*t)*5;path([[-10,z],[0,z+9],[10,z]],hue,4)}
  c.restore()
 }
 for(let p of packs)if(!p.taken&&Math.abs(X(p.x)-w/2)<w*.6){
 c.save();c.translate(X(p.x),Y(p.y)+Math.sin(t*3)*3);c.scale(k,k)
 circle(0,0,16,'#153641');c.strokeStyle='#61ffd4';c.lineWidth=2;c.stroke()
 path([[2,-11],[-7,2],[0,2],[-2,11],[7,-2],[1,-2]],'#61ffd4');c.restore()
 }
 for(let p of targets){
 if(X(p.x)<-80||X(p.x)>w+80)continue
 let a=X(p.x),b=Y(p.y+31)
 c.save();c.translate(a,b);c.scale(k,k)
 let color=p.done?'#65f6ca':'#ff692c'
 c.shadowColor=color;c.shadowBlur=13;path([[-18,-2],[18,-2]],color,3)
 if(!p.done){
 if(tier){
  c.save();c.shadowBlur=0;c.strokeStyle='#fffbdecb';c.lineWidth=1.5;c.setLineDash([3,4]);c.beginPath()
  c.ellipse(0,-31*h/600/k,radius*w/screen/k,radius*h/600/k,0,0,Math.PI*2);c.stroke();c.restore()
 }
 let g=c.createLinearGradient(0,-100,0,0);g.addColorStop(0,'#ff692c00');g.addColorStop(1,'#ff753caa');path([[-18,0],[-9,-110],[9,-110],[18,0]],g)
 c.shadowBlur=0
 if(job===1){c.fillStyle='#193445';c.fillRect(-14,-26,28,24);c.fillStyle='#ffbf54';c.fillRect(-11,-23,22,18);c.fillStyle='#673712';c.fillRect(-2,-23,4,18)}
 else if(job===2){path([[-9,0],[0,-36],[9,0]],'#0d293d',4);circle(0,-36,5,'#ff6423')}
 else {path([[-6,-2],[0,-15],[6,-2]],'#102534',4);path([[0,-11],[0,-23]],'#ff7135',9);circle(0,-29,5,'#172936');path([[-5,-26],[5,-26]],'#ffc680',2)
 path([[-5,-14],[-6,-22],[3,-19],[10,-28+Math.sin(t*7)*4]],'#162934',3)}
 }
 c.translate(0,-Math.min(64,h*.10/k)+Math.sin(t*2)*3)
 c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.arc(0,0,18+t*9%9,0,7);c.globalAlpha=.5-(t*9%9)/18;c.stroke();c.globalAlpha=1
 circle(0,0,15,'#fff6d9');circle(0,0,13,color)
 if(p.done)path([[-6,0],[-1,5],[7,-5]],'#123848',3)
 else if(job){c.fillStyle='white';c.font='bold 15px Arial';c.textAlign='center';c.fillText(job===1?'↓':'◎',0,5)
 if(p.hold){c.strokeStyle='#5affdd';c.lineWidth=5;c.beginPath();c.arc(0,0,23,-Math.PI/2,Math.PI*2*p.hold/job-Math.PI/2);c.stroke()}}
 else {path([[-7,0],[7,0]],'white',4);path([[0,-7],[0,7]],'white',4)}
 c.restore()
 }
 if(goal&&mode==='fly'){c.strokeStyle='white';c.beginPath();c.arc(X(goal.x),Y(goal.y),9,0,7);c.stroke()}
 for(let i=1;i<trail.length;i+=3){let [a,b]=trail[i];circle(X(a),Y(b),k*i/14,(boosting||keys.shift)?'#ffb84cc0':'#a4fff89c')}
 if(cool>0){c.strokeStyle='#ff8059';c.lineWidth=2;circle(X(x),Y(y),k*37,'#ff704432');c.stroke()}
 fx.forEach(f=>circle(X(f[0]),Y(f[1]),f[4]*5,'#acfce6'))
 c.save();c.translate(X(x),Y(y)+(mode==='ready'?Math.sin(t*3)*4:0));c.scale(k,k);c.rotate(vx*.0014)
 hull(c,garage.model,garage.paint,t);c.restore()
}
let last=0
let acc=0
function frame(ms){
 const dt=Math.min(.09,(ms-last)/1000);last=ms
 if(mode==='fly'||mode==='ready'){
 clock+=dt;acc+=dt
 while(acc>=1/120){if(mode==='fly'){if(tier)captureInput();step(1/120)};acc-=1/120}
 draw(clock)
 }
 requestAnimationFrame(frame)
}
$('#boost').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);boosting=true}
$('#boost').onlostpointercapture=()=>boosting=false
$('#launch').onclick=start;$('#pilot').onclick=()=>toggle(!auto)
onkeydown=e=>{
 let key=e.key.toLowerCase()
 if(e.target.tagName==='SELECT')return
 if(dialog.open){if(key===' '&&view==='pause'){e.preventDefault();if(!e.repeat)$('#ok').click()}return}
 if(!$('#home').hidden)return
 if(key==='escape'||key===' '){e.preventDefault();if(!e.repeat)mode==='fly'||key==='escape'?pause():start();return}
 if(!tier&&key===(prefs.scheme==='WASD'?'i':'p')&&!e.repeat)toggle(!auto)
 let i=prefs.scheme.toLowerCase().indexOf(key)
 if(i>=0)key='wasd'[i];else if('wasd'.includes(key))return
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key)){e.preventDefault();if(mode==='ready')start()}
 keys[key]=true
}
onkeyup=e=>{let k=e.key.toLowerCase(),i=prefs.scheme.toLowerCase().indexOf(k);keys[i>=0?'wasd'[i]:k]=false}
onblur=()=>{if(mode==='fly')pause()}
function steer(e){
 if(mode!=="ready"&&mode!=="fly")return
 if(mode==="ready")start()
 toggle(false)
 goal={x:cam+e.offsetX/w*screen,y:e.offsetY/h*600}
 if(tier)return
 if(finishing&&Math.abs(goal.x-pad.x)<95&&Math.abs(goal.y-pad.y)<115)goal=pad
 for(let p of targets)if(!p.done&&Math.abs(goal.x-p.x)<42&&goal.y>=p.y-65&&goal.y<=p.y+31)goal=p
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);steer(e)}
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))steer(e)}
