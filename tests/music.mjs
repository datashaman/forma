import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

for(const file of readdirSync('scores')){
  const scene=file.replace(/\.mp3$/,'.html')
  assert.match(readFileSync(scene,'utf8'),/music\.[xyz]\b/,scene)
}

let now=0,bands
const reduced={matches:false}
const canvas={dataset:{},addEventListener(){}}
const gl={getUniformLocation(){},uniform3fv(_,values){bands=Array.from(values)}}
runInNewContext(readFileSync('touch.js','utf8'),{
  canvas,gl,program:{},matchMedia:()=>reduced,performance:{now:()=>now}
})
canvas.hear([1,1,1])
canvas.react()
now=100
canvas.react()
assert(0<bands[0]&&bands[0]<bands[1]&&bands[1]<bands[2]&&bands[2]<1)
for(;now<7000;now+=100)canvas.react()
assert.deepEqual(bands,[0,0,0])
reduced.matches=true
canvas.hear([1,1,1])
canvas.react()
assert.deepEqual(bands,[0,0,0])
