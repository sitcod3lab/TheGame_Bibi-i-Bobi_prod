import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mat} from './materials';
import type {HeroId} from './rules';
const sphere=new T.SphereGeometry(1,24,16);
const rounded=new RoundedBoxGeometry(1,1,1,3,.16);
const cone=new T.ConeGeometry(1,1,18);
const cylinder=new T.CylinderGeometry(1,1,1,20);
const custom=new Set<T.BufferGeometry>();
const overrides=new Map<HeroId,{scene:T.Group;animations:T.AnimationClip[]}>();
export function ball(parent:T.Object3D,c:number|T.Material,x:number,y:number,z:number,a:number,b:number,d:number,kind=''){
 const m=new T.Mesh(sphere,typeof c==='number'?mat(c,kind):c);m.position.set(x,y,z);m.scale.set(a,b,d);m.castShadow=true;parent.add(m);return m;
}
export function box(parent:T.Object3D,c:number|T.Material,x:number,y:number,z:number,a:number,b:number,d:number,kind=''){
 const m=new T.Mesh(rounded,typeof c==='number'?mat(c,kind):c);m.position.set(x,y,z);m.scale.set(a,b,d);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
export function spike(parent:T.Object3D,c:number,x:number,y:number,z:number,a:number,b:number,d:number){
 const m=new T.Mesh(cone,mat(c));m.position.set(x,y,z);m.scale.set(a,b,d);m.castShadow=true;parent.add(m);return m;
}
export function tube(parent:T.Object3D,c:number,pts:number[][],r:number){
 const geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p as [number,number,number]))),18,r,8,false);custom.add(geo);
 const m=new T.Mesh(geo,mat(c));m.castShadow=true;parent.add(m);return m;
}
function group(parent:T.Object3D,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
// Batch only siblings so animated joints retain their own transforms.
function batchActor(root:T.Group):T.BufferGeometry[]{
 const owned:T.BufferGeometry[]=[];
 function visit(parent:T.Object3D){
  for(const child of [...parent.children])if(!(child instanceof T.Mesh))visit(child);
  const byMaterial=new Map<T.Material,T.Mesh[]>();
  for(const child of parent.children)if(child instanceof T.Mesh&&!Array.isArray(child.material)){
   const list=byMaterial.get(child.material)||[];list.push(child);byMaterial.set(child.material,list);
  }
  for(const [material,list] of byMaterial){
   if(list.length<2)continue;
   const parts=list.map(mesh=>{
    mesh.updateMatrix();const geo=mesh.geometry.clone();geo.applyMatrix4(mesh.matrix);
    for(const key of Object.keys(geo.attributes))if(!['position','normal','uv'].includes(key))geo.deleteAttribute(key);
    if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));
    return geo;
   });
   const merged=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());
   if(!merged)continue;
   owned.push(merged);const mesh=new T.Mesh(merged,material);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
   for(const old of list){parent.remove(old);if(custom.has(old.geometry)){old.geometry.dispose();custom.delete(old.geometry);}}
  }
 }
 visit(root);return owned;
}
export interface Actor {root:T.Group; update:(t:number,speed:number,air:number,wave:number)=>void; dispose:()=>void}
export function makeActor(id:HeroId):Actor {
 const customRoot=overrides.get(id);
 if(customRoot){
  const root=new T.Group(),model=cloneSkeleton(customRoot.scene);root.add(model);
  const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3());
  const scale=1.8/Math.max(size.y,.01);model.scale.setScalar(scale);
  model.position.y=-bounds.min.y*scale;model.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;}});
  const mixer=new T.AnimationMixer(model);
  const idle=customRoot.animations.find(c=>/idle|stand/i.test(c.name))??customRoot.animations[0];
  const walk=customRoot.animations.find(c=>/walk|run/i.test(c.name));
  const idleAction=idle?mixer.clipAction(idle):undefined,walkAction=walk?mixer.clipAction(walk):undefined;
  let current=idleAction,previous=0;current?.play();
  return {root,update(t,speed,air){
   const next=speed>.1&&walkAction?walkAction:idleAction;
   if(next!==current){next?.reset().play();if(current&&next)current.crossFadeTo(next,.2,false);current=next;}
   mixer.update(previous?Math.min(.05,Math.max(0,t-previous)):0);previous=t;
   model.position.y=-bounds.min.y*scale+Math.abs(Math.sin(t*8))*.025*Math.min(1,speed)+air*.015;
  },dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);}};
 }

 const root=new T.Group(),body=group(root),head=group(body,0,1.15,0),arms:T.Group[]=[],legs:T.Group[]=[],eyes:T.Group[]=[];
 const skin=0xf2be98,hair=id==='bibi'?0x252333:0x984c32,cloth=id==='bibi'?0xf8c541:0x75b94e,trim=id==='bibi'?0xa55cbc:0x38814f;
 let tail:T.Group|undefined,extra:T.Group|undefined;
 const human=['bibi','bobi','fi','santa','alfej','dzhemail'].includes(id);
 if(human){
  const old=['santa','alfej','dzhemail'].includes(id),female=id==='bibi'||id==='fi';
  const h=old?0xd9d3bb:id==='fi'?0x7e4a9c:hair,shirt=id==='bibi'?cloth:id==='bobi'?cloth:id==='fi'?0x9965bb:0xb95246;
  ball(body,shirt,0,.98,0,.29,.33,.19,'fabric');
  if(female){const m=new T.Mesh(new T.CylinderGeometry(.22,.37,.40,24),mat(shirt,'fabric'));custom.add(m.geometry);m.position.y=.83;m.scale.z=.72;m.castShadow=true;body.add(m);ball(body,trim,.14,.83,.17,.065,.07,.025);}
  else {ball(body,0x456b9c,0,.77,0,.23,.17,.15,'fabric');if(id==='bobi')for(let j=0;j<3;j++)box(body,trim,0,.91+j*.105,.157,.40,.035,.04,'fabric');}
  ball(body,skin,0,1.19,0,.095,.12,.095);
  ball(head,h,0,.33,-.05,.33,.36,.29);
  ball(head,skin,0,.29,.055,.285,.30,.25);
  for(const side of [-1,1]){
   ball(head,skin,side*.28,.28,.0,.07,.09,.06);
   const eye=group(head,side*.112,.31,.268);eyes.push(eye);
   ball(eye,0xfff4e5,0,0,0,.092,.113,.043);
   ball(eye,mat(id==='bibi'?0x328fb9:0x628747,'metal'),0,0,.035,.052,.076,.027);
   ball(eye,0x242033,0,0,.054,.027,.049,.014);
   ball(eye,mat(0xffffff,'',.5),-.018,.042,.067,.016,.019,.009);
   ball(head,0xe89682,side*.18,.20,.243,.062,.028,.019);
   const brow=ball(head,h,side*.115,.45,.26,.09,.024,.028);brow.rotation.z=side*-.15;
  }
  ball(head,skin,0,.25,.31,.048,.043,.05);
  tube(head,0xa55750,[[-.06,.16,.282],[0,.135,.295],[.06,.16,.282]],.014);
  for(let i=0;i<4;i++){const lock=ball(head,h,-.21+i*.13,.51,.14,.12,.11,.17);lock.rotation.z=-.5;}
  if(id==='bobi'){
   ball(head,0x548a56,0,.58,-.035,.32,.13,.29);
   ball(head,0x6fa467,0,.53,.23,.28,.045,.19);
   box(body,0x9c693d,0,.92,-.18,.35,.38,.17,'fabric');
   for(const side of [-1,1])box(body,0x8a663f,side*.18,1.02,.13,.045,.22,.035,'fabric');
  }
  if(id==='bibi'){extra=group(head,0,.65,-.13);ball(extra,trim,0,0,0,.11,.09,.11);ball(extra,h,.02,.10,-.10,.17,.20,.16);ball(extra,h,.05,-.03,-.18,.13,.18,.12);
   for(const side of [-1,1]){const bow=ball(head,trim,side*.075,.61,-.02,.085,.058,.05);bow.rotation.z=side*.4;}
   for(let j=0;j<3;j++)ball(body,0xffe49b,0,1.08-j*.09,.18,.022,.022,.018);
  }
  if(id==='fi'){spike(head,0x70428c,0,.73,0,.28,.35,.28);}
  if(id==='santa'){ball(head,0xf1e6d4,0,.08,.22,.24,.18,.13);ball(head,0xb95246,0,.60,0,.33,.14,.29);}
  if(old&&id!=='santa')ball(head,h,0,.06,.22,.16,.12,.10);
  for(const side of [-1,1]){
   const arm=group(body,side*.255,1.12,0);arms.push(arm);
   ball(arm,shirt,side*.035,-.14,0,.096,.19,.105,'fabric');
   const elbow=group(arm,side*.065,-.26,0);elbow.rotation.x=-.08;
   ball(elbow,female?shirt:skin,0,-.10,0,.067,.14,.073,female?'fabric':'');
   ball(elbow,skin,0,-.23,.015,.071,.086,.065);
   ball(elbow,skin,-side*.05,-.21,.052,.03,.055,.034);
   const leg=group(body,side*.115,.77,0);legs.push(leg);
   ball(leg,female?trim:0x456b9c,0,-.24,0,.09,.29,.103,'fabric');
   if(id==='bibi')for(let j=0;j<3;j++)ball(leg,0xe8b9e4,0,-.12-j*.13,0,.092,.033,.105);
   ball(leg,female?trim:0x456b9c,0,-.56,0,.075,.17,.083,'fabric');
   box(leg,female?0x7953a0:0x43834d,0,-.685,.055,.20,.16,.36);
   ball(leg,0xffefd6,0,-.68,.205,.087,.065,.078);
   for(let j=0;j<2;j++)box(leg,0xf5d8a6,0,-.59,.095+j*.048,.115,.025,.025);
  }
 } else if(id==='r1'){
  body.position.y=.03;
  box(body,mat(0xe9f4f4,'metal'),0,.76,0,.57,.62,.40);
  head.position.y=1.13;box(head,mat(0xe9f4f4,'metal'),0,.20,0,.69,.43,.42);
  box(head,0x1d3849,0,.21,.205,.58,.26,.10);
  const eye=group(head,0,.21,.265);eyes.push(eye);
  for(const s of [-1,1])ball(eye,mat(0x66e5e9,'',1.3),s*.13,0,0,.073,.09,.025);
  tube(head,0x538d9b,[[0,.41,0],[0,.54,0],[.10,.65,0]],.025);
  ball(head,mat(0xf6ca65,'',.7),.10,.65,0,.075,.075,.075);
  for(const s of [-1,1]){const a=group(body,s*.33,.97,0);arms.push(a);ball(a,0x73b8c0,0,-.12,0,.10,.17,.10,'metal');ball(a,0xe3edef,0,-.28,0,.09,.09,.09);
   const l=group(body,s*.16,.49,0);legs.push(l);ball(l,0x508b99,0,-.20,0,.09,.22,.10,'metal');box(l,0xc1d9db,0,-.40,.05,.19,.16,.28);}
 } else {
  const palette:Record<string,number>={zhizhi:0xeeb547,daro:0x71b775,zazi:0x4eb9b6,zina:0xf0b746,zik:0xa78ad3,zuf:0x76a8db,zuli:0xeb92bc,bocko:0xa57950,vera:0xd77a3e,leona:0xe8ae4e,kuki:0xab805f,gogo:0xe9f4fa,wolfie:0x849db1,frog:0x64b86c,turtle:0x85b562};
  const c=palette[id]??0x60b7a5, giraffe=id==='zhizhi',dino=id==='daro',snow=id==='gogo',frog=id==='frog',turtle=id==='turtle';
  const h=giraffe?1.65:snow?1.0: .95;
  head.position.y=h;
  if(giraffe){
   ball(body,mat(c,'spots'),0,.76,0,.34,.32,.24);
   ball(body,mat(c,'spots'),0,1.23,0,.16,.48,.16);
   head.position.y=1.65;
   tail=group(body,0,.78,-.17);tube(tail,0xc78b3f,[[0,0,0],[0,-.13,-.28],[.04,-.29,-.34]],.035);
   ball(tail,0x9f6431,.04,-.29,-.34,.07,.09,.07);
   ball(head,c,0,.10,.04,.27,.23,.28,'spots');
   ball(head,0xf3ca78,0,.04,.27,.22,.15,.20);
   for(const s of [-1,1]){ball(head,c,s*.26,.18,0,.16,.075,.08);tube(head,0xac7838,[[s*.11,.26,0],[s*.13,.40,0]],.035);ball(head,0x986439,s*.13,.41,0,.058,.058,.058);}
  } else {
   ball(body,c,0,.68,0,turtle?.36:.36,snow?.43:.34,turtle?.35:.28);
   if(snow){ball(body,c,0,.35,0,.43,.36,.40);box(body,0xe86e63,0,.94,0,.51,.11,.43,'fabric');}
   if(turtle){ball(body,0x517b42,0,.72,-.18,.40,.35,.26,'spots');}
   head.position.y=1.0;
   ball(head,c,0,.22,0,frog?.37:.31,.30,.26);
   if(snow){spike(head,0xf09a48,0,.19,.31,.075,.2,.075).rotation.x=Math.PI/2;box(head,0x385771,0,.49,0,.47,.16,.43);}
   if(dino){ball(head,c,0,.15,.24,.26,.16,.20);tail=group(body,0,.62,-.20);tube(tail,c,[[0,0,0],[0,-.06,-.38],[.06,.12,-.62]],.13);for(let j=0;j<4;j++)spike(body,0xf0cb70,0,.98-j*.04,-j*.12,.085,.18,.085);}
   if(['zazi','zina','zik','zuf','zuli'].includes(id)){
    for(const side of [-1,1]){
     const ear=ball(head,c,side*.29,.26,0,.11,id==='zina'?.19:.10,.09);ear.rotation.z=side*-.25;
    }
    if(id==='zuf')for(const side of [-1,1]){const lid=ball(head,c,side*.125,.32,.26,.09,.045,.03);lid.rotation.z=side*.12;}
    extra=group(head,0,.47,0);tube(extra,c,[[0,0,0],[.04,.16,0],[0,.25,0]],.035);ball(extra,0xffdf89,0,.25,0,.085,.085,.085);}
   if(id==='bocko')for(let row=0;row<3;row++)for(let j=-2;j<=2;j++){
    const q=spike(body,0x755039,j*.115,.91-row*.13,-.10-row*.09,.09,.21,.09);q.rotation.x=-.5;
   }
   if(id==='vera'){tail=group(body,0,.65,-.17);tube(tail,c,[[0,0,0],[0,.08,-.27],[0,.36,-.43],[0,.54,-.27],[0,.45,-.15]],.15);}
   if(['bocko','vera','leona','kuki','wolfie'].includes(id)){for(const s of [-1,1]){const e=spike(head,c,s*.22,.49,0,.10,.20,.09);e.rotation.z=-s*.2;}
    if(!tail){tail=group(body,0,.67,-.22);ball(tail,c,0,.10,-.25,.15,.29,.15);}}
  }
  const eyeY=giraffe?.17:.25;
  for(const s of [-1,1]){
   const eye=group(head,s*.125,eyeY,.235);eyes.push(eye);
   ball(eye,0xffefdb,0,0,0,.096,.115,.048);ball(eye,0x42334a,0,0,.036,.052,.076,.026);
   ball(eye,mat(0xffffff,'',.3),-.016,.037,.056,.017,.020,.01);
   if(!giraffe)ball(head,0xf0a891,s*.20,.13,.206,.06,.03,.025);
  }
  if(!snow)tube(head,0x895349,[[-.07,.095,.24],[0,.072,.26],[.07,.095,.24]],.014);
  for(const s of [-1,1]){
   const a=group(body,s*.32,.83,0);arms.push(a);ball(a,c,0,-.12,0,.10,.20,.10);ball(a,c,0,-.29,0,.10,.10,.10);
   const l=group(body,s*.16,.46,0);legs.push(l);ball(l,c,0,-.18,0,.10,.21,.11);ball(l,c,0,-.38,.055,.14,.09,.19);
  }
 }
 const batched=batchActor(root);
 const baseHead=head.rotation.y;
 return {root,update(t,speed,air,wave){
  const phase=t*(3+speed*5),walk=Math.min(1,speed);
  body.position.y=.015*Math.sin(t*3)+Math.abs(Math.sin(phase))*.035*walk+Math.max(0,air)*.03;
  body.scale.set(1+Math.max(0,air)*.025,1-Math.max(0,air)*.04,1);
  legs.forEach((l,i)=>l.rotation.x=Math.sin(phase+i*Math.PI)*.62*walk);
  arms.forEach((a,i)=>{a.rotation.x=Math.sin(phase+i*Math.PI)*.48*walk;a.rotation.z=(i?1:-1)*(.08+(i===1?wave*.95:0));});
  head.rotation.y=baseHead+Math.sin(t*1.3)*.045;head.rotation.z=Math.sin(t*1.8)*.025;
  const blink=(t%4.7)>4.52?.10:1;eyes.forEach(e=>e.scale.y=blink);
  if(tail)tail.rotation.y=Math.sin(t*(3+speed*3))*.27;
  if(extra)extra.rotation.z=Math.sin(t*2)*.045;
 },dispose(){
  batched.forEach(g=>g.dispose());
  root.traverse(o=>{if(o instanceof T.Mesh&&custom.has(o.geometry)){o.geometry.dispose();custom.delete(o.geometry);}});
 }};
}
// Optional same-origin or CORS-enabled GLB override. A failed load leaves the built-in model intact.
export async function loadCharacterModel(id:HeroId,url:string):Promise<void>{
 const gltf=await new GLTFLoader().loadAsync(url);overrides.set(id,{scene:gltf.scene,animations:gltf.animations});
}
export function hasCustomModel(id:HeroId){return overrides.has(id);}
export function customModel(id:HeroId){return overrides.get(id)?.scene.clone(true);}
export function disposeModels(){sphere.dispose();rounded.dispose();cone.dispose();cylinder.dispose();for(const g of custom)g.dispose();custom.clear();}
