// Each score uses the scene clock, including its pauses and slow frames.
{
  const scores={
    nautilus:{root:98,partials:[1,1.5,2,3,4.5],air:420,decay:4.8,interval:7,
      motion:t=>Math.sin(.66*t+.32*Math.sin(.27*t))},
    monolith:{root:55,partials:[1,2,3,4,6],notes:[3,4,5,6,8],air:210,decay:5,interval:8,
      motion:t=>Math.sin(.11*t*.71)},
    plasma:{root:73.416,partials:[1,2,3,6,9],air:1600,decay:.85,interval:1.3,
      motion:t=>Math.cos(3*.31*t)},
    silk:{root:146.832,partials:[1,1.5,2,3,5],decay:3.2,interval:4,
      motion:t=>Math.sin(.24*t)}
  }
  const name=canvas.dataset.score, score=scores[name]
  const electric=name==='plasma', stone=name==='monolith', silk=name==='silk'
  const panel=document.createElement('div')
  panel.id='sound'
  panel.innerHTML=`<style>
    #sound{position:fixed;right:calc(12px + env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom));display:flex;align-items:center;background:#08091399;border-radius:26px;color:white;transition:opacity .45s;user-select:none;-webkit-user-select:none;backdrop-filter:blur(10px)}
    #sound button{display:grid;place-items:center;border:none;background:none;color:inherit;width:46px;height:46px;cursor:pointer;border-radius:50%}
    #sound input{margin:0 4px 0 17px;width:114px;height:40px;accent-color:#dfd5ff}
    #sound.idle:not(:has(:focus-visible)){opacity:.34}
    #sound.idle:not(:has(:focus-visible)) input{display:none}
    #sound button[aria-pressed=false] .waves,#sound button[aria-pressed=true] .cross{display:none}
    #sound :focus-visible{outline:2px solid #dfd5ff}
    @media(prefers-reduced-motion:reduce){#sound{transition:none}}
  </style><button type="button" aria-label="Sound" aria-pressed="false" title="Sound (M)">
  <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
  <path d="M3 9h4l5-4v14l-5-4H3z"/><path class="waves" d="M16 8q4 4 0 8M19 5q7 7 0 14"/><path class="cross" d="m16 10 5 5m0-5-5 5"/></svg></button>
  <input type="range" aria-label="Volume" min="0" max="100" value="40">`
  const button=panel.querySelector('button'),slider=panel.querySelector('input')
  panel.insertBefore(slider,button)
  document.body.append(panel)
  let enabled=false,ctx,output,update,activity,stop,clock,force=0,pan=0,pitch=0
  function load(){
    try{
      enabled=localStorage.getItem('forma.sound')==='on'
      slider.value=localStorage.getItem('forma.volume')??40
    }catch{}
  }
  function save(){
    try{
      localStorage.setItem('forma.sound',enabled?'on':'off')
      localStorage.setItem('forma.volume',slider.value)
    }catch{}
  }
  function reveal(){
    panel.classList.remove('idle')
    clearTimeout(activity)
    activity=setTimeout(()=>{
      panel.classList.add('idle')
    },3200)
  }
  let latest,accent
  function build(){
    const ac=ctx,master=ac.createGain()
    master.gain.value=0
    master.connect(ac.destination)
    output=master.gain
    const bus=ac.createGain(),room=ac.createConvolver()
    bus.connect(master)
    const impulse=ac.createBuffer(2,Math.floor(ac.sampleRate*score.decay*.64),ac.sampleRate)
    for(let channel=0;channel<2;channel++){
      const data=impulse.getChannelData(channel)
      for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length)**3
    }
    room.buffer=impulse
    const wet=ac.createGain()
    wet.gain.value=stone ? .16:.29
    bus.connect(room).connect(wet).connect(master)
    function voice(source,level,position){
      const gain=ac.createGain(),stereo=ac.createStereoPanner()
      gain.gain.value=level
      stereo.pan.value=position
      source.connect(gain).connect(stereo).connect(bus)
      return {gain:gain.gain,pan:stereo.pan}
    }
    // Plasma's upper partials share a modulator so the arcs tighten together.
    const current=ac.createGain()
    if(electric){
      const buzz=ac.createOscillator()
      buzz.frequency.value=score.root*2
      buzz.connect(current)
      buzz.start()
    }
    const bed=score.partials.map((ratio,i)=>{
      const osc=ac.createOscillator()
      osc.frequency.value=score.root*ratio
      if(electric&&i>0)current.connect(osc.frequency)
      const v=voice(osc,0,0)
      osc.start()
      return {...v,detune:osc.detune}
    })
    let air,filter
    if(score.air){
      const noise=ac.createBufferSource()
      noise.buffer=ac.createBuffer(1,ac.sampleRate*5,ac.sampleRate)
      const samples=noise.buffer.getChannelData(0)
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
      noise.loop=true
      filter=ac.createBiquadFilter()
      filter.type='bandpass'
      filter.Q.value=electric?4:1.1
      noise.connect(filter)
      air=voice(filter,0,0)
      noise.start()
    }
    // Keep the stone drone low, but place its strikes above tablet bass roll-off.
    const notes=score.notes??score.partials.map(ratio=>ratio*2)
    function chime(now,ratio,position,touch){
      const duration=score.decay*(.76+.45*Math.random())
      const attack=electric ? .034:stone ? .085:silk ? .27:.13
      for(const [multiple,gain] of [[1,1],[stone?2.71:2.004,.24],[electric?5.02:3.01,.09]]){
        const osc=ac.createOscillator()
        osc.frequency.value=score.root*ratio*multiple
        if(name==='nautilus'||electric){
          const start=osc.frequency.value
          osc.frequency.setValueAtTime(start*(electric?1.46:.84),now)
          osc.frequency.exponentialRampToValueAtTime(start,now+attack*1.65)
        }
        const v=voice(osc,0,position)
        v.gain.setValueAtTime(0,now)
        v.gain.linearRampToValueAtTime(gain*(touch ? .094:stone ? .078:.045),now+attack)
        v.gain.exponentialRampToValueAtTime(.00001,now+duration)
        osc.start(now)
        osc.stop(now+duration+.02)
      }
    }
    let next=stone ? .48:0,lastTouch=-1
    return ()=>{
      const now=ac.currentTime,motion=.5+.5*score.motion(time)
      const smooth=(param,value)=>param.setTargetAtTime(value,now,electric ? .046:.13)
      if(electric)smooth(current.gain,16+76*motion+139*force)
      bed.forEach((v,i)=>{
        const drift=Math.sin(time*(.077+.047*i)+i*2.38)
        const overtone=i===0 ? .68+.32*motion:(.27+.68*motion+.43*force)*(.57+.36*drift)
        smooth(v.gain,(stone ? .05:silk ? .048:.09)*overtone/(1+i*.43))
        smooth(v.pan,.39*drift+.38*force*pan)
        smooth(v.detune,(electric?6:2)*drift+force*(electric?24:4))
      })
      if(air){
        smooth(filter.frequency,score.air*(.57+.74*motion+force*(.4+pitch)))
        smooth(air.gain,(stone ? .012:electric ? .064:.095)*(.38+motion+.89*force))
        smooth(air.pan,.48*Math.sin(time*.17)+.47*force*pan)
      }
      if(accent&&now-lastTouch>.24){
        const ratio=notes[Math.round((1-accent.y/innerHeight)*4)]
        chime(now,ratio,2*accent.x/innerWidth-1,true)
        lastTouch=now
      }
      accent=null
      if(now>=next){
        const ratio=notes[Math.floor(Math.random()*5)]
        chime(now,ratio,Math.random()*1.4-.7,false)
        if(silk&&Math.random()<.63)chime(now+.74+Math.random(),ratio*1.5,.6*Math.sin(time),false)
        next=now+score.interval*(.53+Math.random()*1.35)
      }
    }
  }
  canvas.soundContact=(data,newest)=>{
    if(newest!==latest){
      latest=newest
      if(enabled&&ctx?.state==='running')accent=newest
    }
    force=0
    for(let i=0;i<data.length;i+=4){
      if(data[i+2]<=force)continue
      force=data[i+2]
      pan=2*data[i]/canvas.width-1
      pitch=data[i+1]/canvas.height
    }
  }
  let away=false
  // A backgrounded mobile audio session can stay silent even after resume().
  function release(){
    clearTimeout(stop)
    clearInterval(clock)
    accent=null
    if(!ctx)return
    ctx.onstatechange=null
    output.cancelScheduledValues(ctx.currentTime)
    output.value=0
    if(ctx.state!=='closed')ctx.close().catch(()=>{})
    ctx=output=update=null
  }
  function sync(){
    clearTimeout(stop)
    clearInterval(clock)
    const active=enabled&&playing&&!document.hidden&&!away&&slider.valueAsNumber>0
    button.setAttribute('aria-pressed',String(enabled&&(!playing||ctx?.state==='running')))
    if(!ctx)return
    if(!active){
      accent=null
      output.setTargetAtTime(0,ctx.currentTime,.025)
      if(ctx.state==='running')stop=setTimeout(()=>ctx.suspend(),170)
      return
    }
    if(ctx.state!=='running'){
      ctx.resume().catch(()=>{if(ctx?.state!=='running')button.title='Tap to resume sound'})
      return
    }
    button.title='Sound (M)'
    output.setTargetAtTime(slider.valueAsNumber/100,ctx.currentTime,.18)
    update()
    clock=setInterval(update,65)
  }
  function start(){
    if(enabled&&playing&&!document.hidden&&!away&&!ctx){
      ctx=new AudioContext()
      update=build()
      ctx.onstatechange=sync
    }
    sync()
  }
  function toggle(){
    enabled=button.getAttribute('aria-pressed')!=='true'
    if(enabled&&slider.valueAsNumber===0)slider.value=40
    if(enabled&&ctx&&ctx.state!=='running')release()
    save()
    start()
    reveal()
  }
  button.onclick=e=>{
    toggle()
    if(e.detail)button.blur()
  }
  slider.oninput=()=>{
    enabled=slider.valueAsNumber>0
    save()
    start()
    reveal()
  }
  panel.addEventListener('keydown',e=>{if(e.code==='Space')e.stopPropagation()})
  addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
    if(e.code==='KeyM')toggle()
    if(e.code==='Space'){
      if(enabled)start()
      else sync()
    }
  })
  panel.addEventListener('pointermove',reveal)
  canvas.addEventListener('pointerdown',reveal)
  canvas.addEventListener('click',()=>{
    if(enabled&&playing&&ctx?.state!=='running'){
      release()
      start()
    }
  })
  function foreground(){
    if(document.hidden||away){
      release()
      return
    }
    load()
    start()
  }
  addEventListener('focus',foreground)
  document.addEventListener('visibilitychange',foreground)
  addEventListener('pagehide',()=>{
    away=true
    release()
  })
  addEventListener('pageshow',()=>{
    away=false
    foreground()
  })
  reveal()
  foreground()
}
