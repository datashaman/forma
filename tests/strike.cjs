// Run with node tests/strike.cjs. No browser or audio device is required.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8')
let scores
vm.runInNewContext(read('living-strike.js'),{
  FormaLiving:{register(kind,table){assert.equal(kind,'strike');scores=table}}
})
assert.equal(Object.keys(scores).length,31)

// Build the actual deterministic colonies and sample the visible terminal
// positions. Skip only the upload of their vertices to WebGL.
function branches(reef){
  const canvas={width:960,height:600,dataset:reef?{reef:true}:{}},window={}
  const gl=new Proxy({},{get:()=>()=>{}})
  vm.runInNewContext(read('branches.js'),{window,canvas,gl,uniform:()=>{},panX:0,panY:0})
  window.buildBranches()
  return t=>{canvas.motionTime=t;return canvas.livingData()}
}
function simulate(name,speed){
  const notes=[],lights=[]
  let sustained=false
  const sample=name==='reef'||name==='synapse'?branches(name==='reef'):()=>({})
  const state={width:960,height:600,x:.5,y:.5,press:0,active:true,dt:.03,speed}
  const score=scores[name]({
    hz:i=>220*2**(i/5),
    hold(key,i,opts){
      assert.ok(opts.level>=0&&opts.level<=1,name)
      if(opts.level)sustained=true
    },
    flash(ids){lights.push({t:state.t,ids})},
    note(i,o){
      assert.ok(Number.isInteger(i)&&i>=-5&&i<=9,name)
      assert.ok(o.level>0&&o.level<=1&&Math.abs(o.pan)<=1,name)
      if(o.hz!=null)assert.ok(o.hz>0&&Number.isFinite(o.hz),name)
      notes.push({t:state.t,...o})
    }
  })
  for(let i=0;i<4000;i++){
    const time=i*.03,t=time*speed
    Object.assign(state,{time,t,elapsed:time,sec:time,data:sample(t)})
    score.tick(state)
  }
  assert.ok(notes.length||sustained,name)
  if(speed===1){
    assert.ok(notes.length>5&&notes.length<150,name)
    if(name==='nautilus'){
      assert.equal(lights.length,43)
      for(const {t,ids:[arm]} of lights){
        const phase=2*Math.PI*arm/5
        const crest=.94*t+phase+.6*Math.sin(.31*t+phase)-7.2*.7
        assert.ok(Math.cos(crest)>.999)
      }
    }
    if(name==='pendulum')assert.equal(lights.length,52)
  }
  if(name==='pendulum'){
    const alignments=lights.filter(hit=>hit.ids.length===29)
    assert.equal(alignments.length,speed===1?1:speed===2?2:0)
    for(const [i,{t}] of alignments.entries()){
      assert.ok(Math.abs(t-95-i*105)<=state.dt*speed)
      assert.equal(notes.filter(n=>n.t===t).length,3)
    }
    for(const {t,ids} of lights)for(const i of ids){
      const cycle=(t+10)*(68+i)/105
      assert.ok(Math.abs(cycle-Math.round(cycle))<state.dt*speed)
    }
  }
  score.reset()
  const before=notes.length
  score.gesture({type:'down',id:1,x:.45,y:.55,arm:3,data:{bob:12}},state)
  assert.equal(notes.length,before+1,name)
  assert.equal(notes.at(-1).touch,true,name)
  score.gesture({type:'up',id:1},state)
}
for(const name of Object.keys(scores)){
  const source=read(name+'.html')
  assert.ok(source.includes('src="living-strike.js'),name)
  for(const speed of [.05,1,2])simulate(name,speed)
}
console.log('31 Strike scores at three motion speeds, including two full Pendulum alignments and 43 arm arrivals.')
