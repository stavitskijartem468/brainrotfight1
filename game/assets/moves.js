const radians=Math.PI/180;
let missiles=[],bursts=[];
const targetBox=()=>({x:enemy,halfWidth:.48,bottom:0,top:1});
function damage(n,strength){beginReaction(1-id,strength??(n>=22?"strong":n>=20?"medium":"weak"));hp=Math.max(0,hp-n);impact=.22;freeze=.035;bars();if(!hp)end(true);}
function initializeMove(a){
 const k=a.k,dir=a.dir,start=a.origin;
 a.pose={};a.damage=()=>{if(!a.hit){a.hit=true;damage(a.skill?20+k:5+k);}};
 if(!a.skill && k===2 && start!==enemy && closeGap()<=.14*fighterHeight[id]){
  a.trip=startSideThrow(start,enemy,fighterHeight[id],fighterHeight[1-id],id===0);
  return;
 }
 if(!a.skill){a.basic=basic_attack.startBasic(basics[id],k);return;}
 if(!id){
  if(k===1)prepareRoll(a);
  if(k===2)a.comet=comet.startComet(start,enemy,.48);
  return;
 }
 if(k<2)return;
 const adapter={
  isInFront:()=>true,setLift:h=>a.pose.height=h,setPitch:d=>a.pose.pitch=-d*radians,
  setCameraYaw:d=>a.pose.yaw=-d*radians*dir,
  muzzlePosition:j=>({x:start+dir*(j%2?.40:.21),y:k===2?1.3:.55+(a.pose.height||0),z:j%2?.16:-.16}),
  impactPosition:(target,side)=>({x:enemy+side*.22,y:.12,z:side*.16}),
  launch:(position,j,size)=>{const shot={...position,dir,length:k===2?size:.27,powered:k===3};missiles.push(shot);return shot;},
  setTurbine:(shot,v)=>shot.powered=v,
  moveProjectile:(shot,p,ahead,pitch)=>{Object.assign(shot,p);shot.angle=pitch!=null?-pitch*radians*dir:Math.atan2(-(ahead.y-p.y),(ahead.x-p.x)*dir||.00001)*dir;},
  explode:(shot,p)=>{missiles=missiles.filter(m=>m!==shot);bursts.push({...p,age:0});damage(k===2?22:6);}
 };
 a.controller=k===2?heavy_rocket.createHeavyRocketAbility(spec_heavy_rocket,{height:.46,length:2.3},adapter):rocket_ability.createRocketAbility(spec_rocket_ability,.48,adapter);
 a.controller.activate(enemy);
}
const capyLength=1.10*1.26;
const crocodileLength=1.184*1.95;
function prepareRoll(a){
 const capyHalf=capyLength/2, opponentHalf=crocodileLength/2;
 const touchDistance=capyHalf+opponentHalf;
 const travel=Math.min(3*capyLength,8-a.dir*a.origin);
 const target=(enemy-a.origin)*a.dir;
 const contact=target-touchDistance;
 const crossed=target>=0 && travel>=target+touchDistance;
 const blocked=target>=0 && !crossed && travel>=contact;
 a.roll={
  travel, contact, crossed, blocked, target,
  finish:crossed?enemy+a.dir*touchDistance:blocked?enemy-a.dir*touchDistance:a.origin+a.dir*travel,
  flashX:enemy-a.dir*opponentHalf
 };
}
function tickRoll(a){
 const windup=.22, duration=.24, hold=.10;
 const r=a.roll, pose=a.pose;
 if(a.t<windup){Object.assign(pose,{clip:'RollHop',time:a.t});return false;}
 const elapsed=a.t-windup;
 const distance=r.travel*Math.min(1,elapsed/duration);
 const endpoint=r.blocked?limitGround(a.origin+a.dir*r.travel,a.dir):a.origin+a.dir*r.travel;
 const movingX=r.blocked?limitGround(a.origin+a.dir*distance,a.dir):a.origin+a.dir*distance;
 if((r.crossed&&distance>=r.contact || r.blocked&&elapsed>=duration) && !a.hit){
  const flashX=r.blocked?Math.max(enemy-crocodileLength/2,Math.min(enemy+crocodileLength/2,movingX)):r.flashX;
  bursts.push({x:flashX,y:.28,z:0,age:0});
  if(r.crossed){
   r.throwTime=a.t;
   r.throwPose=startSideThrow(a.origin,enemy,fighterHeight[0],fighterHeight[1],true);
  }
  a.damage();
 }
 if(r.throwPose){
  const pair=r.throwPose(a.t-r.throwTime);
  r.throwTime=a.t;
  victimPose=pair.done?{}:{clip:pair.clip,time:pair.time,height:pair.lift,facing:-a.dir};
  r.throwDone=pair.done;
 }
 if(elapsed<duration || r.blocked&&elapsed<duration+hold){
  x=movingX;
  Object.assign(pose,{clip:'RollCycle',time:(distance/1.76%1)*.31, facing:a.dir});
  return false;
 }
 const recovery=elapsed-duration-(r.blocked?hold:0);
 const hit=r.crossed||r.blocked;
 const u=Math.min(1,recovery/.18);

 x=Math.max(-8,Math.min(8,endpoint+(r.finish-endpoint)*u*u*(3-2*u)));
 Object.assign(pose,{clip:hit?'LowTripStrike':'RollStand',time:hit?recovery:recovery*2/3,facing:r.crossed?-a.dir:a.dir});
 return u>=1 && (!r.throwPose || r.throwDone);
}
function tickMove(a,dt){
 const k=a.k,t=a.t+=dt,d=a.dir,p=a.pose;
 if(a.trip){
  const pair=a.trip(dt);
  x=pair.attackerX;enemy=pair.victimX;
  Object.assign(p,{clip:pair.attackerClip,time:pair.time,height:pair.attackerDip,yaw:pair.attackerYaw});
  victimPose=pair.done?{}:{clip:pair.clip,time:pair.time,height:pair.lift,facing:-d};
  if(pair.time>=.14)a.damage();
  return pair.done;
 }
 if(!a.skill){
  const gap=Math.max(0,Math.abs(enemy-x)-contactSpacing);
  Object.assign(p,a.basic(dt,gap,0,1,a.damage));return p.done;
 }
 if(id){
  if(k>=2){a.controller.update(dt);return t>=.61;}
  const gap=Math.min(.65,Math.max(0,Math.abs(enemy-a.origin)-1));
  if(!k){
   const b=bite.bitePose(t,.48,{x:gap*d,y:-.18,z:0},spec_bite);
   p.height=b.offset.y;p.weights=b.weights;x=a.origin+b.offset.x;
  }else{
   const b=tail_strike.tailStrikePose(t,.48,gap,spec_tail_strike);
   p.height=b.heightOffset;p.bend=b.bendDegrees*radians;p.bank=b.bankDegrees*radians;
   p.yaw=b.yawDegrees*radians;x=a.origin+d*b.forwardOffset;
  }
  const spec=k?spec_tail_strike:spec_bite;
  if(t>=spec.hit&&Math.abs(enemy-x)<contactSpacing+.3)a.damage();return t>=spec.recoverEnd;
 }
 if(k===1)return tickRoll(a);
 if(k===2){
  const state=a.comet(dt,targetBox(),a.damage);
  x=Math.max(-8,Math.min(8,state.x));Object.assign(p,state);return state.done;
 }
 if(k===0){p.clip='JumpBite';p.time=t;if(t>=.36&&Math.abs(enemy-a.origin)<2.05)a.damage();if(t>=.60)x=Math.max(-8,Math.min(8,a.origin+d*.36*1.26));return t>=.60;}
 const s=coconutThrow.throwPose(t,a.origin,d);p.clip='CoconutThrow';p.time=t;p.swirl=s.swirl;
 if(s.visible&&!a.released && !s.released)p.coconut={x:a.origin+(s.x-a.origin)*1.26,y:s.height*1.26,z:-d*s.depth*1.26,spin:s.spin};
 if(s.released&&!a.released){
  a.released=true;p.coconut=null;const release=coconutThrow.throwPose(.44,a.origin,d);
  missiles.push({coconut:true,x:a.origin+(release.x-a.origin)*1.26,y:release.height*1.26,dir:d,life:1.5,spin:s.spin});
 }
 return s.done;
}
const coconutImage=new Image();coconutImage.src='models/coconut.png';
function effects(g,screen,floor,dt){
 function project(y,z=0){return floor-scale*(y-z*.115);}
 function nut(s){g.save();g.translate(screen(s.x),project(s.y,s.z));g.rotate(s.spin||0);if(coconutImage.naturalWidth)g.drawImage(coconutImage,-scale*.14,-scale*.14,scale*.28,scale*.28);g.restore();}
 const pose=action?.pose;
 if(pose?.glow){const ax=screen(x),ay=project((pose.height||0)+.46);g.save();g.translate(ax,ay);g.scale(action.dir,1);const glow=g.createRadialGradient(0,0,0,0,0,scale*.85);glow.addColorStop(0,'#ffec93');glow.addColorStop(.4,'#ff802bd0');glow.addColorStop(1,'#ff481000');g.fillStyle=glow;g.globalAlpha=pose.glow;g.beginPath();g.ellipse(-scale*.25,0,scale*.84,scale*.36,0,0,7);g.fill();g.restore();}
 if(pose?.swirl){
   g.save();g.translate(screen(x),floor-scale*.14);g.strokeStyle='rgba(233,219,168,'+.65*pose.swirl+')';
   for(let j=0;j<3;j++){g.beginPath();const phase=action.t*28+j*2;g.ellipse(0,-j*scale*.075,scale*(.64-j*.07),scale*.11,0,phase,phase+2.6);g.stroke();}g.restore();
 }
 if(pose?.coconut)nut(pose.coconut);
 for(const m of missiles.slice()){
  if(m.coconut){const old=m.x;m.x+=m.dir*9*dt;m.spin+=18*dt;m.life-=dt;
   if((enemy-old)*m.dir>=-.5&&(m.x-enemy)*m.dir>=-.5){damage(23);m.life=0;}
   if(m.life<=0)missiles=missiles.filter(v=>v!==m);else nut(m);continue;}
  g.save();g.translate(screen(m.x),project(m.y,m.z));g.rotate(m.angle||0);g.scale(m.dir,1);
  const l=m.length*scale;g.fillStyle='#777b60';g.beginPath();g.moveTo(-l*.5,-l*.09);g.lineTo(l*.28,-l*.09);g.lineTo(l*.54,0);g.lineTo(l*.28,l*.09);g.lineTo(-l*.5,l*.09);g.fill();
  g.fillStyle='#414b43';g.fillRect(-l*.46,-l*.17,l*.14,l*.34);
  if(m.powered){g.fillStyle='#ffae45';g.beginPath();g.moveTo(-l*.5,-l*.07);g.lineTo(-l*.95,0);g.lineTo(-l*.5,l*.07);g.fill();}g.restore();
 }
 for(const b of bursts){b.age+=dt;g.fillStyle='rgba(255,154,66,'+Math.max(0,1-b.age/.2)+')';g.beginPath();g.arc(screen(b.x),project(b.y,b.z),scale*(.10+b.age*1.5),0,7);g.fill();}
 bursts=bursts.filter(b=>b.age<.2);
}
