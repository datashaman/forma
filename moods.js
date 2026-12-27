// Preview hue in degrees, brightness, motion and detail (1–5), score root in Hz and typical note spacing in seconds.
const profiles={
  ghostsignal:[212,3,3,2,65.41,8.4],
  entropy:[1,2,3,2,82.41,5.8],
  timefall:[237,2,3,3,123.47,3.9],
  parasite:[113,3,3,4,73.42,4.6],
  feedback:[289,2,3,2,98,5.2],
  amnesia:[208,2,3,2,87.31,9.6],
  slipstream:[271,2,3,2,73.42,3.8],
  lacuna:[8,3,3,2,65.41,9.7],
  palimpsest:[242,2,3,2,98,5.9],
  abyss:[214,3,1,3,49,12],
  afterglow:[216,2,3,2,130.81,7.5],
  aperture:[7,3,5,3,73.42,5.6],
  archipelago:[80,5,1,3,123.47,8.5],
  aurora:[217,3,1,2,110,9],
  bismuth:[268,5,3,4,82.41,5.8],
  bloom:[359,4,3,4,116.54,5.2],
  cathedral:[72,4,3,3,65.41,8.8],
  caustics:[183,5,5,3,146.83,4.4],
  chladni:[1,1,5,2,110,7.2],
  chromatophore:[350,3,3,5,87.31,4.7],
  chrysalis:[327,2,1,1,73.42,10],
  colony:[209,2,5,3,146.83,3.1],
  continuum:[180,5,5,2,82.41,11.6],
  cortex:[269,3,5,4,98,3.9],
  crinoid:[169,2,3,2,110,4.6],
  cytoplasm:[215,4,3,5,116.54,4.2],
  dunes:[23,2,1,3,73.42,10.5],
  eclipse:[289,2,1,2,55,14],
  ember:[14,2,3,4,82.41,3.7],
  escher:[48,4,3,3,98,4.1],
  ferro:[227,2,3,3,65.41,5.4],
  film:[236,4,3,4,146.83,5],
  garden:[195,3,1,3,98,5.7],
  geode:[218,3,3,2,92.5,7.7],
  glacier:[199,5,1,5,73.42,11],
  gorgonia:[223,1,1,2,87.31,7.8],
  harmonograph:[226,1,5,2,110,6],
  hive:[19,2,3,5,110,3.7],
  horizon:[74,5,1,2,87.31,10.8],
  incense:[254,2,1,2,98,9.4],
  infinity:[295,4,3,5,87.31,7.94],
  inversion:[31,5,3,2,61.74,9.7],
  iris:[176,2,3,2,98,8.6],
  lace:[24,3,3,5,138.59,4.5],
  lenticular:[179,3,3,5,98,6.2],
  loom:[216,2,5,3,123.47,3.5],
  magma:[31,4,3,5,55,6.6],
  medusa:[205,2,3,2,82.41,5.9],
  mercury:[216,4,5,5,98,4.6],
  mimic:[214,1,5,1,110,5.5],
  mobius:[24,1,1,2,98,8.2],
  moire:[221,3,5,5,98,9.6],
  monolith:[31,5,1,3,55,8],
  murmuration:[359,4,5,2,110,6.3],
  mycelium:[224,1,3,2,110,3.3],
  nautilus:[257,2,1,2,98,7],
  nebula:[322,4,1,2,61.74,13],
  opal:[242,5,3,5,123.47,6.9],
  oracle:[202,2,3,2,87.31,7],
  orrery:[232,1,5,2,82.41,6.7],
  pelagos:[189,3,3,4,82.41,8],
  pendulum:[232,1,5,1,130.81,3.8],
  phyllotaxis:[127,2,5,3,130.81,4.8],
  plasma:[288,1,5,3,73.416,1.3],
  plume:[161,3,3,4,110,5.6],
  prism:[204,3,5,2,146.83,5.3],
  reef:[182,2,5,3,130.81,4.9],
  shroud:[235,3,1,2,58.27,11.5],
  silk:[144,4,1,2,146.832,4],
  suture:[188,2,3,3,116.54,4.3],
  synapse:[255,1,5,4,123.47,3.2],
  tidal:[237,5,1,3,65.41,8.7],
  vault:[169,4,3,5,73.42,6.4],
  velvet:[350,4,1,1,73.42,9.3],
  volvox:[220,2,3,2,130.81,3.8],
  vortex:[193,3,5,5,61.74,7.4],
}

// The pool sets the character. Motion, detail and brightness guide the middle of the journey.
const moods={
  Drift:['Weightless currents and slow tides',2,2,3,'caustics medusa reef pelagos nautilus abyss shroud plume silk afterglow aurora tidal archipelago horizon incense glacier dunes gorgonia'],
  Dream:['Luminous forms and shifting colour',3,3,5,'opal aurora bloom nebula film prism plume lenticular geode aperture eclipse garden chrysalis silk afterglow velvet continuum bismuth incense lacuna palimpsest ghostsignal timefall amnesia'],
  Focus:['Repetition, rhythm and symmetry',4,3,3,'harmonograph chladni pendulum phyllotaxis moire mobius orrery loom lace suture vault infinity cathedral escher bismuth hive cortex'],
  Wonder:['Living forms and unexpected encounters',4,4,4,'iris colony volvox crinoid gorgonia garden mycelium chrysalis nautilus medusa ferro mimic hive oracle murmuration cytoplasm chromatophore bloom reef synapse mercury magma plasma vortex ember inversion slipstream palimpsest parasite entropy feedback'],
  Sleep:['Darker, slower and quieter over time',1,2,1,'nebula monolith horizon dunes shroud tidal aurora archipelago garden eclipse incense nautilus gorgonia abyss chrysalis mobius velvet']
}
function generateJourney(mood,count,previous=[]){
  const [,motion,detail,light,names]=moods[mood]
  const pool=names.split(' '),recent=previous.slice(-10),result=[]
  for(let i=0;i<count;i++){
    const progress=i/(count-1)
    const depth=Math.sin(Math.PI*progress)
    const targetLight=mood==='Sleep'?4-3*progress:light-1.5*(1-depth)
    const last=profiles[recent.at(-1)]
    let best,cost=Infinity
    for(const file of pool){
      if(recent.includes(file)||(count<=15&&result.includes(file)))continue
      const [h,b,m,d,root,gap]=profiles[file]
      let score=Math.abs(b-targetLight)+.6*Math.abs(m-(1+(motion-1)*depth))+.45*Math.abs(d-(1+(detail-1)*depth))
      if(mood==='Sleep')score+=.12*Math.abs(gap-(7+5*progress))
      if(last){
        const hue=Math.abs(h-last[0])
        const pitch=Math.abs(12*Math.log2(root/last[4]))%12
        const harmony=Math.min(pitch,Math.abs(pitch-5),Math.abs(pitch-7),12-pitch)
        score+=Math.min(hue,360-hue)/105+.55*Math.abs(b-last[1])+.25*Math.abs(m-last[2])
        score+=.12*Math.abs(gap-last[5])+.32*harmony
      }
      score+=Math.random()*(!last?5:mood==='Wonder'?4:2.6)
      if(score<cost){cost=score;best=file}
    }
    result.push(best)
    recent.push(best)
    if(recent.length>10)recent.shift()
  }
  return result
}
function moodArc(mood,seconds,total){
  const p=total===Infinity?(mood==='Sleep'?Math.min(1,seconds/1800):seconds%1200/1200):Math.min(1,seconds/total)
  const depth=Math.sin(Math.PI*p)
  switch(mood){
    case 'Sleep':return [.68-.57*p,.65-.61*p,1-.86*p]
    case 'Drift':return [.48+.22*depth,.44+.26*depth,1]
    case 'Dream':return [.5+.35*depth,.5+.4*depth,1]
    case 'Focus':return [.75+.2*depth,.65+.2*depth,1]
    case 'Wonder':return [.65+.35*depth,.6+.4*depth,1]
  }
}
