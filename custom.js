const durations=[30,60,90,120,180,300]
const favourites=[...hearts()]
const saved=find('#saved'),editor=find('#editor'),steps=find('#steps')
const savedJourneys=readList('journeys').filter(j=>typeof j?.name==='string'&&
  [3,5,10,20].includes(j.fade)&&Array.isArray(j.items)&&j.items.length&&
  j.items.every(item=>byFile.has(item?.file)&&durations.includes(item.seconds)))
let custom,shuffle=false,loop=false,editing
choices(find('#repeat'),[['Play once',false],['Endless',true]],value=>loop=value)
function selectPreset(){
  mood=null
  custom=null
  shuffle=false
  saved.value=''
  saved.classList.remove('chosen')
  find('#edit').hidden=find('#repeat').hidden=true
  find('#duration').hidden=false
  find('#shuffle').setAttribute('aria-pressed','false')
}
function journeySeconds(){
  return custom.items.reduce((n,item)=>n+item.seconds,0)
}
function personal(index){
  selectPreset()
  shuffle=index===-1
  find('#duration').hidden=true
  if(shuffle){
    sequence=favourites.slice()
    randomOrder()
    previewJourney('Favourites','Endless shuffle · 2 minutes per scene')
    find('#shuffle').setAttribute('aria-pressed','true')
    return
  }
  custom=savedJourneys[index]
  saved.value=index
  saved.classList.add('chosen')
  find('#edit').hidden=find('#repeat').hidden=false
  sequence=custom.items.map(item=>item.file)
  previewJourney(custom.name,sequence.length+' scene'+(sequence.length===1?'':'s')+' · '+custom.fade+' second crossfade')
  find('#repeat').firstChild.click()
  find('#repeat').firstChild.textContent='Play once · '+journeySeconds()/60+' min'
}
function listJourneys(){
  saved.replaceChildren(new Option('My journeys',''))
  saved.firstChild.disabled=true
  savedJourneys.forEach((j,i)=>saved.add(new Option(j.name,i)))
  saved.hidden=!savedJourneys.length
}
listJourneys()
saved.onchange=()=>personal(Number(saved.value))
find('#shuffle').hidden=favourites.length<2
find('#shuffle').onclick=()=>personal(-1)
function showPersonal(){
  if(savedJourneys.length)personal(0)
  else if(favourites.length>=2)personal(-1)
  else{
    selectPreset()
    sequence=[]
    find('#duration').hidden=true
    previewJourney('Your first journey','Choose New journey to arrange scenes, or save two favourites in the library to shuffle them.')
  }
}
const tabs=[...find('#tabs').children]
for(const [i,tab] of tabs.entries()){
  tab.onclick=()=>{
    if(tab.getAttribute('aria-selected')==='true')return
    for(const button of tabs){
      const active=button===tab
      button.setAttribute('aria-selected',active)
      button.tabIndex=active?0:-1
      document.getElementById(button.getAttribute('aria-controls')).hidden=!active
    }
    if(tab.id==='myTab')showPersonal()
    else{
      const panel=document.getElementById(tab.getAttribute('aria-controls'))
      const choice=panel.querySelector('[aria-pressed=true]')||panel.firstChild
      choice.click()
    }
  }
  tab.onkeydown=e=>{
    const next={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key]
    if(next===undefined)return
    e.preventDefault()
    tabs[next].focus()
    tabs[next].click()
  }
}
if(location.search==='?shuffle'&&favourites.length>=2){
  find('#myTab').click()
  if(!shuffle)personal(-1)
}else find('#moodTab').click()

function randomOrder(previous){
  for(let i=sequence.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    const item=sequence[i]
    sequence[i]=sequence[j]
    sequence[j]=item
  }
  if(sequence[0]===previous)sequence.push(sequence.shift())
}
function group(label,files){
  const options=document.createElement('optgroup')
  options.label=label
  for(const file of files)options.append(new Option(byFile.get(file).name,file))
  find('#add').append(options)
}
if(favourites.length)group('Favourites',favourites)
for(const {label,type} of collections)group(label,catalogue.filter(s=>s.type===type).map(s=>s.file))
function addStep({file,seconds=60}){
  if(!byFile.has(file))return
  const row=document.createElement('li'),name=byFile.get(file).name
  row.className='step'
  row.dataset.file=file
  row.innerHTML='<div class="grip" aria-hidden="true">⠿</div><img alt="" src="previews/'+file+'.webp"><span>'+name+'</span><select aria-label="'+name+' duration"></select>'
  const select=row.querySelector('select')
  for(const n of durations)select.add(new Option(n+' s',n))
  select.value=seconds
  function action(text,label,run){
    const button=document.createElement('button')
    button.type='button'
    button.textContent=text
    button.setAttribute('aria-label',label+' '+name)
    button.onclick=()=>{run();button.focus()}
    row.append(button)
  }
  action('↑','Move up',()=>row.previousElementSibling?.before(row))
  action('↓','Move down',()=>row.nextElementSibling?.after(row))
  action('×','Remove',()=>{row.remove();find('#save').disabled=!steps.children.length})
  const grip=row.firstChild
  grip.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    grip.setPointerCapture(e.pointerId)
    row.classList.add('moving')
  }
  grip.onpointermove=e=>{
    if(!grip.hasPointerCapture(e.pointerId))return
    const y=e.clientY,box=editor.getBoundingClientRect()
    if(y<box.top+50)editor.scrollTop-=16
    if(y>box.bottom-50)editor.scrollTop+=16
    // Move siblings so the grabbed handle keeps pointer capture.
    const prev=row.previousElementSibling,next=row.nextElementSibling
    if(prev&&y<prev.getBoundingClientRect().bottom-20)row.after(prev)
    else if(next&&y>next.getBoundingClientRect().top+20)row.before(next)
  }
  grip.onlostpointercapture=()=>row.classList.remove('moving')
  steps.append(row)
  find('#save').disabled=false
}
find('#add').onchange=e=>{
  addStep({file:e.target.value})
  e.target.value=''
  steps.lastChild.scrollIntoView({block:'nearest'})
}
function edit(journey){
  editing=journey
  find('#heading').textContent=journey?'Edit journey':'New journey'
  find('#name').value=journey?.name??''
  find('#fade').value=journey?.fade??10
  find('#delete').hidden=!journey
  steps.replaceChildren()
  find('#save').disabled=true
  journey?.items.forEach(addStep)
  editor.showModal()
}
editor.onkeydown=e=>e.stopPropagation()
find('#new').onclick=()=>edit(null)
find('#edit').onclick=()=>edit(custom)
find('#cancel').onclick=()=>editor.close()
find('#builder').onsubmit=e=>{
  e.preventDefault()
  const items=Array.from(steps.children,row=>({file:row.dataset.file,seconds:Number(row.querySelector('select').value)}))
  const entry={name:find('#name').value.trim(),items,fade:Number(find('#fade').value)}
  const index=editing?savedJourneys.indexOf(editing):savedJourneys.length
  const updated=savedJourneys.slice()
  updated[index]=entry
  if(!storeList('journeys',updated))return
  savedJourneys[index]=entry
  listJourneys()
  personal(index)
  editor.close()
}
find('#delete').onclick=()=>{
  if(!confirm('Delete “'+editing.name+'”?'))return
  const updated=savedJourneys.filter(j=>j!==editing)
  if(!storeList('journeys',updated))return
  savedJourneys.splice(savedJourneys.indexOf(editing),1)
  listJourneys()
  showPersonal()
  editor.close()
}
