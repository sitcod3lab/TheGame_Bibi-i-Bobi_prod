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
  for(const child of parent.children)if(child instanceof T.Mesh&&child.geometry.hasAttribute("uv")&&!Array.isArray(child.material)){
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
 const skin=0xffc2ac,hair=id==='bibi'?0x252333:0x824029,cloth=id==='bibi'?0xffad19:0x18b2ad,trim=id==='bibi'?0x724c92:0x38814f;
 let tail:T.Group|undefined,extra:T.Group|undefined;
 const human=['bibi','bobi','fi','santa','alfej','dzhemail'].includes(id);
 if(human){
  const old=['santa','alfej','dzhemail'].includes(id),female=id==='bibi'||id==='fi';
  const h=old?0xd9d3bb:id==='fi'?0x7e4a9c:hair,shirt=id==='bibi'?cloth:id==='bobi'?cloth:id==='fi'?0x9965bb:0xb95246;
  ball(body,shirt,0,.98,0,.29,.33,.19,'fabric');
  if(female){const m=new T.Mesh(new T.CylinderGeometry(.22,.37,.40,24),mat(shirt,'fabric'));custom.add(m.geometry);m.position.y=.83;m.scale.z=.72;m.castShadow=true;body.add(m);ball(body,trim,.14,.83,.17,.065,.07,.025);}
  else {ball(body,0x456b9c,0,.77,0,.23,.17,.15,'fabric');if(id==='bobi')for(let j=0;j<3;j++){
    const y=.884+j*.10,k=Math.sqrt(1-((y-.98)/.33)**2);
    tube(body,0x106788,Array.from({length:13},(_,i)=>{const a=(i-6)*.153;return [.29*k*Math.sin(a),y,.19*k*Math.cos(a)];}),.017);
   }}
  ball(body,skin,0,1.19,0,.095,.12,.095);
  const lead=id==='bibi'||id==='bobi';
  ball(head,h,0,.334,-.062,.316,.341,.298);
  ball(head,skin,0,.29,.055,.295,.307,.25);
  for(const side of [-1,1]){
   ball(head,skin,side*.28,.265,.0,.071,.083,.065);
   const eye=group(head,side*.115,.299,.266);eyes.push(eye);
   eye.rotation.y=side*.22;
   ball(eye,0xfffcf5,0,0,0,.094,.105,.043);
   ball(eye,mat(id==='bibi'?0x169ee5:0x43a26f,'iris'),-side*.009,-.006,.036,.064,.070,.022);
   ball(eye,0x15203c,-side*.009,-.006,.052,.043,.049,.012);
   ball(eye,mat(0xffffff,'',.8),-.024,.02,.066,.016,.017,.009);
   ball(eye,mat(0xffffff,'',.8),.012,-.029,.066,.008,.008,.005);
   const cheek=ball(head,0xff9587,side*.19,.193,.226,.047,.032,.011);cheek.rotation.y=side*.66;cheek.rotation.x=.37;
   tube(head,h,[[side*.048,.439,.264],[side*.104,.466,.244],[side*.159,.455,.222],[side*.18,.435,.204]],.007);
  }
  ball(head,0xf5ac8b,0,.229,.297,.027,.021,.023);
  // Project the smile onto the ellipsoid so the corners follow the cheeks.
  function smileBand(col:number,w:number,yt:(u:number)=>number,yb:(u:number)=>number,d:number){
   const v:number[]=[],ix:number[]=[];
   for(let j=0;j<=24;j++){
    const u=j/12-1,x=w*u;
    for(const y of [yt(u),yb(u)])v.push(x,y,.055+.25*Math.sqrt(Math.max(0,1-(x/.295)**2-((y-.29)/.307)**2))+d);
    const k=2*j;if(j)ix.push(k-2,k-1,k,k,k-1,k+1);
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals();custom.add(geo);head.add(new T.Mesh(geo,mat(col)));
  }
  smileBand(0x661f38,.116,u=>.163+.026*u*u,u=>.087+.102*u*u,.005);
  smileBand(0xfffbec,.097,u=>.16+.019*u*u,u=>.139+.04*u*u,.008);
  smileBand(0xff646b,.061,u=>.119-.004*u*u,u=>.092+.023*u*u,.009);
  function curl(parent:T.Group,pts:number[][],width:number,depth:number){
   const curve=new T.CatmullRomCurve3(pts.map(([x,y,z])=>new T.Vector3(x,y,z)));
   const geo=new T.TubeGeometry(curve,26,1,14,false),p=geo.attributes.position;
   for(let i=0;i<p.count;i++){
    const t=Math.floor(i/15)/26,c=curve.getPointAt(t),r=.008+Math.pow(Math.sin(Math.PI*t),.73)*(1.3-.69*t);
    p.setXYZ(i,c.x+(p.getX(i)-c.x)*width*r,c.y+(p.getY(i)-c.y)*width*r,c.z+(p.getZ(i)-c.z)*depth*r);
   }
   geo.computeVertexNormals();custom.add(geo);const mesh=new T.Mesh(geo,mat(h));mesh.castShadow=true;parent.add(mesh);
  }
  if(lead){
   curl(head,[[.21,.524,.113],[.087,.575,.166],[-.126,.549,.183],[-.255,.439,.109]],.056,.062);
   if(id==='bobi'){
    curl(head,[[-.06,.561,0],[.096,.714,0],[.044,.887,.008],[-.076,.933,.016]],.088,.093);
    curl(head,[[.04,.603,.029],[-.099,.744,.025],[-.219,.768,.006]],.061,.061);
    curl(head,[[.06,.595,.005],[.201,.69,-.012],[.225,.79,-.038]],.047,.055);
   }
  }else for(let i=0;i<4;i++)ball(head,h,-.21+i*.13,.51,.14,.12,.11,.17).rotation.z=-.5;
  if(id==='bobi'){
   box(body,0x9c693d,0,.92,-.18,.35,.38,.17,'fabric');
   for(const side of [-1,1])box(body,0x8a663f,side*.18,1.02,.13,.045,.22,.035,'fabric');
  }
  if(id==='bibi'){extra=group(head,0,.65,-.13);ball(extra,trim,0,0,0,.11,.09,.11);curl(extra,[[0,-.04,0],[-.146,.133,-.043],[-.344,.164,-.085],[-.42,.325,-.067]],.126,.123);
   curl(extra,[[0,0,.008],[-.175,.062,.014],[-.3,.072,-.025],[-.38,.115,.008]],.069,.084);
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
   if(id==='bibi')for(let j=0;j<3;j++)ball(leg,0xf4aa8a,0,-.12-j*.13,0,.092,.033,.105);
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
  const palette:Record<string,number>={zhizhi:0xffc537,daro:0x71b775,zazi:0x4eb9b6,zina:0xf0b746,zik:0xa78ad3,zuf:0x76a8db,zuli:0xeb92bc,bocko:0xa57950,vera:0xd77a3e,leona:0xe8ae4e,kuki:0xab805f,gogo:0xe9f4fa,wolfie:0x849db1,frog:0x64b86c,turtle:0x85b562};
  const c=palette[id]??0x60b7a5, giraffe=id==='zhizhi',dino=id==='daro',snow=id==='gogo',frog=id==='frog',turtle=id==='turtle';
  const h=giraffe?1.65:snow?1.0: .95;
  head.position.y=h;
  if(giraffe){
   ball(body,mat(c,'spots'),0,.737,0,.347,.346,.261);
   ball(body,mat(c,'spots'),0,1.23,0,.16,.48,.16);
   head.position.y=1.65;
   tail=group(body,0,.78,-.17);tube(tail,0xc78b3f,[[0,0,0],[0,-.13,-.28],[.04,-.29,-.34]],.035);
   ball(tail,0x9f6431,.04,-.29,-.34,.07,.09,.07);
   ball(head,c,0,.10,.04,.27,.23,.28,'spots');
   ball(head,0xffb671,0,.04,.27,.22,.15,.20);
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
  if(!snow&&!giraffe)tube(head,0x713046,[[-.07,.095,.24],[0,.072,.26],[.07,.095,.24]],.014);
  for(const s of [-1,1]){
   const a=group(body,s*.32,.83,0);arms.push(a);ball(a,c,0,-.12,0,.10,.20,.10);ball(a,c,0,-.29,0,.10,.10,.10);
   const l=group(body,s*.16,.46,0);legs.push(l);ball(l,c,0,-.158,0,.106,.244,.113);ball(l,c,0,-.38,.055,.14,.09,.19);
  }
 }
 root.name=id;body.name='Body';head.name='Head';
 arms.forEach((a,i)=>a.name='Arm'+i);legs.forEach((a,i)=>a.name='Leg'+i);eyes.forEach((a,i)=>a.name='Eye'+i);
 if(tail)tail.name='Tail';if(extra)extra.name='Crest';
 const cream=0xffe5ac,ink=0x362331;
 if(human){
  head.scale.setScalar(1.19);
  for(const s of [-1,1]){
   ball(head,0xe79b7a,s*.298,.275,.041,.035,.054,.025);
   
   if(id==='bibi'||id==='fi')tube(head,ink,[[s*.18,.36,.25],[s*.203,.377,.239],[s*.208,.399,.232]],.005);
   const shoe=legs[s<0?0:1];box(shoe,0xfff1db,0,-.735,.053,.209,.055,.37);
   ball(body,cream,s*.081,1.174,.138,.095,.055,.043,'fabric').rotation.z=s*.3;
  }
  if(id==='bibi'){
   for(const s of [-1,1]){
    const ribbon=ball(head,0xc75195,s*.105,.635,.073,.117,.079,.059,'fabric');ribbon.rotation.z=s*.32;
    tube(head,0x3b3044,[[s*.20,.533,.216],[s*.27,.452,.145],[s*.28,.31,.082]],.038);
   }
   ball(head,0xffbe42,0,.639,.116,.053,.054,.047);
   for(let i=0;i<5;i++){let a=i*1.2566;ball(body,0xfff4da,.14+.047*Math.cos(a),.83+.047*Math.sin(a),.196,.027,.027,.021);}
   ball(body,0xffae28,.14,.83,.21,.026,.026,.02);
   const hem=new T.Mesh(new T.CylinderGeometry(.361,.373,.032,40,1,true),mat(0xca589b,'fabric'));custom.add(hem.geometry);hem.position.y=.65;hem.scale.z=.73;body.add(hem);
  }
  if(id==='bobi'){
   box(body,0xb2753e,0,.89,-.278,.28,.195,.072,'wood');box(body,0xe3a957,0,.957,-.32,.28,.069,.025);
   box(body,0xefd38f,0,.92,-.346,.047,.067,.023,'metal');
   
  }
  if(id==='dzhemail'){ball(head,0xe7a42c,0,.55,0,.36,.24,.33);ball(head,0xfbca54,0,.51,.036,.397,.045,.38);ball(head,0x314052,0,.635,.312,.112,.112,.047);ball(head,mat(0xffe092,'',.8),0,.635,.352,.079,.079,.027);}
  if(id==='alfej')for(const s of [-1,1]){const pts=Array.from({length:17},(_,i)=>[s*.115+.105*Math.cos(i*Math.PI/8),.31+.115*Math.sin(i*Math.PI/8),.344]);tube(head,0x976d43,pts,.012);}
  if(id==='fi')ball(head,0x5f3879,0,.55,0,.46,.045,.41);
  if(id==='santa'){spike(head,0xc93933,.02,.785,0,.28,.39,.26);ball(head,0xffefd6,.02,.99,0,.088,.088,.088);}
 } else if(id==='r1'){
  box(body,ink,0,.8,.2,.36,.21,.045);
  for(let i=0;i<4;i++)box(body,mat(i===3?0xffbb47:0x63ede0,'',.7),-.113+i*.075,.8,.23,.044,.116,.017);
  for(const s of [-1,1])ball(head,0x4c909e,s*.348,.203,0,.063,.121,.126,'metal');
 }else{
  const animal=['vera','leona','kuki','wolfie','bocko'].includes(id);
  if(animal){
   for(const s of [-1,1]){
    ball(head,cream,s*.062,.111,.232,.095,.072,.067);
    if(id==='kuki')ball(head,0x64402e,s*.297,.26,.023,.097,.205,.118).rotation.z=s*.32;
    if(id==='leona')ball(head,0xf7c975,s*.225,.427,.02,.116,.117,.071);
   }
   ball(head,ink,0,.163,.289,.059,.043,.034);
  }
  if(id==='zhizhi'){
   for(const s of [-1,1])ball(head,0xb0683f,s*.087,.082,.447,.023,.016,.018);
   tube(head,0x85452f,[[-.088,.012,.443],[0,-.018,.458],[.088,.012,.443]],.009);
   for(let i=0;i<7;i++)ball(body,0xa45630,0,1+i*.103,-.146,.061,.08,.055);
  }else if(id==='gogo'){for(let i=0;i<3;i++)ball(body,ink,0,.78-i*.17,.285+i*.055,.041,.041,.041);}
  else if(id!=='turtle')ball(body,cream,0,.626,.207,.246,.252,.091,'fabric');
  if(id==='daro')for(const s of [-1,1]){ball(head,0x3d814f,s*.088,.188,.425,.024,.018,.017);spike(head,cream,s*.104,.051,.367,.029,.076,.03).rotation.x=Math.PI;}
  if(['zazi','zina','zik','zuf','zuli'].includes(id)){
   const k=['zazi','zina','zik','zuf','zuli'].indexOf(id);
   for(let i=0;i<=k;i++){let x=(i-k/2)*.066;ball(body,0x695289,x,.65,.298,.023,.027,.017);}
   for(const s of [-1,1])ball(head,0xffdda2,s*.308,.265,.064,.057,.069,.046);
   if(k===1||k===4)for(const s of [-1,1])ball(head,k===1?0xf06481:0x9648ad,.15+s*.058,.492,.164,.071,.044,.046).rotation.z=s*.34;
   if(k===2)for(let i=0;i<3;i++)spike(head,0x76569e,-.077+i*.077,.545,.088,.056,.135,.069);
  }
 }
 const batched=batchActor(root);
 const baseHead=head.rotation.y;
 return {root,update(t,speed,air,wave){
  const phase=t*(3+speed*5),walk=Math.min(1,speed);
  body.position.y=.015*Math.sin(t*3)+Math.abs(Math.sin(phase))*.035*walk+Math.max(0,air)*.03;
  body.scale.set(1+Math.max(0,air)*.025,1-Math.max(0,air)*.04,1);
  legs.forEach((l,i)=>l.rotation.x=Math.sin(phase+i*Math.PI)*.62*walk);
  arms.forEach((a,i)=>{a.rotation.x=-Math.sin(phase+i*Math.PI)*.48*walk;a.rotation.z=(i?1:-1)*(.08+(i===1?wave*.95:0));});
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
