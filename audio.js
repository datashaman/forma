// Each layer has a different period. Keep the ground audible through the solo passages.
function arrangement(){
  const cycle=600+600*Math.random()
  const periods=[83,317,149,71].map(seconds=>seconds*(.8+.4*Math.random()))
  const phases=periods.map(()=>Math.random()*2*Math.PI)
  function ease(x){
    x=Math.max(0,Math.min(1,x))
    return x*x*(3-2*x)
  }
  return (time,playingNotes)=>{
    const arc=Math.cos(2*Math.PI*(time/cycle-.15))
    const ensemble=ease((arc+.98)*5)
    return periods.map((period,i)=>{
      const wave=Math.sin(2*Math.PI*time/period+phases[i])
      if(!i)return .91+.09*wave
      const activity=ease(.68+.37*arc+.58*wave)
      const space=playingNotes?(i===1 ? .42:.7):1
      return ensemble*space*(i===2 ? .27+.73*activity:activity)
    })
  }
}

// Virtual left and right speakers. Positive Y is up, negative Z is ahead.
function speakerPosition(name,side,time,motion,touch,depth){
  const {sin,cos}=Math
  let turn=.47*sin(time*.09)+.32*motion
  let height=.35*motion,range=1.18+.14*cos(time*.12),width=.79
  switch(name){
    case 'nautilus':
      turn=-time*2*Math.PI/480
      height=.32*sin(time*.11+side)
      break
    case 'mycelium':
      range=1.45+.43*sin(time*.36+side)
      height=.55*sin(time*.42+side)
      break
    case 'cathedral':
      turn=.19*sin(time*.07)
      range=touch?2.8:1.8
      height=.85+.24*motion
      break
    case 'murmuration':
      turn=(touch?1.12:.64)*sin(time*(touch?1.25:.31))
      height=.58+.43*cos(time*.48+side*.5)
      break
    case 'abyss':
      height=2.4*sin(time*.16)
      width=.58
      break
    case 'plasma':
      width=touch?1.45:1
      turn=(touch ? .7:.22)*sin(time*(touch?4:.64))
      break
    case 'silk':
      range=.85
      turn=.82*sin(time*.24)
      height=.21*cos(time*.33+side)
      break
  }
  const angle=side*width+turn*depth
  return [range*sin(angle),height*depth,-range*cos(angle)]
}

// Seconds from the nearest closed lid in iris.html.
function irisPhase(time){
  const angle=.65*time+2
  return (angle-2*Math.PI*Math.round(angle/(2*Math.PI)))/.65
}

function irisContact(previous,phase,alert){
  return previous<-.15&&phase>=-.15&&phase<.15&&alert<1
}

// Leave the attack clear, then let independent reflections ring for about eight seconds.
function cathedralImpulse(ac){
  const rate=ac.sampleRate,ir=ac.createBuffer(2,Math.round(rate*8.5),rate)
  let seed=48
  const scale=Math.sqrt(5/rate)
  for(let ch=0;ch<2;ch++){
    const data=ir.getChannelData(ch)
    for(let i=Math.round(rate*.078);i<data.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const t=i/rate-.078
      data[i]=(seed/2147483648-1)*scale*Math.min(1,t*8)*Math.exp(-t/1.2)
    }
  }
  return ir
}

// Build HRTF nodes only while enabled. The dry path remains a stereo bypass.
function spatialMix(ac,input,output,name,touch){
  const dry=ac.createGain()
  input.connect(dry).connect(output)
  let path,previous='off',retire
  function create(){
    const wet=ac.createGain(),centre=ac.createGain(),stereo=ac.createGain()
    for(const send of [wet,centre,stereo]){
      send.gain.value=0
      send.connect(output)
    }
    // Complementary first-order filters at 150 Hz keep the low end out of the moving pair.
    const k=Math.tan(Math.PI*150/ac.sampleRate),a=1/(1+k),den=[1,(k-1)*a]
    const low=ac.createIIRFilter([k*a,k*a],den)
    low.channelCount=1
    low.channelCountMode='explicit'
    input.connect(low).connect(centre)
    const high=ac.createIIRFilter([a,-a],den)
    const split=ac.createChannelSplitter(2)
    input.connect(high).connect(split)
    high.connect(stereo)
    const speakers=[0,1].map(i=>{
      const p=ac.createPanner()
      p.panningModel='HRTF'
      p.rolloffFactor=.45
      split.connect(p,i)
      p.connect(wet)
      return p
    })
    return {low,high,wet,centre,stereo,speakers}
  }
  return (mode,time,motion)=>{
    const now=ac.currentTime
    if(mode!==previous){
      previous=mode
      path??=create()
      const amount=mode==='immersive' ? .84:mode==='subtle' ? .32:0
      const enabled=mode==='off'?0:1
      dry.gain.setTargetAtTime(1-enabled,now,.12)
      path.centre.gain.setTargetAtTime(enabled,now,.12)
      path.stereo.gain.setTargetAtTime(enabled-amount,now,.12)
      path.wet.gain.setTargetAtTime(amount,now,.12)
      retire=now+1.2
    }
    if(mode==='off'){
      if(path&&now>=retire){
        input.disconnect(path.low)
        input.disconnect(path.high)
        for(const send of [path.wet,path.centre,path.stereo])send.disconnect()
        path=null
      }
      return
    }
    path.speakers.forEach((p,i)=>{
      const [x,y,z]=speakerPosition(name,i?1:-1,time,motion,touch,mode==='immersive'?1:.38)
      const ease=touch&&name==='plasma' ? .045:.12
      p.positionX.setTargetAtTime(x,now,ease)
      p.positionY.setTargetAtTime(y,now,ease)
      p.positionZ.setTargetAtTime(z,now,ease)
    })
  }
}

// Read the frame's clocks and a few explicit controls, never framebuffer pixels.
function livingFrame(){
  const x=typeof panX==='number'?panX:typeof yaw==='number'?yaw:0
  const y=typeof panY==='number'?panY:typeof pitch==='number'?pitch:0
  return {t:canvas.motionTime??time,time,speed:canvas.motionRate??1,
    width:innerWidth,height:innerHeight,intensity:canvas.intensity??1,
    data:{view:[x,y],width:canvas.width,height:canvas.height,...canvas.livingData?.()}}
}
function livingVisual({active,sec,ids,level}){
  if(active!=null)canvas.livingActive=active
  if(sec!=null)canvas.livingSec=sec
  if(ids&&canvas.livingActive)canvas.livingFlash?.(ids,level)
}

// Each score uses the scene clock, including its pauses and slow frames.
if(parent!==window&&location.search==='?session'){
  // File URLs have opaque origins. Keep the same bridge for offline and hosted sessions.
  const send=(data,transfer=[])=>parent.postMessage(data,location.protocol==='file:'?'*':location.origin,transfer)
  let capturing=false
  function capture(){
    // Read after the scene's animation callback, before WebGL discards its drawing buffer.
    requestAnimationFrame(async()=>{
      try{
        if(!playing)return
        const fragment=await createImageBitmap(canvas)
        send({fragment},[fragment])
      }catch{
        // The underlying dissolve continues when bitmap transfer is unavailable.
      }finally{capturing=false}
    })
  }
  addEventListener('message',e=>{
    if(e.source!==parent||(location.protocol!=='file:'&&e.origin!==location.origin))return
    if(e.data?.bands)canvas.hear(e.data.bands)
    if(e.data?.living){
      const was=canvas.livingActive
      livingVisual(e.data.living)
      if(!was&&canvas.livingActive)report()
    }
    if(e.data?.capture&&!capturing&&playing&&window.createImageBitmap){
      capturing=true
      capture()
    }
    if(typeof e.data?.play==='boolean'&&e.data.play!==playing)
      dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))
  })
  addEventListener('keydown',e=>{
    if(e.isTrusted&&['Space','KeyF','KeyM','ArrowRight','Escape'].includes(e.code)){
      e.preventDefault()
      e.stopImmediatePropagation()
      if(!e.repeat)send({key:e.code})
    }
  },true)
  canvas.perform=gesture=>send({gesture})
  canvas.soundContact=data=>send({contact:data,width:canvas.width,height:canvas.height,intensity:canvas.intensity})
  canvas.addEventListener('pointerdown',()=>send({reveal:true}))
  canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!e.buttons)send({reveal:true})})
  let reportTimer
  function report(){
    clearTimeout(reportTimer)
    if(playing)send({time:canvas.motionTime??time,flockPan:canvas.flockPan,
      livingState:canvas.livingActive?livingFrame():undefined})
    reportTimer=setTimeout(report,canvas.livingActive?30:100)
  }
  report()
  send({ready:true})
}else{
  // Attack and decay in seconds. Each partial has a frequency ratio and relative level.
  const glass={bed:[1,2,3,4.01],attack:.055,decay:3.6,tones:[[1,1],[2.01,.19],[4.08,.065]],bend:1.006}
  const drop={bed:[1,1.5,3],attack:.065,decay:1.85,tones:[[1,1],[2,.23],[3,.06]],bend:.79}
  const reed={bed:[1,2,3,5],attack:.46,decay:4.7,tones:[[1,1],[3,.19],[5,.044]],bend:.984}
  const choir={bed:[1,1.005,1.5,2,3],attack:.8,decay:6,tones:[[1,1],[1.006,.32],[2,.15],[3,.09]],bend:.992}
  const bronze={bed:[1,2,3,4.02],attack:.085,decay:4.3,tones:[[1,1],[2.68,.18],[4.11,.08]],bend:1.014}
  const wood={bed:[1,2],attack:.035,decay:1.35,tones:[[1,1],[2.76,.17],[3.94,.08]],bend:1.045}
  const harp={bed:[1,1.5,2,3],attack:.052,decay:2.8,tones:[[1,1],[2,.32],[3,.18],[4,.055]],bend:1.003}
  const bow={bed:[1,1.5,2,2.004,3],attack:.57,decay:5.2,tones:[[1,1],[2,.34],[3,.12],[4,.055]],bend:.96}
  const pulse={bed:[1,2,3],attack:.09,decay:1.65,tones:[[1,1],[1.5,.21],[2,.12]],bend:1.19}
  const hollow={bed:[1,2,2.005,4],attack:.31,decay:5.6,tones:[[1,1],[2.005,.27],[3.02,.11]],bend:1.028}

  // Pitches are ratios above the root. The final pair sets the interval and delay
  // of a softer answering voice. Motion follows the corresponding shader phase.
  function scoreFor(voice,root,notes,interval,motion,answer,delay){
    return {voice,root,notes,interval,motion,answer,delay,decay:voice.decay,
      partials:voice.bed}
  }
  const {sin,cos,PI}=Math
  const scores={
    nautilus:{root:98,partials:[1,1.5,2,3,4.5],air:420,decay:4.8,interval:7,
      motion:t=>Math.sin(.66*t+.32*Math.sin(.27*t))},
    monolith:{root:55,partials:[1,2,3,4,6],notes:[3,4,5,6,8],air:210,decay:5,interval:8,
      motion:t=>Math.sin(.11*t*.71)},
    plasma:{root:73.416,partials:[1,2,3,6,9],air:1600,decay:.85,interval:1.3,
      motion:t=>Math.cos(3*.31*t)},
    silk:{root:146.832,partials:[1,1.5,2,3,5],decay:3.2,interval:4,
      motion:t=>Math.sin(.24*t)},

    // Specimens
    medusa:scoreFor(drop,82.41,[2,3,4,4.5,6],5.9,t=>cos(.97*t+.23*sin(.43*t)),1.5,.64),
    crinoid:scoreFor(harp,110,[1.5,2,2.5,3,5],4.6,t=>sin(.79*t),2,.39),
    gorgonia:scoreFor(reed,87.31,[2,2.4,3,4,4.8],7.8,t=>sin(.32*t),1.5,1.3),
    volvox:scoreFor(glass,130.81,[1.5,2,3,3.75,4],3.8,t=>sin(.83*t+1.2*sin(.28*t)),.75,.46),
    mobius:scoreFor(bow,98,[2,2.25,3,4,4.5],8.2,t=>cos(2*PI*t/38),.5,2.1),
    mycelium:scoreFor(wood,110,[2,3,4,5,6],3.3,t=>sin(.42*t),1.5,.28),
    chrysalis:scoreFor(choir,73.42,[2,3,3.6,4,6],10,t=>sin(.28*t),2,1.68),
    ferro:scoreFor(bronze,65.41,[2,3,4,4.8,6],5.4,t=>sin(.41*t)*cos(.54*t),.75,.52),

    // Living fields
    pelagos:scoreFor(reed,82.41,[2,2.25,3,4.5,6],8,t=>sin(.24*t),.75,1.7),
    cytoplasm:scoreFor(drop,116.54,[1.5,2,3,4,4.5],4.2,t=>sin(.54*t),2,.19),
    cortex:scoreFor(pulse,98,[1.5,2,2.4,3,4],3.9,t=>sin(.57*t+.67*cos(.28*t)),1.5,.32),
    dunes:scoreFor(bow,73.42,[2,2.5,3,4,5],10.5,t=>cos(.23*t),1.25,2.4),
    abyss:scoreFor(hollow,49,[3,4,4.5,6,8],12,t=>sin(.21*t),.5,2.8),
    loom:scoreFor(harp,123.47,[1.5,2,2.25,3,4.5],3.5,t=>(sin(.33*t)+cos(.29*t))*.5,1.5,.51),
    chromatophore:scoreFor(pulse,87.31,[2,3,4,5,6],4.7,t=>sin(.59*t+1.26*cos(.24*t)),2,.48),

    // Atmospheres
    aurora:scoreFor(choir,110,[1.5,2,3,4,5],9,t=>sin(.085*t),1.5,2.6),
    nebula:scoreFor(hollow,61.74,[2,3,4,4.5,6],13,t=>cos(.072*t),2,3.4),
    caustics:scoreFor(glass,146.83,[1.5,2,2.5,3,4],4.4,t=>sin(.37*t),1.25,.33),
    incense:scoreFor(reed,98,[1.5,2,2.4,3,4],9.4,t=>sin(.89*t)*cos(.17*t),.75,2.2),
    eclipse:scoreFor(bow,55,[2,3,4,6,8],14,t=>-cos(.054*t),.5,3.1),

    // Impossible architecture
    cathedral:scoreFor(choir,65.41,[2,3,4,5,6],8.8,t=>sin(.195*t),1.5,1.07),
    vault:scoreFor(bronze,73.42,[2,2.25,3,4,6],6.4,t=>cos(.61*t+1.6),.5,.92),
    escher:scoreFor(wood,98,[1.5,2,3,4,6],4.1,t=>sin(.12*t),2,.73),
    orrery:scoreFor(glass,82.41,[2,3,4,5,7.5],6.7,t=>sin(.16*t+cos(.035*t)),1.5,1.45),
    infinity:scoreFor(hollow,87.31,[1.5,2,3,4,6],7.94,t=>cos(2*PI*.126*t),2,1.98),

    // Mathematical hypnosis
    harmonograph:scoreFor(bow,110,[1.5,2,2.5,3,4],6,t=>sin(.26*t)*cos(.37*t),1.5,.84),
    moire:scoreFor(choir,98,[1.5,2,2.25,3,4],9.6,t=>sin(.044*t),1.005,.73),
    chladni:scoreFor(bronze,110,[1.5,2,3,4,5],7.2,t=>-cos(.127*t),2,.66),
    phyllotaxis:scoreFor(harp,130.81,[1.5,2,2.5,3,3.75],4.8,t=>sin(.13*t),1.25,.618),
    pendulum:scoreFor(wood,130.81,[1,1.5,2,3,4],3.8,t=>sin(2*PI*(t+10)*82/210),1.5,105/82),

    // Elemental
    magma:scoreFor(pulse,55,[2,3,4,4.5,6],6.6,t=>cos(.085*t),.5,1.12),
    mercury:scoreFor(drop,98,[1.5,2,2.5,3,4],4.6,t=>sin(.24*t),.75,.28),
    glacier:scoreFor(glass,73.42,[2,3,4,6,8],11,t=>cos(.053*t),2,2.15),
    ember:scoreFor(wood,82.41,[2,3,4,5,7.5],3.7,t=>sin(.22*t),1.25,.16),
    vortex:scoreFor(hollow,61.74,[2,2.4,3,4,4.8],7.4,t=>sin(.135*t),.75,.76),

    // Worlds within worlds
    aperture:scoreFor(pulse,73.42,[2,2.4,3,4,6],5.6,t=>sin(.18*2.3*t),.75,.79),
    reef:scoreFor(drop,130.81,[1.5,2,2.25,3,4],4.9,t=>sin(1.2*t),1.5,.37),
    synapse:scoreFor(pulse,123.47,[1.5,2,3,4,4.5],3.2,t=>cos(2.7*t),2,.23),
    geode:scoreFor(bronze,92.5,[2,3,4,5,6],7.7,t=>sin(.32*t),1.5,1.63),
    bloom:scoreFor(harp,116.54,[1.5,2,2.5,3,4],5.2,t=>cos(.235*t*2*PI),2,.82),
    continuum:scoreFor(choir,82.41,[2,3,4,4.5,6],11.6,t=>cos(.086*t*PI),.5,2.9),

    // Alien intelligence
    iris:scoreFor(hollow,98,[1.5,2,2.4,3,4.8],8.6,t=>-cos(.65*t+2),1.5,1.22),
    murmuration:scoreFor(reed,110,[1.5,2,2.25,3,4],6.3,t=>sin(.48*t),1.5,.86),
    colony:scoreFor(wood,146.83,[1,1.5,2,2.5,3],3.1,t=>sin(.52*t)*cos(.36*t),.75,.34),
    mimic:scoreFor(drop,110,[1.5,2,2.4,3,4],5.5,t=>sin(.72*t),1,1.36),
    oracle:scoreFor(choir,87.31,[1.5,2,3,3.75,4.5],7,t=>cos(1.88*t),1.25,1.47),
    hive:scoreFor(pulse,110,[1.5,2,3,4,5],3.7,t=>cos(1.7*t),1.5,.46),

    // Liquid light
    opal:scoreFor(glass,123.47,[1.5,2,2.4,3,4],6.9,t=>sin(.19*t),1.5,.75),
    prism:scoreFor(harp,146.83,[1,1.5,2,2.5,3],5.3,t=>sin(.37*t),2,.44),
    bismuth:scoreFor(bronze,82.41,[2,2.5,3,4,5],5.8,t=>sin(.23*t),1.25,.67),
    film:scoreFor(drop,146.83,[1.5,2,3,3.75,4.5],5,t=>sin(.26*1.63*t),.5,.21),
    lenticular:scoreFor(glass,98,[2,2.25,3,4,4.5],6.2,t=>cos(.18*.52*t),.75,.9),
    afterglow:scoreFor(bow,130.81,[1,1.5,2,3,4],7.5,t=>sin(.22*t),1.5,1.56),

    // Impossible landscapes
    archipelago:scoreFor(reed,123.47,[1,1.5,2,2.5,3],8.5,t=>sin(.12*t),2,1.92),
    tidal:scoreFor(hollow,65.41,[2,3,4,5,6],8.7,t=>cos(.36*t),1.5,1.81),
    inversion:scoreFor(bronze,61.74,[2,3,4,4.5,6],9.7,t=>sin(.115*t),.5,1.62),
    garden:scoreFor(harp,98,[2,2.5,3,4,5],5.7,t=>sin(.19*1.7*t),1.25,.94),
    horizon:scoreFor(bow,87.31,[1.5,2,3,4,5],10.8,t=>sin(.097*.36*t),1.5,2.65),

    // Living textiles
    velvet:scoreFor(reed,73.42,[2,2.5,3,4,4.5],9.3,t=>cos(.21*t),.75,1.58),
    lace:scoreFor(harp,138.59,[1,1.5,2,3,4],4.5,t=>sin(.23*1.7*t),1.5,.31),
    suture:scoreFor(wood,116.54,[1.5,2,2.4,3,4],4.3,t=>sin(.29*1.6*t),1,.24),
    plume:scoreFor(glass,110,[1.5,2,2.5,3,4.5],5.6,t=>cos(.25*t),1.25,.58),
    shroud:scoreFor(hollow,58.27,[2,3,3.6,4,6],11.5,t=>sin(.24*1.42*t),.75,2.47),

    // Datamoshing
    slipstream:scoreFor(pulse,73.42,[1,1.5,2,2.4,3],3.8,t=>sin(.15*t*1.5),.75,.39),
    lacuna:scoreFor(bow,65.41,[1.5,2,3,4,5],9.7,t=>cos(.17*t),.5,2.14),
    palimpsest:scoreFor(glass,98,[1,1.5,2,3,4],5.9,t=>sin(.28*t*2),1.5,.86),

    // Memory corruption
    ghostsignal:scoreFor(hollow,65.41,[2,3,4,4.5,6],8.4,t=>sin(.21*t),.5,2.4),
    entropy:scoreFor(bronze,82.41,[1,1.5,2,3,4],5.8,t=>sin(.35*t-1.1),1.5,.72),
    timefall:scoreFor(drop,123.47,[1,1.5,2,2.25,3],3.9,t=>cos(.7*t),.75,.46),
    parasite:scoreFor(wood,73.42,[2,3,4,5,6],4.6,t=>sin(.87*t),.5,.32),
    feedback:scoreFor(pulse,98,[1,1.5,2,3,4],5.2,t=>sin(.22*t),1.5,.54),
    amnesia:scoreFor(choir,87.31,[1,2,2.5,3,4],9.6,t=>cos(.38*t),.5,2.7)
  }
  const name=canvas.dataset.score
  const panel=document.createElement('div')
  panel.id='sound'
  panel.innerHTML=`<style>
    #sound{position:fixed;right:calc(12px + env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom));display:flex;align-items:center;background:#08091399;border-radius:26px;color:white;transition:opacity .45s;user-select:none;-webkit-user-select:none;backdrop-filter:blur(10px)}
    #sound button{display:grid;place-items:center;border:none;background:none;color:inherit;width:46px;height:46px;cursor:pointer;border-radius:50%}
    #sound input{margin:0 4px 0 17px;width:114px;height:40px;accent-color:#dfd5ff}
    #sound.scene.idle:not(:has(:focus-visible)),#libraryBack{opacity:0;pointer-events:none}
    #libraryBack{position:fixed;bottom:calc(12px + env(safe-area-inset-bottom));left:calc(12px + env(safe-area-inset-left));width:46px;height:46px;display:grid;place-items:center;background:#08091399;color:white;border-radius:50%;transition:opacity .45s}
    #sound:not(.idle)+#libraryBack,#libraryBack:focus-visible{opacity:1;pointer-events:auto}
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
  panel.append(canvas.adjust)
  document.body.append(panel)
  if(!canvas.tracks){
    panel.classList.add('scene')
    panel.insertAdjacentHTML('afterend','<a id="libraryBack" href="'+pageUrl('')+'" aria-label="Scene library"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M11 5l-7 7 7 7M4 12h16"/></svg></a>')
    canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!e.buttons)reveal()})
  }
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
  // The recordings use different modes even where the generative voices share a root.
  const minor=new Set('abyss aperture chromatophore chrysalis cortex cytoplasm eclipse entropy ferro ghostsignal glacier gorgonia hive incense inversion iris lenticular magma medusa mercury mimic mobius monolith murmuration mycelium nautilus nebula opal parasite plasma shroud slipstream suture synapse tidal timefall vault velvet vortex'.split(' '))
  function playable(name,root){
    const steps=minor.has(name)?[0,3,5,7,10]:[0,2,4,7,9]
    while(root<120)root*=2
    return steps.map(step=>root*2**(step/12))
  }
  function silenceHands(pause=false){
    for(const target of canvas.tracks??[canvas])target.perform?.({type:'reset',pause})
  }
  function build(){
    const ac=ctx,master=ac.createGain()
    master.gain.value=0
    master.connect(ac.destination)
    output=master.gain
    if(!canvas.tracks){
      const tick=instrumentFor(name,ac,master)
      const render=()=>tick(canvas.motionTime??time,true)
      render.dispose=tick.dispose
      return render
    }
    const voices=new Map()
    const render=()=>{
      for(const [track,voice] of voices){
        if(!canvas.tracks.includes(track)){
          voice.stop()
          voices.delete(track)
        }
      }
      for(const track of canvas.tracks){
        if(!track.ready)continue
        if(!voices.has(track)){
          const gain=ac.createGain(),sources=[]
          gain.gain.value=0
          gain.connect(master)
          const tick=instrumentFor(track.name,ac,gain,sources,track)
          voices.set(track,{gain,tick,stop(){
            track.perform?.({type:'reset'})
            tick.dispose()
            for(const source of sources)source.stop()
            gain.disconnect()
          }})
        }
        const voice=voices.get(track)
        voice.gain.gain.setTargetAtTime(track.level,ac.currentTime,.045)
        voice.tick(track.time,track.active)
      }
    }
    render.dispose=()=>{
      for(const voice of voices.values())voice.stop()
      voices.clear()
    }
    return render
  }
  async function localAudio(ac,path){
    const bytes=await new Promise((resolve,reject)=>{
      const script=document.createElement('script')
      script.src=path
      script.loadLoop=data=>{
        const raw=atob(data),bytes=new Uint8Array(raw.length)
        for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
        resolve(bytes.buffer)
      }
      script.onerror=()=>{script.remove();reject()}
      script.onload=()=>script.remove()
      document.head.append(script)
    })
    return ac.decodeAudioData(bytes)
  }
  async function recording(name,ac,layer,isolated=false){
    const slug=name==='ghostsignal'?'ghost-signal':name
    if(location.protocol==='file:'){
      // File URLs cannot fetch adjacent audio. Use the listening room's lossless package.
      const title=name==='ghostsignal'?'Ghost Signal':name[0].toUpperCase()+name.slice(1)
      const folder=name==='nautilus'?'nautilus/production':'production/'+slug
      return localAudio(ac,'music/'+folder+'/'+title+'.loop.js')
    }
    const folder=isolated?'spatial/':'stems/'
    const url=(layer==null?'scores/'+slug:folder+slug+'-'+layer)+'.mp3?v=2'
    let cache,response
    try{
      cache=await caches.open('forma-music:'+new URL('.',location.href).href)
      response=await cache.match(url)
    }catch{}
    const fresh=!response
    if(fresh)response=await fetch(url)
    if(!response.ok)throw Error('Music unavailable')
    const copy=fresh&&cache?response.clone():null
    const decoded=await ac.decodeAudioData(await response.arrayBuffer())
    if(decoded.numberOfChannels!==(isolated?1:2)||Math.abs(decoded.duration-122)>.1)throw Error('Incomplete music')
    if(copy)cache.put(url,copy).catch(()=>{})
    return decoded
  }
  // Follow sustained lows and mids, and pick out new attacks above the moving treble floor.
  function listen(ac,music,track){
    const analyser=ac.createAnalyser()
    analyser.smoothingTimeConstant=.38
    music.connect(analyser)
    const bins=new Float32Array(analyser.frequencyBinCount)
    const edges=[40,210,850,6500].map(hz=>Math.round(hz*analyser.fftSize/ac.sampleRate))
    let floor=-90
    return ()=>{
      analyser.getFloatFrequencyData(bins)
      function peak(i){
        let db=-90
        for(let j=edges[i];j<edges[i+1];j++)db=Math.max(db,bins[j])
        return db
      }
      const high=peak(2),level=track?track.level:1
      if(floor===-90)floor=high
      const bands=[(peak(0)+46)/18,(peak(1)+48)/20,(high-floor)/15]
        .map(v=>level*Math.min(1,Math.max(0,v)))
      floor+=(high-floor)*.05
      if(track)track.frame.contentWindow?.postMessage({bands},'*')
      else canvas.hear(bands)
    }
  }
  function instrumentFor(name,ac,master,sources=[],track){
    const score=scores[name],instrument=score.voice
    const electric=name==='plasma',stone=name==='monolith',silk=name==='silk'
    const bus=ac.createGain(),room=ac.createConvolver()
    const stage=ac.createGain()
    bus.connect(stage)
    const hall=name==='cathedral'
    const scoreOut=hall?ac.createGain():master
    if(hall){
      scoreOut.gain.value=.75
      scoreOut.connect(master)
    }
    const moveScore=spatialMix(ac,stage,scoreOut,name,false)
    const meter=ac.createGain(),wet=ac.createGain()
    if(hall){
      room.normalize=false
      room.buffer=cathedralImpulse(ac)
      const bass=ac.createBiquadFilter(),air=ac.createBiquadFilter()
      bass.type='highpass'
      bass.frequency.value=145
      air.frequency.value=5200
      wet.gain.value=.85
      meter.connect(room)
      room.connect(bass).connect(air).connect(wet)
    }else{
      const impulse=ac.createBuffer(2,Math.floor(ac.sampleRate*score.decay*.64),ac.sampleRate)
      for(let channel=0;channel<2;channel++){
        const data=impulse.getChannelData(channel)
        for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length)**3
      }
      room.buffer=impulse
      wet.gain.value=stone||instrument ? .16:.29
      room.connect(wet)
    }
    bus.connect(room)
    wet.connect(scoreOut)
    const notesBus=ac.createGain(),touchBus=ac.createGain()
    const background=ac.createGain(),music=ac.createGain()
    background.gain.value=0
    background.connect(bus)
    music.connect(stage)
    music.connect(meter)
    notesBus.connect(background)
    const status=document.getElementById('soundStatus')
    let living,originTime
    const visual=data=>{
      if(track)track.frame.contentWindow?.postMessage({living:data},'*')
      else livingVisual(data)
    }
    const frame=()=>{
      if(!track)return livingFrame()
      const sample=track.livingState
      if(!sample)return null
      // Bound prediction if a frame stalls or a tab is returning from sleep.
      const age=Math.min(.055,Math.max(0,(performance.now()-track.sampledAt)/1000))
      return {...sample,t:sample.t+age*sample.speed,time:sample.time+age}
    }
    function startLiving(now){
      target.perform({type:'reset'})
      const tone=Object.entries({glass,drop,reed,choir,bronze,wood,harp,bow,pulse,hollow})
        .find(([,preset])=>preset===instrument)?.[0]??(stone?'bronze':electric?'pulse':'bow')
      const load=async i=>{
        const decoder=new OfflineAudioContext(2,1,24000)
        return recording(name,decoder,i)
      }
      originTime??=now
      analyse??=listen(ac,meter,track)
      living=FormaLiving.create({ac,name,root:score.root,scale,tone,motion:score.motion,
        output:music,origin:originTime,visual,frame,load,hosted:location.protocol!=='file:'})
    }
    function stopLiving(){
      living?.dispose()
      living=null
      if(track)track.livingState=null
    }
    let request,bank,analyse,earTones,earGain,hearing=false,duckUntil=0
    async function loadScore(job){
      if(job.evolving||job.isolated){
        try{
          if(location.protocol==='file:')throw Error('Layers require HTTP')
          // Decode at the stems' native rate to halve memory during journey crossfades.
          const decoder=new OfflineAudioContext(2,1,24000)
          job.buffers=await Promise.all([0,1,2,3].map(i=>recording(name,decoder,i,job.isolated)))
          return
        }catch{
          job.fallback=true
          if(job!==request||bank?.layers.length===1)return
        }
      }
      try{job.buffers=[await recording(name,ac)]}
      catch{job.failed=true}
    }
    function fadeScore(group,now,level,seconds){
      const param=group.gain
      const current=param.value
      param.cancelScheduledValues(now)
      param.setValueAtTime(current,now)
      param.linearRampToValueAtTime(level,now+seconds)
    }
    function startScore(buffers,now){
      const bus=ac.createGain()
      bus.gain.value=0
      const isolated=request.isolated&&!request.fallback
      const position=isolated?instrumentSpace(ac,bus,name):null
      if(isolated){
        bus.connect(scoreOut)
        bus.connect(meter)
      }else bus.connect(music)
      analyse??=listen(ac,meter,track)
      const start=now+.04,origin=originTime??start
      originTime=origin
      const evolve=request.evolving&&buffers.length===4?(bank?.evolve??arrangement()):null
      const epoch=evolve&&bank?.evolve?bank.epoch:start
      const initial=evolve?.(start-epoch,false)
      const layers=buffers.map((buffer,i)=>{
        const loop=ac.createBufferSource()
        loop.buffer=buffer
        loop.loop=true
        // One second of wrapped audio on either side keeps MP3 padding outside the loop.
        loop.loopStart=buffer.duration>121?1:0
        loop.loopEnd=loop.loopStart+120
        const layer=buffers.length===4?ac.createGain():bus
        const move=position?.(layer,i)
        if(initial)layer.gain.value=initial[i]
        if(evolve&&!isolated)layer.connect(bus)
        loop.connect(layer)
        loop.start(start,loop.loopStart+(start-origin)%120)
        sources.push(loop)
        loop.onended=()=>sources.splice(sources.indexOf(loop),1)
        return {loop,gain:layer.gain,move}
      })
      if(bank){
        fadeScore(bank,start,0,1.5)
        for(const {loop} of bank.layers)loop.stop(start+1.6)
      }
      bank={gain:bus.gain,layers,evolve,epoch,origin,isolated}
      fadeScore(bank,start,.68,hearing?1.5:3)
      hearing=true
    }
    let rootFrequency=score.root
    while(rootFrequency<150)rootFrequency*=2
    function soundtrack(now,active){
      const selected=canvas.soundtrack
      const missing=selected.living&&(typeof FormaLiving==='undefined'||!FormaLiving.scores.has(name))
      const prefs=missing?{...selected,living:false,music:true}:selected
      const isolated=prefs.spatial==='instruments'
      if(prefs.living&&!living)startLiving(now)
      // Let the current part finish the handoff if a recording is still loading.
      if(living&&!prefs.living&&!prefs.music)stopLiving()
      if(!prefs.music)request=null
      else if(request?.evolving!==prefs.evolving||request.isolated!==isolated){
        request={evolving:prefs.evolving,isolated}
        if(bank?.isolated&&isolated&&!!bank.evolve!==prefs.evolving){
          // Both recorded modes use the same dry parts. Keep their clocks and room tails.
          bank.evolve=prefs.evolving?arrangement():null
          bank.epoch=now
          if(!bank.evolve)for(const {gain} of bank.layers)gain.setTargetAtTime(1,now,.5)
        }else if(!bank||!!bank.evolve!==prefs.evolving||bank.isolated!==isolated)loadScore(request)
      }
      if(request?.buffers&&(!track||track.level>0)){
        startScore(request.buffers,now)
        request.buffers=null
      }
      const composed=prefs.music&&!!bank
      if(living&&prefs.music&&(composed||request.failed))stopLiving()
      const synthetic=!prefs.living&&(!prefs.music||(!bank&&request.failed))
      if(bank&&hearing!==composed){
        hearing=composed
        fadeScore(bank,now,composed ? .68:0,composed?3:.25)
      }
      if(composed){
        if(bank.isolated)for(const layer of bank.layers)layer.move?.(now-bank.origin)
        if(bank.evolve){
          const playingNotes=hands.size>0||now<duckUntil
          const levels=bank.evolve(now-bank.epoch,playingNotes)
          bank.layers.forEach(({gain},i)=>gain.setTargetAtTime(levels[i],now,playingNotes ? .18:1.6))
        }
        analyse()
      }
      let message=''
      if(living){
        living.tick(active,canvas.mix.touch,prefs.solo)
        analyse()
        message=living.message()
      }
      if(prefs.music){
        if(request.failed)message=bank?'Music unavailable · keeping current mix':'Music unavailable · using generative sound'
        else if(request.fallback&&bank)message='Layers unavailable · playing Original'
        else if(!bank||!!bank.evolve!==prefs.evolving||bank.isolated!==isolated)message=isolated?'Loading instruments…':prefs.evolving?'Loading layers…':'Loading music…'
      }
      if(missing&&!message)message='Living score unavailable · playing Original'
      if(active&&status.textContent!==message)status.textContent=message
      background.gain.setTargetAtTime(synthetic?1:0,now,.14)
      if(prefs.ears&&!earTones){
        const stereo=ac.createChannelMerger(2)
        earGain=ac.createGain()
        earGain.gain.value=0
        stereo.connect(earGain).connect(master)
        earTones=[0,1].map(i=>{
          const osc=ac.createOscillator()
          osc.frequency.value=rootFrequency+(i-.5)*prefs.difference
          osc.connect(stereo,0,i)
          osc.start()
          sources.push(osc)
          return osc
        })
      }
      if(earTones){
        earTones.forEach((osc,i)=>osc.frequency.setTargetAtTime(rootFrequency+(i-.5)*prefs.difference,now,.04))
        earGain.gain.setTargetAtTime(prefs.ears?10**(prefs.level/20):0,now,.16)
      }
      return synthetic
    }
    touchBus.connect(room)
    const moveTouch=spatialMix(ac,touchBus,scoreOut,name,true)
    function voice(source,level,position,destination=background){
      const gain=ac.createGain(),stereo=ac.createStereoPanner()
      gain.gain.value=level
      stereo.pan.value=position
      source.connect(gain).connect(stereo).connect(destination)
      return {gain:gain.gain,pan:stereo.pan}
    }
    // Plasma's upper partials share a modulator so the arcs tighten together.
    const current=ac.createGain()
    if(electric){
      const buzz=ac.createOscillator()
      buzz.frequency.value=score.root*2
      buzz.connect(current)
      buzz.start()
      sources?.push(buzz)
    }
    const bed=score.partials.map((ratio,i)=>{
      const osc=ac.createOscillator()
      osc.frequency.value=score.root*ratio
      if(electric&&i>0)current.connect(osc.frequency)
      const v=voice(osc,0,0,bus)
      osc.start()
      sources?.push(osc)
      return {...v,detune:osc.detune}
    })
    const iris=name==='iris'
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
      sources?.push(noise)
    }
    const bedLevel=instrument ? .041:stone ? .05:silk ? .048:.09
    const attack=instrument?.attack??(electric ? .034:stone ? .085:silk ? .27:.13)
    const tones=instrument?.tones??[[1,1],[stone?2.71:2.004,.24],[electric?5.02:3.01,.09]]
    // Keep the stone drone low, but place its strikes above tablet bass roll-off.
    const notes=score.notes??score.partials.map(ratio=>ratio*2)
    function chime(now,ratio,position,level=1){
      const duration=score.decay*(.76+.45*Math.random())
      const peak=stone ? .078:instrument ? .047:.045
      for(const [multiple,gain] of tones){
        const osc=ac.createOscillator()
        osc.frequency.value=score.root*ratio*multiple
        if(instrument||name==='nautilus'||electric){
          const start=osc.frequency.value
          osc.frequency.setValueAtTime(start*(instrument?.bend??(electric?1.46:.84)),now)
          osc.frequency.exponentialRampToValueAtTime(start,now+attack*1.65)
        }
        const v=voice(osc,0,position,notesBus)
        v.gain.setValueAtTime(0,now)
        v.gain.linearRampToValueAtTime(level*gain*peak,now+attack)
        v.gain.exponentialRampToValueAtTime(.00001,now+duration)
        osc.start(now)
        osc.stop(now+duration+.02)
      }
    }
    const scale=playable(name,score.root)
    const hands=new Map()
    const flock=name==='murmuration',velvet=name==='velvet',bell=name==='cathedral'
    const timbre=bell?bronze:name==='nautilus'?harp:silk?bow:flock?drop:instrument
    const held=electric||(!velvet&&[bow,reed,choir,hollow].includes(timbre))
    const target=track??canvas
    touchBus.gain.value=canvas.mix.touch
    let birds,nextFlutter=0,nextPass=ac.currentTime+2
    let surf,ambience,nextBreak=0
    let blink,lastPhase,take=0
    if(flock||iris||name==='tidal'){
      const effect=flock?'flight':iris?'lids':'surf'
      const load=location.protocol==='file:'?localAudio(ac,'music/'+name+'/'+(effect[0].toUpperCase()+effect.slice(1))+'.loop.js'):
        fetch('effects/'+effect+'.mp3').then(r=>r.arrayBuffer()).then(bytes=>ac.decodeAudioData(bytes))
      load.then(buffer=>{
        if(iris)blink=buffer
        else if(flock)birds=buffer
        else surf=buffer
      }).catch(()=>{}) // Keep the musical response if samples are unavailable.
    }
    function flyby(at,pan,close){
      if(close&&at<nextFlutter)return
      if(close)nextFlutter=at+1.4
      const source=ac.createBufferSource()
      source.buffer=birds
      const rate=.79+.33*Math.random()
      source.playbackRate.value=rate
      // The close wingbeats follow the guarded flock loop in flight.mp3.
      const from=close?16.42:16.2
      const end=at+((close?18.5:20.28)-from)/rate
      const v=voice(source,0,pan,close?touchBus:stage)
      v.pan.setValueAtTime(pan,at)
      v.pan.linearRampToValueAtTime(-.72*pan,end)
      v.gain.setValueAtTime(0,at)
      // Leave the close, touch-triggered flutter at its usual level.
      const pass=living ? .22*10**(-1.5/20):.22
      v.gain.linearRampToValueAtTime(close ? .32:pass,at+.18)
      v.gain.setTargetAtTime(0,end-.42,.075)
      source.start(at,from)
      source.stop(end)
    }
    function strike(index,pan,at,level){
      const length=velvet ? .19:flock ? .48:bell?8:timbre?.decay??score.decay
      const rise=velvet ? .036:flock ? .018:Math.min(.09,timbre?.attack??attack)
      const hz=scale[index]*(flock?2:1)
      for(const [ratio,weight] of velvet||flock?[[1,1]]:timbre?.tones??tones){
        const osc=ac.createOscillator()
        osc.frequency.value=hz*ratio
        const v=voice(osc,0,pan,touchBus)
        if(canvas.soundtrack.spatial!=='off'&&(flock||name==='mycelium')){
          const spread=canvas.soundtrack.spatial==='immersive'?1:.45
          v.pan.setValueAtTime(pan,at)
          const end=(pan<0?-1:1)*(flock ? -.85:1)
          v.pan.linearRampToValueAtTime(pan+spread*(end-pan),at+(flock ? .24:.57))
        }
        v.gain.setValueAtTime(0,at)
        v.gain.linearRampToValueAtTime(.071*weight*level,at+rise)
        v.gain.exponentialRampToValueAtTime(.00001,at+length)
        osc.start(at)
        osc.stop(at+length+.02)
      }
    }
    function lift(hand,now){
      const end=Math.max(now,hand.start+.1)
      for(const {osc,gain} of hand.voices){
        gain.cancelScheduledValues(end)
        gain.setTargetAtTime(0,end,.19)
        osc.stop(now+1.4)
      }
    }
    target.perform=event=>{
      const {id,type,x,y,arm}=event
      if(living){
        if(type==='reset')living.reset(event.pause)
        else if(enabled&&playing&&ac.state==='running')living.gesture(event)
        return
      }
      const now=ac.currentTime
      if(type==='reset'){
        for(const hand of hands.values())lift(hand,now)
        hands.clear()
        return
      }
      let hand=hands.get(id)
      if(type==='up'){
        if(hand)lift(hand,now)
        hands.delete(id)
        return
      }
      if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>1||y<0||y>1)return
      if(arm!=null&&(!Number.isInteger(arm)||arm<0||arm>4))return
      if(!enabled||!playing||ac.state!=='running'||!canvas.mix.touch)return
      const pan=(2*x-1)*.8
      let index=arm??Math.round((1-y)*4)
      // Fingers landing in the same pitch band form a chord.
      if(arm==null){
        for(let i=0;i<2&&Array.from(hands.values()).some(h=>h!==hand&&h.index===index);i++)
          index=(index+2)%5
      }
      const hz=scale[index]*(electric?2**((x-.5)/12):1)
      if(type==='down'){
        if(hand||hands.size>=3)return
        hand={voices:[],start:now,last:now,index,x,y}
        hands.set(id,hand)
        duckUntil=now+.75
        if(surf&&now>=nextBreak){
          const wave=ac.createBufferSource()
          wave.buffer=surf
          wave.playbackRate.value=.94+.18*Math.random()
          const v=voice(wave,0,pan,touchBus)
          v.gain.setValueAtTime(0,now)
          v.gain.linearRampToValueAtTime(.32,now+.38)
          v.gain.setTargetAtTime(0,now+1.65,.48)
          wave.start(now,13.84)
          wave.stop(now+5)
          nextBreak=now+2.7
        }
        if(held){
          for(const [ratio,weight] of timbre?.tones??tones){
            const osc=ac.createOscillator()
            osc.frequency.value=hz*ratio
            if(electric&&ratio>1){
              current.connect(osc.frequency)
              osc.onended=()=>current.disconnect(osc.frequency)
            }
            const v=voice(osc,0,pan,touchBus)
            v.gain.setTargetAtTime(.045*weight,now,electric ? .022:.075)
            osc.start()
            hand.voices.push({...v,osc,ratio,weight})
          }
        }else if(birds){
          flyby(now,pan,true)
        }else if(flock||velvet||name==='mycelium'){
          const count=flock?7:4
          for(let i=0;i<count;i++){
            const delay=flock ? .074:velvet ? .05:.24
            const pos=pan*.72+(flock ? .4:.2)*sin(i*2.4)
            strike((index+i*(velvet?2:1))%5,pos,now+i*delay,(flock||velvet ? .5:1)*.78**i)
          }
        }else{
          strike(index,pan,now,1)
          if(instrument&&!bell)strike((index+2)%5,-pan,now+score.delay,.32)
        }
        return
      }
      if(!hand)return
      const distance=Math.hypot(x-hand.x,y-hand.y)
      if(distance<.008)return
      if(held){
        hand.index=index
        for(const v of hand.voices){
          v.pan.setTargetAtTime(pan,now,.06)
          v.osc.frequency.setTargetAtTime(hz*v.ratio,now,electric ? .095:.14)
          v.gain.cancelScheduledValues(now)
          v.gain.setTargetAtTime(v.weight*(.045+Math.min(.026,distance*.45)),now,.04)
          v.gain.setTargetAtTime(.038*v.weight,now+.1,.12)
        }
      }else if(birds){
        flyby(now,pan,true)
      }else if(now-hand.last>(velvet ? .045:.16)&&(velvet||index!==hand.index)){
        strike(index,pan,now,velvet ? .46:.63)
        hand.last=now
        hand.index=index
      }
      hand.x=x
      hand.y=y
    }
    let untilNote=stone||instrument ? .48:0,lastNoteTick=ac.currentTime
    let density=canvas.mix.density
    const tick=(time,active)=>{
      const now=ac.currentTime,motion=.5+.5*score.motion(time)
      const smooth=(param,value)=>param.setTargetAtTime(value,now,electric ? .046:.13)
      const synthetic=soundtrack(now,active)
      const spatial=canvas.soundtrack.spatial==='instruments'?'immersive':canvas.soundtrack.spatial
      moveScore(spatial,time,2*motion-1)
      moveTouch(spatial,time,2*motion-1)
      const mix=canvas.mix
      const sustained=Math.min(1,2*mix.atmosphere)
      const response=active&&!living?force*mix.touch:0
      smooth(notesBus.gain,Math.min(1,2*(1-mix.atmosphere)))
      smooth(touchBus.gain,mix.touch)
      if(electric)smooth(current.gain,16+76*motion+139*response)
      // Leave space between strikes in the more percussive scores.
      const swell=instrument===pulse||instrument===wood ? .24+.76*motion**3:1
      bed.forEach((v,i)=>{
        const drift=Math.sin(time*(.077+.047*i)+i*2.38)
        const overtone=i===0 ? .68+.32*motion:(.27+.68*motion+.43*response)*(.57+.36*drift)
        smooth(v.gain,(synthetic?sustained:.42*response)*bedLevel*swell*overtone/(1+i*.43))
        smooth(v.pan,.39*drift+.38*response*pan)
        smooth(v.detune,(electric?6:2)*drift+response*(electric?24:4))
      })
      if((surf||birds)&&!ambience){
        const loop=ac.createBufferSource()
        loop.buffer=surf||birds
        loop.loop=true
        loop.loopStart=1
        loop.loopEnd=flock?15:31
        ambience=voice(loop,0,0,stage)
        loop.start(now,1)
        sources.push(loop)
      }
      if(surf){
        // Follow the moon and crest in tidal.html without pitching the water with scene speed.
        ambience.gain.setTargetAtTime(.12+.21*motion,now,.45)
        smooth(ambience.pan,.26*sin(.18*.42*time))
      }
      if(birds){
        const centre=target.flockPan??0
        const sweep=centre+.64*(1-Math.abs(centre))*sin(.48*time)
        smooth(ambience.pan,sweep)
        // Leave room for the moving voices when the flock crosses the centre.
        const level=.26+.22*(1-Math.abs(sweep))
        smooth(ambience.gain,living ? level*10**(-2.5/20):level)
        if(now>=nextPass&&(!track||track.level>.1)){
          flyby(now,sweep,false)
          nextPass=now+3.6+Math.random()*3.2
        }
      }
      if(blink){
        const phase=irisPhase(time)
        const alert=track?track.alert??0:force*canvas.intensity
        // One quiet contact as the lids meet. Leave the reopening silent.
        if(irisContact(lastPhase,phase,alert)){
          const lid=ac.createBufferSource()
          lid.buffer=blink
          voice(lid,1-alert,0,master)
          lid.start(now,take*.4,.4)
          take=(take+1+Math.floor(Math.random()*2))%3
        }
        lastPhase=phase
      }else if(air){
        smooth(filter.frequency,score.air*(.57+.74*motion+response*(.4+pitch)))
        smooth(air.gain,sustained*(stone ? .012:electric ? .064:.095)*(.38+motion+.89*response))
        smooth(air.pan,.48*Math.sin(time*.17)+.47*response*pan)
      }
      if(hands.size&&(!active||!mix.touch))target.perform({type:'reset'})
      const dt=now-lastNoteTick
      lastNoteTick=now
      density+=(mix.density-density)*(1-Math.exp(-dt*2))
      untilNote-=dt*density
      if(synthetic&&untilNote<=0&&mix.density>0){
        const index=instrument ? Math.floor(2*motion+Math.random()*3):Math.floor(Math.random()*5)
        const ratio=notes[index]
        const position=Math.random()*1.4-.7
        chime(now,ratio,position)
        if(instrument&&Math.random()<.58)chime(now+score.delay,ratio*score.answer,-position,.49)
        if(silk&&Math.random()<.63)chime(now+.74+Math.random(),ratio*1.5,.6*Math.sin(time))
        untilNote=score.interval*(.53+Math.random()*1.35)
      }
    }
    tick.dispose=stopLiving
    return tick
  }
  canvas.soundContact=data=>{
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
    document.getElementById('soundStatus').textContent=''
    clearTimeout(stop)
    clearTimeout(clock)
    silenceHands()
    if(!ctx)return
    update?.dispose()
    ctx.onstatechange=null
    output.cancelScheduledValues(ctx.currentTime)
    output.value=0
    if(ctx.state!=='closed')ctx.close().catch(()=>{})
    ctx=output=update=null
    for(const target of canvas.tracks??[canvas])target.perform=null
  }
  function sync(){
    clearTimeout(stop)
    clearTimeout(clock)
    const active=enabled&&playing&&!document.hidden&&!away&&slider.valueAsNumber>0
    button.setAttribute('aria-pressed',String(enabled&&(!playing||ctx?.state==='running')))
    if(!ctx)return
    if(!active){
      silenceHands(!playing)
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
    const pulse=()=>{
      update()
      clock=setTimeout(pulse,canvas.soundtrack.living?30:65)
    }
    clock=setTimeout(pulse,canvas.soundtrack.living?30:65)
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
    if(enabled&&ctx&&ctx.state!=='running'&&ctx.state!=='suspended')release()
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
  if(canvas.tracks){
    canvas.syncSound=()=>{
      if(!canvas.tracks.length)release()
      start()
    }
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
