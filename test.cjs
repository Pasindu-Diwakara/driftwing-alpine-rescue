const fs=require('node:fs'),assert=require('node:assert/strict')
const src=fs.readFileSync('client/game.js','utf8'),fleet=fs.readFileSync('client/fleet.js','utf8')
let saved
const localStorage={getItem(){return null},setItem(key,val){saved=JSON.parse(val)}}
const document={runs:[],querySelector:()=>({options:[{}],style:{},classList:{toggle(){},remove(){}},setAttribute(){},getContext(){},close(){}})}
new Function('document','assert','localStorage',src.slice(0,src.indexOf('function draw('))+fleet+`
const prefs={weather:'Auto'}
function beep(){}
let view
resize=stats=modal=()=>{}
function home(){}
const finish=end
assert.equal(purchase(0,1),false)
assert.equal(purchase(1,1),true)
assert.equal(garage.coins,35)
assert.equal(purchase(1,0),true)
assert.equal(purchase(1,1),true)
assert.equal(garage.coins,35)
garage.coins=5000
for(let m=0;m<4;m++){
 if(m)assert(purchase(0,m))
 for(let rank of [0,3]){
 garage.parts=[rank,rank,rank]
 for(level=0;level<24;level++){
  init();auto=true;start()
  let prev=garage.coins
  while(mode==='fly'&&time<180)step(1/120)
  assert(finishing&&mode==='end'&&shield>0&&energy>0&&Math.hypot(x-pad.x,y-pad.y)<43,[level,m,rank,x,y,energy])
  assert(garage.coins>prev)
  assert(localStorage.getItem('dw2')===null)
  if(m===0&&rank===0){
   let before=garage.coins
   init();auto=false;keys={s:true};start();while(mode==='fly')step(1/120)
   assert(shield<=0&&energy>0);assert.equal(before,garage.coins)
   init();keys={};start();while(mode==='fly')step(1/120)
   assert(energy<=0);assert.equal(before,garage.coins)
  }
 }
 console.log(models[m][0],rank,'all 24 routes passed')
 }
}
garage.parts=[0,0,0]
for(let i=0;i<3;i++){
 for(let j=0;j<3;j++)assert(purchase(2,i))
 assert(!purchase(2,i))
}
assert.equal(armor(),4)
garage.model=0;garage.parts=[0,0,0]
for(tier=1;tier<=2;tier++){
 for(level=0;level<24;level++){
  init();toggle(true);assert(!auto);start()
  let next=0,passed=false
  while(mode==='fly'){
   const p=targets[next]||pad
   if(p.done){next++;passed=false;continue}
   const prev=targets[next-1]
   const gate=prev?(p.x+prev.x)/2:0
   if(prev&&!passed&&x>gate+9)passed=true
   if(prev&&!passed){
    goal=x<gate-59?{x:gate-51,y:130}:{x:gate+46,y:130};boosting=true
   }else{
    goal={x:p.x,y:p.y};boosting=false
   }
   captureInput();step(1/120)
  }
  assert(time<limit&&shield>0&&finishing&&stars(level)>0,[tier,level,time,limit])
  assert(!used)
  document.runs.push({tier,level,model:0,parts:[0,0,0],ticks:flightTicks,moves:flightInputs})
  const balance=garage.coins
  init();start();time=limit-1/240;step(1/120)
  assert.equal(failReason,'Time’s up');assert.equal(garage.coins,balance)
  if(hazards.length){
   init();start();x=hazards[0].x;y=hazardY(hazards[0]);step(1/120)
   assert.equal(shield,fullShield-1)
   if(tier===2)assert.equal(mode,'end')
  }
  if(level===23)console.log(tiers[tier],'all routes, timeouts and hazards passed')

 }
}
`)(document,assert,localStorage)
assert.deepEqual(saved.fleet.parts,[0,0,0])
module.exports=document.runs
