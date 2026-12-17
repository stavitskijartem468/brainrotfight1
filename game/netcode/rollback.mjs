// Experimental adapter contract: save() returns owned deterministic bytes;
// step(local, remote, 1/30) mutates simulation only and returns deferred events.
export function hash(bytes) {
  let h = 2166136261
  for (const b of bytes) h = Math.imul(h ^ b, 16777619)
  return h >>> 0
}
export class Rollback {
  constructor(engine, depth = 6) {
    if (![2,4,6,8,12].includes(depth)) throw RangeError('depth')
    this.engine = engine
    this.depth = depth
    this.frames = new Map()
    this.confirmed = 0
    this.next = 0
    this.held = 0
    this.dirty = Infinity
    this.replayed = 0
    this.hashes = new Map()
  }
  advance(local, remote) {
    if (this.desync != null || this.dirty !== Infinity || this.frames.size >= this.depth) return false
    const frame = {local, remote}
    this.frames.set(this.next, frame)
    this.run(frame, this.next++)
    this.commit()
    return true
  }
  run(frame, id) {
    const previous = this.frames.get(id-1)
    frame.used = frame.remote ?? ((previous?.used ?? this.held) & 7)
    frame.before = this.engine.save().slice()
    frame.events = this.engine.step(frame.local, frame.used, 1/30)
    frame.hash = hash(this.engine.save())
  }
  receive(id, command) {
    const frame = this.frames.get(id)
    if (!frame || frame.remote !== undefined) return false
    frame.remote = command
    if (frame.used !== command) this.dirty = Math.min(id, this.dirty)
    this.commit()
    return true
  }
  repair(budgetMs = 8) {
    if (this.dirty === Infinity) return true
    const until = performance.now() + budgetMs
    this.engine.restore(this.frames.get(this.dirty).before.slice())
    do {
      const id = this.dirty++
      this.run(this.frames.get(id), id)
      this.replayed++
      if (this.dirty === this.next) {
        this.dirty = Infinity
        this.commit()
        return true
      }
      this.frames.get(this.dirty).before = this.engine.save().slice()
    } while (performance.now() < until)
    return false
  }
  commit() {
    while (this.confirmed < this.dirty && this.desync == null) {
      const id = this.confirmed, frame = this.frames.get(id)
      if (!frame || frame.remote === undefined) break
      this.held = frame.used & 7
      this.hashes.set(id, frame.hash)
      this.hashes.delete(id-120)
      this.frames.delete(id)
      this.confirmed++
      frame.events.forEach((event,i)=>this.engine.emit(id,i,event))
    }
  }
  compare(id, peerHash) {
    if (!this.hashes.has(id)) return
    if (this.hashes.get(id) !== peerHash) this.desync ??= id
  }
}
