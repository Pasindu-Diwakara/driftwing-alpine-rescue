// All preferences, stars and times stay in the current browser.
const defaults={weather:'Auto',music:34,effects:60,muted:false,motion:false,quality:'High',scheme:'WASD',track:'First light',assist:false}
let prefs={...defaults}
try{Object.assign(prefs,JSON.parse(localStorage.getItem('dw-options')))}catch{}
let musicBus,fxBus,beat=0,scheduled=0,backAction,view
function applyPrefs(){
 try{localStorage.setItem('dw-options',JSON.stringify(prefs))}catch{}
 document.body.classList.toggle('reduced',prefs.motion)
 const silent=prefs.muted||!prefs.music||!audio||audio.state!=='running'
 $('#muteLine').style.display=silent?'':'none'
 $('#music').title=silent?'Play music':'Mute music'
 $('#music').setAttribute('aria-label',$('#music').title)
 $('#waves').setAttribute('d',prefs.effects?'M15 8q3 3 0 6m2-9q6 6 0 12':'m15 9 5 5m0-5-5 5')
 $('footer kbd').textContent=prefs.scheme==='WASD'?'W A S D':'I J K L'
 if(audio){
  musicBus.gain.setTargetAtTime(prefs.muted||document.hidden?0:prefs.music/100,audio.currentTime,.06)
  fxBus.gain.setTargetAtTime(prefs.effects/100,audio.currentTime,.02)
 }
}
function unlockAudio(){
 if(!window.AudioContext)return
 if(!audio){
  audio=new AudioContext()
  musicBus=audio.createGain();fxBus=audio.createGain()
  musicBus.connect(audio.destination);fxBus.connect(audio.destination)
  audio.onstatechange=applyPrefs
  applyPrefs();setInterval(scoreMusic,140)
 }
 if(audio.state==='suspended')audio.resume().catch(()=>{})
}
function note(freq,at,duration,gain,bus,type='sine',attack=.04){
 let o=audio.createOscillator(),g=audio.createGain()
 o.type=type;o.frequency.value=freq;o.connect(g);g.connect(bus)
 g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(gain,at+attack)
 g.gain.exponentialRampToValueAtTime(.0001,at+duration)
 o.start(at);o.stop(at+duration+.01)
}
function scoreMusic(){
 if(document.hidden||prefs.muted||!prefs.music||audio.state!=='running')return
 const night=prefs.track==='Night patrol',tempo=night?.32:.42
 scheduled=Math.max(scheduled,audio.currentTime+.03)
 while(scheduled<audio.currentTime+.48){
  let chord=(night?[[45,52,60,64],[41,48,57,60],[48,55,60,64],[43,50,59,62]]:[[50,57,66,69],[45,52,61,64],[47,54,62,66],[43,50,59,62]])[Math.floor(beat/8)%4]
  const hz=m=>440*Math.pow(2,(m-69)/12)
  if(beat%8===0)for(let m of chord)note(hz(m),scheduled,tempo*11,.088,musicBus,'sine',.6)
  let key=chord[[0,2,1,3,2,1,3,1][beat%8]]
  note(hz(key+12),scheduled,1.45,beat%2?.046:.072,musicBus,night?'triangle':'sine')
  if(beat%4===0)note(hz(chord[0]-12),scheduled,1.85,.13,musicBus)
  scheduled+=tempo;beat++
 }
}
function beep(f){if(audio&&prefs.effects)note(f,audio.currentTime,.28,.11,fxBus,'sine',.008)}
document.addEventListener('visibilitychange',applyPrefs)
document.addEventListener('click',e=>{
 if(e.target.closest('button')&&!e.target.closest('#music')){
  unlockAudio();beep(510)
 }
},true)
$('#music').onclick=()=>{
 let wasPlaying=audio?.state==='running'&&!prefs.muted&&prefs.music>0
 unlockAudio();prefs.muted=!!wasPlaying;prefs.music||=34;applyPrefs()
}
$('#sound').onclick=()=>{prefs.effects=prefs.effects?0:60;applyPrefs();beep(600)}
$('#sound').title='Toggle sound effects'
$('#full').hidden=!document.fullscreenEnabled
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('#full').hidden=true}}
function enter(i){
 document.body.classList.remove('home');$('#home').hidden=true
 level=i;init()
}
function home(){
 mode='home';dialog.close();keys={};boosting=false;goal=null
 document.body.classList.add('home');$('#home').hidden=false
 const count=names.filter((_,i)=>stars(i)).length
 $('#tierName').textContent=tiers[tier]
 $('#wallet').textContent='● '+garage.coins+' coins'
 $('#playText').textContent=count===24?'Replay campaign':count?'Continue campaign':'Start campaign'
 $('#complete').textContent=tiers[tier].toUpperCase()+' · '+count+' / 24 MISSIONS   ·   '+names.reduce((v,_,i)=>v+stars(i),0)+' / 72 ★'
 level=0;region=0;world=levels[0][1].at(-1)[0]+220;targets=[]
 resize();drawMenu()
}
function drawMenu(){
 c.drawImage(bg,0,0,w,h)
 c.fillStyle='#092433'
 const points=[]
 for(let i=0;i<=w+5;i+=5){
  let y=h*(.84+.045*Math.sin(i/w*8)+.045*Math.sin(i/w*19))
  points.push([i,y]);pine(i,y+2,(.05+.035*(1+Math.sin(i*13))+.018*Math.sin(i*.11))*h,'#0c2a37')
 }
 path([...points,[w,h],[0,h]],'#0c2a37')
}
function panel(title,body,back){
 view='panel';backAction=back
 modal(title,body,'Back',back,false)
}
function settings(back){
 const slider=(id,name,val=prefs[id])=>'<label>'+name+' <output id="'+id+'Value">'+val+'%</output><input type="range" aria-label="'+name+'" id="'+id+'" min="0" max="100" value="'+val+'"></label>'
 const check=(id,name)=>'<label>'+name+'<input id="'+id+'" type="checkbox" '+(prefs[id]?'checked':'')+'></label>'
 const select=(id,name,items)=>'<label>'+name+'<select id="'+id+'">'+items.map(v=>'<option '+(prefs[id]===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
 panel('Settings','<button id="editPilot">Pilot profile</button>'+slider('musicLevel','Music',prefs.music)+check('muted','Mute music')+select('track','Soundtrack',['First light','Night patrol'])+slider('effects','Sound effects')+select('weather','Weather',['Auto','Clear','Rain','Snow','Fog'])+select('quality','Graphics',['High','Performance'])+check('motion','Reduce motion')+check('assist','Relaxed autopilot')+'<button id="restore">Restore defaults</button>',back)
 $('#editPilot').onclick=()=>pilotEditor(()=>settings(back))
 for(let field of dialog.querySelectorAll('input,select'))field.oninput=()=>{
  unlockAudio()
  let id=field.id==='musicLevel'?'music':field.id
  prefs[id]=field.type==='range'?+field.value:field.type==='checkbox'?field.checked:field.value
  if(field.type==='range')$('#'+field.id+'Value').textContent=field.value+'%'
  if(id==='music'){prefs.muted=false;$('#muted').checked=false}
  if(id==='track'){beat=0;scheduled=audio?.currentTime||0}
  applyPrefs()
  if(id==='effects')beep(700)
  if(id==='weather'||id==='quality'||id==='motion')refresh()
 }
 $('#restore').onclick=()=>{prefs={...defaults};applyPrefs();refresh();settings(back)}
}
function controls(back){
 panel('Controls','<label>Keyboard<select id="scheme"><option>WASD</option><option>IJKL</option></select></label><div class="line">Move <strong>Arrow keys or chosen keys</strong></div><div class="line">Boost <kbd>Shift</kbd></div><div class="line">Autopilot <kbd id="shortcut"></kbd></div><div class="line">Pause or resume <kbd>Space / Esc</kbd></div><br>Drag to steer or use the keyboard. In Relaxed you can tap a beacon to approach it. Timed modes disable autopilot and route guidance. Avoid red drones and their moving rings. Hold Boost for extra speed. Movement takes over from autopilot.<br><br>Reach hikers, hover one second for deliveries or two seconds to scan towers. Green pickups restore energy. Finish all objectives, then fly into the green FINISH zone. Relaxed allows guided landing. Challenge removes one shield. Ace ends on the first hit. Gold coins are banked on landing.<br><br>Earn stars for completing the route, taking no damage and flying manually with over 25% battery left.',back)
 $('#scheme').value=prefs.scheme
 $('#scheme').onchange=()=>{prefs.scheme=$('#scheme').value;applyPrefs();$('#shortcut').textContent=$('#autoKey').textContent=prefs.scheme==='WASD'?'I':'P'}
 $('#scheme').onchange()
}
function logs(){
 const fmt=n=>n?n.toFixed(2)+'s':'—'
 let rows=names.map((name,i)=>{let r=campaign(i)?.landing||{};if(tier)return '<tr><td>'+name+'</td><td>'+fmt(r.Manual)+'</td><td>'+stars(i)+' / 3</td></tr>';return '<tr><td>'+String(i+1).padStart(2,'0')+' '+name+'</td><td>'+fmt(r.Manual)+'</td><td>'+fmt(r.AI)+'</td><td>'+fmt(r.Mixed)+'</td></tr>'}).join('')
 if(tier)return panel(tiers[tier]+' records','Best manual times on this device.<table><tr><th>Mission</th><th>Best time</th><th>Stars</th></tr>'+rows+'</table>',home)
 panel(tiers[tier]+' records','Fastest flights to the finish pad on this device, across all drones. Mixed flights use both manual control and autopilot.<br><br><table><thead><tr><th>Mission</th><th>Manual</th><th>AI</th><th>Mixed</th></tr></thead><tbody>'+rows+'</tbody></table>',home)
}
function refresh(){
 setWeather()
 resize()
 if(!$('#home').hidden)drawMenu()
 else draw(clock)
}
function pause(info=false){
 const prev=mode
 mode='paused';keys={};boosting=false
 function resume(){dialog.close();mode=prev}
 function menu(){
  modal(prev==='fly'?'Flight paused':'Mission menu',tiers[tier]+' · '+names[level]+' · '+jobs[job],prev==='fly'?'Resume flight':'Back to mission',resume,prev==='fly')
  view='pause';backAction=resume
  $('.extra').innerHTML='<button id="pauseSettings">Settings</button><button id="pauseGuide">Controls</button><button id="backHome">Main menu</button>'
  $('#pauseSettings').onclick=()=>settings(menu);$('#pauseGuide').onclick=()=>controls(menu);$('#backHome').onclick=home
 }
 if(info)controls(resume);else menu()
}
function difficulty(fromMission=false){
 const back=()=>{if(fromMission)dialog.close();else home()}
 const notes=['Explore with autopilot or fly manually. No countdown.','Beat the clock. Dodge moving drones as you progress. Manual flight earns 25 extra coins per win.','One hit ends the run. Tighter deadlines, smaller targets and stronger gusts. Earn 60 extra coins per win.']
 let html='Each mode has its own campaign and records. Your garage and coins carry over. Previous progress is in Relaxed.'
 tiers.forEach((name,i)=>{
  const wins=names.filter((_,j)=>stars(j,i)).length
  html+='<button class="modeCard '+(tier===i?'picked':'')+'" data-tier="'+i+'"><strong>'+name+'<em>'+wins+' / 24</em></strong>'+notes[i]+'</button>'
 })
 html+='<div class="hint">Timed modes require manual steering. Use arrows, WASD or drag. The timer stops when paused.</div>'
 panel('Difficulty',html,back)
 dialog.querySelectorAll('[data-tier]').forEach(b=>b.onclick=()=>{
  tier=+b.dataset.tier
  try{localStorage.setItem('dw-tier',String(tier))}catch{}
  dialog.close()
  if(fromMission){let i=0;while(i<23&&stars(i))i++;enter(unlocked(level)?level:i)}
  else home()
 })
}
try{let stored=localStorage.getItem('dw-tier');tier=stored==='0'?0:stored==='2'?2:1}catch{tier=1}
$('#difficulty').onclick=()=>difficulty()
$('#runRules').onclick=()=>difficulty(true)
$('#garage').onclick=$('#wallet').onclick=()=>shop()
$('#weatherPick').onchange=e=>{prefs.weather=e.target.value;applyPrefs();refresh();e.target.blur()}
$('#finishGuide').onclick=()=>{if(!tier&&mode==='fly'){toggle(false);goal=targets.find(p=>!p.done)||pad}}
$('#play').onclick=()=>{let i=0;while(i<23&&stars(i))i++;enter(stars(i)?0:i)}
$('#choose').onclick=()=>$('#campaign').click()
$('#log').onclick=logs
$('#controls').onclick=()=>controls(home)
$('#settings').onclick=()=>settings(home)
$('#reset').onclick=()=>pause()
$('#help').onclick=()=>pause(true)
$('#again').onclick=init
dialog.oncancel=e=>{e.preventDefault();if(view!=='end')$('#ok').click()}
$('#autoKey').textContent=prefs.scheme==='WASD'?'I':'P'
applyPrefs()
onresize=refresh
home()
requestAnimationFrame(frame)
