// Share gesture timing only. Each scene interprets contact in its own shader.
{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const decay=Number(canvas.dataset.decay)||1.6
  const attack=Number(canvas.dataset.attack)||.23
  const handoff=.22
  const points=[]
  const data=new Float32Array(12)
  const contacts=gl.getUniformLocation(program,'contacts[0]')
  const scale=gl.getUniformLocation(program,'touchScale')
  let finger,pending

  canvas.addEventListener('selectstart',e=>e.preventDefault())
  canvas.addEventListener('contextmenu',e=>{
    if(finger || e.pointerType==='touch')e.preventDefault()
  })

  // Keep musical gestures independent of the primary pointer's camera and brush controls.
  const fingers=new Set()
  function gesture(e,type){
    const x=Math.max(0,Math.min(1,e.clientX/innerWidth))
    const y=Math.max(0,Math.min(1,e.clientY/innerHeight))
    const hit=canvas.livingActive?canvas.livingHit?.(x,y):undefined
    canvas.perform?.({id:e.pointerId,type,x,y,arm:canvas.armAt?.(x,y),data:hit})
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!playing||reduced.matches||e.button!==0||fingers.size>=3)return
    fingers.add(e.pointerId)
    gesture(e,'down')
  })
  canvas.addEventListener('pointermove',e=>{
    if(fingers.has(e.pointerId))gesture(e,'move')
    if(!e.isPrimary&&e.pointerType==='touch')e.stopImmediatePropagation()
  },true)
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(event,e=>{
      if(!fingers.delete(e.pointerId))return
      if(event==='pointerup'&&canvas.livingActive)gesture(e,'up')
      else canvas.perform?.({id:e.pointerId,type:'up',cancelled:event!=='pointerup'})
    })
  }

  function cancel(e){
    if(e&&!e.isPrimary)return
    if(finger?.active)finger.release=time
    finger=null
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    cancel()
    if(e.button===0 && playing && !reduced.matches){
      finger={id:e.pointerId,x:e.clientX,y:e.clientY,start:time}
    }
  })
  function check(e){
    if(finger && (finger.id!==e.pointerId || Math.hypot(e.clientX-finger.x,e.clientY-finger.y)>9))cancel()
  }
  function activate(){
    finger.active=true
    // The shaders have three slots. Fade the oldest before handing its slot to the latest press.
    if(points.length===3){
      points[0].retire??=time
      pending=finger
    }else points.push(finger)
  }
  canvas.addEventListener('pointermove',check)
  canvas.addEventListener('pointercancel',cancel)
  canvas.addEventListener('lostpointercapture',cancel)
  canvas.addEventListener('pointerup',e=>{
    if(!e.isPrimary)return
    check(e)
    if(finger && !finger.active && playing && !reduced.matches)activate()
    cancel()
  })

  const music=gl.getUniformLocation(program,'music')
  const response=new Float32Array(3)
  let target,heard,last
  canvas.hear=bands=>{
    if(reduced.matches)return
    target=bands
    heard=performance.now()
  }
  function resonate(){
    const now=performance.now(),dt=Math.min(.1,(now-(last??now))/1000)
    last=now
    const active=!reduced.matches&&now-heard<250
    for(let i=0;i<3;i++){
      const delta=(active?target[i]:0)-response[i]
      const seconds=i===0 ? .75 : i===1 ? .38 : delta>0 ? .095 : .45
      response[i]+=delta*(1-Math.exp(-dt/seconds))
    }
    if(!active&&response.every(v=>v<.001)){
      response.fill(0)
      target=null
    }
    gl.uniform3fv(music,response)
  }
  let dirty=false
  canvas.react=()=>{
    if(target)resonate()
    if(reduced.matches){
      finger=pending=null
      points.length=0
    }
    if(finger && !finger.active && time-finger.start>.14)activate()
    if(!points.length && !dirty)return
    if(pending&&time-points[0].retire>=handoff){
      pending.start=Math.max(pending.start,points.shift().retire+handoff)
      points.push(pending)
      pending=null
    }
    data.fill(0)
    for(let i=points.length-1;i>=0;i--){
      const p=points[i],age=time-p.start
      const fade=Math.max(0,time-Math.max(p.release??time,p.start+Math.max(.28,attack)))
      if(fade>=decay){
        if(!pending)points.splice(i,1)
        continue
      }
      let rise=Math.min(1,age/attack)
      if(canvas.dataset.attack)rise=rise*rise*(3-2*rise)
      const exit=p.retire==null?1:Math.max(0,1-(time-p.retire)/handoff)
      const strength=rise*(1-fade/decay)**2*exit
      data.set([p.x/innerWidth*canvas.width,(1-p.y/innerHeight)*canvas.height,strength,age],i*4)
    }
    dirty=points.length>0
    canvas.contact=pending??points.at(-1)
    canvas.soundContact?.(data)
    // Keep visual strength bounded without changing touch audio.
    for(let i=2;i<data.length;i+=4)data[i]=Math.min(1,data[i]*(canvas.intensity??1))
    gl.uniform1f(scale,1/Math.min(canvas.width,canvas.height))
    gl.uniform4fv(contacts,data)
  }
}
