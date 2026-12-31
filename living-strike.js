// Every attack is a selected passage through a point in the animation.
// Motion decides when it can happen. The musical form chooses the answers.
;(()=>{
  const {abs,cos,sin,exp,PI,floor,round,max,min,sqrt,tanh,hypot}=Math
  const tau=2*PI
  const clamp=(x,a=0,b=1)=>min(b,max(a,x))
  const fract=x=>x-floor(x)
  const mod=(x,n)=>x-n*floor(x/n)
  const pan=x=>clamp(x,-.92,.92)
  const midi=n=>440*2**((n-69)/12)

  function nautilus(api){
    // In each cycle the selected crests arrive at 70% of the arm length.
    const lines=['FDG','dG','fCg','FDG','Cb','fDG','d','C','cG',
      'Fc','FdG','Dcb','FdBG','DCg','cB','FdG','dG','G']
    const notes=[196,233.08188,261.62557,293.66477,349.22823]
    const last=[]
    function pearl(i,x,level,touch=false){
      api.note(i,{voice:'pearl',hz:notes[i],pan:pan(x),level,touch})
      api.flash([i],level)
    }
    return {
      tick(s){
        for(let i=0;i<5;i++){
          const phase=i*tau/5
          const cycle=floor((.94*s.t+phase+.6*sin(.31*s.t+phase)-7.2*.7)/tau)
          const old=last[i]
          // A late iframe report can revise the predicted phase slightly.
          if(old!=null&&cycle<old&&cycle>=old-1)continue
          last[i]=cycle
          if(old==null||cycle!==old+1)continue
          const letter='gbcdf'[i],line=lines[mod(cycle,lines.length)]
          const strong=line.includes(letter.toUpperCase())
          if(strong||line.includes(letter))
            pearl(i,s.data.pan?.[i]??cos(phase+tau*s.t/480),strong?1:.63)
        }
      },
      gesture(e){
        if(e.type==='down'&&Number.isInteger(e.arm)&&e.arm>=0&&e.arm<5)
          pearl(e.arm,2*e.x-1,1,true)
      },
      reset(){last.length=0}
    }
  }

  // The recording loops after 120 seconds. The 29-bob wave takes 210.
  // Generate each pass from the half-cycle counts instead of repeating cues.
  const roots=[48,43,41,45,48,43,48,43,41,45,48,43,48,43,41,45,48,43,43,48]
  const bar=i=>[48,52,55,57,60,62,64,67,69,72,74][round(i/28*10)]
  const phrases=[
    [1,11,1],[2.6,17,.78],[4,14,.64],[6.8,6,.92],[8.5,11,.61],
    [13,11,.69],[14.5,17,.6],[18.1,14,.81],[20.1,8,.88],[22,6,.58],
    [26.6,11,1],[28.2,17,.75],[29.7,14,.69],[33.4,6,.81],[35,11,.61],
    [37.4,20,.86],[38.8,17,.7],[40,11,.64],[46.4,14,.8],
    [49.6,11,.77],[51.1,17,.7],[54.9,14,.7],[57.3,8,.73],[58.7,6,.54],
    [61.2,11,.9],[62.7,17,.72],[64.1,20,.81],[65.4,22,.71],[67,20,.68],
    [70.1,17,.78],[71.3,14,.64],[72.6,11,.62],
    [76.6,11,.78],[79.4,17,.67],[82.6,14,.58],[86.2,6,.56],
    [101.5,11,.68],[103.3,17,.6],[104.7,14,.58],[107,6,.71],
    [110,11,.71],[112,14,.54],[113.4,6,.5],[118.2,11,.56]
  ]
  function passages(lap){
    const start=lap*120,groups=new Map(),events=[],reserved=[]
    for(let i=0;i<29;i++){
      const c=68+i
      for(let k=Math.ceil((start+10)*c/105);k*105<(start+130)*c;k++){
        const t=105*k/c-10
        if(!groups.has(t))groups.set(t,[])
        groups.get(t).push(i)
      }
    }
    for(const [t,ids] of groups){
      const n=ids.length,s=t-start
      if(n<6)continue
      reserved.push(t)
      if(n<29&&((s>30&&s<34)||(s>75&&s<94)))continue
      events.push({t,ids,level:n===29?1:n>=10?.94:.74})
    }
    for(const [s,i,level] of phrases){
      const t=round((start+s+10)*(68+i)/105)*105/(68+i)-10
      if(reserved.some(a=>abs(t-a)<.72)||events.some(e=>abs(e.t-t)<(e.ids.length===29?3.5:.61)))continue
      events.push({t,ids:[i],level})
    }
    return events.sort((a,b)=>a.t-b.t)
  }
  function pendulum(api){
    let lap,last,lastTouch=-Infinity,events=[]
    const fingers=new Set(),recent=[]
    function strike(s,ids,level,x){
      const i=ids[0],n=ids.length,root=roots[floor(s.sec/6)%20]
      const chord=n===29?[root,root+7,root+(root===45?15:16)]:
        n>=15?[root,root+7]:n>1?[root+12+(n===8?7:0)]:[bar(i)]
      const a=(s.data.view?.[0]??0)+.52+.38*sin(s.t*.085)
      const spread=x??(i-14)*.094*cos(a)*min(4.03,4.04*s.height/s.width)*1.09/7
      chord.forEach((note,j)=>{
        const p=n===1?spread:(j-(chord.length-1)/2)*.48
        const decay=(n===29?2.05:n>1?1.29:1.01)*(1.07-(note-53)*.009)
        api.note(0,{voice:'mallet',hz:midi(note),pan:pan(p),decay,
          level:level*(chord.length===1?1:j===0?.88:.56),touch:x!=null})
      })
      api.flash(ids,level)
    }
    return {
      tick(s){
        if(last!=null&&s.t<last&&s.t>last-.2)return
        const from=last==null||s.t<last||s.t-last>.6?s.t:last
        last=s.t
        for(let l=floor(from/120);l<=floor(s.t/120);l++){
          if(l!==lap){events=passages(l);lap=l}
          for(const e of events)if(e.t>from&&e.t<=s.t)strike(s,e.ids,e.level)
        }
      },
      gesture(e,s){
        if(e.type==='up'){fingers.delete(e.id);return}
        const i=e.data?.bob
        if(!Number.isInteger(i)||i<0||i>=29)return
        if(e.type==='down')fingers.add(e.id)
        if(!fingers.has(e.id)||recent[i]>s.time-.26||lastTouch>s.time-.052)return
        recent[i]=lastTouch=s.time
        strike(s,[i],.86,2*e.x-1)
      },
      reset(){last=undefined;fingers.clear();recent.length=0;lastTouch=-Infinity}
    }
  }

  // Keep only rising edges. The observer sees the unmodulated visual phase,
  // so a flash driven by the music cannot excite its own next note.
  function part(voice,motif,observe,options={}){
    return api=>{
      const edges=new Map(),subjects=new Map(),delayed=[]
      let prev,last=-Infinity,lastTouch=-Infinity,cursor=0,resonating=false
      function crossing(id,phase,subject){
        const n=floor(phase),old=edges.get(id)
        edges.set(id,n)
        if(subject!==undefined&&subjects.get(id)!==subject){
          subjects.set(id,subject)
          return false
        }
        return old!=null&&n>old
      }
      function rise(id,value,subject){return crossing(id,value>=0?0:-1,subject)}
      function reset(){
        prev=undefined
        last=lastTouch=-Infinity
        delayed.length=0
        edges.clear()
        subjects.clear()
      }
      return {
        tick(s){
          if(prev!=null&&s.t<prev&&s.t>prev-.2)return
          if(prev!=null&&(s.t<prev||s.t-prev>.7))reset()
          prev=s.t
          // State the figure, lift its answer, leave space, then bring it back.
          const section=s.sec<28?0:s.sec<57?1:s.sec<77?2:s.sec<102?3:4
          const level=[.74,.82,.55,.91,.69][section]
          // In Still, a single passage can last longer than the whole score.
          // Open a quiet overtone as the next landmark draws near.
          if(options.approach&&(s.speed<.2||resonating)){
            const near=.5+.5*cos(tau*options.approach(s.t))
            resonating=s.speed<.2
            api.hold('passage',2,{voice,bright:near,glide:.24,
              level:clamp((.2-s.speed)/.15)*level*(.14+.32*near)})
          }
          const play=(x,index,opts={})=>{
            if(s.time-last<(options.gap??.38)||s.time-lastTouch<.54)return
            last=s.time
            if(index==null)index=motif[cursor++%motif.length]
            api.note(index,{voice,level,pan:pan(x),...opts})
          }
          observe({s,section,crossing,rise,play,level})
          while(delayed.length&&delayed[0].at<=s.time){
            const {x,index,amplitude}=delayed.shift()
            api.note(index,{voice,level:amplitude,touch:true,decay:.95,pan:pan(x)})
          }
        },
        gesture(e,s){
          if(e.type==='up'||e.type==='move'&&!options.trace)return
          if(s.time-lastTouch<(e.type==='move'?.23:.08))return
          lastTouch=s.time
          const p=2*e.x-1,index=round((1-e.y)*4)
          api.note(index,{voice,touch:true,level:.86,pan:pan(p),bright:.88,
            ...(options.touch?.(e,s,api,index)??{})})
          if(!options.wave||e.type!=='down')return
          // Outward waves follow unscaled contact age even in a slow journey.
          delayed.length=0
          options.wave.forEach(([seconds,interval],i)=>{
            delayed.push({at:s.time+seconds,x:p+(i%2?1:-1)*(.22+i*.1),
              index:index+interval,amplitude:.56*.74**i})
          })
        },
        reset
      }
    }
  }
  // Same integer cell hash as journey.js (float precision matters for petal counts).
  function hash(x,y){
    const f=Math.fround
    const a=fract(f(x*f(.1031))),b=fract(f(y*f(.103))),c=fract(f(x*f(.0973)))
    const d=f(f(a*f(b+f(33.33)))+f(b*f(c+f(33.33)))+f(c*f(a+f(33.33))))
    return fract(f(f(f(a+d)+f(b+d))*f(c+d)))
  }
  const smooth=x=>clamp(x)**2*(3-2*clamp(x))
  const view=s=>s.data.view??[0,0]
  const halfWidth=s=>.5*max(1,s.width/s.height)

  // Three probes of the glacial surface. Reconstruct the fissure width at
  // fixed locations using the same flow, cells and frost as glacier.html.
  function noise(x,y){
    const i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j)
    return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v
  }
  function frost(x,y){
    let sum=0,a=.52
    for(let i=0;i<5;i++){
      sum+=a*noise(x,y)
      const z=1.64*x-1.23*y+3.7
      y=1.23*x+1.64*y+3.7
      x=z;a*=.5
    }
    return sum
  }
  function fissure(x,y,t){
    const a=cos(-.42)*x-sin(-.42)*y+.35*t
    let b=sin(-.42)*x+cos(-.42)*y+t
    b+=.42*sin(1.25*a+t)+.23*frost(2*a,2*b)
    x=.64*a+.29*sin(1.6*b-t)
    y=1.56*b
    const offset=.037*frost(5*x,5*y)
    const width=.018+.07*smooth((noise(x+t,y+t)-.15)/.79)
    x+=offset;y+=offset
    let first=8,second=8
    for(let i=floor(x)-1;i<=floor(x)+1;i++)for(let j=floor(y)-1;j<=floor(y)+1;j++){
      const dx=i+.13+.74*hash(i,j)-x,dy=j+.13+.74*hash(i+17.1,j+17.1)-y
      const d=dx*dx+dy*dy
      if(d<first){second=first;first=d}
      else if(d<second)second=d
    }
    return width+sqrt(first)-sqrt(second)
  }

  // Probe only five rays through Geode. Reading pixels back from the GPU
  // would stall the renderer, and the image already includes a music glow.
  function glint(s,u,v){
    const [vx,vy]=view(s),t=s.t*.33
    const x=.68*sin(.56*t),y=.68*cos(.42*t)
    const dx=u+.24*tanh(vx)+.22*(.68*sin(.56*(t+3))-x)
    const dy=v+.24*tanh(vy)+.22*(.68*cos(.42*(t+3))-y)
    const len=hypot(dx,dy,.74)
    function cavern(X,Y,Z){
      const a=.22*Z+.09*sin(s.t*.32+Z)
      X-=.68*sin(.56*Z);Y-=.68*cos(.42*Z)
      const p=X*cos(a)-Y*sin(a),q=X*sin(a)+Y*cos(a)
      const h=max(abs(fract(1.15*p)-.5),abs(fract(1.15*q)-.5),abs(fract(1.15*Z)-.5))
      const k=max(abs(fract(.79*Z+.48*q)-.5),abs(fract(.79*p+.48*Z)-.5),abs(fract(.79*q+.48*p)-.5))
      return 1.48-hypot(p,q)-.67*h-.51*k
    }
    let p,q,z,d=0
    for(let i=0;i<65;i++){
      p=x+dx*d/len;q=y+dy*d/len;z=t+.74*d/len
      const r=cavern(p,q,z)
      if(r<.0015||d>12)break
      d+=.53*r
    }
    if(d>12)return 0
    const h=clamp(3*d/min(s.width,s.height),.009,.04)
    const a=cavern(p+h,q,z)-cavern(p-h,q,z)
    const b=cavern(p,q+h,z)-cavern(p,q-h,z)
    const c=cavern(p,q,z+h)-cavern(p,q,z-h)
    const dot=2*(a*dx+b*dy+c*.74)/max(1e-12,a*a+b*b+c*c)
    const reflected=.2*(dx-dot*a)+.7*(dy-dot*b)-.6*(.74-dot*c)
    return max(0,reflected/(len*sqrt(.89)))**12
  }

  function terminals(reef){
    return part(reef?'hollow':'pulse',reef?[0,2,3,1]:[3,0,4,2],({s,section,crossing,play})=>{
      for(const [id,phase,hue,x,depth] of s.data.tips??[]){
        const crest=reef ? 1.2*s.t-phase*7-hue*16+PI/2 : 2.7*s.t-phase*3.6-hue*41
        if(!crossing(id,crest/tau)||depth>10||depth<4)continue
        if(section===2&&id%3)continue
        if(!reef&&section!==3&&id%2)continue
        play(x,undefined,{decay:reef?1.75:.47,bright:1-depth/14})
      }
    },{gap:reef?1.38:1.12})
  }

  FormaLiving.register('strike',{
    pendulum,nautilus,

    crinoid:part('harp',[0,2,3,1],({s,section,crossing,play})=>{
      // Follow three fronds from their inner whorl to the outer rim.
      for(let i=0;i<3;i++){
        const layer=2-i,phase=tau*[4,8,12][i]/13+.23*layer
        const crest=.87*s.t-7*.79-phase+.7*layer
        if(!crossing(i,crest/tau)||section===2&&i!==2)continue
        play(.63*cos(phase+tau*s.t/480),i===2?4:undefined,{bright:.38+i*.22})
      }
    }),
    gorgonia:part('reed',[0,2,1,0],({s,section,crossing,play,level})=>{
      const path=.27+.068*4,tip=path+.33*(.23+.123*3+.37)
      const phase=2*tau/7,travel=s.t*1.13-.12*sin(phase)
      const x=.6*cos(phase+tau*s.t/480)
      if(crossing(0,(travel-8*path)/tau))play(x)
      if(crossing(1,(travel-8*tip)/tau)&&section!==2)play(x+.14,section===3?6:4,{level:level*.65,decay:1.3})
    }),
    mobius:part('bow',[0,2,0,3],({s,section,crossing,play})=>{
      // Half-angle phase means the rim covers both faces before repeating.
      const turn=.48*s.t/tau
      for(let i=0;i<4;i++)if(crossing(i,turn-i/4)){
        if((section===2||section===4)&&i%2)continue
        const plucked=(floor(turn)+i)%2
        play(cos(i*PI+tau*s.t/480-.46)*.59,i%2?undefined:1,
          {voice:plucked?'harp':'bow',decay:plucked?1.75:3.7})
      }
    },{approach:t=>.48*t*4/tau}),
    mycelium:part('wood',[0,1,3,2,4],({s,section,rise,play})=>{
      for(const i of [0,3,6]){
        const a=tau*i/9
        const g=7.65+2.78*sin(.31*s.t+a)+.84*sin(.58*s.t-a)
        for(const d of [7,9])if(rise(10*i+d,g-d)&&(section!==2||d===9))
          play(.7*cos(a+tau*s.t/480),d===9?4:undefined,{decay:d===9?.65:1.32})
      }
    }),
    ferro:part('bronze',[1,0,3,2],({s,section,crossing,play})=>{
      const yaw=view(s)[0]+tau*s.t/480
      for(let i=0;i<7;i++){
        if(!crossing(i,(.64*s.t+2.4*i)/tau-.75))continue
        if(i%2&&section!==3||section===2&&i>1)continue
        const phase=i*tau/7
        const x=.59*cos(phase+.22*sin(.31*s.t+phase)),z=.32*sin(phase*3+.41*s.t)
        play(.82*(x*cos(yaw)+z*sin(yaw)),undefined,{decay:.93,bright:.45-.2*cos(i*4+s.t*.23)})
      }
    }),
    pelagos:part('hollow',[0,2,4,1,3],({s,section,rise,play})=>{
      const t=s.t,[vx,vy]=view(s)
      for(const [size,seed] of [[2.36,.47],[1.49,.85]]){
        const ox=floor(vx/size+seed),oy=floor(vy/size+seed)
        for(let i=0;i<4;i++){
          const a=ox+i%2,b=oy+floor(i/2)
          const phase=3.72*a+7.15*b+seed*34+.89*sin(1.7*a+2.8*b)
          const cycle=t*(.39+.09*cos(phase))+phase
          const x=size*(a+.5-seed+.072*sin(phase+t*.22))
          const y=size*(b+.5-seed+.072*sin(phase*1.7+t*.34))
          const tide=.265*sin(2.3*x+.24*t)+.21*cos(2.75*y-.32*t)+.095*sin(4*x+3*y+.39*t)
          if(!rise(size*10+i,size*(.33*sin(cycle)-.04)-tide,a*10000+b))continue
          const u=(x-vx-.33*sin(.14*t))/4.9
          if(abs(u)>halfWidth(s)||abs(y-vy)>2.7||section===2&&i)continue
          play(u/halfWidth(s),undefined,{decay:1.5+.57*sin(cycle+.9)})
        }
      }
    },{gap:.81}),
    cortex:part('pulse',[0,3,1,4,2],({s,section,crossing,play})=>{
      // The odd and even cells carry the impulse in opposite directions.
      for(let i=0;i<2;i++){
        const x=i-.5
        if(!crossing(i,2.4*s.t/tau-(i?.75:.25)))continue
        const awake=(.5+.5*cos(1.6*cos(1.8*x+.35*s.t)-.62*s.t))**3
        if(awake>(section===2?.58:.18))play(x,undefined,{decay:.49,bright:awake})
      }
    },{trace:true}),
    loom:part('wood',[1,3,2,0],({s,section,crossing,play})=>{
      for(const i of [-1,0,1]){
        const warp=(s.t*1.43-3.7*i-.71/56)/tau
        const weft=(s.t*1.28+i*7.87+3.45+.71/56)/tau
        if(crossing(i+1,warp)&&(!i||section===1||section===3))play(.41*i)
        if(crossing(i+4,weft)&&section!==2&&i!==-1)play(.41*i,4,{voice:'harp',decay:1.54})
      }
    },{gap:.47}),
    caustics:part('glass',[1,3,4,2,0],({s,section,crossing,play})=>{
      for(let j=0;j<3;j++){
        const phase=sqrt(2.7+j*.59)*s.t*.37+3.8*j
        if(crossing(j,phase/tau-.25)&&(j===0||section!==2))play((j-1)*.43)
      }
    },{wave:[[.08/.32,1],[.19/.32,3],[.32/.32,2]]}),
    cathedral:part('choir',[0,1,-1,2,0,1,3,2],({s,section,crossing,play})=>{
      const bay=.83*s.t/5
      if(!crossing(0,bay))return
      if(section>=3&&floor(bay)%3===1)play(0,4,{voice:'bronze',decay:4.6})
      else if(section!==2||floor(bay)%2)play(.28*sin(.074*5*bay),undefined,{decay:4.5})
    },{approach:t=>.83*t/5}),
    escher:part('wood',[0,2,3],({s,section,crossing,play})=>{
      const turn=(.10*s.t+.18*sin(.22*s.t))/(PI/2)
      if(crossing(0,turn))play(0,floor(turn)%2?0:5,{voice:'bronze',decay:3.5})
      if(crossing(1,.44*s.t/4)&&section!==2)play(.51*sin(turn*PI/2))
    },{approach:t=>(.10*t+.18*sin(.22*t))/(PI/2)}),
    orrery:part('chime',[4,3,2,1],({s,section,crossing,play})=>{
      for(let i=0;i<7;i++){
        const sign=i%2?1:-1
        const phase=i*2.4+(.38-.036*i)*s.t*sign
        if(!crossing(i,sign*phase/tau))continue
        if(section===2&&i<4)continue
        const a=i*1.12+s.t*(.035+.009*i),yaw=view(s)[0]+.12*sin(s.t*.13)
        play(.22*(1.16+i*.52)*cos(a)*cos(yaw),i>3?0:undefined,{decay:1.75+i*.26})
      }
    }),
    phyllotaxis:part('harp',[0,1,3,2,4,3,1],({s,section,crossing,play})=>{
      const count=4*s.t
      const eighth=crossing(0,count/8),thirteenth=crossing(1,count/13)
      if(eighth||thirteenth&&(section===1||section===3))
        play(.24*cos(-floor(count)*2.39996323+.053*s.t),thirteenth?5:undefined)
    }),
    glacier:part('glass',[0,2,4,1],({s,section,rise,play})=>{
      const [vx,vy]=view(s)
      for(let i=-1;i<=1;i++){
        const split=fissure(vx+1.29*i,vy+.49*cos(i*3),.053*s.t)
        if(rise(i,split)&&(!i||section!==2))play(i*.57,undefined,{decay:.52,bright:.94})
      }
    },{gap:1,touch:()=>({decay:.36})}),
    plasma:part('pulse',[0,3,1,2],({s,section,crossing,play})=>{
      for(const i of [1,4]){
        const surge=.93*s.t-i*7.3
        if(crossing(i,surge/tau)&&(i===1||section!==2))
          play(.52*sin(.52*i+.18*sin(.31*.41*s.t)),i===4?4:undefined,{bright:.9,decay:.65})
      }
    },{trace:true,touch:(e,s,api,i)=>({hz:api.hz(i)*2**((e.x-.5)/9),decay:.57})}),
    reef:terminals(true),
    synapse:terminals(false),
    geode:part('glass',[0,2,4],({s,section,rise,play})=>{
      for(let i=-2;i<=2;i++){
        const x=.18*i,shine=glint(s,x,i%2?.27:i===0?-.31:.07)
        if(rise(i,shine-.22)&&(section!==2||!i))play(2*x,[0,2,4,2,3][i+2],{bright:.89})
      }
    },{gap:1.28}),
    bloom:part('harp',[1,2,4,3,0],({s,section,crossing,play})=>{
      const passage=.235*s.t,id=floor(passage)
      const petals=6+floor(4*hash(id,9))
      if(crossing(0,passage))play(.46*cos(id*2.39996))
      if(crossing(1,passage-2/petals)&&(section===1||section===3))
        play(.46*cos(id*2.39996+2*tau/petals),5,{decay:1.2})
    }),
    colony:part('wood',[1,0,2,3,1,4],({s,section,rise,play})=>{
      const t=s.t
      for(const [u,v] of [[-2,-1],[0,1],[1,-2],[2,0]]){
        const x=u+.5+.29*sin(6.28*hash(u,v)+.27*t)
        const y=v+.5+.29*sin(6.28*hash(u+12,v+12)+.27*t)
        const growth=.48+.25*sin(.97*y+.52*t)+.3*cos(.91*x+.51*y-.36*t)
        const reach=1.36*smooth((growth-.08)/.82)
        if(rise(u,reach-1)&&(section!==2||u<=0))play(x/3.5)
      }
    },{wave:[[.5,2],[1,3]]}),
    oracle:part('choir',[0,3,1,4,2],({s,section,crossing,play})=>{
      for(const i of [4,11]){
        const beat=1.88*s.t-9*.76-7*i/15
        if(crossing(i,beat/tau)&&(section!==2||i===4))
          play((floor(beat/tau)%2?1:-1)*(i===4?.37:.63),undefined,{decay:1.78})
      }
    },{wave:[[.16*1.6,2],[.32*1.6,4],[.51*1.6,1]],touch:e=>({bright:.31+.68*e.x})}),
    hive:part('mallet',[0,0,2,1,3,2],({s,section,crossing,play})=>{
      for(const i of [-3,0,3]){
        const d=hypot(i-5*cos(s.t*.22),5*sin(s.t*.27))
        const phase=s.t*1.7-.86*d-.5*sin(i*.83+s.t*.4)
        if(crossing(i,phase/tau)&&(!i||section===3||i===3&&section===1))
          play(i/6,undefined,{decay:.53})
      }
    },{wave:[[3/13,2],[6/13,3],[12/13,1]]}),
    bismuth:part('bronze',[0,2,3,4],({s,section,rise,play})=>{
      for(let i=0;i<4;i++){
        const x=i%2-1,y=floor(i/2)-1,seed=hash(x,y)
        const t=s.t*.23,phase=6.28*seed+t,turn=.64+.12*sin(t)
        const h=.049+.107*(.5+.5*sin(phase))+.059*seed
        const height=h/(.007+.009*seed)
        for(const n of [9,12,15])if(rise(20*i+n,height-n)&&(section!==2||n===12))
          play(.94*((x+.5)*cos(turn)+(y+.5)*sin(turn)),undefined,{decay:2.3})
      }
    },{gap:.76}),
    film:part('drop',[2,1,3,0],({s,section,crossing,play})=>{
      const t=s.t*.26,[vx,vy]=view(s)
      for(let i=0;i<9;i++){
        if(!crossing(i,.17*t+.382*i-.98))continue
        const x=.83*sin(2.4*i+t*.73)-.28*tanh(vx),y=.57*cos(3.7*i+t*.91)-.28*tanh(vy)
        const radius=.26+.12*cos(i*3+t*.63)
        if(abs(x)>halfWidth(s)+.08||abs(y)>.5*max(1,s.height/s.width)+.08)continue
        if(section===2&&radius<.25)continue
        play(x/halfWidth(s),round(4*(.38-radius)/.24),{decay:.45+radius})
      }
    },{gap:.7,touch:()=>({decay:.6})}),
    monolith:part('hollow',[-1,0,2,1,0],({s,crossing,play})=>{
      const t=.11*s.t
      for(let i=2;i<7;i++){
        const k=i/6,scale=.13+.46*k*k
        const x=.31*tanh(view(s)[0])/scale+t*.29+13*k
        const h=hash(floor(x),i)
        if(crossing(i,floor(x)+(fract(x)-.5+.24*(h-.5)>=0?1:0)))
          play(0,undefined,{decay:2.9+h,bright:.28+.53*s.press})
      }
    },{gap:1.25,approach:t=>.11*t*.29+13-.5}),
    inversion:part('bronze',[0,1,3,2],({s,section,crossing,play})=>{
      const t=s.t*.115
      for(let i=0;i<4;i++){
        const shift=t*(.52+.26*i)+14*i
        const centre=.31*tanh(view(s)[0])*(8-i)+shift
        for(let j=-2;j<=2;j++){
          const id=floor(centre)+j,h=hash(id,i),phase=t*(.56+h)+h*31
          // One slot per visible fragment. Reset the phase when a slot is recycled.
          const x=(id+.5-centre)/(8-i)
          const newHalf=crossing(i*5+mod(id,5),phase/PI,id)
          if(!newHalf||abs(x)>.39||section===2&&i<2)continue
          play(x/halfWidth(s),floor(phase/PI)%2?0:4,{decay:1.7})
        }
      }
    },{gap:1.03}),
    garden:part('harp',[0,3,1,4,2,1],({s,section,rise,play})=>{
      const t=s.t*.19
      for(let i=3;i<8;i++){
        const k=i/7,scale=.125+.52*k*k
        const centre=.31*tanh(view(s)[0])/scale+t*.17+i*3.41
        for(let j=-1;j<=1;j++){
          const id=floor(centre)+j,h=hash(id,i)
          const x=(id+.5-centre)*scale,y=.49*(h-.41)-.31*k*k-.16*tanh(view(s)[1])
          const opening=sin(t*1.7+17*h+3*k)
          if(!rise(3*i+mod(id,3),opening-.65,id))continue
          if(abs(x)<halfWidth(s)&&abs(y)<.5&&!(section===2&&i<6))
            play(x/halfWidth(s),undefined,{bright:.35+.56*k})
        }
      }
    },{gap:.79}),
    suture:part('harp',[0,2,3,2,4],({s,section,rise,play})=>{
      const t=.29*s.t
      for(const i of [-7,-3,0,3,7]){
        const x=(i+.5)/19
        const stitch=.5+.5*sin(5.2*x-t*1.6+.56*sin(11*x+t))
        if(rise(i,stitch-.41)&&(section!==2||!i))play(1.7*x,undefined,{decay:.78})
      }
    },{trace:true}),
    parasite:part('wood',[1,2,4,0,1,3],({s,section,rise,play})=>{
      const t=.29*s.t
      for(let i=0;i<4;i++){
        const x=.29*cos(1.57*i+.5),y=.29*sin(1.57*i+.5)
        const a=9*x+sin(t),b=9*y+cos(t)
        const sum=a+b+.22*(sin(b*1.63+t*2)+sin(a*1.63+t*2))
        const front=sin(hypot(x-.24*cos(t),y-.24*sin(t))*9-t*3+.42*sin(sum))
        if(rise(i,front)&&(section!==2||i===1))play(2*x,undefined,{decay:.51})
      }
    },{gap:.55,wave:[[.34,2],[.69,3]]})
  })
})()
