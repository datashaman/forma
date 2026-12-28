// Run from the repository root with node tests/offline.mjs.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const read=file=>readFileSync(file,'utf8')
const self={registration:{scope:'https://example.org/forma/'},addEventListener(){}}
const files=new Set(runInNewContext(read('sw.js')+'\nfiles',{self}))
for(const url of files)assert(existsSync(url.split('?')[0]),'Missing file '+url)
for(const page of readdirSync('.').filter(file=>file.endsWith('.html'))){
  assert(files.has(page),'Uncached page '+page)
  const slug=({index:'',session:'journeys',ghostsignal:'ghost-signal'})[page.slice(0,-5)]??page.slice(0,-5)
  assert(read(page).includes('rel="canonical" href="https://datashaman.github.io/forma/'+slug+'"'),page)
  assert(files.has((slug||'index')+'.html'),slug)
  for(const [,url] of read(page).matchAll(/<(?:script|link(?! rel="canonical")) [^>]*?(?:src|href)="([^"]+)"/g)){
    assert(files.has(url),'Uncached '+url+' in '+page)
  }
}
for(const image of readdirSync('previews'))assert(files.has('previews/'+image),image)
for(const icon of JSON.parse(read('manifest.webmanifest')).icons)assert(files.has(icon.src),icon.src)

const {catalogue}=runInNewContext(read('library.js')+'\n;({catalogue})')
assert.deepEqual(readdirSync('scores').filter(f=>f.endsWith('.mp3')).sort(),
  Array.from(catalogue,({name})=>name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll(' ','-')+'.mp3').sort())
const stems=readdirSync('scores').flatMap(file=>[0,1,2,3].map(i=>file.replace('.mp3','-'+i+'.mp3')))
for(const folder of ['stems','spatial'])assert.deepEqual(readdirSync(folder).filter(f=>f.endsWith('.mp3')).sort(),stems.sort())
for(const file of files)assert(!/^(scores|stems|spatial)\//.test(file),'Music should load on demand')

for(const effect of readdirSync('effects'))assert(files.has('effects/'+effect),effect)
