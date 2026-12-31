// Recall. Each factory keeps its own phrase history, including during a journey dissolve.
;(()=>{
  const {sin,cos,PI,exp,floor,abs,min,max}=Math
  const clip=(x,a=0,b=1)=>min(b,max(a,x))
  const pan=x=>clip((x-.5)*1.9,-.9,.9)
  const frac=x=>x-floor(x)
  const smooth=(a,b,x)=>{
    const u=clip((x-a)/(b-a))
    return u*u*(3-2*u)
  }
  // The same small spatial hash as journey.js, used to address individual blocks.
  function hash(x,y){
    const a=frac(x*.1031),b=frac(y*.103),c=frac(x*.0973)
    const d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33)
    return frac((a+b+2*d)*(c+d))
  }
  // Only emit the current crossing after a dropped frame, never a backlog.
  function crossings(){
    let previous
    return phase=>{
      const n=floor(phase)
      const crossed=n!==previous
      previous=n
      return crossed
    }
  }

  function mimic(api){
    const scale=[0,3,5,7,10,12,15]
    const pitch=y=>Math.round(6*clip(.5+1.38*(.5-y)))
    const contour=[5,3,4,0,3,1,5,2,5,0,4,3]
    const rests=[7,14,18,19,20,37,42,45]
    const turns=[],path=[]
    let pointer,stroke,pass,next,previous,resume=0,lastHit=-1
    function play(k,level,x,touch){
      api.note(k,{hz:220*2**(scale[k]/12),pan:clip(x,-.87,.87),level,voice:'chime',
        decay:touch ? .61:1.35,touch,group:'swim'})
      api.flash([0],level)
    }
    function reset(){
      api.cancel('swim')
      pointer=stroke=previous=undefined
      pass=next=turns.length=path.length=0
    }
    function gesture(e,s){
      const hit=e.data??{}
      const t=hit.at??s.time
      if(e.type==='down'){
        if(hit.stroke!=null&&hit.pointer!==e.id)return
        reset()
        pointer=e.id
        stroke=hit.stroke
      }
      if(pointer!==e.id)return
      if(e.type==='up'){
        if(e.cancelled){reset();return}
        pointer=undefined
        // The renderer drops single taps. Keep their attack but no replies.
        if(path.length<2)turns.length=0
        return
      }
      const p={x:e.x,y:e.y,t}
      if(path.at(-1)?.t===t)path.pop()
      path.push(p)
      while(path.length>2&&path[1].t<t-6)path.shift()
      while(turns.length&&turns[0].t<path[0].t)turns.shift()
      const k=pitch(p.y),last=turns.at(-1),dt=last?t-last.t:99
      let corner=false
      if(path.length>2){
        const m=path.at(-2)
        let j=path.length-3
        while(j>0&&m.t-path[j].t<.085)j--
        const u=m.x-path[j].x,v=m.y-path[j].y,a=p.x-m.x,b=p.y-m.y
        const before=Math.hypot(u,v),after=Math.hypot(a,b)
        corner=before>.025&&after>.002&&u*a+v*b<.4*before*after
      }
      if(last&&(dt<.215||!corner&&k===last.k&&Math.hypot(p.x-last.x,p.y-last.y)<.18))return
      const level=last ? .66+.25*clip(dt*1.6):1
      turns.push({t,k,level})
      play(k,level,pan(p.x),true)
    }
    function tick(s){
      // Use the creature's unscaled clock and actual trail position. The renderer
      // already knows the head lag, shorter strokes and the four replay tempos.
      const {time:t,data}=s,prev=previous??t
      previous=t
      const x=data.pan??.28*1.9*sin(.72*t)*min(1,s.height/s.width)
      const busy=pointer!=null||data.pass>=0
      if(busy)resume=t
      const rise=.5+.5*sin(1.19*t+.7)
      api.hold('breath',0,{voice:'breath',hz:110,level:(.1+.24*rise)*clip((t-resume)/1.3),bright:.35,pan:x})
      if(busy){
        if(pointer!=null||!data.pass||data.stroke!==stroke)return
        if(pass!==data.pass){pass=data.pass;next=0}
        const count=pass===4?min(2,turns.length):turns.length
        let hit
        while(next<count&&turns[next].t<=data.source+.001)hit=turns[next++]
        if(hit)play(hit.k,hit.level*(1-.16*(pass-1)),x,true)
        return
      }
      // First voice at vertical turns, a second at exposed horizontal turns.
      // The middle passage adds a quiet answer as the head crosses the centre.
      const vertical=floor((1.19*t+.7-PI/2)/PI)
      const horizontal=floor((.72*t-PI/2)/PI)
      const crossing=floor(.72*t/PI)
      const yTurn=(vertical*PI+PI/2-.7)/1.19
      const xTurn=(horizontal*PI+PI/2)/.72
      if(t-lastHit<.65)return
      if(yTurn>prev&&!rests.includes(vertical%46)){
        play(contour[vertical%12],vertical%4 ? .86:1,x,false)
      }else if(xTurn>prev&&yTurn+PI/1.19-t>.72&&![11,12,27].includes(horizontal%28)){
        play(pitch(.5-.19*sin(1.19*t+.7)),.72,x,false)
      }else if(s.sec>=60&&s.sec<101&&crossing*PI/.72>prev&&yTurn+PI/1.19-t>.66){
        play(3+crossing%2,.68,x,false)
      }else return
      lastHit=t
    }
    return {gesture,tick,reset}
  }

  function afterglow(api){
    const ink=[]
    let pointer,previous,wetUntil=0
    function reset(){
      pointer=undefined
      ink.length=0
      wetUntil=0
      api.cancel('ink')
    }
    function gesture(e,s){
      if(e.type==='down'){reset();pointer=e.id}
      if(e.id!==pointer)return
      if(e.type==='up'){pointer=undefined;if(e.cancelled)reset();return}
      const last=ink.at(-1)
      if(ink.length===3||last&&(s.time-last.at<.19||Math.hypot(e.x-last.x,e.y-last.y)<.12))return
      const k=Math.round(4*(1-e.y)),x=pan(e.x)
      ink.push({at:s.time,k,x:e.x,y:e.y,repeat:1})
      wetUntil=s.time+3
      api.note(k,{voice:'glass',pan:x,level:.91,touch:true,group:'ink'})
    }
    return {reset,gesture,tick(s){
      // Ink retains exp(-.84 * age) of its light on the unscaled canvas clock.
      for(const p of ink){
        const age=s.time-p.at
        if(age<.93*p.repeat||p.repeat>3)continue
        p.repeat++
        if(age<3)api.note(p.k,{voice:'glass',pan:pan(p.x),level:.93*exp(-.84*age),decay:1.6,touch:true,group:'ink'})
      }
      // The central teal contour is the zero of the warped tide.
      const t=s.t*.22
      let x=0,y=0
      for(let k=1;k<=5;k++){
        const a=.57*k,f=k*3
        const u=x+.11/k*sin((cos(a)*y-sin(a)*x)*f+t+k)
        y+=.11/k*sin((sin(a)*y+cos(a)*x)*f-t+k)
        x=u
      }
      const tide=sin(x*7+t)+cos(y*8-t)
      const index=[0,2,4,1,2,0][floor(s.sec/20)]
      api.hold(0,index,{voice:'bow',level:(s.time<wetUntil ? .13:.4)*(.25+.75*exp(-3*abs(tide))),pan:x*2,bright:.45})
      if(s.time>wetUntil&&previous*tide<0)api.note(index,{voice:'glass',pan:x*2,level:.53,decay:3})
      previous=tide
    }}
  }

  function infinity(api){
    const boundary=crossings(),figure=[0,2,1,3]
    let floorNote=0
    return {tick(s){
      const room=s.t*.126,level=floor(room)%4,phase=frac(room)
      const step=phase<.22?0:phase<.5?1:phase<.66?2:3
      const twist=.34*level+.24*sin(level*.78+s.t*.16)
      if(boundary(floor(room)*4+step)){
        floorNote=figure[step]+(s.sec>=42&&s.sec<88?1:0)
        if(step<3||s.sec>=24&&s.sec<90)api.note(floorNote,{
          voice:'hollow',decay:4.5*.66**level,level:.86-.09*level,pan:.62*sin(twist+step*PI/2),bright:.4+.16*level})
      }
      api.hold(0,-2,{voice:'choir',level:.36*.66**level,bright:.25+.4*s.press,pan:.32*sin(twist)})
    },gesture(e){
      if(e.type==='down')api.note(floorNote+2,{voice:'hollow',pan:pan(e.x),touch:true,decay:1.6})
    }}
  }

  function continuum(api){
    const contour=[0,1,3,2],boundary=crossings()
    let note=0
    return {tick(s){
      const depth=.086*s.t,layer=floor(depth),phase=frac(depth)
      const step=floor(phase*4),cell=layer%2
      note=contour[step]+(s.sec>=47&&s.sec<93?1:0)
      const x=.64*cos(layer*2.4+depth*.44+s.press*.49)
      const breath=.32+.47*sin(PI*phase)
      const hz=api.hz(note)
      api.hold(0,note,{hz:hz/2,voice:'bow',level:breath*(cell ? .21:.87),bright:.23+.38*s.press,pan:x,glide:.23})
      if(boundary(floor(depth*4))&&cell)api.note(note,{hz:hz*2,voice:'glass',pan:x,decay:3.8,level:.69})
    },gesture(e){
      if(e.type==='down')api.note(note,{voice:'glass',hz:2*api.hz(note),pan:pan(e.x),touch:true})
    }}
  }

  function slipstream(api){
    const skyline=crossings(),history=[],phrase=[0,2,4,3,1,3,2,0]
    let reverse=false,index=0,due=0
    return {tick(s){
      const w=s.data.width||s.width,h=s.data.height||s.height
      const cell=max(6,floor(min(w,h)/56)),row=floor((1-s.y)*h/cell)
      const bx=floor(s.x*w/(2*cell)),by=floor(row/2)
      const phase=.67*s.t+hash(floor(bx/3),floor(by/3))*6.28
      const damage=smooth(-.55,.75,sin(phase)+.8*(hash(bx,by)-.5))
      const speed=.045+.48*damage*damage*hash(row,37)
      const velocity=-speed+.95*s.press
      const back=velocity>0
      const crossing=skyline(.15*s.t*1.5*2)
      if(back&&!reverse){index=history.length-1;due=s.time}
      reverse=back
      if(back&&s.time>=due&&index>=0){
        api.note(history[index--],{voice:'pulse',level:.74,pan:pan(s.x),touch:true,decay:.78})
        due=s.time+.34
      }else if(crossing&&!back){
        const k=phrase[floor(.15*s.t*3)%8]+(s.sec>=44&&s.sec<84?1:0)
        if(history.length===5)history.shift()
        history.push(k)
        api.note(k,{voice:'pulse',level:.77,decay:1.08,pan:.49*cos(.15*s.t*.62)})
      }
      api.hold(0,1,{voice:'reed',bright:.23+.68*abs(velocity),pan:clip(-velocity,-.8,.8),level:.26+.23*s.press})
    },reset(){history.length=0;reverse=false;index=-1}}
  }

  function palimpsest(api){
    const last=[],phrase=[0,3,1,4,2]
    let next=0,lastHit=-1
    return {tick(s){
      // Probe the five bands where they pass a point just to the right of centre.
      const [vx,vy]=s.data.view??[0,0],t=.28*s.t
      const x=.31+1.13*.29*Math.tanh(vx)+.078*sin(.87*t)
      const y=1.13*.29*Math.tanh(vy)+.078*cos(1.1*t)
      const r=Math.hypot(x,y),a=Math.atan2(y,x)
      let light=0
      for(let k=0;k<5;k++){
        const angle=a+.53*t+k*1.25664
        const wave=angle-5*r+.49*sin(3*angle-2*t)
        const d=r-.31-.114*cos(wave)-.074*sin(2*angle+t)
        const fold=.5+.5*cos(wave*3+t)
        light=max(light,exp(-34*abs(d))*fold)
        if(last[k]*d<=0&&s.time-lastHit>.48){
          const note=phrase[next]
          api.note(note,{voice:'glass',level:.52+.32*fold,decay:2.2,pan:.61*cos(angle),bright:.35+.6*fold})
          next=(next+(s.press>.18?4:1))%5
          lastHit=s.time
        }
        last[k]=d
      }
      api.hold(0,s.sec<40||s.sec>=92?0:2,{voice:'bow',level:.2+.33*light,bright:.28+.57*light,pan:.47*sin(.53*t)})
    },gesture(e){
      if(e.type==='down')api.note(phrase[(next+4)%5],{voice:'glass',pan:pan(e.x),touch:true})
    }}
  }

  function ghostsignal(api){
    const motif=[0,2,1,4,2],boundary=crossings()
    let last=0,sky=false
    return {tick(s){
      const t=s.t*.21-.55,phase=frac(t/PI),step=floor(phase*5)
      const level=smooth(-.1,.1,sin(t))
      sky=level>.5
      if(boundary(floor(t/PI*5))&&!(step===3&&s.sec>88)){
        last=motif[step]
        api.note(last,{voice:sky?'breath':'choir',level:.82,pan:.46*sin(t*2),decay:3.6})
      }
      api.hold(0,0,{voice:'choir',level:.47*(1-level),bright:.26,pan:-.3})
      api.hold(1,3,{voice:'breath',level:.42*level,bright:.54,pan:.3})
      api.hold(2,last,{voice:'hollow',level:s.press*.52,pan:pan(s.x),touch:true,glide:.24})
    },gesture(e){
      if(e.type==='down')api.note(last,{voice:sky?'choir':'breath',level:.72,pan:pan(e.x),touch:true,decay:4})
    }}
  }

  function entropy(api){
    const rosette=[0,2,3,1,4,1],broken=[0,2,3,1]
    let previous=0,due=0,index=0
    return {tick(s){
      const collapse=max(s.press,smooth(-.45,.83,sin(.35*s.t-1.1)))
      const loss=floor(4*collapse)
      if(loss===0&&previous>0){index=0;due=s.time}
      previous=loss
      const step=1.52*.63**loss
      if(s.time>=due){
        const sequence=loss?broken:rosette
        const j=index%min(sequence.length,6-loss)
        const note=sequence[j]+(s.sec>54&&s.sec<83?1:0)
        // Leave holes in the densest grains while the blocks obscure the rosette.
        if(loss<3||index%4<2)api.note(note,{voice:'bronze',decay:2.62*.47**loss,
          level:.8-.094*loss,pan:.16*loss*sin(index*2.4),bright:.38+.6*collapse})
        index++
        due=s.time+step
      }
    },gesture(e,s){
      if(e.type==='down'){due=s.time+.18;api.note(broken[index%4],{voice:'bronze',level:.54,decay:.13,pan:pan(e.x),touch:true})}
    }}
  }

  function timefall(api){
    const motif=[0,1,3,2,4,3,1,2]
    const columns=[.22,.5,.78],edges=columns.map(crossings),played=[]
    const voiceAt=phase=>motif[(floor(phase)%8+8)%8]
    return {tick(s){
      const w=s.data.width||s.width,h=s.data.height||s.height
      const cell=max(6,floor(min(w,h)/56)),row=floor(h*.5/cell)
      columns.forEach((x,i)=>{
        const delay=hash(floor(w*x/(2*cell)),2)
        const cascade=sin(.7*s.t+row*.13+delay*4)
        const press=s.press*exp(-9*((x-s.x)*w/min(w,h))**2)
        const lag=(.5+.5*cascade)*delay*2.1+press*4
        const phase=(s.t-lag)*.48
        const note=voiceAt(phase)
        if(edges[i](phase)&&(i!==1||s.sec<92)&&s.time-(played[note]??-1)>.16){
          played[note]=s.time
          api.note(note,{voice:'drop',pan:pan(x),decay:1.46+.8*delay,
            level:.51+.17*delay,bright:.36+.5*delay})
        }
      })
    },gesture(e,s){
      if(e.type==='down')api.note(voiceAt((s.t-4)*.48),{voice:'drop',level:.71,pan:pan(e.x),touch:true})
    }}
  }

  function feedback(api){
    const phrase=[0,2,1,4,2,1],boundary=crossings()
    let n=0,angle=0,echoes=[]
    function excite(k,x,touch,s){
      const reach=s.sec<32||s.sec>94?2:3
      api.note(k,{voice:'pulse',level:.86,decay:1.24,pan:x,touch})
      echoes=Array.from({length:reach},(_,j)=>({
        k,x,touch,at:s.time+.61*(j+1),angle,level:.86*.63**(j+1),decay:1.24*.64**(j+1)
      }))
    }
    return {tick(s){
      const t=.22*s.t
      angle+=s.dt*(s.speed*(1-s.press)+s.press)*(.32*sin(t)+.48+s.press*1.25)
      if(boundary(t/1.0472)&&!s.held)excite(phrase[n++%6],.61*cos(t),false,s)
      if(echoes.length&&echoes[0].at<=s.time){
        const e=echoes.shift()
        api.note(e.k,{voice:'pulse',touch:e.touch,level:e.level,decay:e.decay,pan:e.x*cos(angle-e.angle)})
      }
    },gesture(e,s){
      if(e.type==='down')excite(phrase[n++%6],pan(e.x),true,s)
    },reset(){echoes=[]}}
  }

  function amnesia(api){
    const shell=[0,2,4,3,2,1],hidden=[0,4,3,2,1,2],boundary=crossings()
    let index=0
    return {tick(s){
      const t=.19*s.t,hole=smooth(.12,.52,s.press)
      const phase=5*t/PI
      if(boundary(phase)){
        index=floor(phase)%6
        if(hole<.95)api.note(shell[index],{voice:'glass',level:.71*(1-hole),pan:.49*cos(2*t),decay:3.15})
        if(hole>.1)api.note(hidden[index],{voice:'reed',level:.78*hole,pan:pan(s.x),decay:2.7,touch:true})
      }
      api.hold(0,s.sec>=40&&s.sec<82?1:0,{voice:'choir',level:.46*(1-hole),bright:.29+.15*cos(2*t)})
      api.hold(1,hidden[index],{voice:'reed',level:.65*hole,pan:pan(s.x),touch:true,bright:.59,glide:.18})
    },gesture(e){
      if(e.type==='down')api.note(hidden[index],{voice:'reed',level:.75,pan:pan(e.x),touch:true,decay:2})
    }}
  }

  FormaLiving.register('recall',{infinity,continuum,mimic,afterglow,slipstream,
    palimpsest,ghostsignal,entropy,timefall,feedback,amnesia})
})()
