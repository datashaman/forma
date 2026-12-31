// node tests/shape.cjs
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8')
let scenes
vm.runInNewContext(read('living-shape.js'),{
  FormaLiving:{register(kind,defs){assert.equal(kind,'shape');scenes=defs}}
})
assert.equal(Object.keys(scenes).length,34)

function state(time){
  return {t:time,time,sec:time%120,elapsed:time,dt:.05,width:1024,height:768,
    data:{view:[0,0]},x:.5,y:.5,press:0,held:false,touchLevel:1}
}
function instrument(name){
  const notes=new Map()
  const score=scenes[name]({
    hz:i=>196*2**(i/5),
    hold(id,step,opts){
      assert.ok(Number.isInteger(step),name)
      for(const key of ['pan','level','bright']){
        const low=key==='pan'?-1:0,high=key==='level'&&name==='aurora'?1.11:1
        assert.ok(opts[key]>=low&&opts[key]<=high,name+' '+key)
      }
      if('hz' in opts)assert.ok(Number.isFinite(opts.hz)&&opts.hz>0,name)
      notes.set(id,opts)
    }
  })
  return {score,notes}
}

// Two complete loops, the second with contact, repeated strokes and view movement.
for(const name of Object.keys(scenes)){
  const {score,notes}=instrument(name)
  let peak=0
  for(let i=0;i<4800;i++){
    const s=state(i*.05)
    if(i>=2400){
      s.t=120+(s.time-120)*1.5
      s.x=.5+.43*Math.sin(s.time*3)
      s.y=.5+.39*Math.cos(s.time*2)
      s.held=i%100<37
      s.press=s.held?1:0
      s.data.view=[.45,-.34]
      if(i%100<=37){
        const type=i%100===0?'down':s.held?'move':'up'
        score.gesture?.({id:1,type,x:s.x,y:s.y},s)
      }
    }
    score.tick(s)
    if(i<2400)for(const n of notes.values())peak=Math.max(peak,n.level)
  }
  assert.ok(peak>.1&&notes.size<=6,name)
  score.reset?.()
}

// Drive Aurora's actual renderer control points, including pointer capture.
const handlers={}
const canvas={livingActive:true,width:1024,height:768,addEventListener(type,fn){handlers[type]=fn}}
const scope={canvas,innerWidth:1024,innerHeight:768,playing:true,time:0,
  panX:0,panY:0,uniform:name=>name,matchMedia:()=>({matches:false}),
  gl:{uniform4fv(){},uniform1i(){}}}
const source=read('aurora.html')
const folds=vm.runInNewContext(source.slice(source.indexOf('const folds='),source.indexOf('function draw()'))+'\nfolds',scope)
const aurora=instrument('aurora')
function sample(time,sec,touchLevel=1){
  scope.time=time
  canvas.motionTime=time*.5
  canvas.livingSec=sec
  folds.paint()
  const data=canvas.livingData()
  aurora.score.tick({...state(time),sec,data,touchLevel})
  return data.folds
}
const opening=sample(0,0)
assert.ok(opening[0].level>0&&opening[1].level===0&&opening[2].level===0)
for(let i=0;i<12;i++){
  const points=sample(i,i*10)
  for(let j=0;j<3;j++){
    const a=aurora.notes.get(j),b=aurora.notes.get(j+3)
    assert.ok(Math.abs(a.level+b.level-points[j].level)<1e-7)
    assert.ok(Math.abs(a.level-b.level)<1e-7)
    assert.equal(a.bright,points[j].bright)
  }
}
const down={pointerId:5,isPrimary:true,button:0,clientX:320,clientY:458}
handlers.pointerdown(down)
const index=sample(12,90).findIndex(p=>p.press>.9)
assert.ok(index>=0)
assert.equal(folds.drag({...down,clientX:660}),true)
const held=sample(13,91)[index]
assert.ok(held.press>.99)
assert.equal(aurora.notes.get(index+3).pan,held.pan)
sample(13,91,0)
assert.equal(aurora.notes.get(index+3).level,held.base.level)
handlers.lostpointercapture(down)
assert.ok(sample(23,101)[index].press<.01)
canvas.livingActive=false
assert.equal(folds.drag(down),false)

const flock=instrument('murmuration')
flock.score.tick({...state(80),data:{gathering:1,pan:.61}})
assert.deepEqual([...flock.notes.values()].map(n=>n.pan),[.61,.61,.61])
assert.equal(new Set([...flock.notes.values()].map(n=>n.hz)).size,1)
flock.score.tick({...state(90),data:{gathering:0,pan:0}})
assert.equal(new Set([...flock.notes.values()].map(n=>n.hz)).size,3)
console.log('34 Shape scores passed two loops. Aurora hands off between chord ranks and tracks a fold. Murmuration converges and separates.')
