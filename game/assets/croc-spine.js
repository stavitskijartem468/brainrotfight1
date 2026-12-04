// Angles at the ends of the neck and tail, yaw and pitch respectively.
const crocBendProfiles={
  SnoutJab:[.36,-.18,-.43,.22], JawSnap:[.28,.27,-.48,-.20],
  WingCheck:[-.45,.13,.78,-.18], SnoutLift:[.18,.38,-.50,-.32],
  GroundPress:[.23,-.20,-.52,.24], HalfJump:[.36,.30,-.70,-.31],
  JumpOver:[.52,.28,-.94,-.32], LowTripStrike:[.38,-.25,-.68,.22],
  ThrownOver:[-.60,-.32,.98,.34],
  HitWeak:[-.17,.09,.26,-.12], HitMedium:[-.38,.18,.55,-.25], HitStrong:[-.58,.27,.87,-.36]
};
const crocSkillBends=[[.40,-.28,-.67,.28],[-.65,.18,1.30,-.26],[-.28,.34,.65,-.32],[.41,.20,-.64,-.25]];
function updateCrocSpine(v,clip,state,a,reaction,stride,dt){
  v.spineClock+=dt*(stride<0?6:stride>0?8:3);
  const phase=v.spineClock;
  const amplitude=stride<0?.24:stride>0?.30:.13;
  let neck=amplitude*Math.sin(phase), tail=-1.8*amplitude*Math.sin(phase-.9);
  let neckUp=.07*Math.cos(phase), tailUp=-.13*Math.cos(phase-.8);
  const add=(profile,pulse,lag)=>{
    if(!profile)return;
    neck+=profile[0]*pulse;neckUp+=profile[1]*pulse;
    tail+=profile[2]*lag;tailUp+=profile[3]*lag;
  };
  const wave=u=>Math.sin(Math.PI*Math.max(0,Math.min(1,u)));
  if(a?.skill){
    const u=a.t/.60;
    add(crocSkillBends[a.k],wave(u),wave((u-.065)/.935));
    tail+=state.bend||0;
  }else if(crocBendProfiles[clip]){
    const u=v.anim.time/v.anim.getClip().duration;
    const held=clip==='GroundPress';
    add(crocBendProfiles[clip],held?u:wave(u),held?u*u:wave((u-.07)/.93));
  }
  if(reaction){
    const spec=reactions[reaction.clip==='HitWeak'?'weak':reaction.clip==='HitMedium'?'medium':'strong'];
    const t=reaction.time;
    const weight=Math.max(0,Math.min(1,t/spec.impact,(spec.impact+spec.hold+spec.recovery-t)/spec.recovery));
    add(crocBendProfiles[reaction.clip],weight,weight);
  }
  v.spine.value.set(neck,neckUp,tail,tailUp);
}

function installCrocSpine(material,uniform){
  material.onBeforeCompile=shader=>{
    shader.uniforms.spineAngles=uniform;
    // The full engine/wing mount occupies the fixed central span. Bound the
    // curvature before the snout and tail tip so their end sections stay rigid.
    shader.vertexShader=`uniform vec4 spineAngles;
    mat3 spineRotation(vec3 axis,float a){
      float c=cos(a), s=sin(a);mat3 K=mat3(0.,axis.z,-axis.y,-axis.z,0.,axis.x,axis.y,-axis.x,0.);
      return mat3(1.)+s*K+(1.-c)*K*K;
    }
    void bendSpine(vec3 bind,out mat3 r,out vec3 offset){
      bool front=bind.z>0.;float signZ=front?1.:-1.;
      float joint=front?.155:-.16;
      float lengthZ=front?.30:.37;
      float along=clamp((bind.z-joint)*signZ,0.,lengthZ);
      vec2 angles=front?spineAngles.xy:spineAngles.zw;
      float magnitude=length(angles);
      r=mat3(1.);offset=vec3(0.);
      if(along>0. && magnitude>.0001){
        vec3 axis=vec3(-angles.y,angles.x,0.)/magnitude;
        float a=magnitude*along/lengthZ;
        r=spineRotation(axis,a);
        vec3 tangent=vec3(0.,0.,signZ);
        vec3 pivot=vec3(0.,.115,joint);
        vec3 center=pivot+lengthZ/magnitude*(sin(a)*tangent+2.*pow(sin(.5*a),2.)*cross(axis,tangent));
        offset=center-r*(pivot+along*tangent);
      }
    }\n`+shader.vertexShader.replace('#include <beginnormal_vertex>',
      '#include <beginnormal_vertex>\nmat3 spineR;vec3 spineOffset;bendSpine(position,spineR,spineOffset);')
      .replace('#include <morphnormal_vertex>','#include <morphnormal_vertex>\nobjectNormal=spineR*objectNormal;')
      .replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\ntransformed=spineR*transformed+spineOffset;');
  };
}
