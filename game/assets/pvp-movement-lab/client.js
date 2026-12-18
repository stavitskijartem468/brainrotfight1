;(()=>{
 if(location.hostname!=='127.0.0.1'||parent===window)return
 const c=window.labClient,cfg=window.labConfig,local=cfg.mode==='local'
 const scenario=cfg.scenario
 let origin=Infinity,lastTick=0,lastTime=0,next=0,previous=''
 const stamp=(...args)=>c.record(...args)
 window.movementLab={
  settings:{mode:cfg.mode,correction:+cfg.correction,interpolation:+cfg.interpolation,trace:stamp},
  socket(){
   const raw=new WebSocket('ws://127.0.0.1:18713/pvp')
   const delay=direction=>{
    const seed=42+2*c.i+direction
    const calc=parent.link(cfg.profile,+cfg.loss,direction?(+cfg.pause||([18,19].includes(scenario)?170:0)):0,seed)
    const fifo=[]
    function pump(){
     while(fifo.length&&fifo[0].due<=performance.now()){
      const item=fifo.shift()
      if(raw.readyState===1)item.fn()
     }
     if(fifo.length)setTimeout(pump,Math.max(1,fifo[0].due-performance.now()))
    }
    return fn=>{
     const now=performance.now()
     fifo.push({fn,due:calc(now,now-origin)})
     if(fifo.length===1)setTimeout(pump,Math.max(0,fifo[0].due-now))
    }
   }
   const receive=delay(1),send=delay(0)
   const proxy={get readyState(){return raw.readyState},close:()=>raw.close(),send(data){send(()=>raw.send(data))}}
   raw.onopen=()=>proxy.onopen?.()
   raw.onclose=()=>proxy.onclose?.()
   raw.onmessage=e=>receive(()=>proxy.onmessage?.(e))
   return proxy
  }
 }
 const originalFrame=runFrame
 runFrame=function(now){
  if(now<next-1){pendingFrame=null;scheduleFrame();return}
  next=now+1000/Number(cfg.fps)
  const oldPhase=c.phase
  c.phase=loadingSession?.phase||online?.phase||(active?'local':menu.innerText.slice(0,55))
  if(oldPhase!==c.phase)stamp("phase",now,c.phase)
  if(active){
   if(origin===Infinity){origin=lastTime=now;c.seat=online?.seat??0;c.rtt=online?.rtt}
   const t=now-origin
   const cmd=parent.command(scenario,t,c.seat,+cfg.slot)
   if(t>=(scenario===20?300000:10000))cmd.splice(0,4,0,false,false,-1)
   const key=cmd.join()
   if(previous!==key){
    previous=key
    if(local){
     stamp('stick',now,cmd[0])
     steer(cmd[1]?Zone.down:cmd[2]?Zone.up:cmd[0]<0?Zone.left:cmd[0]>0?Zone.right:Zone.neutral,{x:cmd[0],y:cmd[2]?-1:0})
     if(cmd[3]>=0&&!action)launch({k:cmd[3]%4,skill:cmd[3]>=4})
    }else sendControl(...cmd)
   }
   if(online){
    c.queue=online.size
    if(now-lastTime>=1000){c.hz=(online.received-lastTick)*1000/(now-lastTime);lastTick=online.received;lastTime=now}
   }
  }
  originalFrame(now)
  if(local&&active){c.x=x;stamp('render',now,actors[id].root.position.x,enemy,cx)}
 }
 if(local)prepareMatch({pair:cfg.pair,bot:true,warn:30,limit:90})
 else joinOnline(cfg.pair[c.i])
})()
