// A few points on each surface conduct sustained voices. These measurements
// precede any audio-driven light, so the response cannot excite itself.
;(()=>{
  const {abs,cos,exp,floor,hypot,max,min,PI,sin,sqrt,tanh}=Math
  const clamp=(x,a=0,b=1)=>max(a,min(b,x))
  const mix=(a,b,t)=>a+(b-a)*t
  const fract=x=>x-floor(x)
  const wave=x=>.5+.5*sin(x)
  const smooth=(a,b,x)=>{
    const f=clamp((x-a)/(b-a))
    return f*f*(3-2*f)
  }
  const cursor=s=>2*s.x-1
  const screen=s=>2*min(1,s.height/max(1,s.width))

  // Each digit sets the presence of a line at equally spaced points in the
  // 120-second form. Cross the seam smoothly even if motion is still mid-cycle.
  function presence(line,sec){
    const t=sec/120*line.length,i=floor(t)%line.length
    return mix(+line[i],+line[(i+1)%line.length],smooth(0,1,fract(t)))/9
  }
  function score(voice,lines,draw){
    return api=>({
      tick(s){
        function tone(id,step,level,pan,bright,opts={}){
          const weight=presence(lines[id],s.sec)
          api.hold(id,step,{
            voice,pan:clamp(pan,-.95,.95),bright:clamp(bright),
            level:clamp(level*weight),...opts
          })
        }
        const touch=clamp(s.touchLevel??1)
        draw({...s,press:s.press*touch},tone,api,s.data.view??[0,0])
      }
    })
  }

  // Shader hash and filtered noise for the elemental surfaces and Opal.
  function seed(x,y){
    const u=fract(x*.1031),v=fract(y*.103),w=fract(x*.0973)
    const d=u*(v+33.33)+v*(w+33.33)+w*(u+33.33)
    return fract((u+v+2*d)*(w+d))
  }
  function noise(x,y){
    const i=floor(x),j=floor(y),a=smooth(0,1,x-i),b=smooth(0,1,y-j)
    return mix(mix(seed(i,j),seed(i+1,j),a),mix(seed(i,j+1),seed(i+1,j+1),a),b)
  }
  function field(x,y,opal=false){
    const a=opal?2.17*cos(.82):1.64,b=opal?2.17*sin(.82):1.23,d=opal?5:3.7
    let f=0,w=.52
    for(let i=0;i<5;i++){
      f+=w*noise(x,y)
      const u=a*x-b*y+d
      y=b*x+a*y+d
      x=u
      w*=opal?.49:.5
    }
    return f
  }
  function cells(x,y){
    const u=floor(x),v=floor(y)
    let first=8,second=8,id=0
    for(let j=v-1;j<=v+1;j++)for(let i=u-1;i<=u+1;i++){
      const h=seed(i,j)
      const r=hypot(i+.13+.74*h-x,j+.13+.74*seed(i+17.1,j+17.1)-y)
      if(r<first){second=first;first=r;id=h}
      else second=min(second,r)
    }
    return {gap:second-first,id}
  }

  // Alternate two ranks so each old chord can ring through the next attack.
  // Heights, touch, stereo position and dynamics come from the painted folds.
  const harmony=[
    [57,61,64],[58,61,63],[59,64,66],[56,61,64],[54,61,68],[57,64,71],
    [57,64,66],[58,63,68],[59,64,71],[56,64,73],[54,61,68],[57,61,64]
  ]
  function aurora(api){
    return {tick(s){
      const touch=clamp(s.touchLevel??1)
      const folds=(s.data.folds??[]).map(f=>f.base?{
        press:f.press*touch,pan:mix(f.base.pan,f.pan,touch),
        bright:mix(f.base.bright,f.bright,touch),level:mix(f.base.level,f.level,touch)
      }:f)
      const chord=floor((s.sec+.95)/10)
      const fade=clamp((s.sec+.95-chord*10)/1.9)
      for(let i=0;i<3;i++){
        const f=folds[i]??{bright:.5,level:i===0?.6:0,pan:0,press:0}
        const focus=1-.38*max(0,...folds.map((p,j)=>j===i?0:p.press))
        for(let rank=0;rank<2;rank++){
          const n=chord-rank
          const midi=harmony[(n+12)%12][i]
          api.hold(3*((n+12)%2)+i,0,{
            voice:'aurora'+i,hz:440*2**((midi-69)/12),glide:.028,
            level:clamp(f.level*focus*(rank?1-fade:fade),0,1.11),
            pan:f.pan,bright:f.bright,press:f.press
          })
        }
      }
    }}
  }

  const scenes={
    aurora,
    medusa:score('breath',['986598','258792'],(s,tone)=>{
      const beat=.97*s.t+.23*sin(.43*s.t)
      const open=1-(.5+.5*cos(beat-1))**3
      const tilt=.21*cos(.18*s.t)
      tone(0,0,.78*open,tilt,.12+.45*open,{voice:'hollow'})
      tone(1,3,.64*open**3+.29*s.press,tilt+.55*cursor(s)*s.press,open)
    }),
    volvox:score('glass',['986679','269897','015396'],(s,tone,api)=>{
      for(let band=0;band<3;band++){
        let sum=0,x=0
        for(let id=band*4;id<band*4+4;id++){
          const y=1-(id+.5)/6,phase=id*2.399963
          const w=.83*s.t+4*y+1.2*sin(phase+.28*s.t)
          const pulse=(.5+.5*cos(w))**3
          sum+=pulse
          x+=pulse*cos(phase+.23*sin(.27*s.t+3*y)+.09*sin(w))
        }
        const drive=sum/4,press=s.press*exp(-16*(s.y-(band+.5)/3)**2)
        tone(band,0,.24+.72*drive+.18*press,.7*x/(.3+sum),.21+drive+.45*press,{hz:api.hz(0)*(1+.5*band)})
      }
    }),
    chrysalis:score('choir',['997699','269889','004792'],(s,tone)=>{
      const open=.5+.46*cos(.24*s.t+.45*sin(s.t*.17))
      const swing=.18*cos(.21*s.t),breath=wave(.67*s.t+.28*sin(.36*s.t))
      tone(0,1,.47+.22*breath,swing,.12+.42*open)
      tone(1,2,.61*open,swing-.42*open,.35+.6*open)
      tone(2,3,.59*open*open+.23*s.press,swing+.42*open,.45+.44*open+.31*s.press)
    }),
    cytoplasm:score('hollow',['998598','379798'],(s,tone,api,[x,y])=>{
      // Track one cell pair nearest the centre, from the same hash as the shader.
      const i=floor(x/1.53)+17,j=floor(y/1.53)+17
      const u=fract(i*.1031),v=fract(j*.103),w=fract(i*.0973)
      const d=u*(v+33.33)+v*(u+33.33)+w*(w+33.33)
      const a=fract((u+v+2*d)*(w+d))*2*PI
      const rate=.31+.13*fract((v+w+2*d)*(u+d))
      const split=smooth(.69,.918,wave(rate*s.t+a))
      const apart=split*(1-.37*s.press)
      tone(0,1,.65,-.58*apart,.27+.42*apart)
      tone(1,1,.22+.43*apart,.58*apart,.52+.3*apart,{hz:mix(api.hz(1),api.hz(2),apart)})
    }),
    dunes:score('breath',['947695','276897','014792'],(s,tone,api,[x,y])=>{
      for(let i=0;i<3;i++){
        const u=x+1.26*(i-1),v=y+.36*cos(i*3)
        const drift=.21*sin(3.1*v-s.t*.51)+.12*cos(u*2+s.t*.33)
        const a=u+drift,b=v+.13*sin(u*2.4+drift*6+s.t*.43)
        const gust=sin(1.74*a+.98*b-.23*s.t)
        const lift=wave(2.64*a-1.45*b-.52*s.t+gust)**5*wave(s.t*1.3+i*2)
        const pan=.51*(i-1)+.63*drift
        const sweep=s.press*exp(-6*(cursor(s)-pan)**2)
        tone(i,[0,2,4][i],.26+.54*lift+.15*gust+.28*sweep,pan,.13+.78*lift+.42*sweep)
      }
    }),
    abyss:score('hollow',['998769','328591'],(s,tone)=>{
      const z=.62*s.t+2.5
      const open=1-wave(1.71*z-1.18*s.t+1.2*sin(.54*z+.32*s.t))
      const centre=.77*sin(.48*z)+.27*cos(.83*z)
      tone(0,0,.44+.3*open,centre*.29,.1+.69*open)
      tone(1,3,.56*open+.22*s.press,centre*.67,.29+.49*open+.3*s.press,{voice:'reed'})
    }),
    chromatophore:score('reed',['996599','037794'],(s,tone,api,[x,y])=>{
      const t=s.t,a=x+.17*sin(2.1*y+.31*t),b=y+.17*sin(2.1*x-.28*t)
      const u=a+.048*sin(5.4*b-.43*t),v=b+.048*sin(5.4*a+.38*t)
      const flow=2.3*u+1.65*sin(2.7*v-.45*t)+.86*cos(3.4*u+.24*t)
      const passing=sin(flow+1.8*v-.92*t)
      const drive=.52+.39*passing+.24*sin(6.7*u+.42*t)*cos(5.3*v-.37*t)
      const reveal=smooth(.13,.87,wave(.59*t+1.4*sin(u)+1.26*cos(v-.24*t))+.13-.15*passing)
      tone(0,0,.42+.29*drive,cursor(s)*s.press,.21+.81*drive+.33*s.press)
      tone(1,4,.54*reveal,.47*passing,reveal,{voice:'glass'})
    }),
    nebula:score('choir',['989648','276995'],(s,tone)=>{
      const light=s.data.star??.5,pan=s.data.pan??.26
      tone(0,1,.53+.1*cos(.072*s.t),-.35*pan,.22+.4*light)
      tone(1,4,.52*light+.26*s.press,mix(pan,cursor(s),s.press),.2+.71*light+.33*s.press,{voice:'glass'})
    }),
    incense:score('breath',['978596','259897'],(s,tone,api,[x])=>{
      for(let i=0;i<2;i++){
        const t=s.t*(i?.89:1),k=i?4.3:1.4,d=.64-.058*t
        const plume=(i?.18:-.18)+.032*sin(10*d+k)+.29*sin(d*5+k+.15*t)+.12*sin(11*d-.24*t+k)
        const curl=wave(k-.31*t),pan=(plume-x)*1.6
        const swirl=s.press*exp(-4*(cursor(s)-pan)**2)
        tone(i,1+i,.43+.21*curl+.21*swirl,pan,.24+.4*curl+.4*swirl,
          {hz:api.hz(1+i)*(1+.011*curl*sin(17*t))})
      }
    }),
    eclipse:score('choir',['937896','589796','458699'],(s,tone)=>{
      const phase=(s.t-14)*.063,sweep=sin(phase),x=.67*sweep*(.32+.68*sweep*sweep)
      const gap=hypot(x,.022*cos(.15*s.t)),light=smooth(.05,.33,gap)
      const flash=sweep*cos(phase)>0?smooth(.052,.078,gap)*exp(-abs(gap-.078)*29):0
      tone(0,0,.39+.3*light,0,.12+.4*light)
      tone(1,2,.55*light,x,.39+.36*light+.2*s.press)
      tone(2,4,.39*light*light+.71*flash,-x,.47+.53*flash,{voice:'glass'})
    }),
    vault:score('bronze',['978797','257986'],(s,tone)=>{
      const travel=.61*s.t+1.6
      // Track alternate irises. Change bay only while its voice is silent.
      for(let i=0;i<2;i++){
        const bay=2*Math.round((travel/6-i)/2)+i
        const dist=6*bay-travel,hand=i?1:-1
        const press=s.press*exp(-3*((s.x-.5)**2+(s.y-.5)**2))
        const open=1-smooth(1.9,8,abs(dist))*(1-press)
        tone(i,i*2,(.32+.41*open)*(1-smooth(3,6,abs(dist))),.7*hand*sin(.023*s.t+.62*open),open)
      }
    }),
    harmonograph:score('bow',['986698','257897','058497'],(s,tone)=>{
      const t=s.t,a=.26*t,b=-.37*t,c=.16*t
      const x=.53*cos(a)+.34*cos(b)+.14*cos(c)
      const y=.53*sin(a+.36*sin(.15*t))+.34*sin(b+.48*cos(.093*t))+.14*sin(c)
      const spread=hypot(x,y),press=cursor(s)*s.press
      for(let i=0;i<3;i++){
        const phase=[a,b,c][i]
        tone(i,2*i,.35+.23*cos(phase)**2+.16*spread,.81*cos(phase)*spread+.21*press,.16+.61*spread+.17*s.press)
      }
    }),
    moire:score('glass',['996799','378893'],(s,tone,api,[x,y])=>{
      const t=.044*s.t,u=x+.13*sin(y*2.3+t),v=y+.13*sin(x*2.3-t)
      const dx=.32*cos(t),dy=.32*sin(.83*t+.7)
      const a=hypot(u+dx,v+dy)*134+9*s.press*exp(-18*((s.x-.5)**2+(s.y-.5)**2))
      const b=hypot(u-dx,v-dy)*(131+7*sin(.67*t))
      const beat=.5+.5*cos(a-b)
      tone(0,1,.35+.3*beat,-.35,.23+.36*beat)
      tone(1,1,.22+.44*beat,.35,.36+.48*beat,{hz:api.hz(1)*1.005})
    }),
    chladni:score('bronze',['997689','598884','777997'],(s,tone)=>{
      const p=.5-.5*cos(.22*s.t+.04),q=.5-.5*cos(.127*s.t)
      const weights=[(1-p)*(1-q),p*(1-q),q]
      weights.forEach((w,i)=>tone(i,[1,3,0][i],.77*sqrt(w),.42*(i-1)+.4*s.press*cursor(s),.23+.32*w+.38*s.press))
    }),
    magma:score('breath',['997789','269587','027893'],(s,tone,api,[x,y])=>{
      const t=.085*s.t
      tone(0,0,.5,0,.13+.1*sin(1.8*t),{voice:'hollow'})
      for(let i=1;i<=2;i++){
        const u=x+i*1.4-2.1,v=y+.14
        const a=u-t+.31*sin(1.24*v-t),b=v+.36*t+.31*sin(1.24*u+t)
        const q=a+.56*field(1.5*a+t,1.5*b+t),r=b+.56*field(1.7*a-t,1.7*b-t)
        const grit=field(19*q,19*r),flow=field(2.2*q-1.8*t,2.2*r-t)
        const rock=cells(q+.041*grit,r+.041*grit)
        const gap=rock.gap+.12*grit-.17+.14*sin(q+r+t*2)+.17*(flow-.5)
        const pan=(i-1.5)*.89,press=s.press*exp(-3*(cursor(s)-pan)**2)
        const heat=1-smooth(-.09,.16,gap-press*(.48+.39*flow))
        tone(i,2*i,.12+.52*heat,pan,.16+.79*heat)
      }
    }),
    mercury:score('glass',['989679','289796'],(s,tone,api,[x,y])=>{
      const t=.24*s.t,i=floor(x),j=floor(y)-1
      const a=seed(i-1,j),b=seed(i,j)
      const dx=1+.37*(sin(t+b*6.28)-sin(t+a*6.28))
      const dy=.37*(sin(-.79*t+seed(i+9,j+9)*6.28)-sin(-.79*t+seed(i+8,j+9)*6.28))
      const gap=hypot(dx,dy)-.17-.54*(a+b)
      const spread=smooth(.02,.57,gap)*(1-s.press)
      tone(0,2,.57,-.58*spread,.62-.29*spread)
      tone(1,2,.54,.58*spread,.77-.43*spread,{hz:api.hz(2)*(1+.026*spread)})
    }),
    ember:score('wood',['969878','578997','039683'],(s,tone,api,[x,y])=>{
      const t=.22*s.t
      for(let i=0;i<3;i++){
        const pan=(i-1)*.54,k=1.05+.09*cos(.43*t)
        const u=k*(x+pan*1.68)+.21*sin(.64*t),v=1.24*(y*k-.19*t)
        const ash=.19*field(4*u,4*v),coal=cells(u+ash,v+ash)
        const glow=wave(t*1.8+u*1.1+v*.6+coal.id*3)
        const heat=(.14+.86*glow)*(1-.9*smooth(.01,.27,coal.gap))
        const press=s.press*exp(-6*(cursor(s)-pan)**2)
        tone(i,[1,0,3][i],.23+(.48+.11*sin(18*t+i))*heat+.26*press,pan,.22+.7*heat+.41*press)
      }
    }),
    vortex:score('breath',['978785','359997','048782','594675'],(s,tone,api,[x])=>{
      const centre=.22*sin(.081*s.t)-x
      tone(3,2,.28+.14*cos(.1134*s.t),screen(s)*centre/4.9,.14+.41*s.press,{voice:'hollow'})
      for(let i=0;i<3;i++){
        // Keep one fleck on each inward spiral until it goes under the foam.
        const h=seed([2,17,6][i],7),r=5.6*fract(h-.078*s.t/5.6)
        const angle=h*179-3.1*Math.log(.27+r)
        const pan=screen(s)*(r*cos(angle)+centre)/4.9
        const lit=smooth(.2,.69,r)*(1-smooth(1.6,2.65,r))
        const whirl=sin(angle)*s.press
        tone(i,i+1,.73*lit,pan+.26*whirl,.31+.46*lit+.19*s.press,
          {hz:api.hz(i+1)*(.84+.23*min(2,r))})
      }
    }),
    aperture:score('breath',['997794','058697'],(s,tone)=>{
      const t=s.t*.18,k=floor(t),z=fract(t)
      const breath=smooth(.07,.67,z)*(1-smooth(.88,1,z))
      tone(0,0,.15+.63*breath,.35*sin(k*1.1),.24+.53*breath+.23*s.press)
      tone(1,3,.58*breath**2+.21*s.press,-.46*sin(k*1.1)+.31*cursor(s)*s.press,.5+.43*breath,{voice:'choir'})
    }),
    iris:score('hollow',['989579','167997'],(s,tone)=>{
      const t=.54*s.t,alert=s.press
      const gaze=mix(.074*tanh(2.4*sin(t*.87)),.165*tanh(3*(s.x-.5)),alert)
      const open=1-max(0,cos(.65*s.t+2))**90*(1-alert)
      tone(0,1,.69*open,3*gaze,.31+.22*sin(t*2)+alert*.44,{glide:.031})
      tone(1,4,(.23+.22*wave(t*2)+.18*alert)*open,4*gaze,.34+.6*alert,{voice:'reed',glide:.031})
    }),
    murmuration:score('reed',['798587','986799','379697'],(s,tone,api)=>{
      const touch=clamp(s.touchLevel??1)
      const gathering=clamp(s.data.gathering!=null?s.data.gathering*touch:s.press)
      const centre=s.data.pan!=null?s.data.pan*touch:cursor(s)*gathering,t=.48*s.t
      for(let i=0;i<3;i++){
        const a=i*2*PI/3,k=a+.41*t+.17*sin(3*a+t*.56)
        const free=(.54*cos(k)+.19*cos(2*k+t*.62))*min(screen(s),1.14)
        const height=.24*sin(2*k+.4*t)+.1*cos(3*k-t*.45)
        const hz=mix(api.hz(2*i),api.hz(2),gathering)
        tone(i,2*i,.5+.32*height-.17*gathering,free*(1-gathering)+centre,.48+height+.29*gathering,{hz})
      }
    }),
    opal:score('bow',['978895','359877','073799'],(s,tone,api,[x,y])=>{
      const t=.19*s.t
      const u=2.8*.38*tanh(x)+.39*sin(t*.5),v=2.8*.38*tanh(y)+.39*cos(t*.72)
      const wx=field(u+t*.36,v+t*.36,true),wy=field(u+6-t*.24,v+6-t*.24,true)
      const a=u+wx*1.42,b=v+wy*1.42
      for(let i=0;i<3;i++){
        const k=i*1.32,size=2.4+2.1*i
        const plate=noise((a*cos(k)-b*sin(k))*size+wx+t*.12,(a*sin(k)+b*cos(k))*size+wy+t*.12)
        const glint=smooth(.48,.78,plate+.11*sin(t+i+a)+.18*s.press)
        tone(i,i,.19+.58*glint,(i-1)*.46,.24+.67*glint,{hz:api.hz(0)*(1+i*.5)})
      }
    }),
    prism:score('glass',['997778','578986','267997'],(s,tone,api)=>{
      const t=s.t*.37
      const spread=.47*smooth(-.94,.68,sin(t))+s.press*(.11+.31*s.x)
      const bend=s.press*(.5-s.y)*.75
      for(let i=0;i<3;i++){
        const hz=mix(api.hz(1),api.hz(1+2*i),clamp(spread/.47))*(i===2?2**(bend*.37):1)
        tone(i,1,.32+.33*spread,(i-1)*spread+.17*sin(t*.74),.32+.76*spread,{hz})
      }
    }),
    lenticular:score('reed',['976898','248795'],(s,tone)=>{
      const t=.18*s.t
      let depth=s.press,pan=cursor(s)*s.press
      for(let i=0;i<9;i++){
        const x=.81*cos(2.4*i+t*.6),y=.53*sin(4.13*i+t)
        const r=hypot(x,y)/(.15+.078*cos(i*2.73+t*.52))
        if(r>=1)continue
        const z=sqrt(1-r*r)
        if(z>depth){depth=z;pan=2*x}
      }
      tone(0,1,.39+.39*depth,pan,.11+.88*depth)
      tone(1,4,.22*wave(t*1.14)+.49*depth,pan,.24+.62*depth,{voice:'glass'})
    }),
    archipelago:score('breath',['987689','396789','999999'],(s,tone,api)=>{
      const t=.12*s.t,cloud=wave(2.3*s.t)
      tone(0,1,.41+.17*sin(t)+.09*cloud,.43*cos(t),.25+.32*cloud)
      tone(1,2,.28+.14*cloud,.61*sin(t),.29+.31*cloud)
      const drop=fract(s.time*3)
      tone(2,4,.74*s.press*sin(PI*drop)**2,cursor(s),1-drop*.72,
        {hz:api.hz(4)*(1-.25*drop),glide:.025})
    }),
    tidal:score('glass',['689578','258997'],(s,tone)=>{
      const t=.18*s.t,moon=.19*sin(.42*t)
      const lift=s.press*(.12+.13*(1-s.y)),crest=.118*(.78+.21*cos(2*t))
      tone(0,2,.24+2.5*crest,moon*screen(s),.25+3*crest,{voice:'hollow'})
      tone(1,4,1.8*crest+2.3*lift,mix(moon*screen(s),cursor(s),s.press),.26+2*crest+1.8*lift)
    }),
    horizon:score('reed',['995789','267986'],(s,tone)=>{
      const t=.097*s.t,q=.47*t
      const x=-.093*sin(q*7)-.043*sin(q*16+1),tilt=.19*sin(t*.36)+.16
      const high=wave(7*q)*.82
      tone(0,1,.73*(1-high),5*x,.3+tilt)
      tone(1,1+5,.68*high+.21*s.press,5*x+.32*cursor(s)*s.press,.45+tilt+.3*s.press)
    }),
    silk:score('bow',['987985','669797','059794','003695'],(s,tone,api,[x,y])=>{
      for(let i=0;i<4;i++){
        const t=.24*s.t+i*2.1,u=.26*tanh(x)
        const fold=4*u+1.3+t
        const rise=.16*(i-1.5)+.22*sin(fold)+.14*sin(2.6*u-t+.355)-.26*tanh(y)
        const z=.21*cos(fold)+.064*sin(12*u+2.5-t)+.023*cos(22*u-3.5+t)
        const lift=s.press*exp(-9*(rise+.39*z+s.y-.5)**2)
        tone(i,i,.32+.61*z+.26*lift,.32*(i-1.5)+.19*sin(fold),.48+z+lift*.45,
          {hz:api.hz(0)*[1,1.5,2,3][i]})
      }
    }),
    velvet(api){
      let x,y,vx=0,vy=0,brush=0,reverse=0
      return {
        gesture(e){
          if(e.type==='down'){x=e.x;y=e.y}
          if(e.type!=='move'||x==null)return
          const dx=e.x-x,dy=e.y-y
          if(dx*vx+dy*vy<0)reverse=1
          brush+=hypot(dx,dy)
          vx=dx;vy=dy;x=e.x;y=e.y
        },
        reset(){x=y=null;vx=vy=brush=reverse=0},
        tick(s){
          const t=.21*s.t,a=sin(t)+.75*sin(.6*t)+.33*cos(t)
          const light=.5+.5*(-.79*sin(a)+.61*cos(a))
          api.hold(0,0,{voice:'reed',level:(.38+.24*light)*presence('987869',s.sec),pan:.36*sin(a),bright:.12+.49*light})
          api.hold(1,2,{voice:'bow',level:clamp(.67*brush*4+.22*s.press),touch:true,
            pan:cursor(s),bright:clamp(.33+.62*reverse+.27*brush),glide:.033})
          brush*=exp(-s.dt*6)
          reverse*=exp(-s.dt*3)
        }
      }
    },
    lace:score('harp',['998579','469896'],(s,tone,api,[x,y])=>{
      const t=.23*s.t,a=.27+.12*sin(.53*t)
      const u=.868*(cos(a)*tanh(x)-sin(a)*tanh(y))
      const v=.868*(sin(a)*tanh(x)+cos(a)*tanh(y))
      const q=u+.066*sin(3*v+t)+.31*s.press*cos(t)
      const r=v+.066*sin(3*u+t)+.31*s.press*sin(t)
      const growth=wave(2*q+r-1.7*t+sin(3*r+t))
      const woven=clamp(.18+1.04*growth-.89*s.press)
      tone(0,1,.28+.39*woven,-.24*sin(t),.18+.49*growth,{voice:'bow'})
      tone(1,6,.6*smooth(.44,.8,woven),.44*cos(t),woven)
    }),
    plume:score('breath',['965798','469398','258697'],(s,tone)=>{
      for(let i=0;i<3;i++){
        const k=(i-1)*3,phase=.25*s.t+k*.72
        const x=screen(s)*.88*sin(k*.138+.08*sin(phase))
        const lift=s.press*exp(-4*(cursor(s)-x)**2)
        tone(i,[0,2,3][i],.29+.31*abs(cos(phase))+.18*lift,x,.51+.29*sin(phase)+.32*lift)
      }
    }),
    shroud:score('hollow',['987596','578996'],(s,tone,api,[x,y])=>{
      const t=.24*s.t
      // Choose the strongest even and odd bulges separately to keep voice identity.
      for(let i=0;i<2;i++){
        let level=0,pan=0
        for(let k=i;k<6;k+=2){
          const a=t*(.52+.06*k)+k*2.4
          const u=.55*sin(a)-.31*tanh(x),v=.31*cos(1.58*a+k)-.31*tanh(y)
          const d=hypot(u-cursor(s)/screen(s),v+s.y-.5)
          const force=wave(t*1.42+k*3.6)*(1-s.press*exp(-18*d*d))
          if(force>level){level=force;pan=u*screen(s)}
        }
        tone(i,i*2,.13+.54*level,pan,.17+.4*level,{glide:.14})
      }
    }),
    lacuna:score('bow',['987768','178956'],(s,tone,api)=>{
      const t=.17*s.t
      const size=min(s.width,s.height)
      const grid=max(6,floor(size/56))
      const x=floor(s.width*(.5+.18*sin(t*.91))/grid),y=floor(s.height*.5/grid)
      const blockX=floor(x/2),blockY=floor(y/2)
      const phase=.67*s.t+seed(floor(blockX/3),floor(blockY/3))*6.28
      const damage=smooth(-.55,.75,sin(phase)+.8*(seed(blockX,blockY)-.5))
      const melt=.025+.43*seed(x,7)**2*damage
      const velocity=-melt+.83*s.press
      tone(0,1,.44+.38*melt,mix(.36*sin(.91*t),cursor(s),s.press),.23+.72*damage,
        {hz:api.hz(1)*2**(velocity*.73),glide:.29})
      tone(1,3,.32+.32*damage,-.38*sin(.91*t),.16+.31*damage,{voice:'choir'})
    })
  }
  FormaLiving.register('shape',scenes)
})()
