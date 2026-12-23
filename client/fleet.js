// The fleet shares upgrades and paint. Only completed sorties pay out.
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
const saveGame=()=>{try{localStorage.setItem('dw2',JSON.stringify(records));return true}catch{return false}}
const category=['Drones','Skins','Upgrades']
function item(tab,i){
 const group=[models,paints,parts][tab]
 let row=group[i],rank=garage.parts[i]
 if(tab===2)return {name:row[0],desc:row[1]+' per level',price:80+rank*60,owned:false,active:rank===3,rank}
 let type=tab?'paint':'model'
 return {name:row[0],desc:tab?'Universal paint':row[1],price:row[tab?3:2],owned:garage[type+'s'].includes(i),active:garage[type]===i,type}
}
function purchase(tab,i){
 const p=item(tab,i)
 if(p.active||(!p.owned&&garage.coins<p.price))return false
 if(!p.owned)garage.coins-=p.price
 if(tab===2)garage.parts[i]++
 else{
  if(!p.owned)garage[p.type+'s'].push(i)
  garage[p.type]=i
 }
 saveGame()
 return true
}
function hull(ctx,m,skin,t){
 let [,body,accent]=paints[skin],span=[31,36,37,43][m]
 function line(pts,color,width=0){
  ctx.beginPath();pts.forEach(([a,b])=>ctx.lineTo(a,b))
  if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}else{ctx.fillStyle=color;ctx.fill()}
 }
 function dot(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
 for(let s of [-1,1]){
  ctx.save();ctx.scale(s,1)
  if(m===2){ctx.fillStyle='#192e40';ctx.fillRect(12,0,16,13);ctx.fillStyle=accent;ctx.fillRect(14,5,12,3)}
  if(m===3){line([[6,3],[42,-19],[35,3],[13,10]],body);line([[10,4],[39,-13],[30,1]],accent)}
  line([[15,3],[22,15],[13,15]],'#11273a',3)
  line([[0,1],[span,-6],[span,-12]],'#102632',6)
  line([[14,-4],[span-2,-8]],body,2)
  if(m===1){line([[18,1],[40,6],[29,9]],accent)}
  line([[span-18,-14],[span+18,-14]],'#0d234648',2)
  line([[span-18*Math.cos(t*35),-14],[span+18*Math.cos(t*35),-14]],'#142430bb',2)
  dot(span,-10,4,accent)
  ctx.restore()
 }
 let wide=[22,17,26,21][m]
 line([[-wide,-7],[-wide*.55,-14],[wide*.55,-14],[wide,-6],[wide-6,7],[-wide+6,7]],body)
 line([[-wide,-3],[wide,-3],[wide-6,8],[-wide+6,8]],'#102532')
 line([[-5,-14],[5,-14],[8,-3],[-8,-3]],accent)
 dot(0,4,9,'#0d1822');dot(0,4,6,'#47657a');dot(0,4,4,'#0c3349');dot(-1,3,2.6,'#73f3ff');dot(-2,2,1,'white')
}
function shop(tab=0,idx=[garage.model,garage.paint,0][tab]){
 const list=[models,paints,parts][tab],p=item(tab,idx)
 const m=tab===0?idx:garage.model,skin=tab===1?idx:garage.paint
 const active=p.active,afford=p.owned||p.price<=garage.coins
 let label=active?(tab===2?'Fully upgraded':'Equipped'):p.owned?'Equip':(tab===2?'Upgrade':'Buy & equip')+' · '+p.price+' coins'
 let html='<div class="balance">● '+garage.coins+' coins</div><div class="tabs">'+category.map((name,i)=>'<button data-tab="'+i+'" class="'+(i===tab?'picked':'')+'">'+name+'</button>').join('')+'</div>'
 html+='<div class="hangar"><canvas width="760" height="220" id="preview"></canvas><div>'+models[m][0]+'  /  '+paints[skin][0]+'</div></div>'
 html+='<div class="specs"><span>'+Math.round(13.6*models[m][3]*(1+.08*garage.parts[0])*10)/10+' m/s</span><span>'+Math.round(models[m][4]*(1+.12*garage.parts[1])*100)+'% endurance</span><span>'+(3+models[m][5])+' hits</span></div>'
 html+='<div class="items">'+list.map((r,i)=>{
  let v=item(tab,i)
  return '<button data-choice="'+i+'" class="'+(idx===i?'picked':'')+'">'+(tab===1?'<i style="background:'+r[1]+'"></i>':'')+r[0]+'<small>'+(tab===2?'Level '+v.rank+'/3':v.active?'Equipped':v.owned?'Owned':v.price+' coins')+'</small></button>'
 }).join('')+'</div><div class="description">'+p.desc+(tab===2?' · Shared by all drones':'')+'</div>'
 html+='<button id="buy" '+(active||!afford?'disabled':'')+'>'+label+'</button><div class="hint">'+(!active&&!afford?'Earn '+(p.price-garage.coins)+' more coins to unlock this.':'Collect coins in flight and finish to keep them.')+'</div>'
 panel('Drone garage',html,home)
 const ctx=$('#preview').getContext('2d');ctx.translate(380,110);ctx.scale(5.5,5.5);hull(ctx,m,skin,.01)
 dialog.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>shop(+b.dataset.tab))
 dialog.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>shop(tab,+b.dataset.choice))
 $('#buy').onclick=()=>{if(purchase(tab,idx)){beep(950);shop(tab,idx)}}
}
