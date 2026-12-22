import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ball,box,spike,tube,makeActor,type Actor} from './models';
import {mat} from './materials';
import {zoneWords} from './rules';
import {makeTokens} from './tokens';
import {scenery} from './scenery';
import {zones,npcRoster,type ZoneId,type HeroId,blocked} from './rules';
export interface Obstacle {x:number;z:number;r:number}
export interface Pickup {group:T.Group;index:number;x:number;z:number}
export interface Person {actor:Actor;id:HeroId;x:number;z:number}
export interface World {group:T.Group;obstacles:Obstacle[];pickups:Pickup[];people:Person[];portal:T.Group;animate:(t:number,done:number[])=>void;dispose:()=>void}
export function height(x:number,z:number,id:ZoneId){
 if(id==='garage'||id==='mine')return 0;
 const amp=id==='dino'?.35:id==='zaz'?.46:.23;
 const base=amp*(Math.sin(x*.19)*Math.cos(z*.16)+.4*Math.sin(z*.32+x*.12));
 const bridge=id==='forest'?Math.max(0,1-Math.abs(x+8)/2.5)*Math.max(0,1-Math.abs(z-2.3)/1.1)*.42:0;
 return base+bridge;
}
function randGen(seed:number){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
function group(p:T.Object3D,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g;}
function ring(p:T.Object3D,c:number,r:number,t:number,x:number,y:number,z:number){
 const geo=new T.TorusGeometry(r,t,10,48);const m=new T.Mesh(geo,mat(c,'metal',.25));m.position.set(x,y,z);p.add(m);m.castShadow=true;return m;
}
function flatten(root:T.Group){
 root.updateMatrixWorld(true);
 const lowSphere=new T.SphereGeometry(1,12,8),lowBox=new T.BoxGeometry(1,1,1);
 const buckets=new Map<T.Material,{geos:T.BufferGeometry[];shadow:boolean}>();
 root.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material)){
  const source=o.geometry.type==='SphereGeometry' && o.geometry.parameters?.radius===1 ? lowSphere : o.geometry.type==='RoundedBoxGeometry'?lowBox:o.geometry;
  const g=source.index?source.toNonIndexed():source.clone();
  for(const key of Object.keys(g.attributes))if(!['position','normal','uv'].includes(key))g.deleteAttribute(key);
  g.applyMatrix4(o.matrixWorld);
  const b=buckets.get(o.material)||{geos:[],shadow:false};b.geos.push(g);b.shadow||=o.castShadow;buckets.set(o.material,b);
 }});
 root.clear();lowSphere.dispose();lowBox.dispose();
 for(const [m,b] of buckets){const geo=mergeGeometries(b.geos,false);for(const g of b.geos)g.dispose();if(!geo)continue;
  const mesh=new T.Mesh(geo,m);mesh.castShadow=b.shadow;mesh.receiveShadow=true;root.add(mesh);}
}
export function createWorld(id:ZoneId):World {
 const zone=zones.find(z=>z.id===id)!;
 const root=new T.Group(),staticG=group(root),obs:Obstacle[]=[],random=randGen(zones.indexOf(zone)*781+19);
 const H=(x:number,z:number)=>height(x,z,id);
 const terrain=new T.PlaneGeometry(46,46,64,64);terrain.rotateX(-Math.PI/2);
 const pos=terrain.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setY(i,H(pos.getX(i),pos.getZ(i))-.05);
 terrain.computeVertexNormals();
 const groundMat=mat(zone.color,'grain').clone();
 if(groundMat.map){groundMat.map=groundMat.map.clone();groundMat.map.repeat.set(24,24);groundMat.bumpMap=groundMat.map;groundMat.bumpScale=.009;}
 const ground=new T.Mesh(terrain,groundMat);ground.receiveShadow=true;staticG.add(ground);
 // Winding flagstones follow the terrain.
 for(let i=0;i<48;i++){
  const z=21-i*.88,x=Math.sin(z*.18)*2;
  for(const side of [-1,1]){
   const stone=box(staticG,id==='snow'?0xbad1dd:id==='mine'?0x907999:0xc5a77b,x+side*.43,H(x,z)+.006,z,.79,.085,.75,'grain');
   stone.rotation.y=Math.cos(i*4)*.09;
  }
 }
 const obstacle=(x:number,z:number,r:number)=>obs.push({x,z,r});
 function tree(x:number,z:number,pine=false,alien=false){
  const y=H(x,z);box(staticG,alien?0x9267a9:0x946346,x,y+.72,z,.27,1.5,.27,'wood');
  if(pine){
   for(let j=0;j<3;j++){spike(staticG,id==='snow'?0x427c7c:0x388552,x,y+1.5+j*.55,z,1.02-j*.22,1.55,1.02-j*.22);
    if(id==='snow')spike(staticG,0xe4f4ff,x,y+1.95+j*.55,z,.72-j*.15,.94,.72-j*.15);}
  }else{
   ball(staticG,alien?0x9a79de:0x67ae53,x,y+2,z,1.05,1.05,1.02,'grain');
   for(let j=0;j<4;j++){const a=j*1.57;ball(staticG,alien?0x6ebfc8:0x82c75e,x+Math.cos(a)*.62,y+1.85+(j%2)*.36,z+Math.sin(a)*.62,.62,.68,.62,'grain');}
   if(!alien)for(let j=0;j<3;j++){const a=j*2.1;ball(staticG,0xf5b862,x+Math.cos(a)*.91,y+1.65,z+Math.sin(a)*.91,.14,.14,.14);}
  } obstacle(x,z,.66);
 }
 function mushroom(x:number,z:number){
  const y=H(x,z);ball(staticG,0xeccba7,x,y+.48,z,.19,.52,.19);
  ball(staticG,mat(0xe17aaf,'',.15),x,y+1,z,.68,.28,.68);
  for(let j=0;j<4;j++){let a=j*1.57;ball(staticG,0xffdcda,x+.35*Math.cos(a),y+1.19,z+.35*Math.sin(a),.12,.06,.12);}
  obstacle(x,z,.36);
 }
 function house(x:number,z:number,alien=false){
  const y=H(x,z);
  box(staticG,alien?0xbe9bd8:0xe4b985,x,y+1.05,z,3.25,2.1,2.6,'wood');
  for(const s of [-1,1]){const roof=box(staticG,alien?0x8d6bcb:id==='snow'?0xe4f1f7:0xb35e45,x+s*.9,y+2.45,z,2.22,.30,3.1,'wood');roof.rotation.z=-s*.48;}
  box(staticG,0x875938,x,y+.70,z+1.32,.70,1.4,.16,'wood');
  ball(staticG,0xf8d279,x+.23,y+.72,z+1.43,.065,.065,.065);
  for(const s of [-1,1]){box(staticG,0x765039,x+s*1.06,y+1.28,z+1.32,.65,.70,.14,'wood');box(staticG,0x8dd4df,x+s*1.06,y+1.28,z+1.41,.49,.53,.07);box(staticG,0xf2d7a3,x+s*1.06,y+1.28,z+1.46,.04,.53,.04);}
  box(staticG,0xa15e49,x+1.1,y+2.8,z-.55,.36,1,.36,'stone');obstacle(x,z,1.95);
 }
 function water(x:number,z:number,r:number){
  const y=H(x,z)+.09;
  const disk=new T.Mesh(new T.CircleGeometry(r+ .25,48),mat(0xd8bb88,'grain'));disk.rotation.x=-Math.PI/2;disk.position.set(x,y-.025,z);staticG.add(disk);
  const pond=new T.Mesh(new T.CircleGeometry(r,48),mat(0x50b7ce,'water',.05));pond.rotation.x=-Math.PI/2;pond.position.set(x,y,z);staticG.add(pond);
  for(let j=0;j<7;j++){let a=j*.9,xx=x+Math.cos(a)*r*.67,zz=z+Math.sin(a)*r*.67;ball(staticG,0x75b86c,xx,y+.035,zz,.24,.045,.24);if(j%2===0)ball(staticG,0xf8abc0,xx,y+.10,zz,.12,.12,.12);}
  obstacle(x,z,r*.82);
 }
 function crystals(x:number,z:number){
  const y=H(x,z);for(let j=0;j<5;j++){
   const m=spike(staticG,mat(j%2?0x88dfed:0xc196ef,'metal',.13).color.getHex(),x+(random()-.5)*.85,y+.55,z+(random()-.5)*.85,.19,.9+random()*1.1,.19);m.rotation.z=(random()-.5)*.6;
  }obstacle(x,z,.48);
 }
 function lamp(x:number,z:number){
  const y=H(x,z);box(staticG,0x735b48,x,y+.72,z,.11,1.44,.11,'wood');
  ball(staticG,mat(0xffdc8a,'',1),x,y+1.55,z,.20,.23,.20);spike(staticG,0x6b5141,x,y+1.80,z,.24,.22,.24);
  obstacle(x,z,.15);
 }
 if(id==='forest'||id==='ohrid'||id==='snow'){
  for(let j=0;j<24;j++){const a=j*2.39996,r=13+random()*7,x=Math.cos(a)*r,z=Math.sin(a)*r;
   if(Math.abs(x)<3&&z>8)continue;tree(x,z,id==='snow'||j%3===0);}
  house(id==='snow'?-9:-8,-6);
  if(id==='forest'){
   water(8,-5,2.7);
   const stream=new T.Mesh(new T.CircleGeometry(1,32),mat(0x64b8cc,'water'));
   stream.rotation.x=-Math.PI/2;stream.scale.set(1.2,2.2,1);stream.position.set(-8,H(-8,2.3)-.30,2.3);staticG.add(stream);
   for(let j=0;j<13;j++){const x=-10.1+j*.35;box(staticG,0xb98956,x,H(x,2.3)+.02,2.3,.32,.12,1.55,'wood');}
   for(const z of [1.53,3.07]){
    for(const x of [-10,-8,-6])box(staticG,0x916342,x,H(x,2.3)+.40,z,.10,.82,.10,'wood');
    box(staticG,0xb68452,-8,H(-8,2.3)+.78,z,4.2,.10,.10,'wood');
   }
   for(const [x,z] of [[-4,1],[4,-9]]){
    const y=H(x,z);for(const dx of [-.53,.53]){box(staticG,0x76563d,x+dx,y+.23,z,.12,.46,.44,'wood');box(staticG,0x76563d,x+dx,y+.65,z-.21,.10,.8,.10,'wood');}
    for(let j=0;j<3;j++)box(staticG,0xb98555,x,y+.47,z-.19+j*.19,1.5,.10,.16,'wood');
    box(staticG,0xb98555,x,y+.83,z-.21,1.5,.23,.10,'wood');obstacle(x,z,.74);
   }
   for(const p of [[-5,3],[6,3],[11,0],[-11,0]])mushroom(...p as [number,number]);}
  if(id==='snow'){
   water(7,-5,2.7);house(10,-9);for(let x=-12;x<=12;x+=4)lamp(x,-12);
   for(let j=0;j<25;j++){const x=-12+j, y=2.1-Math.sin(j/24*Math.PI)*.55;
    ball(staticG,[0xffd775,0xf39b96,0x9ce3dd][j%3],x,y,-12,.10,.13,.10);}
  }
  if(id==='ohrid'){water(7,-6,5);house(-11,-10);
   for(let j=0;j<10;j++)box(staticG,j%2?0xaa7950:0xbd9263,7,H(7,0)+.15,-.5-j*.42,1.3,.16,.39,'wood');
   const boat=group(staticG,9,H(9,-5)+.18,-5);ball(boat,0x9f6144,0,0,0,.48,.18,1.0,'wood');box(boat,0xe7b77c,0,.08,0,.64,.12,.20,'wood');
   const creature=group(staticG,5,H(5,-7),-7);
   ball(creature,0x528b7d,0,.15,0,.42,.23,.29);
   ball(creature,0x528b7d,.18,.48,0,.16,.40,.15);
   ball(creature,0x6a9d83,.25,.76,.04,.22,.16,.17);
   ball(creature,0x344f4b,.33,.80,.16,.04,.04,.04);
  }
 }else if(id==='garage'){
  box(staticG,0x9c7755,-8,1,-7,5,2,2,'wood');obstacle(-8,-7,2.7);
  box(staticG,0x426778,-8,2.4,-7.8,5,.9,.15,'metal');
  for(let i=0;i<6;i++){box(staticG,0xa8cbd2,-10+i*.75,2.4,-7.68,.05,.72,.06,'metal');box(staticG,0xe1b36a,-10+i*.75,1.15,-6.5,.38,.14,.30,'metal');}
  box(staticG,0x304f63,-8,1.62,-7.9,4.1,1.18,.10,'metal');
  for(let j=0;j<6;j++){box(staticG,0x79c9d0,-9.6+j*.62,1.6,-7.82,.035,.95,.035);}
  for(let j=0;j<4;j++)box(staticG,0x79c9d0,-8,1.22+j*.24,-7.81,3.8,.035,.035);
  for(let j=0;j<5;j++){ball(staticG,0xe2b765,-9.5+j*.65,2.38,-6.45,.11,.11,.11);}
  for(let x=-14;x<=14;x+=7){lamp(x,-13);box(staticG,0x80664f,x,.05,-13,.9,.1,.9,'metal');}
 }else if(id==='zaz'){
  for(let j=0;j<15;j++){const a=j*2.4,r=11+random()*8;tree(Math.cos(a)*r,Math.sin(a)*r,false,true);}
  house(-8,-7,true);house(10,-10,true);for(const [x,z] of [[-5,3],[8,0],[2,-11]])crystals(x,z);
 }else if(id==='dino'){
  water(8,-6,3.1);
  for(let j=0;j<16;j++){let a=j*2.4,r=14+random()*5,x=Math.cos(a)*r,z=Math.sin(a)*r;
   box(staticG,0xa46f4d,x,H(x,z)+.75,z,.26,1.5,.26,'wood');
   for(let k=0;k<5;k++){const b=k*1.256;const leaf=ball(staticG,0x6f9d48,x+Math.cos(b)*.47,H(x,z)+1.55,z+Math.sin(b)*.47,.65,.12,.20);leaf.rotation.y=-b;}obstacle(x,z,.42);
  }
  for(let j=0;j<5;j++)ball(staticG,0xf5d69c,-8+j*.52,H(-8,0)+.35,0,.22,.36,.22,'grain');
  const deckY=H(-10,-8);
  for(let j=0;j<10;j++)box(staticG,0xab784a,-11+j*.40,deckY+.65,-8,.38,.16,2,'wood');
  for(const x of [-11,-7.5])for(const z of [-9,-7])box(staticG,0x825a38,x,deckY+.48,z,.14,1.0,.14,'wood');
  obstacle(-9.3,-8,2);
 }else {
  for(let j=0;j<16;j++){const x=-18+j*2.4,z=-15+random()*2;crystals(x,z);}
  for(let x=-16;x<=16;x+=8){box(staticG,0x886347,x,1.5,-11,.28,3,.30,'wood');box(staticG,0x886347,x,3,-11,2.6,.25,.3,'wood');lamp(x,-9);}
  for(const x of [-.62,.62])box(staticG,0x8d6e53,x,.035,0,.10,.09,35,'wood');
  for(let z=-17;z<=17;z+=.75)box(staticG,0xa08063,0,.01,z,1.7,.08,.16,'wood');
 }
 // Boundary markers and flower clusters keep the walkable centre clear.
 for(let j=0;j<65;j++){
  const x=(random()-.5)*42,z=(random()-.5)*42;if(Math.abs(x-Math.sin(z*.18)*2)<2||Math.abs(x)<3&&z>8)continue;
  const y=H(x,z);box(staticG,0x719b54,x,y+.10,z,.035,.2,.035);
  ball(staticG,id==='snow'?0xe5f6ff:id==='zaz'?0xe5a0f1: j%2?0xf4a6b8:0xffdb78,x,y+.23,z,.105,.08,.105);
 }
 const portal=group(root,0,H(0,11),11);
 ring(portal,0x69d9d3,1.08,.13,0,1.16,0);
 ring(portal,0xffcf70,1.25,.065,0,1.16,0);
 const glow=new T.Mesh(new T.CircleGeometry(.97,48),new T.MeshBasicMaterial({color:0x7ee9e3,transparent:true,opacity:.23,side:T.DoubleSide,depthWrite:false}));glow.position.y=1.16;portal.add(glow);
 flatten(staticG);
 const landscape=scenery(root,id,H);
 const free=(x:number,z:number,r=.45)=>!blocked(x,z,obs,r)&&Math.hypot(x,z-11)>2;
 function find(x:number,z:number,r=.45):[number,number]{
  for(let j=0;j<100;j++){let xx=x+Math.cos(j*2.4)*Math.sqrt(j)*.5,zz=z+Math.sin(j*2.4)*Math.sqrt(j)*.5;if(free(xx,zz,r))return [xx,zz];}
  return [0,6];
 }
 const pickups:Pickup[]=[],tokens=makeTokens();
 const points=[[-4,7],[4,3],[-5,-1],[5,-5],[-3,-11],[10,7],[-10,6],[1,-15],[-12,-12]];
 points.forEach(([xx,zz],index)=>{
  const [x,z]=find(xx,zz,.6),g=group(root,x,H(x,z)+1.1,z);
  if(index<5){
   ring(g,0xffce70,.32,.045,0,0,0);
   const featured=zone.letter,letters=[featured,...['А','Б','В','Г','Д'].filter(l=>l!==featured)];
   tokens.letter(g,letters[index]);
  }else{
   tokens.picture(g,zoneWords[id][index-5]);
  }
  pickups.push({group:g,index,x,z});
 });
 const people:Person[]=npcRoster[id].map((hero,i)=>{
  const [x,z]=find([-5,6,-10,11,-13,12][i], [9,5,-4,-10,-1,-1][i],.9);
  const actor=makeActor(hero);actor.root.position.set(x,H(x,z),z);root.add(actor.root);actor.root.rotation.y=Math.atan2(-x,8-z);
  return {actor,id:hero,x,z};
 });
 const homes=people.map(p=>({x:p.x,z:p.z,angle:p.actor.root.rotation.y}));
 return {group:root,obstacles:obs,pickups,people,portal,
  animate(t,done){
   landscape.animate(t);
   for(const p of pickups){p.group.visible=!done.includes(p.index);p.group.rotation.y=t*.75;p.group.position.y=H(p.x,p.z)+1.1+Math.sin(t*2+p.index)*.12;}
   people.forEach((p,i)=>{
    const home=homes[i],wanders=p.id==='turtle'||p.id==='frog'||['zazi','zina','zik','zuf','zuli'].includes(p.id);
    if(wanders){
     const a=t*.55+i,xx=home.x+Math.sin(a)*.34,zz=home.z+Math.cos(a)*.26;
     p.x=xx;p.z=zz;p.actor.root.position.set(xx,H(xx,zz)+(p.id==='frog'?Math.max(0,Math.sin(t*2))*.10:0),zz);
     p.actor.root.rotation.y=Math.atan2(Math.cos(a)*.34,-Math.sin(a)*.26);
    }else p.actor.root.rotation.y=home.angle;
    p.actor.update(t+i,wanders?.20:0,0,Math.sin(t*.8+i)>.92?.7:0);
   });
   glow.material.opacity=.20+Math.sin(t*2)*.06;
  },
  dispose(){
   people.forEach(p=>p.actor.dispose());tokens.dispose();landscape.dispose();
   staticG.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
   groundMat.map?.dispose();groundMat.dispose();
   portal.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();if(o.material instanceof T.MeshBasicMaterial)o.material.dispose();}});
   pickups.forEach(p=>p.group.traverse(o=>{if(o instanceof T.Mesh && !['SphereGeometry','RoundedBoxGeometry','ConeGeometry','TubeGeometry'].includes(o.geometry.type))o.geometry.dispose();}));
   root.removeFromParent();
  }};
}
