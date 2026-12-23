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
 box.innerHTML='<button id="postTime">Post '+seconds(run.ticks)+' to leaderboard</button><div class="hint">Share your generated callsign, drone and time publicly. Controls are sent for replay checks.</div>'
 $('.extra').prepend(box)
 const btn=$('#postTime'),hint=box.querySelector('.hint')
 if(!pilotKey||location.protocol==='file:'){btn.disabled=true;hint.textContent='Open the online game with browser storage enabled to post.';return}
 btn.onclick=async()=>{
  btn.disabled=true;btn.textContent='Checking flight…'
  try{
   const data=await getScores(run.tier,run.level,run)
   btn.textContent='View leaderboard · #'+data.mine.rank
   hint.textContent=callsign(data.pilot)+' · Personal best '+seconds(data.mine.ticks)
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
    return '<tr class="'+(r.pilot===data.pilot?'own':'')+'"><td>'+rank+'</td><td>'+callsign(r.pilot)+'</td><td>'+models[r.drone][0]+'</td><td>'+seconds(r.ticks)+'</td></tr>'
   }).join('')
   out.innerHTML='<div class="ownID">'+callsign(data.pilot)+(data.mine?' · #'+data.mine.rank+' · '+seconds(data.mine.ticks):' · No time posted')+'</div>'+(rows?'<table><tr><th>#</th><th>Pilot</th><th>Drone</th><th>Time</th></tr>'+rows+'</table>':'<div class="emptyBoard"><strong>No times yet</strong><br>Be the first to finish and post a time.</div>')
  }catch{if(version===revision)out.textContent='Scores unavailable. Check your connection and refresh.'}
 }
 a.onchange=b.onchange=$('#reloadScores').onclick=update
 update()
}
$('#leaders').onclick=()=>leaderboard()
