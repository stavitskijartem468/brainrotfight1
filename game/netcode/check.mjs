import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {Rollback} from './rollback.mjs'
import {CommandChannel,pack} from './channel.mjs'
const read = path => readFileSync(new URL(path,import.meta.url),'utf8')
const Clock=vm.runInNewContext(read('./clock.js')+'\nPlaybackClock')
const clock=new Clock()
clock.receive(0)
assert.equal(clock.due(0,1),0)
assert.equal(clock.due(34,1),1)
clock.deadline+=1000/30
clock.receive(55)
assert.equal(clock.due(67,1),1)
assert.equal(clock.due(500,20),6)
clock.due(501,0)
clock.due(502,0)
assert.equal(clock.starved,1)
const codec=new CommandChannel(42)
const input=[-1,0,1,7]
codec.enqueue(input)
let bytes
const sink={readyState:1,bufferedAmount:0,send:b=>bytes=b}
codec.flush(sink,0)
assert.deepEqual(codec.accept(bytes),[[0,pack(input)]])
codec.flush(sink,34)
assert.deepEqual(codec.accept(bytes),[])
assert.equal(codec.out.length,0)
assert.throws(()=>new CommandChannel(43).accept(bytes))
assert.throws(()=>codec.accept(bytes.slice(0,12)))

// Offline reference adapter. Reconstruct the closure from a short input prefix.
// Linear restore cost excludes this strategy from production.
const source=read('../assets/controllers.js').split('function createVerticalMovement()')[1].split('\n}')[0]
const create=vm.runInNewContext('(function()'+source+'\n})')
function test(delayed) {
  let update=create(), history=[]
  const events=[]
  function apply(bits){
    history.push(bits)
    return update(1/30,{up:!!(bits&8),down:!!(bits&4)})
  }
  const rb=new Rollback({
    save:()=>Uint8Array.from(history),
    restore(bytes){update=create();history=[];bytes.forEach(apply)},
    step:(_,bits)=>[JSON.stringify(apply(bits))],
    emit:(id,i,value)=>events.push([id,i,value])
  })
  const values=[8,0,0,0,0,0]
  values.forEach(v=>assert(rb.advance(0,delayed?undefined:v)))
  if(delayed){
    assert.equal(events.length,0)
    assert(!rb.advance(0))
    for(let i=5;i>=0;i--)assert(rb.receive(i,values[i]))
    while(!rb.repair(0))assert(rb.replayed<6)
    assert.equal(rb.replayed,6)
  }
  assert.equal(events.length,6)
  assert(JSON.parse(events[5][2]).airborne)
  rb.compare(5,rb.hashes.get(5)^1)
  assert.equal(rb.desync,5)
  assert(!rb.advance(0))
  return [events,rb.hashes]
}
assert.deepEqual(test(true),test(false))
console.log('clock, codec, vertical movement replay OK')
