;(()=>{
  const presets={
    Still:[5,25,20,80,35],
    Dream:[50,60,55,65,65],
    Natural:[100,100,100,50,100],
    Vivid:[150,150,155,35,120]
  }
  const fields=[
    ['Speed',5,200],['Touch intensity',5,150],['Musical density',0,200],
    ['Atmosphere',0,100],['Interaction volume',0,150]
  ]
  const key='forma.settings'
  function valid(values){
    return Array.isArray(values)&&values.length===fields.length&&fields.every(([,min,max],i)=>
      Number.isFinite(values[i])&&values[i]>=min&&values[i]<=max)
  }
  function read(){
    try{
      const values=JSON.parse(localStorage.getItem(key))
      if(valid(values))return values
    }catch{}
    return presets.Natural
  }
  let values=read(),pace=1,density=1
  function apply(next){
    values=next
    canvas.mix={density:density*next[2]/100,atmosphere:next[3]/100,touch:next[4]/100}
    for(const track of canvas.tracks??[])track.frame.contentWindow.postMessage({settings:next,pace},'*')
  }
  apply(values)
  if(canvas.tracks){
    // Journey changes are temporary multipliers on the user's saved controls.
    canvas.setPace=(motion,notes)=>{
      pace=motion
      density=notes
      apply(values)
    }
  }else{
    let last=time,speed=values[0]/100
    canvas.motionTime=time
    canvas.intensity=values[1]/100
    canvas.tune=()=>{
      const dt=time-last
      last=time
      const ease=1-Math.exp(-Math.max(0,dt)*3)
      speed+=(pace*values[0]/100-speed)*ease
      canvas.intensity+=(values[1]/100-canvas.intensity)*ease
      canvas.motionTime+=dt*speed
      canvas.motionRate=speed
    }
  }
  if(parent!==window&&location.search==='?session'){
    addEventListener('message',e=>{
      if(e.source!==parent||!valid(e.data?.settings))return
      if(Number.isFinite(e.data.pace)&&e.data.pace>0&&e.data.pace<=1)pace=e.data.pace
      apply(e.data.settings)
    })
    parent.postMessage({settingsReady:true},'*')
  }else{
    const open=document.createElement('button')
    open.id='adjust'
    open.title='Motion and sound'
    open.setAttribute('aria-label',open.title)
    open.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/></svg>'
    canvas.adjust=open
    const dialog=document.createElement('dialog')
    dialog.id='adjustments'
    dialog.setAttribute('aria-labelledby','adjustTitle')
    dialog.innerHTML=`<style>
      #adjustments{box-sizing:border-box;position:fixed;margin:auto 12px 12px auto;inset:0;width:min(370px,100vw - 24px);max-width:none;max-height:calc(100dvh - 24px);padding:16px 20px 12px;border:1px solid #ffffff30;border-radius:22px;background:#101018ee;backdrop-filter:blur(18px);color:#f7f5f1;font:15px/1.35 system-ui;color-scheme:dark}
      #adjustments [hidden]{display:none!important}
      #adjustments #ears,#adjustments #soloLiving{width:22px;height:22px;margin:11px 5px}
      #adjustments select{font:inherit;background:#282431;color:inherit;border:1px solid #ffffff32;border-radius:10px;padding:9px}
      #soundStatus{font-size:13px;color:#cec1eb}
      #adjustments::backdrop{background:transparent}
      #adjustments header,#adjustments section,#adjustments label{display:flex;align-items:center;justify-content:space-between}
      #adjustTitle{font:26px Georgia,serif;letter-spacing:-.6px}
      #adjustments button{border:none;color:inherit;background:none;cursor:pointer;min-height:42px;font:inherit}
      #adjustments header button{font-size:23px;width:42px}
      #adjustments section{margin:12px 0 18px;gap:2px;border-radius:24px;background:#ffffff0c}
      #adjustments section button{flex:1;padding:0 3px;border-radius:24px;font-size:14px}
      #adjustments button[aria-pressed=true]{background:#ded1ff;color:#161322}
      #adjustments input{width:100%;height:36px;margin:0 0 5px;accent-color:#d5c4ff;cursor:pointer}
      #adjustments output,#adjustments small{font-size:13px;color:#cec1eb;font-variant-numeric:tabular-nums}
      #adjustments small{display:flex;justify-content:space-between;margin:-9px 0 13px}
      @media(max-width:370px){#adjustments{padding:12px}#sound.scene input{width:86px}}
    </style><header><span id="adjustTitle">Motion and sound</span><button aria-label="Close settings">×</button></header><section></section>`
    document.body.append(dialog)
    const buttons=Object.entries(presets).map(([name,preset])=>{
      const button=document.createElement('button')
      button.textContent=name
      button.onclick=()=>save(preset)
      dialog.querySelector('section').append(button)
      return [button,preset]
    })
    const sliders=fields.map(([label,min,max],i)=>{
      dialog.insertAdjacentHTML('beforeend','<label for="setting'+i+'">'+label+'<output></output></label><input type="range" id="setting'+i+'" min="'+min+'" max="'+max+'" step="5">')
      const input=dialog.lastChild
      input.oninput=()=>save(sliders.map(s=>s.valueAsNumber))
      if(i===3)dialog.insertAdjacentHTML('beforeend','<small><span>Notes</span><span>Sustained tones</span></small>')
      return input
    })
    dialog.insertAdjacentHTML('beforeend',`
      <label>Soundtrack <select id="soundtrack"><option value="music">Original</option><option value="living">Living score</option><option value="evolving">Evolving</option><option value="synth">Generative</option></select></label>
      <label hidden>Live instruments only <input type="checkbox" id="soloLiving"></label>
      <div id="soundStatus" role="status"></div>
      <label>Spatial audio <select id="spatial"><option value="off">Off</option><option value="subtle">Subtle</option><option value="immersive">Immersive</option></select></label>
      <label>Binaural tones · headphones <input type="checkbox" id="ears"></label>
      <div id="earControls" hidden>
        <label for="difference">Difference <output></output></label>
        <input type="range" id="difference" min=".5" max="12" step=".5">
        <label for="toneLevel">Tone level <output></output></label>
        <input type="range" id="toneLevel" min="-54" max="-30">
      </div>`)
    const [mode,ears,difference,level]=dialog.querySelectorAll('#soundtrack,#ears,#difference,#toneLevel')
    const spatial=dialog.querySelector('#spatial'),solo=dialog.querySelector('#soloLiving')
    spatial.disabled=!window.PannerNode||!('positionX' in PannerNode.prototype)||!window.IIRFilterNode
    if(spatial.disabled)spatial.options[0].text='Unavailable'
    const instruments=location.protocol!=='file:'&&!spatial.disabled&&typeof instrumentSpace==='function'
    if(instruments)spatial.add(new Option('Instruments','instruments'))
    let preferred='off'
    function soundtrack(){
      const living=mode.value==='living',recorded=!living&&mode.value!=='synth'
      solo.parentNode.hidden=!living
      if(instruments)spatial.lastElementChild.disabled=!recorded
      spatial.value=!recorded&&preferred==='instruments'?'immersive':preferred
      canvas.soundtrack={spatial:spatial.value,living,solo:solo.checked,music:recorded,evolving:mode.value==='evolving',ears:ears.checked,difference:difference.valueAsNumber,level:level.valueAsNumber}
      for(const input of sliders.slice(2,4)){
        input.hidden=input.previousElementSibling.hidden=recorded||living
      }
      sliders[3].nextElementSibling.hidden=recorded||living
      dialog.querySelector('#earControls').hidden=!ears.checked
      difference.previousElementSibling.lastChild.textContent=difference.value+' Hz'
      level.previousElementSibling.lastChild.textContent=level.value+' dB'
    }
    function restoreSoundtrack(){
      let saved
      try{saved=JSON.parse(localStorage.getItem('forma.soundtrack'))}catch{}
      solo.checked=saved?.solo===true
      mode.value=saved?.living?'living':saved?.music===false?'synth':saved?.evolving?'evolving':'music'
      preferred=!spatial.disabled&&['subtle','immersive'].includes(saved?.spatial)?saved.spatial:'off'
      if(instruments&&(saved?.spatial==='instruments'||saved?.nautilus===true))preferred='instruments'
      ears.checked=saved?.ears===true
      difference.value=saved?.difference??3
      level.value=saved?.level??-42
      soundtrack()
    }
    restoreSoundtrack()
    for(const control of [mode,solo,spatial,ears,difference,level])control.oninput=()=>{
      if(control===spatial)preferred=spatial.value
      soundtrack()
      dialog.querySelector('#soundStatus').textContent=''
      try{
        const saved={...canvas.soundtrack,spatial:preferred}
        localStorage.setItem('forma.soundtrack',JSON.stringify(saved))
      }catch{}
    }
    addEventListener('storage',e=>{if(e.key==='forma.soundtrack')restoreSoundtrack()})
    function renderSettings(){
      for(const [button,preset] of buttons)button.setAttribute('aria-pressed',String(values.every((v,i)=>v===preset[i])))
      sliders.forEach((input,i)=>{
        input.value=values[i]
        input.previousElementSibling.lastChild.textContent=i===0?values[i]/100+'×':values[i]+'%'
      })
    }
    function save(next){
      apply(next)
      renderSettings()
      try{localStorage.setItem(key,JSON.stringify(next))}catch{}
    }
    renderSettings()
    open.onclick=()=>{renderSettings();dialog.showModal()}
    dialog.querySelector('header button').onclick=()=>dialog.close()
    dialog.onkeydown=e=>e.stopPropagation()
    dialog.onpointerdown=e=>{
      const box=dialog.getBoundingClientRect()
      if(e.target===dialog&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)){
        e.preventDefault()
        dialog.close()
      }
    }
    addEventListener('storage',e=>{if(e.key===key){apply(read());renderSettings()}})
    addEventListener('pageshow',()=>apply(read()))
    if(canvas.tracks)addEventListener('message',e=>{
      if(e.data?.settingsReady&&canvas.tracks.some(t=>t.frame.contentWindow===e.source))
        e.source.postMessage({settings:values,pace},'*')
    })
  }
})()
