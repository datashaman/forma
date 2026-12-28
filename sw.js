// Change the cache version when publishing updated scenes or assets.
const prefix='forma:'+self.registration.scope+':'
const version=prefix+'10'
const files=[
  'index.html','session.html','library.js','moods.js','custom.js?v=3','session.js?v=7','offline.js','manifest.webmanifest',
  'forma-180.png','forma-192.png','forma-512.png','audio.js?v=10','mosh.js?v=2','settings.js','touch.js?v=9',
  'journey.js?v=4','branches.js','landscape.js'
]
const scenes=`abyss afterglow aperture archipelago aurora bismuth bloom cathedral caustics chladni chromatophore chrysalis colony continuum cortex crinoid cytoplasm dunes eclipse ember escher ferro film garden geode glacier gorgonia harmonograph hive horizon incense infinity inversion iris lace lenticular loom magma medusa mercury mimic mobius moire monolith murmuration mycelium nautilus nebula opal oracle orrery pelagos pendulum phyllotaxis plasma plume prism reef shroud silk suture synapse tidal vault velvet volvox vortex slipstream lacuna palimpsest ghostsignal entropy timefall parasite feedback amnesia`.split(' ')
for(const name of scenes)files.push(name+'.html','previews/'+name+'.webp')
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(
    files.map(file=>new Request(file,{cache:'reload'}))
  )))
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
  if(url.pathname===new URL(self.registration.scope).pathname)url.pathname+='index.html'
  if(url.pathname.endsWith('.html'))url.search=''
  event.respondWith(caches.match(url.href,{cacheName:version}).then(hit=>hit||fetch(request)))
})
