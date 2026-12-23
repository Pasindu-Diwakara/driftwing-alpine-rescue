let pilotKey
try{
 pilotKey=localStorage.getItem('dw-pilot')||crypto.randomUUID()
 localStorage.setItem('dw-pilot',pilotKey)
}catch{}
const callsign=id=>id?['Falcon','Eagle','Kite','Owl','Swift','Hawk','Kestrel','Harrier'][parseInt(id[0],16)%8]+'-'+id.slice(-6).toUpperCase():'Guest'
const seconds=ticks=>(ticks/120).toFixed(3)+' s'
async function getScores(k,i,run){
 const response=await fetch('/api/scores?tier='+k+'&level='+i,{
  method:run?'POST':'GET',headers:{'Content-Type':'application/json','X-Pilot':pilotKey||''},
  body:run?JSON.stringify(run):undefined
 })
 const data=await response.json()
 if(!response.ok)throw Error(data.error)
 return data
}
function offerScore(){
 const run={tier,level,model:garage.model,parts:[...garage.parts],moves:flightInputs,ticks:flightTicks}
 const box=document.createElement('div')
 box.className='submitBox'
 box.innerHTML='<button id="postTime">Post '+seconds(run.ticks)+' to leaderboard</button><div class="hint">Share your public pilot name or callsign, drone and time publicly. Controls are sent for replay checks.</div>'
 $('.extra').prepend(box)
 const btn=$('#postTime'),hint=box.querySelector('.hint')
 if(!pilotKey||location.protocol==='file:'){btn.disabled=true;hint.textContent='Open the online game with browser storage enabled to post.';return}
 btn.onclick=async()=>{
  btn.disabled=true;btn.textContent='Checking flight…'
  try{
   const data=await getScores(run.tier,run.level,run)
   btn.textContent='View leaderboard · #'+data.mine.rank
   hint.textContent=pilotLabel(data.pilot,data.mine.display_name,data.mine.avatar)+' · Personal best '+seconds(data.mine.ticks)
   btn.onclick=()=>{home();leaderboard(run.tier,run.level)}
  }catch(e){btn.textContent='Retry submission';hint.textContent=e instanceof TypeError?'Connection interrupted. Try again.':e.message}
  btn.disabled=false
 }
}
function leaderboard(k=tier||1,i=0){
 panel('Leaderboard','<div class="boardFilters"><select aria-label="Ranked difficulty" id="boardTier"><option value="1">Challenge</option><option value="2">Ace</option></select><select aria-label="Mission" id="boardLevel">'+names.map((n,j)=>'<option value="'+j+'">'+String(j+1).padStart(2,'0')+' · '+n+'</option>').join('')+'</select></div><div id="results" aria-live="polite"></div><button id="race"></button><button id="reloadScores">Refresh scores</button><div class="hint">Top 20 · Fastest verified replay per browser. Times include all drone upgrades. Post after landing in Challenge or Ace.</div>',home)
 const a=$('#boardTier'),b=$('#boardLevel'),out=$('#results'),race=$('#race')
 a.value=k;b.value=i
 let revision=0
 async function update(){
  let version=++revision,k=+a.value,i=+b.value,open=!i||stars(i-1,k)
  race.textContent=open?'Fly '+names[i]:'Clear '+names[i-1]+' in '+tiers[k]+' first'
  race.disabled=!open
  race.onclick=()=>{tier=k;try{localStorage.setItem('dw-tier',String(k))}catch{}enter(i)}
  out.textContent='Loading times…'
  try{
   const data=await getScores(k,i)
   if(version!==revision)return
   let rank=1
   const rows=data.rows.map((r,j)=>{
    if(j&&data.rows[j-1].ticks!==r.ticks)rank=j+1
    return '<tr class="'+(r.pilot===data.pilot?'own':'')+'"><td>'+rank+'</td><td>'+pilotCell(r)+'</td><td>'+models[r.drone][0]+'</td><td>'+seconds(r.ticks)+'</td></tr>'
   }).join('')
   out.innerHTML='<div class="ownID"></div>'+(rows?'<table><tr><th>#</th><th>Pilot</th><th>Drone</th><th>Time</th></tr>'+rows+'</table>':'<div class="emptyBoard"><strong>No times yet</strong><br>Be the first to finish and post a time.</div>')
   out.querySelector('.ownID').textContent=pilotLabel(data.pilot,data.mine?data.mine.display_name:pilotProfile?.name,data.mine?data.mine.avatar:pilotProfile?.avatar)+(data.mine?' · Rank '+data.mine.rank+' · '+seconds(data.mine.ticks):' · No time posted')
  }catch{if(version===revision)out.textContent='Scores unavailable. Check your connection and refresh.'}
 }
 a.onchange=b.onchange=$('#reloadScores').onclick=update
 update()
}
$('#leaders').onclick=()=>leaderboard()

// Names are display labels only. The existing private browser key owns the runs.
const emblems=['🦅','🦊','🐺','🦉','🐯','🐼']
const animals=['Eagle','Fox','Wolf','Owl','Tiger','Panda']
let pilotProfile,profileSeen=false
try{
 const stored=JSON.parse(localStorage.getItem('dw-profile-v1'))
 if(stored?.key===pilotKey){pilotProfile=stored.profile;profileSeen=true}
}catch{}
function rememberPilot(profile){
 pilotProfile=profile
 try{localStorage.setItem('dw-profile-v1',JSON.stringify({key:pilotKey,profile}))}catch{}
}
function pilotLabel(id,name,avatar){
 if(!name)return callsign(id)
 return (emblems[avatar]||'')+' '+name+' #'+id.slice(-6).toUpperCase()
}
function pilotCell(row){
 const el=document.createElement('bdi')
 el.className='pilotCell'
 el.textContent=row.display_name?(emblems[row.avatar]||'')+' '+row.display_name:callsign(row.pilot)
 if(row.display_name){
  const tag=document.createElement('small')
  tag.textContent='#'+row.pilot.slice(-6).toUpperCase()
  el.append(tag)
 }
 el.title='Pilot ID '+row.pilot
 return el.outerHTML
}
function pilotEditor(back,first=false){
 let avatar=pilotProfile?.avatar??0
 panel(first?'Enter your pilot name':'Pilot profile',`
  <span class="pilotNote">Choose a nickname or your name. Saving makes it public on all your past and future scores from this browser.</span>
  <label for="pilotName">Pilot name <small>1–24 characters</small></label>
  <input id="pilotName" type="text" placeholder="Your name or callsign" autocomplete="off" dir="auto" spellcheck="false">
  <div class="badges" role="group" aria-label="Choose an avatar">${emblems.map((icon,i)=>'<button aria-label="'+animals[i]+'">'+icon+'</button>').join('')}</div>
  <div id="profileError" role="alert"></div>
  <button id="savePilot" class="launch">Save pilot profile</button>
  ${pilotProfile?'<button id="resetPilot">Restore generated callsign</button>':''}`,()=>{
    if(first)rememberPilot(null)
    back()
  })
 const input=$('#pilotName'),save=$('#savePilot'),reset=$('#resetPilot'),err=$('#profileError')
 const buttons=[...dialog.querySelectorAll('.badges button')]
 function select(i){
  avatar=i
  buttons.forEach((button,n)=>button.setAttribute('aria-pressed',String(i===n)))
 }
 buttons.forEach((button,i)=>button.onclick=()=>select(i))
 select(avatar)
 input.value=pilotProfile?.name||''
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();save.click()}}
 $('#ok').textContent=first?'Skip · Use generated callsign':'Cancel'
 async function submit(remove){
  if(!remove&&!input.value.trim()){err.textContent='Enter a name or use your generated callsign.';input.focus();return}
  if(!pilotKey||location.protocol==='file:'){err.textContent='Open the online game with browser storage enabled.';return}
  const controls=dialog.querySelectorAll('button,input')
  controls.forEach(el=>el.disabled=true)
  err.textContent='Saving…'
  try{
   const data=await getScores(1,0,{action:'profile',reset:remove,name:input.value,avatar})
   if(!Object.hasOwn(data,'profile'))throw Error('Profile service unavailable.')
   rememberPilot(data.profile)
   controls.forEach(el=>el.disabled=false)
   dialog.close();back()
  }catch(e){
   controls.forEach(el=>el.disabled=false)
   err.textContent=e instanceof TypeError||e instanceof SyntaxError?'Could not connect. Retry or go back.':e.message
  }
 }
 save.onclick=()=>submit(false)
 if(reset)reset.onclick=()=>submit(true)
}
if(!profileSeen&&pilotKey&&location.protocol!=='file:')pilotEditor(home,true)
