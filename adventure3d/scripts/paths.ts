import {createWorld} from '../src/world';
import {zoneIds,blocked} from '../src/rules';
(window as any).paths=()=>zoneIds.map(id=>{
 const w=createWorld(id);
 const obstacles=[...w.obstacles,...w.people.map(p=>({...p,r:.42}))];
 const queue=[[0,60]],vis=new Set([60]),targets=[...w.pickups,...w.people,{x:0,z:11}];
 const reachable=new Set<number>();
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i];
  targets.forEach((p,k)=>{if(Math.hypot(x/4-p.x,z/4-p.z)<1.3)reachable.add(k)});
  if(reachable.size===targets.length)break;
  for(const [xx,zz] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]){
   const key=xx*1000+zz;if(vis.has(key))continue;vis.add(key);
   if(!blocked(xx/4,zz/4,obstacles))queue.push([xx,zz]);
  }
 }
 const result={id,total:targets.length,reachable:reachable.size,pickups:w.pickups.length};
 w.dispose();return result;
})
