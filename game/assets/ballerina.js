// Heights in the first rendered idle pose at unit scale.
const ballerinaScale=1.10*batterScale*1.09431/1.194989;
const ballerinaLength=(.262966+.151507)*ballerinaScale;
const ballerinaBasics = [
  { clip:'PalmTap', duration:.22, hit:.095, reach:.14, level:.72, damage:3 },
  { clip:'PortDeBras', duration:.26, hit:.12, reach:.16, level:.72, damage:3 },
  { clip:'LowBrush', duration:.24, hit:.105, reach:.20, level:.18, damage:3 },
  { clip:'Battement', duration:.25, hit:.115, reach:.29, level:.34, damage:3 }
];
const ballerinaSpecials = [
  { clip:'Pirouette', combo:'□ △ ○', duration:.60, hit:.30, reach:.25, level:.37, damage:8 },
  { clip:'GrandJete', combo:'△ ○ ✕', duration:.60, hit:.30, reach:.56, level:.61, damage:10 },
  { clip:'Fouette', combo:'✕ □ △', duration:.60, hit:.39, reach:.29, level:.34, damage:10 },
  { clip:'Reverence', combo:'○ ✕ □', duration:.60, hit:.33, reach:.25, level:.24, damage:8 }
];

const ballerinaBasicNames=['Удар ладонью','Удар рукой по дуге','Низкая подсечка','Батман'];
basics.push(ballerinaBasics.map((move,i)=>({...move,name:ballerinaBasicNames[i]})));

// Align the animated striking joint with the marked surface of the receiver.
function poseBallerinaContact(a){
 const move=(a.skill?ballerinaSpecials:ballerinaBasics)[a.k];
 const hit=a.skill?[2,9,12,11][a.k]/24:move.hit;
 const target=actors[opponentId()],actor=actors[4],dir=a.dir;
 if(a.inReach===undefined)a.inReach=Math.abs(enemy-a.origin)<=contactSpacing+move.reach+.08;
 if(!a.inReach)return;
 const box=posedBodyBounds(target);
 const fraction=a.skill?[.43,.68,.43,.70][a.k]:move.level;
 const joint=a.skill?['Shin','Pointe','Shin','Cup'][a.k]:['Hand','Hand','Pointe','Pointe'][a.k];
 const points=(joint==='Cup'?['Cup']:['L'+joint,'R'+joint]).map(name=>{
  const bone=actor.root.getObjectByName(name);
  return bone.localToWorld(new THREE.Vector3(0,joint==='Cup'?.12:0,joint==='Cup'?.13:joint==='Pointe'?.04:0));
 });
 const tip=points.reduce((best,p)=>p.x*dir>best.x*dir?p:best);
 const desiredY=box.min.y+fraction*(box.max.y-box.min.y);
 const aim={x:dir>0?box.min.x:box.max.x,y:opponentId()===2?desiredY:THREE.MathUtils.clamp(Math.max(desiredY,tip.y),box.min.y,box.max.y),z:.06};
 const anchor=a.markAnchor??attachSpark(aim);
 if(!anchor)return;
 if(a.t>=hit-1e-6)a.markAnchor=anchor;
 const mark=surfacePoint(target,anchor.mesh,anchor.index);
 const blend=THREE.MathUtils.smoothstep(a.t,0,hit)*(1-THREE.MathUtils.smoothstep(a.t,hit+.035,move.duration));
 const dx=THREE.MathUtils.clamp(mark.x-tip.x,-.75,.75)*blend;
 const dy=THREE.MathUtils.clamp(mark.y-tip.y,-.35,.45)*blend;
 const oldX=actor.root.position.x;
 actor.root.position.x=THREE.MathUtils.clamp(oldX+dx,-8,8);
 actor.root.position.y=Math.max(0,actor.root.position.y+dy);
 const body=posedBodyBounds(actor);
 const gap=Math.max(0,body.min.x-box.max.x,box.min.x-body.max.x);
 const closeToMark=Math.hypot(tip.x+actor.root.position.x-oldX-mark.x,tip.y+actor.root.position.y-mark.y)<.13;
 const reached=opponentId()===2?closeToMark:gap<=move.reach&&body.min.y<=mark.y&&body.max.y>=mark.y;
 if(!a.hit&&a.t>=hit-1e-6&&a.t<=hit+.065&&reached){
  a.mark={x:mark.x,y:mark.y,z:mark.z,anchor};a.damage();
 }
}
