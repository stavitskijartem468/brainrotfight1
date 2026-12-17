// 0 neutral, 1 left, 2 right, bit 2 crouch, bit 3 jump, upper nibble attack+1.
export function pack([axis,down,jump,attack]) {
  if (![-1,0,1].includes(axis) || ![0,1].includes(down) || ![0,1].includes(jump)
      || !Number.isInteger(attack) || attack < -1 || attack > 7) throw RangeError('input')
  return (axis===-1?1:axis*2) | down<<2 | jump<<3 | (attack+1)<<4
}
export class CommandChannel {
  constructor(session, hz=30) {
    if (!Number.isInteger(session)||session<=0||session>0xffffffff||![15,20,30,60].includes(hz)) throw RangeError()
    this.session=session
    this.interval=1000/hz
    this.nextSend=0
    this.out=[]
    this.pending=new Map()
    this.sent=this.ack=this.received=0
  }
  enqueue(input) {
    if (this.out.length>=64) throw Error('resync required')
    this.out.push(pack(input))
    this.sent++
  }
  flush(channel, now) {
    if (now<this.nextSend || channel.readyState!==1 && channel.readyState!=='open' || channel.bufferedAmount>4096) return
    const bytes=new Uint8Array(13+this.out.length)
    const view=new DataView(bytes.buffer)
    bytes[0]=2
    view.setUint32(1,this.session)
    view.setUint32(5,this.ack)
    view.setUint32(9,this.received)
    bytes.set(this.out,13)
    channel.send(bytes.buffer)
    this.nextSend=now+this.interval
  }
  accept(buffer) {
    if (!(buffer instanceof ArrayBuffer)||buffer.byteLength<13||buffer.byteLength>77) throw Error('length')
    const view=new DataView(buffer)
    const first=view.getUint32(5), ack=view.getUint32(9)
    if(view.getUint8(0)!==2||view.getUint32(1)!==this.session||ack>this.sent||
       first+buffer.byteLength-13>this.received+64) throw Error('header')
    const data=new Uint8Array(buffer,13)
    for (const [i,value] of data.entries()) {
      const old=this.pending.get(first+i)
      if ((value&3)===3||value>=144||old!==undefined&&old!==value) throw Error('command')
    }
    if(ack>this.ack){
      this.out.splice(0,ack-this.ack)
      this.ack=ack
    }
    for(const [i,value] of data.entries())if(first+i>=this.received)this.pending.set(first+i,value)
    const ordered=[]
    while(this.pending.has(this.received)){
      ordered.push([this.received,this.pending.get(this.received)])
      this.pending.delete(this.received++)
    }
    return ordered
  }
}
export function openDataChannel(peer) {
  const channel=peer.createDataChannel('arena-v2',{ordered:false,maxRetransmits:0})
  channel.binaryType='arraybuffer'
  return channel
}
