import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

for(const file of readdirSync('scores')){
  const scene=file.replace(/\.mp3$/,'.html')
  assert.match(readFileSync(scene,'utf8'),/music\.[xyz]\b/,scene)
}

let now=0,bands
const reduced={matches:false}
const events={},played=[]
const canvas={dataset:{},perform:g=>played.push(g),addEventListener(type,fn){
  (events[type]??=[]).push(fn)
}}
const gl={getUniformLocation(){},uniform3fv(_,values){bands=Array.from(values)}}
runInNewContext(readFileSync('touch.js','utf8'),{
  canvas,gl,program:{},playing:true,time:0,innerWidth:400,innerHeight:300,matchMedia:()=>reduced,performance:{now:()=>now}
})
canvas.hear([1,1,1])
canvas.react()
now=100
canvas.react()
assert(0<bands[0]&&bands[0]<bands[1]&&bands[1]<bands[2]&&bands[2]<1)
for(;now<7000;now+=100)canvas.react()
assert.deepEqual(bands,[0,0,0])
reduced.matches=true
canvas.hear([1,1,1])
canvas.react()
assert.deepEqual(bands,[0,0,0])

function point(type,id){
  const event={pointerType:'touch',button:0,pointerId:id,isPrimary:id===1,clientX:100,clientY:150,stopImmediatePropagation(){}}
  for(const fn of events[type])fn(event)
}
point('pointerdown',1)
assert.equal(played.length,0)
reduced.matches=false
for(let i=1;i<=4;i++)point('pointerdown',i)
point('pointermove',2)
point('pointercancel',2)
point('lostpointercapture',2)
point('pointerup',3)
point('pointerup',1)
assert.deepEqual(played.map(g=>g.type+g.id),['down1','down2','down3','move2','up2','up3','up1'])
assert.equal(played[0].x,.25)
assert.equal(played[0].y,.5)
