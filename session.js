let fade,total,nextPace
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
  frame.src=name+'.html?session'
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
  if(mood){
    sequence=generateJourney(mood,minutes===Infinity?10:Math.max(6,Math.ceil(minutes/2)))
    nextPace=0
  }
  interval=minutes===Infinity?120:Math.min(minutes*60/sequence.length,150)
  fade=custom?.fade??10
  total=minutes*60
  if(custom)total=loop?Infinity:journeySeconds()
  if(shuffle){
    total=Infinity
    randomOrder()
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
  if(!track)return
  const data=e.data
  if(data.ready){
    clearTimeout(track.timeout)
    track.ready=true
    if(track===tracks[1])change=Math.max(change,elapsed+fade)
    track.frame.contentWindow.postMessage({play:playing&&!document.hidden},'*')
  }
  if(data.time!=null)track.time=data.time
  if(data.key)key(data.key)
  if(!track.active)return
  if(data.reveal)reveal()
  if(data.contact){
    canvas.width=data.width
    canvas.height=data.height
    canvas.soundContact(data.contact,data.accent)
  }
})
document.addEventListener('visibilitychange',()=>{if(tracks.length)playback()})
document.addEventListener('pointermove',()=>{if(tracks.length)reveal()})
document.addEventListener('click',e=>{
  if(e.detail&&e.target.closest('nav button'))e.target.closest('button').blur()
  if(tracks.length)reveal()
})
