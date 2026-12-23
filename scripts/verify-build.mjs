import fs from 'node:fs'
const read=f=>fs.readFileSync(f,'utf8')
// Assemble the verifier from the same fixed-step physics as the browser.
const game=read('client/game.js'),fleet=read('client/fleet.js')
function section(src,a,b){
 const i=src.indexOf(a),j=src.indexOf(b,i)
 if(i<0||j<=i)throw Error(a)
 return src.slice(i,j)
}
let simulation=[
 section(game,'const names=','function drawHazards'),
 section(game,'let w,h,d','function circle'),
 section(game,'let pad,coins','function setWeather'),
 section(game,'function terrain','function randomStream'),
 section(game,'function init()','function stats()'),
 section(game,'function toggle(','function modal('),
 section(game,'function step(','function draw(t)'),
 section(fleet,'const models=','const saveGame=')
].join('\n').replace(/try\{records=.*\n/,'\n')
const code = '// Generated from client game logic. Run npm run build after edits.\n' +
  read('scripts/replay-template.txt').replace('/* simulation */',()=>simulation)
fs.writeFileSync('lib/replay.js',code)
