let fade,total,nextPace
const transition=find('#transition')
try{if(localStorage.getItem('forma.transition')==='mosh')transition.value='mosh'}catch{}
transition.onchange=()=>{
  try{localStorage.setItem('forma.transition',transition.value)}catch{}
}
let fragments,progress=0,nextCapture=0
function distort(bitmap){
  if(!fragments){
    fragments=document.createElement('canvas')
    const scale=Math.min(1,960/Math.max(innerWidth,innerHeight))
    fragments.width=Math.round(innerWidth*scale)
    fragments.height=Math.round(innerHeight*scale)
    fragments.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
    canvas.append(fragments)
  }
  const ctx=fragments.getContext('2d'),w=fragments.width,h=fragments.height
  const size=Math.min(w,h),strength=Math.sin(Math.PI*progress)
  // Reuse old strips, replacing a fraction with pieces of the moving outgoing scene.
  ctx.globalCompositeOperation='destination-out'
  ctx.fillStyle='rgba(0,0,0,.16)'
  ctx.fillRect(0,0,w,h)
  ctx.globalCompositeOperation='source-over'
  ctx.imageSmoothingEnabled=false
  for(let i=0;i<110;i++){
    const x=Math.random()*w,y=Math.random()*h
    const width=size*(.025+.24*Math.random()),height=size*(.009+.065*Math.random())
    const shift=Math.sin(18*y/size+progress*5)*size*strength
    if(i%3===0){
      ctx.drawImage(fragments,x,y,width,height,x+.055*shift,y,width*1.08,height)
    }else{
      ctx.drawImage(bitmap,x*bitmap.width/w,y*bitmap.height/h,width*bitmap.width/w,height*bitmap.height/h,
        x+shift*.18,y+strength*size*.03*Math.cos(x/size*16),width*(1+.46*strength),height)
    }
  }
}
find('#start').before(find('#sound'))
function reveal(){
  document.body.classList.remove('idle')
  clearTimeout(hide)
  if(playing)hide=setTimeout(()=>document.body.classList.add('idle'),3400)
}
let wake
function keepAwake(active){
  if(!navigator.wakeLock)return
  if(!active){
    wake?.then(lock=>lock?.release()).catch(()=>{})
    wake=null
  }else if(!wake){
    wake=navigator.wakeLock.request('screen').catch(()=>null)
  }
}
function playback(){
  last=performance.now()
  const play=playing&&!document.hidden
  keepAwake(play)
  for(const track of tracks)track.frame.contentWindow.postMessage({play},'*')
  find('#pause').setAttribute('aria-label',playing?'Pause':'Resume')
  find('#pause path').setAttribute('d',playing?'M8 5v14M16 5v14':'M6 4l13 8-13 8Z')
  canvas.syncSound()
  reveal()
}
function load(index){
  const frame=document.createElement('iframe')
  const name=sequence[index]
  frame.title=byFile.get(name).name
  frame.src=pageUrl(name)+'?session'
  frame.tabIndex=-1
  const track={frame,index,name,level:0,time:0,ready:false}
  tracks.push(track)
  canvas.append(frame)
  track.timeout=setTimeout(()=>{
    if(track.ready)return
    end()
    find('#message').showModal()
  },20000)
}
function discard(){
  fragments?.remove()
  fragments=null
  progress=nextCapture=0
  const old=tracks.shift()
  clearTimeout(old.timeout)
  old.frame.remove()
}
function end(asleep=false){
  find('#adjustments').close()
  playing=false
  keepAwake(false)
  cancelAnimationFrame(request)
  while(tracks.length)discard()
  if(mood)canvas.setPace(1,1)
  canvas.syncSound()
  canvas.soundContact([],null)
  clearTimeout(hide)
  if(asleep){
    document.body.classList.add('idle')
    find('nav').hidden=true
    find('#sound').hidden=true
    canvas.onclick=()=>end()
    return
  }
  canvas.onclick=null
  find('nav').hidden=false
  find('#sound').hidden=false
  find('#start').before(find('#sound'))
  document.body.classList.remove('idle','playing')
  find('#player').hidden=true
  find('main').hidden=false
  if(document.fullscreenElement)document.exitFullscreen()
  if(mood)previewMood()
  if(shuffle)personal(-1)
  find('#start').focus()
}
function render(now){
  request=requestAnimationFrame(render)
  const dt=Math.max(0,(now-last)/1000)
  last=now
  const [out,incoming]=tracks
  if(!playing||document.hidden||!out.ready)return
  elapsed+=dt
  const remaining=total-elapsed
  if(remaining<=0){end(true);return}
  // Keep the lower layer opaque so the middle of the dissolve never dips to black.
  let dim=Math.min(1,remaining/15)
  if(mood){
    const [speed,density,level]=moodArc(mood,elapsed,total)
    dim*=level
    if(elapsed>=nextPace){
      canvas.setPace(speed,density)
      nextPace=elapsed+.5
    }
  }
  canvas.style.opacity=dim
  out.frame.style.opacity=1
  const nextIndex=(out.index+1)%sequence.length
  const final=custom&&!loop&&!nextIndex
  if(!incoming&&!final&&sequence.length>1&&elapsed>=change-fade-3&&remaining>fade+3){
    if(shuffle&&!nextIndex)randomOrder(out.name)
    if(mood&&!nextIndex)sequence=generateJourney(mood,sequence.length,sequence)
    load(nextIndex)
  }
  let u=0
  if(incoming?.ready){
    u=Math.min(1,Math.max(0,(elapsed-change+fade)/fade))
    u=u*u*(3-2*u)
    incoming.frame.style.opacity=u
    if(transition.value==='mosh'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&u>0){
      progress=u
      if(elapsed>=nextCapture){
        out.frame.contentWindow.postMessage({capture:true},'*')
        nextCapture=elapsed+.1
      }
      if(fragments)fragments.style.opacity=.9*Math.sin(Math.PI*u)
    }else if(fragments)fragments.style.opacity=0
    incoming.level=dim*Math.sin(u*Math.PI/2)
  }
  out.level=dim*Math.cos(u*Math.PI/2)
  const current=u<.5?out:incoming
  if(!current.active){
    for(const track of tracks){
      track.active=track===current
      track.frame.style.pointerEvents=track.active?'auto':'none'
    }
    find('#title').textContent=current.frame.title
    find('#next').disabled=sequence.length===1||!!(custom&&!loop&&current.index===sequence.length-1)
    canvas.soundContact([],null)
  }
  if(u===1){
    discard()
    change+=custom?custom.items[incoming.index].seconds:interval
  }
}
find('#start').onclick=()=>{
  document.body.append(find('#sound'))
  find('main').hidden=true
  find('#player').hidden=false
  document.body.classList.add('playing')
  canvas.style.opacity=1
  elapsed=0
  if(mood)nextPace=0
  interval=minutes===Infinity?120:Math.min(minutes*60/sequence.length,150)
  fade=custom?.fade??10
  total=minutes*60
  if(custom)total=loop?Infinity:journeySeconds()
  if(shuffle){
    total=Infinity
    interval=120
  }
  change=custom?custom.items[0].seconds:interval
  find('#next').disabled=sequence.length===1
  playing=true
  load(0)
  playback()
  request=requestAnimationFrame(render)
}
find('#pause').onclick=()=>{
  playing=!playing
  playback()
}
find('#next').onclick=()=>{
  if(!playing){playing=true;playback()}
  if(custom&&!loop){
    if(tracks[0].index===sequence.length-1)return
    total-=Math.max(0,change-elapsed-fade)
  }
  change=Math.min(change,elapsed+fade)
}
find('#exit').onclick=()=>end()
find('#full').hidden=!document.fullscreenEnabled
find('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
function key(code){
  if(!tracks.length)return
  const control={Space:'#pause',KeyF:'#full',KeyM:'#sound button',ArrowRight:'#next',Escape:'#exit'}[code]
  if(control)find(control).click()
}
addEventListener('keydown',e=>{
  if(!tracks.length&&find('main').hidden){e.preventDefault();end();return}
  if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,button')||e.code==='KeyM')return
  if(e.code==='Space')e.preventDefault()
  key(e.code)
})
addEventListener('message',e=>{
  const track=tracks.find(t=>t.frame.contentWindow===e.source)
  if(window.ImageBitmap&&e.data?.fragment instanceof ImageBitmap){
    if(track&&track===tracks[0]&&progress>0&&progress<1&&playing)distort(e.data.fragment)
    e.data.fragment.close()
    return
  }
  if(!track)return
  const data=e.data
  if(data.ready){
    clearTimeout(track.timeout)
    track.ready=true
    if(track===tracks[1])change=Math.max(change,elapsed+fade)
    track.frame.contentWindow.postMessage({play:playing&&!document.hidden},'*')
  }
  if(data.time!=null)track.time=data.time
  // Both tracks keep moving through the dissolve, including the inactive one.
  if(data.livingState&&canvas.soundtrack.living){
    track.livingState=data.livingState
    track.sampledAt=performance.now()
  }
  if(Number.isFinite(data.flockPan))track.flockPan=Math.max(-1,Math.min(1,data.flockPan))
  if(data.key)key(data.key)
  if(track.name==='iris'&&data.contact){
    const taps=data.contact
    track.alert=Math.max(taps[2],taps[6],taps[10])*(data.intensity??1)
  }
  if(!track.active)return
  if(data.reveal)reveal()
  if(data.gesture)track.perform?.(data.gesture)
  if(data.contact){
    canvas.width=data.width
    canvas.height=data.height
    canvas.soundContact(data.contact)
  }
})
document.addEventListener('visibilitychange',()=>{if(tracks.length)playback()})
document.addEventListener('pointermove',()=>{if(tracks.length)reveal()})
document.addEventListener('click',e=>{
  if(e.detail&&e.target.closest('nav button'))e.target.closest('button').blur()
  if(tracks.length)reveal()
})
