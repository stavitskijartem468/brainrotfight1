import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const {profiles,link,command}=runInNewContext(readFileSync(new URL('../assets/pvp-movement-lab/scenarios.js',import.meta.url),'utf8')+'\n;({profiles,link,command})')
let runs=0,peak=0
for(const profile in profiles)for(const loss of [0,1,3,5])for(const pause of [0,70,100,170,300,1000]){
 const due=link(profile,loss,pause,42)
 const arrivals=[]
 let head=0
 for(let n=0;n<9000;n++){
  const now=n*1000/30,t=due(now,now)
  assert.ok(t>=now&&(!n||t>=arrivals[n-1]))
  arrivals.push(t)
  while(head<arrivals.length&&arrivals[head]<=now)head++
  peak=Math.max(peak,n+1-head)
 }
 assert.equal(arrivals.length,9000);runs++
}
for(let m=1;m<=20;m++)for(let seat=0;seat<2;seat++){
 for(let t=0;t<(m===20?300000:10000);t+=16){
  const [dir,down,up,k]=command(m,t,seat,6)
  assert.ok(Math.abs(dir)<=1&&typeof down==='boolean'&&typeof up==='boolean'&&k>=-1&&k<=7)
 }
}
console.log({runs,peak})
