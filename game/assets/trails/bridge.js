const trailHost=(()=>{
 const el=k=>parent.document.getElementById(k);
 const nativeCamera=updateCamera;
 updateCamera=(w,h,dt)=>{
  const floor=nativeCamera(w,h,dt);
  if(!el('fixed')?.checked)return floor;
  cx=0;scale=76;cameraRig.current={yaw:0,foreground:0};return h*.74
 };
 const ready=loaded.then(()=>{
  const fx=createAttackTrails(scene3,renderer3,actors);
  window.fx=fx;
  const gl=renderer3.getContext();
  if(!gl.getContextAttributes().stencil)throw Error('Stencil buffer required');
  return fx
 });
 function place(){
  const gap=el('miss').checked?4.7:.015;
  x=-(contactSpacing+gap)/2;enemy=-x;
  if(el('miss').checked)victimPose={clip:'HalfJump',time:.26,heightFraction:.62,airborne:true};
  if(el('left').checked){x=-x;enemy=-enemy}
 }
 function debug(ctx,w,h){
  const fx=window.fx;if(!fx||!fx.group.visible||fx.options.debug==='off')return;
  const p=new THREE.Vector3();
  function xy(v){p.copy(v).project(camera3);p.x=(1+p.x)*w/2;p.y=(1-p.y)*h/2;return p}
  ctx.save();ctx.strokeStyle='#ffcb70';ctx.fillStyle='#beff82';ctx.lineWidth=1.5;
  for(const l of fx.lanes){
   if(!l.n)continue;
   if(fx.options.debug==='history'){
    ctx.beginPath();let prev;
    for(let i=0;i<l.n;i++){
     const a=l.history[(l.index-i+16)%16];if(last-a.t>fx.options.life)break;
     xy(a.p);if(prev===a.segment)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
     ctx.fillRect(p.x-2,p.y-2,4,4);prev=a.segment
    }
    ctx.stroke()
   }else if(fx.options.debug==='anchors'||fx.options.debug==='solid'){
    const a=l.history[l.index];xy(a.tip);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.fillRect(p.x-3,p.y-3,6,6);
    xy(a.inner);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillRect(p.x-2,p.y-2,4,4)
   }
  }
  ctx.restore()
 }
 return {ready,place,debug}
})();
