// Change the cache version when publishing updated scenes or assets.
const prefix='forma:'+self.registration.scope+':'
const version=prefix+'30'
const files=[
  'index.html','journeys.html','session.html','ghostsignal.html','routes.js','library.js','moods.js','custom.js?v=4','session.js?v=13','offline.js','manifest.webmanifest',
  'effects/lids.mp3','effects/surf.mp3','effects/flight.mp3','forma-180.png','forma-192.png','forma-512.png','audio.js?v=29','mosh.js?v=2','settings.js?v=8','touch.js?v=12',
  'living.js','living-strike.js','living-shape.js','living-recall.js',
  'effects/mallet.wav','effects/pearl.wav','effects/bubble.wav',
  'journey.js?v=5','branches.js','landscape.js','instruments.js?v=2'
]
const scenes=`abyss afterglow aperture archipelago aurora bismuth bloom cathedral caustics chladni chromatophore chrysalis colony continuum cortex crinoid cytoplasm dunes eclipse ember escher ferro film garden geode glacier gorgonia harmonograph hive horizon incense infinity inversion iris lace lenticular loom magma medusa mercury mimic mobius moire monolith murmuration mycelium nautilus nebula opal oracle orrery pelagos pendulum phyllotaxis plasma plume prism reef shroud silk suture synapse tidal vault velvet volvox vortex slipstream lacuna palimpsest ghostsignal entropy timefall parasite feedback amnesia`.split(' ')
for(const name of scenes)files.push((name==='ghostsignal'?'ghost-signal':name)+'.html','previews/'+name+'.webp')
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(
    files.map(file=>new Request(file,{cache:'reload'}))
  )).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
    }
    await clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return
  const url=new URL(request.url)
  const path=url.pathname.slice(new URL(self.registration.scope).pathname.length)
  if(!path)url.pathname+='index.html'
  else if(files.includes(path+'.html'))url.pathname+='.html'
  if(url.pathname.endsWith('.html'))url.search=''
  event.respondWith(caches.match(url.href,{cacheName:version}).then(hit=>hit||fetch(request)))
})
