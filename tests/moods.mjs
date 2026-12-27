import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const code=file=>readFileSync(file,'utf8')
const {catalogue,profiles,moods,generateJourney,moodArc}=runInNewContext(
  code('library.js')+'\n'+code('moods.js')+'\n;({catalogue,profiles,moods,generateJourney,moodArc})')
assert.deepEqual(Object.keys(profiles).sort(),Array.from(catalogue,s=>s.file).sort())
for(const [name,[,,,,names]] of Object.entries(moods)){
  for(const file of names.split(' '))assert(profiles[file],file)
  let previous=[]
  for(const count of [6,8,15,30,10,10]){
    const route=generateJourney(name,count,previous)
    assert.equal(route.length,count)
    if(count<=15)assert.equal(new Set(route).size,count)
    for(const file of route){
      assert(names.split(' ').includes(file))
      assert(!previous.slice(-10).includes(file))
      previous.push(file)
    }
  }
  for(const total of [300,Infinity]){
    let last=[1,1,1]
    for(let seconds=0;seconds<=Math.min(total,3600);seconds+=5){
      const arc=moodArc(name,seconds,total)
      arc.forEach((v,i)=>{
        assert(v>0&&v<=1)
        if(name==='Sleep')assert(v<=last[i])
      })
      last=arc
    }
  }
}
