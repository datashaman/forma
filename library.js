const collections=[
  {label:'Specimens',type:'Specimen',names:['Nautilus','Medusa','Crinoid','Gorgonia','Volvox','Möbius','Mycelium','Chrysalis','Ferro']},
  {label:'Living fields',type:'Living field',names:['Pelagos','Cytoplasm','Cortex','Dunes','Abyss','Loom','Chromatophore']},
  {label:'Atmospheres',type:'Atmosphere',names:['Aurora','Nebula','Caustics','Incense','Eclipse']},
  {label:'Impossible architecture',type:'Architecture',names:['Cathedral','Vault','Escher','Orrery','Infinity']},
  {label:'Mathematical hypnosis',type:'Mathematics',names:['Harmonograph','Moiré','Chladni','Phyllotaxis','Pendulum']},
  {label:'Elemental',type:'Element',names:['Magma','Mercury','Glacier','Ember','Vortex','Plasma']},
  {label:'Worlds within worlds',type:'Journey',names:['Aperture','Reef','Synapse','Geode','Bloom','Continuum']},
  {label:'Alien intelligence',type:'Intelligence',names:['Iris','Murmuration','Colony','Mimic','Oracle','Hive']},
  {label:'Liquid light',type:'Optics',names:['Opal','Prism','Bismuth','Film','Lenticular','Afterglow']},
  {label:'Impossible landscapes',type:'Landscape',names:['Monolith','Archipelago','Tidal','Inversion','Garden','Horizon']},
  {label:'Living textiles',type:'Textile',names:['Silk','Velvet','Lace','Suture','Plume','Shroud']},
  {label:'Datamoshing',type:'Datamosh',names:['Slipstream','Lacuna','Palimpsest']},
  {label:'Memory corruption',type:'Memory',names:['Ghost Signal','Entropy','Timefall','Parasite','Feedback','Amnesia']}
]
const catalogue=collections.flatMap(({type,names})=>names.map((name,i)=>{
  const file=name.toLowerCase().replace('ö','o').replace('é','e').replaceAll(' ','')
  return {name,file,type,number:i+1}
}))
function readList(key){
  try{
    const list=JSON.parse(localStorage.getItem('forma.'+key))
    if(Array.isArray(list))return list
  }catch{}
  return []
}
function storeList(key,list){
  try{
    localStorage.setItem('forma.'+key,JSON.stringify(list))
    return true
  }catch{
    alert('Unable to save on this device. Check browser storage and try again.')
    return false
  }
}
const byFile=new Map(catalogue.map(scene=>[scene.file,scene]))
function hearts(){
  return new Set(readList('favourites').filter(file=>byFile.has(file)))
}
