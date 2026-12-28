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

// Simulate an hour of playback, including solo passages and playing over the score.
const audio=readFileSync('audio.js','utf8')
const {arrangement:arrange,speakerPosition,irisPhase,irisContact,cathedralImpulse}=runInNewContext(
  audio.slice(0,audio.indexOf('if(parent!==window'))+'\n;({arrangement,speakerPosition,irisPhase,irisContact,cathedralImpulse})')
const blink=(2*Math.PI-2)/.65
assert(!irisContact(-.2,-.1,1))
for(const speed of [.05,.5,1,2]){
  let previous=irisPhase(0),starts=[]
  for(let t=0;t<blink+1;t+=.1*speed){
    const phase=irisPhase(t)
    if(irisContact(previous,phase,0))starts.push(t)
    previous=phase
  }
  assert.equal(starts.length,1)
  assert(Math.abs(starts[0]-blink)<=.15)
}
assert(Math.abs(irisPhase(blink+2*Math.PI/.65))<1e-10)

const ir=cathedralImpulse({sampleRate:48000,createBuffer:(n,size)=>{
  const channels=Array.from({length:n},()=>new Float32Array(size))
  return {getChannelData:i=>channels[i]}
}})
const left=ir.getChannelData(0),right=ir.getChannelData(1)
assert(left.slice(0,3600).every(v=>v===0))
assert.notEqual(left[12000],right[12000])
const energy=t=>left.slice(t*48000,(t+1)*48000).reduce((sum,x)=>sum+x*x,0)
assert(energy(0)>.4&&energy(4)>.0003&&energy(7)<.00002)

const levels=arrange()
let solos=0,full=0
for(let t=0;t<3600;t++){
  const mix=levels(t,false),softer=levels(t,true)
  assert.equal(mix.length,4)
  assert(mix[0]>.8&&mix[0]===softer[0])
  assert(mix.every((v,i)=>v>=0&&v<=1&&softer[i]<=v))
  if(mix.slice(1).every(v=>v===0))solos++
  if(mix[1]>.7&&mix[2]>.7){
    full++
    assert(softer[1]<mix[1]/2)
  }
}
assert(solos>0&&full>0)
assert.notDeepEqual(levels(0,false),levels(120,false))

// An orbit follows the shell's eight-minute turn, and Abyss crosses ear level.
const at=(name,t,touch=false)=>speakerPosition(name,1,t,0,touch,1)
assert(at('nautilus',0)[2]<0&&at('nautilus',240)[2]>0)
assert(at('abyss',10)[1]>0&&at('abyss',30)[1]<0)
assert(Math.hypot(...at('cathedral',0,true))>Math.hypot(...at('silk',0,true)))
for(const file of readdirSync('scores')){
  for(const side of [-1,1]){
    const position=speakerPosition(file.slice(0,-4),side,42,.5,false,.38)
    assert(position.every(Number.isFinite)&&Math.hypot(...position)>.8)
  }
}

// Every recorded score has a centred ground and three independent moving parts.
const {instrumentSpace,placements,instrumentPosition}=runInNewContext(
  readFileSync('instruments.js','utf8')+'\n;({instrumentSpace,placements,instrumentPosition})')
assert.deepEqual(Object.keys(placements).sort(),readdirSync('scores').map(f=>f.slice(0,-4).replace('-','')).sort())
for(const [tempo,trim,...paths] of Object.values(placements)){
  assert(tempo>0&&paths.length===3&&new Set(paths).size===3)
  // Some wide patches lose level when collapsed to mono. Keep headroom after the score fader.
  assert(trim>0&&trim*.68<.9)
  for(const path of paths){
    const origin=instrumentPosition(path,0)
    assert.notDeepEqual(origin,instrumentPosition(path,1))
    for(let t=0;t<120;t+=.25){
      const point=instrumentPosition(path,t*tempo/60)
      assert(point.every(Number.isFinite)&&Math.hypot(...point)>.05,path)
    }
  }
}
const param=()=>({setTargetAtTime(value){this.value=value}})
const node=()=>({connect(next){return next},gain:param(),frequency:param(),pan:param(),Q:param()})
const panners=[]
const route=instrumentSpace({
  currentTime:0,sampleRate:24000,createConvolver:node,createGain:node,createBiquadFilter:node,
  createStereoPanner:node,createBuffer:()=>({getChannelData:()=>new Float32Array(67200)}),
  createPanner(){
    const p={...node(),positionX:param(),positionY:param(),positionZ:param()}
    panners.push(p)
    return p
  }
},node(),'nautilus')
assert.equal(route(node(),0),undefined)
const moves=[1,2,3].map(i=>route(node(),i))
moves.forEach(move=>move(0))
assert(panners.every(p=>p.panningModel==='HRTF'))
assert(panners[0].positionZ.value<0&&panners[1].positionY.value>1)
moves[0](18.5)
assert(panners[0].positionZ.value>0)
moves[2](.6)
assert(panners[2].positionX.value>.8)
moves[2](2)
assert(panners[2].positionX.value<-.8)
