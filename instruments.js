// Movement rate, measured mix trim, then paths for voice, motion and events.
const placements={
  abyss:[36,1.09,'rise','deep','sink'],
  afterglow:[46,1.03,'weave','sky','trail'],
  amnesia:[42,0.95,'trail','distant','sink'],
  aperture:[64,1.07,'orbit','spiral','floor'],
  archipelago:[48,0.92,'drift','sky','drop'],
  aurora:[48,1.3,'sky','drift','spiral'],
  bismuth:[66,0.93,'weave','mirror','spark'],
  bloom:[56,1.1,'spiral','sway','rise'],
  cathedral:[48,1.15,'distant','nave','bells'],
  caustics:[72,1.13,'ripple','drop','sway'],
  chladni:[60,0.89,'pulse','mirror','orbit'],
  chromatophore:[64,1.03,'ripple','pulse','spark'],
  chrysalis:[40,1.3,'rise','orbit','sky'],
  colony:[84,0.91,'branch','pulse','floor'],
  continuum:[40,1.12,'orbit','mirror','rise'],
  cortex:[78,0.91,'branch','echo','spark'],
  crinoid:[68,0.82,'spiral','sway','drop'],
  cytoplasm:[70,1.09,'orbit','pulse','spark'],
  dunes:[42,1.15,'drift','swell','floor'],
  eclipse:[36,0.88,'orbit','distant','sink'],
  ember:[72,0.76,'rise','pulse','spark'],
  entropy:[62,0.78,'skip','weave','spark'],
  escher:[80,0.98,'mirror','echo','skip'],
  feedback:[68,0.91,'echo','mirror','spiral'],
  ferro:[58,0.82,'pulse','orbit','floor'],
  film:[62,0.99,'ripple','drift','spark'],
  garden:[60,1.0,'branch','sway','bells'],
  geode:[52,0.93,'distant','orbit','bells'],
  ghostsignal:[64,1.08,'echo','distant','skip'],
  glacier:[40,0.96,'drift','distant','sink'],
  gorgonia:[44,0.92,'sway','branch','rise'],
  harmonograph:[64,0.92,'sway','mirror','drop'],
  hive:[80,0.91,'orbit','branch','spark'],
  horizon:[40,1.04,'drift','distant','ripple'],
  incense:[44,1.06,'rise','spiral','bells'],
  infinity:[60,1.03,'mirror','orbit','trail'],
  inversion:[44,1.02,'sink','mirror','rise'],
  iris:[54,0.8,'swell','orbit','spark'],
  lace:[72,0.95,'weave','mirror','near'],
  lacuna:[46,1.02,'distant','drift','sink'],
  lenticular:[60,1.23,'mirror','echo','ripple'],
  loom:[76,1.03,'weave','echo','near'],
  magma:[54,0.94,'pulse','deep','floor'],
  medusa:[56,1.3,'swell','drift','rise'],
  mercury:[78,1.06,'ripple','orbit','spark'],
  mimic:[66,0.87,'echo','mirror','trail'],
  mobius:[48,1.08,'spiral','mirror','orbit'],
  moire:[50,1.17,'sway','mirror','sky'],
  monolith:[48,0.99,'distant','sky','floor'],
  murmuration:[64,1.16,'flock','sky','flyby'],
  mycelium:[72,1.1,'branch','echo','spark'],
  nautilus:[60,1,'pearl','chambers','bubbles'],
  nebula:[38,1.3,'sky','orbit','distant'],
  opal:[52,1.06,'swell','ripple','spiral'],
  oracle:[44,1.04,'distant','rise','bells'],
  orrery:[60,1.18,'orbit','spiral','mirror'],
  palimpsest:[58,0.86,'echo','trail','skip'],
  parasite:[78,1.22,'branch','skip','pulse'],
  pelagos:[52,0.95,'drift','swell','drop'],
  pendulum:[82,0.96,'pendulum','mirror','floor'],
  phyllotaxis:[76,0.96,'spiral','orbit','spark'],
  plasma:[71.04,1.09,'jump','orbit','flash'],
  plume:[54,1.05,'rise','sway','drop'],
  prism:[76,1.1,'mirror','echo','spark'],
  reef:[72,1.3,'branch','ripple','near'],
  shroud:[38,1.05,'distant','drift','trail'],
  silk:[52,0.99,'near','weave','sway'],
  slipstream:[86,1.11,'flyby','skip','spark'],
  suture:[68,0.96,'weave','echo','skip'],
  synapse:[84,0.95,'jump','echo','flash'],
  tidal:[52,1.15,'swell','drift','ripple'],
  timefall:[74,1.13,'drop','echo','sink'],
  vault:[56,1.09,'bells','nave','floor'],
  velvet:[44,0.95,'near','sway','ripple'],
  volvox:[74,1.1,'orbit','ripple','spark'],
  vortex:[68,1.04,'spiral','orbit','sink']
}

function instrumentPosition(path,t){
  const {sin,cos,tanh,PI}=Math
  switch(path){
    case 'pearl': {
      const a=2*PI*t/37-.95
      return [1.25*sin(a),.32*sin(a*2),-1.25*cos(a)]
    }
    case 'chambers':return [2.4*cos(.13*t),1.75+.4*sin(.21*t),-2.2+.33*sin(.17*t)]
    case 'bubbles':return [.87*sin(2.35*t),.27*sin(1.8*t),-.48+.33*cos(2.35*t)]
    case 'orbit':return [1.35*sin(.19*t),.43*cos(.31*t),-1.35*cos(.19*t)]
    case 'spiral':return [1.1*cos(.32*t),1.14*sin(.17*t),1.1*sin(.32*t)]
    case 'sway':return [1.3*sin(.24*t),.25*cos(.15*t),-1]
    case 'mirror':return [-1.4*sin(.24*t),.6*cos(.18*t),-.81]
    case 'pendulum':return [1.7*sin(PI*t/4),.3-.6*cos(PI*t/2),-.86]
    case 'weave':return [1.04*sin(.5*t),.44*cos(.74*t),-.67+.39*cos(.33*t)]
    case 'drift':return [1.65*sin(.11*t),.52*cos(.15*t),-1.25+.49*sin(.18*t)]
    case 'near':return [.76*cos(.38*t),.19*sin(.55*t),-.4+.23*sin(.27*t)]
    case 'swell':return [1.05*cos(.18*t),.28*sin(.45*t),-1.42+.95*sin(.32*t)]
    case 'ripple':return [.99*sin(.51*t),.21*sin(1.17*t),-.91+.45*cos(.44*t)]
    case 'distant':return [2.1*cos(.12*t),.74*sin(.16*t),-2.45]
    case 'sky':return [1.65*cos(.18*t),1.6+.5*sin(.23*t),-1.3*sin(.18*t)]
    case 'nave':return [1.9*sin(.11*t),2.6,-2.1+.45*cos(.18*t)]
    case 'bells':return [2.75*tanh(2*sin(.31*t)),2+.5*cos(.24*t),-1.6]
    case 'deep':return [.58*cos(.19*t),-1.8+.51*sin(.28*t),-1.4]
    case 'floor':return [.32*sin(.42*t),-.93,-1.22]
    case 'rise':return [1.12*sin(.17*t),1.8*sin(.17*t-1.5),-.86*cos(.17*t)]
    case 'sink':return [1.1*cos(.37*t),-1.64*sin(.37*t),-.9]
    case 'drop':return [1.12*sin(.69*t),1.24*cos(1.3*t),-.73]
    case 'trail':return [-1.7*sin(.14*t),.69*cos(.23*t),1.27*cos(.14*t)]
    case 'pulse':return [1.14*sin(.47*t),-.25,-1+.44*cos(PI*t)]
    case 'branch':return [1.34*sin(.38*t+.71*sin(t)),.72*sin(.81*t),-.97]
    case 'echo':return [-1.55*sin(.38*(t-.72)),.44*sin(.31*t),-1.4+.44*cos(.27*t)]
    case 'flock':return [1.9*sin(.36*t),.83+.77*cos(.48*t),-.93+.63*sin(.29*t)]
    case 'flyby':return [1.74*sin(.88*t),.55+.28*cos(.55*t),-.45+.46*cos(.88*t)]
    case 'spark':return [.98*sin(1.79*t),.57*cos(1.23*t),-.65]
    case 'skip':return [1.24*tanh(3*sin(1.1*t)),.47*cos(.72*t),-.86]
    case 'jump':return [1.15*tanh(3*sin(1.52*t)),.3*cos(t),-.57]
    case 'flash':return [.92*tanh(3*sin(2.6*t)),.24*sin(1.8*t),-.37]
  }
}

function instrumentSpace(ac,output,name){
  const [bpm,trim,...paths]=placements[name]
  const mix=ac.createGain()
  mix.gain.value=trim
  mix.connect(output)
  const hall=name==='cathedral'||name==='vault'
  const close=name==='silk'||name==='velvet'
  const decay=hall?1.14:close ? .24:.57
  const room=ac.createConvolver()
  const ir=ac.createBuffer(2,Math.round((decay*5)*ac.sampleRate),ac.sampleRate)
  for(let ch=0;ch<2;ch++){
    const data=ir.getChannelData(ch)
    for(let i=0;i<data.length;i++){
      const t=i/ac.sampleRate
      if(t>.065)data[i]=(Math.random()*2-1)*Math.exp(-t/decay)*.014
    }
    // Asymmetric wall returns precede the diffuse tail.
    data[Math.round((.023+.008*ch)*ac.sampleRate)]=.56
    data[Math.round((.054-.012*ch)*ac.sampleRate)]=-.33
  }
  room.buffer=ir
  room.connect(mix)
  return (input,i)=>{
    if(i===0){input.connect(mix);return}
    const source=ac.createPanner(),tone=ac.createBiquadFilter(),send=ac.createGain()
    const level=ac.createGain(),balance=ac.createStereoPanner()
    const path=paths[i-1]
    const base=name==='nautilus'?[0,1.17,1.74,2.3][i]:[0,1.07,1.08,1.18][i]
    level.gain.value=base
    source.panningModel='HRTF'
    source.rolloffFactor=.36
    tone.type='lowpass'
    tone.Q.value=-3
    input.connect(level).connect(tone)
    tone.connect(source).connect(balance).connect(mix)
    tone.connect(send).connect(room)
    return t=>{
      const [x,y,z]=instrumentPosition(path,t*bpm/60)
      const distance=Math.hypot(x,y,z)
      const move=(param,value)=>param.setTargetAtTime(value,ac.currentTime,i===3 ? .042:.1)
      // Reinforce lateral motion on the low, nearly sinusoidal notes.
      move(balance.pan,(i===3 ? .78:.62)*x/distance)
      // Compensate some distance loss without bringing distant parts fully forward.
      if(name!=='nautilus')move(level.gain,base*(1+.24*Math.max(0,distance-1)))
      move(source.positionX,x)
      move(source.positionY,y)
      move(source.positionZ,z)
      move(tone.frequency,Math.min(12500,8400/distance))
      move(send.gain,.055+.065*distance)
    }
  }
}
