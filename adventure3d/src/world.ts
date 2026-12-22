import {storyGrove} from './illustration';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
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
 const lowSphere=new T.SphereGeometry(1,12,8),lowBox=new RoundedBoxGeometry(1,1,1,1,.115);
 const buckets=new Map<T.Material,{geos:T.BufferGeometry[];shadow:boolean}>();
 root.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material)){
  const source=o.geometry.type==='SphereGeometry' && o.geometry.parameters?.widthSegments===24 ? lowSphere : o.geometry instanceof RoundedBoxGeometry?lowBox:o.geometry;
  const g=source.clone();if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
  for(const key of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(key))g.deleteAttribute(key);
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
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i);
  let y=H(x,z)-.05;
  if(['forest','snow','ohrid','dino'].includes(id)){
   const cx=id==='forest'||id==='dino'?8:7,cz=id==='snow'||id==='forest'?-5:-6,r=id==='ohrid'?5:id==='dino'?3.1:2.7;
   if(Math.hypot(x-cx,z-cz)<r+.55)y=Math.min(y,H(cx,cz)-.05);
  }
  pos.setY(i,y);
 }
 terrain.computeVertexNormals();
 const tint=new Float32Array(pos.count*3);
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),d=Math.abs(x-Math.sin(z*.18)*2);
  const k=.5+.24*Math.sin(.65*x+.4*z)+.18*Math.cos(.42*z-.25*x)+.08*Math.sin(2*x+z);
  const color=new T.Color(0x9fc5b3).lerp(new T.Color(0xffffb3),k);
  if(id==='forest'||id==='ohrid')color.lerp(new T.Color(0xffef9e),Math.exp(-d*d*.36));
  else color.lerp(new T.Color(0xffffff),.68);
  color.toArray(tint,i*3);
 }
 terrain.setAttribute('color',new T.BufferAttribute(tint,3));
 const groundMat=mat(zone.color,'grain').clone();
 groundMat.vertexColors=true;if(groundMat.map){groundMat.map=groundMat.map.clone();groundMat.map.repeat.set(24,24);groundMat.bumpMap=groundMat.map;groundMat.bumpScale=.009;}
 const ground=new T.Mesh(terrain,groundMat);ground.receiveShadow=true;staticG.add(ground);
 // Winding flagstones follow the terrain.
 for(let i=0;i<48;i++){
  const z=21-i*.88,x=Math.sin(z*.18)*2;
  for(const side of [-1,1]){
   const stone=box(staticG,id==='snow'?0xbad1dd:id==='mine'?0x907999:(i%3===0?0xf2b871:0xeab16a),x+side*.43,H(x+side*.43,z)-.013,z,.85,.081,.845,'grain');
   stone.rotation.y=Math.cos(i*4)*.09;
  }
 }
 const obstacle=(x:number,z:number,r:number)=>obs.push({x,z,r});
 function tree(x:number,z:number,pine=false,alien=false){
  const y=H(x,z);box(staticG,alien?0x9267a9:0x946346,x,y+.72,z,.27,1.5,.27,'wood');
  if(pine){
   for(let j=0;j<3;j++){spike(staticG,id==='snow'?0x427c7c:0x146059,x,y+1.5+j*.55,z,1.02-j*.22,1.55,1.02-j*.22);
    if(id==='snow')spike(staticG,0xe4f4ff,x,y+1.95+j*.55,z,.72-j*.15,.94,.72-j*.15);}
  }else{
   ball(staticG,alien?0x9a79de:0x107467,x,y+2,z,1.05,1.05,1.02,'grain');
   for(let j=0;j<4;j++){const a=j*1.57;ball(staticG,alien?0x6ebfc8:0x39a264,x+Math.cos(a)*.62,y+1.85+(j%2)*.36,z+Math.sin(a)*.62,.62,.68,.62,'grain');}
   if(!alien)for(let j=0;j<3;j++){const a=j*2.1;ball(staticG,0xf5b862,x+Math.cos(a)*.91,y+1.65,z+Math.sin(a)*.91,.14,.14,.14);}
   for(let j=0;j<9;j++){const a=j*2.399;ball(staticG,alien?0x72ccbf:j%2?0x197862:0x66c256,x+.91*Math.cos(a),y+1.77+j%3*.34,z+.91*Math.sin(a),.47,.46,.46);}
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
 // Layered horizon and landmarks outside the walking boundary.
 const winter=id==='snow',space=id==='zaz',rock=id==='mine'||id==='dino';
 for(let i=0;i<46;i++){
  const a=i*2.39996,r=25+random()*5,x=r*Math.sin(a),z=r*Math.cos(a);
  if(id==='garage'){
   if(i<4){
    const wall=group(staticG);wall.rotation.y=i*Math.PI/2;
    for(let j=-3;j<=3;j++){
     box(wall,0x31576a,j*7,3,-23.8,7,6,.4);
     box(wall,0x87cddd,j*7,3.8,-23.54,6,3.3,.15);
     for(const dx of [-3,0,3])box(wall,0xe4b269,j*7+dx,3.8,-23.42,.13,3.5,.14);
     box(wall,0xdf9550,j*7,6,-23.55,7,.32,.64);
    }
   }
  }else if(rock){
   const h=3+random()*7;
   const cliff=box(staticG,id==='mine'?(i%2?0x675478:0x847095):(i%2?0xc47d56:0xa85842),x,h*.36,z,5,h,5,'stone');cliff.rotation.y=a;
   for(let k=0;k<2;k++)ball(staticG,id==='mine'?0x82769d:0xd99361,x+Math.cos(a)*k,h*.8,z,2.4,1.25,2.5);
  }else{
   if(id==='ohrid'&&x>0&&z<0)continue;
   const h=3+random()*4;
   spike(staticG,space?0x705ca2:winter?0x628da0:i%2?0x154564:0x16686a,x,h*.41,z,2.7,h,2.7);
   spike(staticG,space?0xbe8fcf:winter?0xf2faff:0x22837a,x,h*.72,z,1.8,h*.7,1.8);
  }
 }
 if(id==='ohrid'){
  for(let j=0;j<5;j++)house(-18+j*5,-20);
  for(let i=0;i<34;i++){const a=i*2.4;ball(staticG,i%2?0xc4b697:0x839e95,7+5.15*Math.sin(a),H(7,-6)+.15,-6+5.15*Math.cos(a),.29,.15,.23);}
 }
 if(id==='mine'){
  for(const z of [5,-5,-15]){
   for(const s of [-1,1]){box(staticG,0x805336,s*4,2,z,.48,4,.5,'wood');obstacle(s*4,z,.35);box(staticG,0xb78455,s*3.25,3.3,z,.32,2,.36,'wood').rotation.z=s*.74;}
   box(staticG,0x926346,0,4,z,9,.5,.55,'wood');
   for(const x of [-2,2])ball(staticG,mat(0xffab4d,'',1.5),x,3.54,z,.19,.24,.19);
  }
 }
 if(id==='garage'){
  for(let i=0;i<3;i++){
   const g=group(staticG,6+i*3,0,-4);box(g,0x285161,0,.55,0,2,1.1,1.15,'metal');box(g,0xdca066,0,1.15,0,2.25,.17,1.3,'wood');
   for(let j=0;j<3;j++){box(g,0x599193,0,.2+.32*j,.59,1.82,.27,.06);box(g,0xffcd6f,0,.2+.32*j,.64,.46,.045,.08);}
   for(let j=0;j<5;j++)ball(g,0xf7b84a,-.65+.32*j,1.38,0,.135,.15,.14,'metal');
   obstacle(6+i*3,-4,1.04);
  }
 }
 if(id==='forest'||id==='snow'||id==='zaz'){
  for(const [x,z] of [[-6,12],[6,12],[-8,5],[9,5],[-3,-8],[4,-12]])tree(x,z,winter,space);
  for(const s of [-1,1])for(let j=0;j<5;j++){
   const x=s*(3.25+j*.84),z=10-j*.17;
   box(staticG,0xb17342,x,H(x,z)+.42,z,.155,.86,.16,'wood');
   if(j<4)for(const dy of [.27,.64])box(staticG,0xe7b274,x+s*.42,H(x,z)+dy,z-.085,.91,.117,.12,'wood').rotation.y=s*.2;
   obstacle(x,z,.29);
  }
 }
 for(const s of [-1,1]){
  const x=s*1.11,z=11;
  box(staticG,0x31546a,x,H(0,z)+.15,z,.56,.32,.67,'stone');
  box(staticG,0xe1a847,x,H(0,z)+.34,z,.42,.095,.53,'metal');
 }
 const portal=group(root,0,H(0,11),11);
 for(let i=0;i<13;i++){
  const a=i*Math.PI/12;
  ball(portal,mat(i%3===0?0xffdd82:0x94ffff,'',.6),1.27*Math.cos(a),1.16+1.27*Math.sin(a),.055,.064,.064,.064);
 }
 ring(portal,0x69d9d3,1.08,.13,0,1.16,0);
 ring(portal,0xffcf70,1.25,.065,0,1.16,0);
 const sparks=new T.Group();portal.add(sparks);sparks.position.y=1.16;
 for(let i=0;i<20;i++){
  const a=i*.31416,r=.61+.26*Math.sin(i*11);
  ball(sparks,mat(0xc4ffff,'',1.4),r*Math.cos(a),r*Math.sin(a),.075,.017,.032,.017);
 }
 const glow=new T.Mesh(new T.CircleGeometry(.97,48),new T.MeshBasicMaterial({color:0x7ee9e3,transparent:true,opacity:.23,side:T.DoubleSide,depthWrite:false}));glow.position.y=1.16;portal.add(glow);
 storyGrove(staticG,id,H);
 flatten(staticG);
 const landscape=scenery(root,id,H);
 const free=(x:number,z:number,r=.45)=>!blocked(x,z,obs,r)&&Math.hypot(x,z-11)>2;
 function find(x:number,z:number,r=.45):[number,number]{
  for(let j=0;j<100;j++){let xx=x+Math.cos(j*2.4)*Math.sqrt(j)*.5,zz=z+Math.sin(j*2.4)*Math.sqrt(j)*.5;if(free(xx,zz,r))return [xx,zz];}
  return [0,6];
 }
 const pickups:Pickup[]=[],tokens=makeTokens();
 const points=[[-4,7],[4,3],[-5,-1],[5,-5],[-3,-11],[10,7],[-10,6],[1,-15]];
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
   for(const p of pickups){p.group.visible=!done.includes(p.index);p.group.rotation.y=p.index<5?.25*Math.sin(t*1.3):t*.75;p.group.position.y=H(p.x,p.z)+1.1+Math.sin(t*2+p.index)*.12;}
   people.forEach((p,i)=>{
    const home=homes[i],wanders=p.id==='turtle'||p.id==='frog'||['zazi','zina','zik','zuf','zuli'].includes(p.id);
    if(wanders){
     const a=t*.55+i,xx=home.x+Math.sin(a)*.34,zz=home.z+Math.cos(a)*.26;
     p.x=xx;p.z=zz;p.actor.root.position.set(xx,H(xx,zz)+(p.id==='frog'?Math.max(0,Math.sin(t*2))*.10:0),zz);
     p.actor.root.rotation.y=Math.atan2(Math.cos(a)*.34,-Math.sin(a)*.26);
    }else p.actor.root.rotation.y=home.angle;
    p.actor.update(t+i,wanders?.20:0,0,Math.sin(t*.8+i)>.92?.7:0);
   });
   sparks.rotation.z=t*.48;glow.material.opacity=.30+Math.sin(t*2)*.09;
  },
  dispose(){
   people.forEach(p=>p.actor.dispose());tokens.dispose();landscape.dispose();
   staticG.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
   groundMat.map?.dispose();groundMat.dispose();
   portal.traverse(o=>{if(o instanceof T.Mesh&&o.geometry.type!=='SphereGeometry'){o.geometry.dispose();if(o.material instanceof T.MeshBasicMaterial)o.material.dispose();}});
   pickups.forEach(p=>p.group.traverse(o=>{if(o instanceof T.Mesh && !['SphereGeometry','BoxGeometry','RoundedBoxGeometry','ConeGeometry','TubeGeometry'].includes(o.geometry.type))o.geometry.dispose();}));
   root.removeFromParent();
  }};
}
