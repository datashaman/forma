// Dry mono stems in REAPER track order. Undertow stays centred.
function nautilusSpace(ac,output){
  const room=ac.createConvolver()
  const ir=ac.createBuffer(2,Math.round(2.8*ac.sampleRate),ac.sampleRate)
  for(let ch=0;ch<2;ch++){
    const data=ir.getChannelData(ch)
    for(let i=0;i<data.length;i++){
      const t=i/ac.sampleRate
      if(t>.065)data[i]=(Math.random()*2-1)*Math.exp(-t/.57)*.014
    }
    // Asymmetric wall returns precede the diffuse tail.
    data[Math.round((.023+.008*ch)*ac.sampleRate)]=.56
    data[Math.round((.054-.012*ch)*ac.sampleRate)]=-.33
  }
  room.buffer=ir
  room.connect(output)
  return (input,i)=>{
    if(i===0){input.connect(output);return}
    const source=ac.createPanner(),tone=ac.createBiquadFilter(),send=ac.createGain()
    const level=ac.createGain(),balance=ac.createStereoPanner()
    level.gain.value=[0,1.17,1.74,2.3][i]
    source.panningModel='HRTF'
    source.rolloffFactor=.36
    tone.type='lowpass'
    tone.Q.value=-3
    input.connect(level).connect(tone)
    tone.connect(source).connect(balance).connect(output)
    tone.connect(send).connect(room)
    return t=>{
      let x,y,z
      if(i===1){
        // Pearl completes an orbit in 37 seconds, independent of the score loop.
        const a=2*Math.PI*t/37-.95
        x=1.25*Math.sin(a)
        y=.32*Math.sin(a*2)
        z=-1.25*Math.cos(a)
      }else if(i===2){
        x=2.4*Math.cos(.13*t)
        y=1.75+.4*Math.sin(.21*t)
        z=-2.2+.33*Math.sin(.17*t)
      }else{
        // Bubbles sweep close to alternate ears.
        x=.87*Math.sin(2.35*t)
        y=.27*Math.sin(1.8*t)
        z=-.48+.33*Math.cos(2.35*t)
      }
      const distance=Math.hypot(x,y,z)
      const move=(param,value)=>param.setTargetAtTime(value,ac.currentTime,i===3 ? .042:.1)
      // Reinforce lateral motion on the low, nearly sinusoidal notes.
      move(balance.pan,(i===3 ? .78:.62)*x/distance)
      move(source.positionX,x)
      move(source.positionY,y)
      move(source.positionZ,z)
      move(tone.frequency,Math.min(12500,8400/distance))
      move(send.gain,.055+.065*distance)
    }
  }
}
