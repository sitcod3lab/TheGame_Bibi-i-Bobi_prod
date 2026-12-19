// First-person coordinates are in metres. The top-down save uses the same star indices.
export const fpWorlds = {
 meadow:{ground:'#91c969',path:'#e7c88b',sky:'#a8dced',spawn:[4,14],stars:[[5,10],[9,5],[13,12],[18,7],[20,14]],
  trees:[[2,4],[4,3],[6,5],[11,2],[15,3],[21,3],[22,9],[2,12],[10,15],[16,15],[20,11]],houses:[[13,5]],rocks:[[7,11],[16,8]]},
 lake:{ground:'#91c997',path:'#e2c68d',sky:'#a7dcee',spawn:[4,14],stars:[[4,9],[8,14],[13,14],[19,12],[21,5]],
  trees:[[2,3],[4,4],[6,3],[8,5],[17,2],[21,2],[22,9],[2,15],[17,15],[21,16]],houses:[[5,6]],rocks:[[9,11],[19,10]],lake:[15,7,5,4]},
 snow:{ground:'#e0eff4',path:'#aecbd6',sky:'#b8d6f0',spawn:[4,14],stars:[[5,10],[9,13],[12,7],[16,12],[20,8]],
  trees:[[2,3],[5,3],[8,2],[17,3],[21,3],[22,13],[2,11],[11,16],[18,16]],houses:[[10,5],[15,5],[20,5]],rocks:[[7,8],[14,10]],snowman:[17,9]}
};
export const fpSize=[24,18];
export function fpCanStand(w,x,z,r=.24){
 if(!Number.isFinite(x)||!Number.isFinite(z)||x<.6+r||z<.6+r||x>23.4-r||z>17.4-r)return false;
 if(w.lake){const [a,b,rx,rz]=w.lake;if(((x-a)/(rx+r))**2+((z-b)/(rz+r))**2<1)return false;}
 if(w.trees.some(([a,b])=>Math.hypot(x-a,z-b)<.62+r))return false;
 if(w.rocks.some(([a,b])=>Math.hypot(x-a,z-b)<.52+r))return false;
 if(w.houses.some(([a,b])=>Math.abs(x-a)<1.25+r&&Math.abs(z-b)<1.1+r))return false;
 if(w.snowman&&Math.hypot(x-w.snowman[0],z-w.snowman[1])<.5+r)return false;
 return true;
}
export function fpMove(w,p,dx,dz){
 // Substeps keep fast movement from crossing thin obstacles.
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));let [x,z]=p;
 for(let i=0;i<n;i++){if(fpCanStand(w,x+dx/n,z))x+=dx/n;if(fpCanStand(w,x,z+dz/n))z+=dz/n;}
 return [x,z];
}
export function fpNearby(w,p,got){return w.stars.flatMap(([x,z],i)=>!got.includes(i)&&Math.hypot(p[0]-x,p[1]-z)<.85?[i]:[]);}
export function fpVector(yaw,forward,side){
 const n=Math.max(1,Math.hypot(forward,side));forward/=n;side/=n;
 return [Math.sin(yaw)*forward+Math.cos(yaw)*side,-Math.cos(yaw)*forward+Math.sin(yaw)*side];
}
