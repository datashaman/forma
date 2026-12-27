// Share gesture timing only. Each scene interprets contact in its own shader.
{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const decay=Number(canvas.dataset.decay)||1.6
  const points=[]
  const data=new Float32Array(12)
  const contacts=gl.getUniformLocation(program,'contacts[0]')
  const scale=gl.getUniformLocation(program,'touchScale')
  let finger

  canvas.addEventListener('selectstart',e=>e.preventDefault())
  canvas.addEventListener('contextmenu',e=>{
    if(finger || e.pointerType==='touch')e.preventDefault()
  })

  function cancel(){
    if(finger?.active)finger.release=time
    finger=null
  }
  canvas.addEventListener('pointerdown',e=>{
    cancel()
    if(e.button===0 && e.isPrimary && playing && !reduced.matches){
      finger={id:e.pointerId,x:e.clientX,y:e.clientY,start:time}
    }
  })
  function check(e){
    if(finger && (finger.id!==e.pointerId || Math.hypot(e.clientX-finger.x,e.clientY-finger.y)>9))cancel()
  }
  function activate(){
    finger.active=true
    points.push(finger)
    if(points.length>3)points.shift()
  }
  canvas.addEventListener('pointermove',check)
  canvas.addEventListener('pointercancel',cancel)
  canvas.addEventListener('lostpointercapture',cancel)
  canvas.addEventListener('pointerup',e=>{
    check(e)
    if(finger && !finger.active && playing && !reduced.matches)activate()
    cancel()
  })

  let dirty=false
  canvas.react=()=>{
    if(reduced.matches){
      finger=null
      points.length=0
    }
    if(finger && !finger.active && time-finger.start>.14)activate()
    if(!points.length && !dirty)return
    data.fill(0)
    for(let i=points.length-1;i>=0;i--){
      const p=points[i],age=time-p.start
      const fade=Math.max(0,time-Math.max(p.release??time,p.start+.28))
      if(fade>=decay){points.splice(i,1);continue}
      const strength=Math.min(1,age/.23)*(1-fade/decay)**2
      data.set([p.x/innerWidth*canvas.width,(1-p.y/innerHeight)*canvas.height,strength,age],i*4)
    }
    dirty=points.length>0
    canvas.contact=points.at(-1)
    canvas.soundContact?.(data,canvas.contact)
    gl.uniform1f(scale,1/Math.min(canvas.width,canvas.height))
    gl.uniform4fv(contacts,data)
  }
}
