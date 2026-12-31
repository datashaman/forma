// node tests/recall.cjs
// Drive the real Mimic trail sampler without GPU, audio hardware or a wall clock.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8')
let scores
vm.runInNewContext(read('living-recall.js'),{
  FormaLiving:{register(kind,table){assert.equal(kind,'recall');scores=table}}
})
assert.equal(Object.keys(scores).length,11)

function run(speed,interrupt=false){
  const handlers={},notes=[],lights=[]
  const canvas={livingActive:true,width:900,height:600,addEventListener(name,f){handlers[name]=f}}
  const scope={window:{},canvas,playing:true,time:0,innerWidth:900,innerHeight:600,
    matchMedia:()=>({matches:false}),uniform:name=>name,gl:{uniform1fv(){},uniform2fv(){},drawArrays(){}}}
  const code=read('mimic.html').match(/<script>\s*(window\.buildScene=[\s\S]*?)<\/script>/)[1]
  vm.runInNewContext(code,scope)
  const draw=scope.window.buildScene()
  const s={time:0,width:900,height:600,data:{}}
  const score=scores.mimic({
    hold(){},cancel(){},flash(ids,level){lights.push(s.time);canvas.livingFlash(ids,level)},
    note(k,o){if(o.touch)notes.push({pass:Math.max(0,s.data.pass),hz:o.hz,t:s.time,stroke:canvas.livingHit().stroke})}
  })
  function event(type,x,y){
    const e={clientX:900*x,clientY:600*y,pointerId:3,isPrimary:true}
    if(type==='down')handlers.pointerdown(e)
    score.gesture({type,id:3,x,y,data:canvas.livingHit()},s)
    if(type==='move')canvas.onpointermove(e)
    if(type==='up')handlers.lostpointercapture(e)
  }
  for(let i=0;i<720;i++){
    scope.time=s.time=i/60
    s.t=s.time*speed
    s.sec=s.time
    draw()
    s.data=canvas.livingData()
    if(i===6)event('down',.21,.27)
    if(i===24)event('move',.53,.68)
    if(i===42)event('move',.73,.35)
    if(i===54)event('up',.73,.35)
    if(interrupt&&i===210)event('down',.41,.11)
    if(interrupt&&i===212)event('up',.41,.11)
    if(i%2===0)score.tick(s)
  }
  assert.ok(lights.length>=notes.length)
  return notes
}
const notes=run(1)
assert.deepEqual(run(.05),notes)
assert.deepEqual(run(1.5),notes)
const passes=Array.from({length:5},(_,i)=>notes.filter(n=>n.pass===i).map(n=>n.hz))
assert.equal(passes[0].length,3)
for(let i=1;i<4;i++)assert.deepEqual(passes[i],passes[0])
assert.deepEqual(passes[4],passes[0].slice(0,2))
assert.ok(Math.abs(notes[3].t-(.1+.24+.8+1.36))<.04)
assert.ok(run(1,true).every(n=>n.t<3.5||n.stroke===2))
console.log('Mimic replays 3, 3, 3, 2 attacks at all three speeds and stops on interruption.')
