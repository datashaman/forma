// A score owns the voices for one scene instance. Two instances can play the
// same scene, at different phases, on either side of a journey crossfade.
const FormaLiving=(()=>{
  const scores=new Map()
  function register(kind,factories){
    for(const [name,create] of Object.entries(factories)){
      if(scores.has(name))throw Error('Duplicate living score: '+name)
      scores.set(name,{kind,create})
    }
  }
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
  const cycle=t=>((t%120)+120)%120
  // Only use parts that leave room for the foreground. The four reference
  // arrangements have their own balance.
  const references={
    pendulum:{parts:[[2,.544]],live:1.353,room:2.3,wet:.22,samples:['mallet']},
    nautilus:{parts:[[0,.89],[2,.75]],live:.99,room:2.7,wet:.26,samples:['pearl','bubble']},
    aurora:{parts:[[0,.77],[2,.37]],live:1.02,room:4.3,wet:.32},
    mimic:{parts:[[0,.62],[2,.58]],live:1.1,room:2.2,wet:.26}
  }
  const acoustic=new Set(['murmuration','iris','tidal'])
  // [stem, linear gain] where the recorded motion would play a competing
  // rhythm or melody. Each replacement comes from the same scene and loop.
  const backing={
    // Ground under the dissolving notes and the reef's hollow attacks.
    entropy:[0,.12],reef:[0,.126],
    // A quieter recorded voice can answer the live part in a different register.
    caustics:[1,.14],colony:[1,.10],parasite:[1,.44],plasma:[1,.16],
    plume:[1,.065],suture:[1,.13],timefall:[1,.13],vortex:[1,.16],
    // Sparse events leave the space between visual cues open.
    aperture:[3,.35],cortex:[3,.33],cytoplasm:[3,.22],ferro:[3,.36],garden:[3,.64],
    mobius:[3,.30],prism:[3,.105],slipstream:[3,.365],volvox:[3,.64]
  }
  // Motion trims are relative to the score family's level. Live trims also
  // apply when the player solos the instruments or a recording is unavailable.
  const motionDb={
    afterglow:-2,bismuth:-3,cathedral:-2,chromatophore:-3,eclipse:-3,escher:-3,
    geode:-1.5,glacier:-3.5,gorgonia:-2,hive:-2,inversion:-2,lace:-3,magma:-1.5,
    monolith:-2.5,nebula:-2,pelagos:-3,phyllotaxis:-1,silk:3,synapse:-2.5,vault:2.5
  }
  const liveDb={
    abyss:2,afterglow:4,amnesia:-1.5,aperture:2,archipelago:2,bismuth:2,bloom:.5,
    chromatophore:2,colony:4.5,cortex:4.5,crinoid:.5,cytoplasm:1.5,dunes:3,eclipse:-1,
    ember:2,escher:3.5,feedback:2.5,ferro:2.5,film:3.5,geode:3,ghostsignal:-2.5,
    glacier:4.5,gorgonia:3.5,hive:2,horizon:3,incense:2,infinity:-1,lacuna:2,
    lenticular:4,loom:1.5,magma:2,mercury:-1.5,mobius:1.5,monolith:2.5,murmuration:-1,
    mycelium:2,parasite:4.5,pelagos:1.5,phyllotaxis:-1,plasma:4.5,reef:.5,silk:1.5,
    slipstream:2,suture:4.5,synapse:4,tidal:2.5,velvet:2.5,vortex:2
  }
  const gainFromDb=(db=0)=>10**(db/20)
  function arrangement(name,kind){
    if(references[name])return references[name]
    const motion=kind==='shape'?.31:kind==='recall'?.48:.61
    const part=backing[name]??[2,motion*gainFromDb(motionDb[name])]
    return {parts:acoustic.has(name)?[]:[part],live:gainFromDb(liveDb[name]),room:kind==='shape'?3.6:2.6,wet:.24}
  }
  // Multipliers describe an attack, a ring time, and the partials of the body.
  const colours={
    wood:[.004,.68,[[1,1],[2.76,.17],[3.94,.18],[5.28,.042]]],
    mallet:[.004,1.4,[[1,1],[2.002,.2],[3.986,.304],[9.24,.11],[1.004,.22]]],
    glass:[.012,2.4,[[1,1],[2.01,.19],[4.08,.078]]],
    pearl:[.022,1.46,[[1,1],[2.003,.27],[3,.11],[5.013,.066]]],
    chime:[.014,1.35,[[1,1],[2.008,.22],[4.07,.11]]],
    reed:[.082,1.5,[[1,1],[2,.12],[3,.32],[5,.12]]],
    bow:[.125,2.3,[[1,1],[2,.33],[3,.13],[4.004,.09]]],
    choir:[.19,3,[[1,1],[1.006,.28],[2,.2],[3,.095]]],
    harp:[.009,1.78,[[1,1],[2,.33],[3,.18],[4,.066]]],
    pulse:[.008,.59,[[1,1],[1.5,.2],[2,.19],[3,.058]]],
    hollow:[.08,2.3,[[1,1],[2,.13],[2.005,.18],[4,.08]]],
    drop:[.018,.96,[[1,1],[2,.24],[3.012,.095]]],
    bronze:[.007,2.65,[[1,1],[2.68,.31],[4.11,.15],[5.86,.05]]],
    breath:[.2,2.4,[[1,1],[1.008,.1],[2,.18],[3,.13],[5,.047]]]
  }
  const curtains=[
    [0,1,.28,.18,.08,.12,.055,.04,.025,.018,.01],
    [0,1,.14,.39,.035,.116,.022,.098,.01,.033],
    [0,1,.32,.09,.15,.06,.035,.011,.016]
  ]
  function create({ac,name,root,scale,tone,motion,output,origin,visual,frame,load,hosted}){
    const spec=scores.get(name),mix=arrangement(name,spec.kind)
    const samples={},strikes=new Set(),holds=new Map(),loops=[]
    let dead=false,failed=false,solo=false,active=false,touch=1,lastSec=-1
    let lastTick,held=false,id,x=.5,y=.5,release=-Infinity,pressure=0
    const gain=(dest,amount)=>{
      const g=ac.createGain()
      g.gain.value=amount
      g.connect(dest)
      return g
    }
    const ramp=(param,v,sec=.05)=>param.setTargetAtTime(v,ac.currentTime,sec)
    const mixOut=gain(output,0),parts=gain(mixOut,0)
    const limiter=ac.createDynamicsCompressor()
    limiter.threshold.value=-4
    limiter.knee.value=4
    limiter.ratio.value=9
    limiter.attack.value=.003
    limiter.release.value=.16
    limiter.connect(mixOut)
    const voices=gain(limiter,mix.live)
    // Short, repeatable stereo room. It belongs to this track's level and meter.
    const room=ac.createConvolver(),low=ac.createBiquadFilter()
    const ir=ac.createBuffer(2,Math.floor(ac.sampleRate*mix.room),ac.sampleRate)
    let seed=839
    for(let i=0;i<2;i++){
      const data=ir.getChannelData(i)
      for(let j=0;j<data.length;j++){
        seed=seed*16807%2147483647
        data[j]=(seed/1073741824-1)*Math.min(1,j/(.02*ac.sampleRate))*(1-j/data.length)**3
      }
    }
    low.frequency.value=4700
    room.buffer=ir
    voices.connect(low).connect(room).connect(gain(limiter,mix.wet))
    const liveTouch=gain(voices,1)
    const hz=index=>{
      const step=Math.round(index),n=scale.length
      return scale[((step%n)+n)%n]*2**Math.floor(step/n)
    }
    const pitch=(i,o)=>clamp(o.hz??hz(i),32,3500)
    const colour=o=>colours[o.voice??tone]??colours.glass
    function panTo(pan,amount,dest){
      const p=ac.createStereoPanner()
      p.pan.value=clamp(pan??0,-1,1)
      p.connect(dest)
      return gain(p,amount)
    }
    function retire(v,now){
      if(!strikes.delete(v))return
      ramp(v.bus.gain,0,.009)
      for(const node of v.sources)node.stop(now+.065)
    }
    function cancel(group){
      for(const v of strikes)if(v.group===group)retire(v,ac.currentTime)
    }
    function note(i,o={}){
      if(dead||o.touch&&(!touch||!active))return
      const level=clamp(o.level??.75,0,1.2)
      if(level<.001)return
      const now=ac.currentTime,at=now+clamp(o.delay??0,0,.18),f=pitch(i,o)
      if(strikes.size>=16)retire(strikes.values().next().value,now)
      const bus=panTo(o.pan,level,o.touch?liveTouch:voices)
      const v={bus,group:o.group,touch:o.touch,sources:new Set()}
      strikes.add(v)
      function add(node){
        v.sources.add(node)
        node.onended=()=>{
          v.sources.delete(node)
          if(!v.sources.size)strikes.delete(v)
        }
        node.start(at)
      }
      function sample(key,rate,amount){
        const s=ac.createBufferSource()
        s.buffer=samples[key]
        s.playbackRate.value=rate
        s.connect(gain(bus,amount))
        add(s)
      }
      const voice=o.voice??tone
      if(voice==='pearl'&&samples.pearl&&samples.bubble){
        sample('pearl',f/293.665,.84)
        sample('bubble',.5*f/293.665,.56+.26*(o.bright??.6))
        return
      }
      if(voice==='mallet'&&samples.mallet)sample('mallet',f/261.6256,.47)
      const [attack,decay,partials]=colour(o),life=clamp(o.decay??decay,.08,6)
      const rise=Math.min(attack,.45*life),bright=clamp(o.bright??.6)
      const peak=voice==='mallet'?.319:voice==='chime'?.285:.245
      partials.forEach(([ratio,weight],j)=>{
        if(f*ratio>ac.sampleRate*.46)return
        const osc=ac.createOscillator(),env=gain(bus,0)
        if(voice==='chime'&&!j){
          const wave=new Float32Array([0,1,.21,.065,.042,.013])
          osc.setPeriodicWave(ac.createPeriodicWave(new Float32Array(6),wave))
        }
        const factor=voice==='mallet'?[1,.41,.22,.067,.85][j]:
          voice==='chime'?[1,.31/life,.11/life][j]:1/Math.pow(ratio,.84)
        const tail=Math.max(rise*1.4,life*factor)
        const bend=voice==='drop'?.82:voice==='chime'?1.019:voice==='mallet'?1.012:1.003
        osc.frequency.setValueAtTime(f*ratio*bend,at)
        osc.frequency.exponentialRampToValueAtTime(f*ratio,at+.038)
        const amp=peak*weight*(j?.37+1.05*bright:1)
        env.gain.setValueAtTime(0,at)
        env.gain.linearRampToValueAtTime(amp,at+rise)
        env.gain.exponentialRampToValueAtTime(amp*.06,at+tail*1.84)
        env.gain.exponentialRampToValueAtTime(.00001,at+tail*3.1)
        osc.connect(env)
        add(osc)
        osc.stop(at+tail*3.15)
      })
    }
    function sustain(o,f){
      const voice=o.voice??tone
      const aurora=['aurora0','aurora1','aurora2'].indexOf(voice)
      const filter=ac.createBiquadFilter(),pan=ac.createStereoPanner(),amp=gain(pan,0)
      pan.connect(o.touch?liveTouch:voices)
      filter.Q.value=-1.9
      filter.connect(amp)
      const body=ac.createOscillator()
      const spectrum=curtains[aurora]??(voice==='breath'?[0,1,.08,.16,.03,.05]:
        colour(o)[2].reduce((p,[ratio,weight])=>{p[Math.round(ratio)]+=weight;return p},Array(12).fill(0)))
      const b=new Float32Array(spectrum)
      body.setPeriodicWave(ac.createPeriodicWave(new Float32Array(b.length),b,{disableNormalization:true}))
      body.connect(filter)
      const nodes=[body]
      if(aurora>=0||['bow','choir','breath'].includes(voice)){
        const chorus=ac.createOscillator()
        chorus.detune.value=[3.4,-2.7,2.3][aurora]??3.2
        chorus.connect(gain(filter,aurora>=0?.22:.14))
        nodes.push(chorus)
      }
      for(const node of nodes){node.frequency.value=f;node.start()}
      return {voice,aurora,nodes,filter,pan,amp}
    }
    function stopHold(v){
      ramp(v.amp.gain,0,.012)
      for(const node of v.nodes)node.stop(ac.currentTime+.08)
    }
    function hold(key,i,o={}){
      if(dead)return
      const f=pitch(i,o),glide=clamp(o.glide??.06,.004,.8)
      let v=holds.get(key)
      if(v&&v.voice!==(o.voice??tone)){stopHold(v);holds.delete(key);v=null}
      if(!v){
        if(holds.size>=6)return
        v=sustain(o,f)
        holds.set(key,v)
      }
      const bright=clamp(o.bright??.6)
      const peak=[.159,.137,.114][v.aurora]??.145
      const cutoff=[550,640,930][v.aurora]??Math.max(320,1.4*f)
      for(const node of v.nodes)ramp(node.frequency,f,glide)
      ramp(v.filter.frequency,Math.min(10500,cutoff*(1+3.8*bright*bright+3.3*clamp(o.press??0))),glide)
      ramp(v.pan.pan,clamp(o.pan??0,-1,1),glide)
      ramp(v.amp.gain,peak*clamp(o.level??.75,0,1.15),glide)
    }
    const flash=(ids,level=1)=>visual({ids,level})
    const score=spec.create({root,hz,note,hold,cancel,flash})
    function state(){
      const s=frame()
      if(!s)return
      const now=ac.currentTime,elapsed=Math.max(0,now-origin)
      if(!held)pressure=Math.exp(-Math.max(0,now-release)/.72)
      return {...s,elapsed,sec:cycle(elapsed),dt:Math.max(0,now-(lastTick??now)),
        x,y,held,press:pressure,touchLevel:touch,active,motion:clamp(motion(s.t),-1,1)}
    }
    function gesture(e){
      if(dead||!active)return
      if(e.type==='down'){
        id=e.id
        pressure=1
        held=true
      }
      if(Number.isFinite(e.x)&&Number.isFinite(e.y)&&id===e.id){
        x=clamp(e.x);y=clamp(e.y)
      }
      if(e.type==='up'&&id===e.id){
        held=false
        release=ac.currentTime
      }
      const s=state()
      if(s)score.gesture?.(e,s)
    }
    function reset(pause=false){
      // A pause between replies freezes the existing phrase along with the
      // drawing. Stop an unfinished stroke when its pointer goes away.
      if(pause&&!held){lastTick=undefined;return}
      held=false;pressure=0;id=undefined;release=-Infinity
      for(const v of strikes)if(v.touch)retire(v,ac.currentTime)
      score.reset?.()
      lastTick=undefined
    }
    function tick(isActive,touchLevel,isSolo){
      if(dead)return
      if(!isActive&&active)reset()
      active=isActive
      if(touch!==touchLevel){touch=touchLevel;ramp(liveTouch.gain,touch,.025)}
      if(solo!==isSolo){solo=isSolo;ramp(parts.gain,solo?0:1,.065)}
      const s=state()
      if(!s)return
      if(lastSec<0||Math.abs(s.sec-lastSec)>.075){
        visual({sec:s.sec})
        lastSec=s.sec
      }
      score.tick(s)
      lastTick=ac.currentTime
    }
    function dispose(){
      if(dead)return
      dead=true
      visual({active:false})
      score.dispose?.()
      ramp(mixOut.gain,0,.032)
      const end=ac.currentTime+.18
      for(const loop of loops)loop.stop(end)
      for(const v of holds.values())for(const n of v.nodes)n.stop(end)
      for(const v of strikes)for(const node of v.sources)node.stop(Math.min(end,ac.currentTime+.13))
      setTimeout(()=>{mixOut.disconnect();room.disconnect()},240)
    }
    visual({active:true,sec:cycle(ac.currentTime-origin)})
    ramp(mixOut.gain,.76,.15)
    if(hosted){
      // Stems are optional. Join at the running transport position even if a
      // file takes several seconds to arrive. Never substitute a second melody.
      for(const key of mix.samples??[]){
        fetch('effects/'+key+'.wav').then(r=>{
          if(!r.ok)throw Error('Missing transient')
          return r.arrayBuffer()
        }).then(bytes=>ac.decodeAudioData(bytes)).then(buffer=>{
          if(!dead)samples[key]=buffer
        }).catch(()=>{}) // The synthesized attack works without the sample.
      }
      Promise.all(mix.parts.map(([id])=>load(id))).then(buffers=>{
        if(dead)return
        const at=ac.currentTime+.04
        buffers.forEach((buffer,i)=>{
          const source=ac.createBufferSource()
          source.buffer=buffer
          source.loop=true
          source.loopStart=1
          source.loopEnd=121
          source.connect(gain(parts,mix.parts[i][1]))
          source.start(at,1+cycle(at-origin))
          loops.push(source)
        })
        ramp(parts.gain,solo?0:1,.42)
      }).catch(()=>{failed=true})
    }
    function message(){
      if(solo||!mix.parts.length)return ''
      if(!hosted||failed)return 'Recorded parts unavailable · playing live instruments'
      return loops.length?'':'Loading recorded parts…'
    }
    return {tick,gesture,reset,dispose,message}
  }
  return {create,register,scores}
})()
