// Run all Living score checks with node tests/living.cjs. No dependencies.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const context=vm.createContext({self:{registration:{scope:'/'},addEventListener(){}},
  setTimeout:fn=>fn(),console})
const run=code=>vm.runInContext(code,context)
for(const file of ['library.js','sw.js','living.js','living-strike.js','living-shape.js','living-recall.js'])run(read(file))
const registry=run('FormaLiving'),files=run('files'),catalogue=Array.from(run('catalogue'),s=>s.file)
assert.equal(catalogue.length,76)
assert.deepEqual([...registry.scores.keys()].sort(),catalogue.slice().sort())
for(const id of [...catalogue,'journeys']){
  const slug=id==='ghostsignal'?'ghost-signal':id
  const html=read(slug+'.html')
  const scripts=Array.from(html.matchAll(/<script src="([^"]+)"/g),v=>v[1])
  const kinds=id==='journeys'?['strike','shape','recall']:[registry.scores.get(id).kind]
  if(id!=='journeys')assert.ok(html.includes('data-score="'+id+'"'))
  assert.ok(files.includes(slug+'.html'),slug)
  const audio=scripts.findIndex(s=>s.startsWith('audio.js?'))
  const living=scripts.indexOf('living.js')
  assert.ok(living!==-1&&living<audio,id)
  for(const kind of kinds){
    const i=scripts.indexOf('living-'+kind+'.js')
    assert.ok(i>living&&i<audio,id)
  }
  for(const script of scripts)assert.ok(files.includes(script),script+' missing from offline assets')
}
for(const key of ['pearl','bubble','mallet']){
  const file='effects/'+key+'.wav'
  assert.ok(files.includes(file))
  assert.equal(read(file).slice(0,4),'RIFF')
}

// The track, loop origin and optional recordings belong to one instance.
// Check late decoding, cancellation, repeat scenes and sample-free playback.
function contextStub(){
  const starts=[],stops=[]
  const param=()=>({value:0,setTargetAtTime(v){assert.ok(Number.isFinite(v));this.value=v}})
  const node=()=>({connect(n){this.destination=n;return n},disconnect(){},gain:param(),frequency:param()})
  return {currentTime:121,sampleRate:8000,starts,stops,
    createDynamicsCompressor(){return {connect:node().connect,threshold:param(),knee:param(),
      ratio:param(),attack:param(),release:param()}},
    createGain:node,createConvolver:node,createBiquadFilter:node,
    createBuffer(n,size){return {getChannelData(){return new Float32Array(size)}}},
    createBufferSource(){return {...node(),start(at,offset){starts.push([this,at,offset])},stop(t){stops.push(t)}}}}
}
// Verify the recorded parts that actually reach playback, including the
// distinction between stem zero and an effects-only scene.
async function checkBackings(){
  const expected=new Map()
  for(const [id,names] of [
    [0,'entropy reef'],
    [1,'caustics colony parasite plasma plume suture timefall vortex'],
    [3,'aperture cortex cytoplasm ferro garden mobius prism slipstream volvox']
  ]){
    for(const name of names.split(' ')){
      assert.ok(registry.scores.has(name),name)
      expected.set(name,[id])
    }
  }
  for(const name of ['iris','murmuration','tidal'])expected.set(name,[])
  for(const name of ['aurora','mimic','nautilus'])expected.set(name,[0,2])
  for(const name of catalogue){
    const ac=contextStub(),loads=[]
    const scene=registry.create({ac,name,root:130,origin:0,scale:[130,146,165,196,220],
      motion:()=>0,output:ac.createGain(),frame:()=>null,visual(){},hosted:true,
      load:async id=>{loads.push(id);return {id}}})
    await new Promise(resolve=>setImmediate(resolve))
    assert.deepEqual(loads,expected.get(name)??[2],name)
    assert.deepEqual(ac.starts.map(([source])=>source.buffer.id),loads,name)
    assert.equal(scene.message(),'',name)
    scene.tick(true,1,true)
    for(const [source] of ac.starts)assert.equal(source.destination.destination.gain.value,0,name)
    scene.tick(true,1,false)
    for(const [source] of ac.starts){
      assert.equal(source.destination.destination.gain.value,1,name)
      const level=source.destination.gain.value
      assert.ok(level>0&&level<=1,name)
      assert.equal(source.loopEnd-source.loopStart,120,name)
      if(name==='prism')assert.equal(level,.105)
      if(name==='pendulum')assert.equal(level,.544)
      if(name==='silk')assert.ok(Math.abs(level-.31*10**(3/20))<1e-6)
    }
    scene.dispose()
  }
}
async function test(){
  context.fetch=()=>Promise.reject(Error('No local sample'))
  await checkBackings()
  const ac=contextStub(),loads=[],events=[]
  function make(hosted){
    return registry.create({ac,name:'pendulum',root:130.81,origin:.75,scale:[130,146,165,196,220],
      motion:()=>0,output:ac.createGain(),frame:()=>({t:10,time:10,data:{view:[0,0]}}),
      visual:m=>events.push(m),hosted,
      load:i=>new Promise(resolve=>loads.push({i,resolve}))})
  }
  const first=make(true),second=make(true),offline=make(false)
  assert.deepEqual(loads.map(e=>e.i),[2,2],'No ground or duplicate event stem')
  first.dispose()
  assert.ok(events.at(-1).active===false)
  second.tick(true,1,false)
  assert.equal(events.at(-1).sec,.25)
  ac.currentTime=125
  for(const {resolve} of loads)resolve({})
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(ac.starts.length,1)
  const [loop,at,offset]=ac.starts[0]
  assert.ok(loop.loop&&loop.loopStart===1&&loop.loopEnd===121)
  assert.ok(Math.abs(offset-(1+(at-.75)%120))<1e-6)
  second.tick(true,1,true)
  assert.equal(ac.starts.length,1)
  offline.tick(true,1,false)
  assert.ok(offline.message().includes('live instruments'))
  second.dispose()
  offline.dispose()
  assert.equal(ac.stops.length,1)
  console.log('All 76 scenes, recorded parts, script order, offline assets, independent track lifetimes and loop offsets passed.')
}
test().catch(e=>{console.error(e);process.exitCode=1})
require('./strike.cjs')
require('./shape.cjs')
require('./recall.cjs')
