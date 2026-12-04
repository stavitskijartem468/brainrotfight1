// Historical fourth ability, preserved from 234d31f.
function fiveRebounds(a,t,d,p,clamp){
  if(!a.placed){x=limitGround(enemy,d);a.placed=true;}
  const thrust=clamp(t/.07);
  p.hitSwirl=t>=.07&&t<.57;
  p.reach=thrust*(1-clamp((t-.57)/.03));
  p.pitch=.09*p.reach;p.grasp=.09*p.reach;
  const beats=clamp((t-.07)/.50)*5;
  p.beatAngle=.5+.5*Math.cos(beats*2*Math.PI);
  const completed=Math.min(5,Math.floor(beats+.5));
  while((a.beats||0)<completed){a.beats=(a.beats||0)+1;if(closeGap()<.40&&active){damage(2,'weak');bursts.push({landmark:"club",age:0,spark:true});}}
}
