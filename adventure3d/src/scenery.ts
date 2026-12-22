import * as T from 'three';
import {mat} from './materials';
import type {ZoneId} from './rules';
import {ball} from './models';

export function scenery(root:T.Group,id:ZoneId,H:(x:number,z:number)=>number){
 const owned:(T.BufferGeometry|T.Material)[]=[];
 let seed=971+id.length*47;
 const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const back=new T.Group();root.add(back);
 const hills=new T.SphereGeometry(1,24,14);owned.push(hills);
 const colors:Record<ZoneId,number[]>={forest:[0x679b70,0x86ae72],garage:[0xb29472,0xc9aa82],zaz:[0x8b79bd,0x719fb5],dino:[0xb47451,0xc38e5d],ohrid:[0x65967e,0x879e76],mine:[0x8f80a5,0xa293b5],snow:[0xc4dce6,0xdbeaf0]};
 for(let i=0;i<18;i++){
  const a=i/18*Math.PI*2,r=32+rand()*5;
  const m=new T.Mesh(hills,mat(colors[id][i%2],'grain'));
  m.position.set(Math.cos(a)*r,-2.5,Math.sin(a)*r);
  m.scale.set(5+rand()*6,3+rand()*6,5+rand()*5);back.add(m);
 }
 if(id==='dino'){
  const geo=new T.CylinderGeometry(1.8,8,11,15,3);owned.push(geo);
  const volcano=new T.Mesh(geo,mat(0xa56d50,'stone'));volcano.position.set(-13,1,-34);back.add(volcano);
  const rim=new T.Mesh(new T.TorusGeometry(1.75,.28,8,24),mat(0xf1a558,'',.18));owned.push(rim.geometry);rim.rotation.x=Math.PI/2;rim.position.set(-13,6.6,-34);back.add(rim);
 }
 if(id==='zaz'){
  for(const [x,y,z,r,c] of [[-13,14,-38,4,0xe7a6d8],[11,10,-38,2.4,0xc6e3ed]]){
   const m=new T.Mesh(hills,mat(c,'grain',.14));m.position.set(x,y,z);m.scale.setScalar(r);back.add(m);
   const geo=new T.TorusGeometry(r*1.45,.12,8,48);owned.push(geo);
   const ring=new T.Mesh(geo,mat(0xe7c2e2,'',.12));ring.position.copy(m.position);ring.rotation.set(1.15,.2,.35);back.add(ring);
  }
 }
 // Instanced tufts add ground-level detail without one draw call per blade.
 const verts:number[]=[];
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2,dx=Math.cos(a),dz=Math.sin(a),px=-dz*.035,pz=dx*.035;
  verts.push(-px,0,-pz,px,0,pz,dx*.13,.22+(i%2)*.08,dz*.13);
 }
 const grassGeo=new T.BufferGeometry();grassGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));grassGeo.computeVertexNormals();owned.push(grassGeo);
 const grassMat=new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:1});owned.push(grassMat);
 const grass=new T.InstancedMesh(grassGeo,grassMat,950),dummy=new T.Object3D();
 let count=0;
 for(let i=0;i<950&&id!=="garage"&&id!=="mine";i++){
  const x=(rand()-.5)*42,z=(rand()-.5)*42;
  if(Math.abs(x-Math.sin(z*.18)*2)<1.8||Math.abs(x)<2&&z>8)continue;
  dummy.position.set(x,H(x,z)-.03,z);dummy.rotation.y=rand()*Math.PI*2;
  dummy.scale.setScalar(.55+rand()*.75);dummy.updateMatrix();grass.setMatrixAt(count,dummy.matrix);
  const palette=id==='snow'?[0xd6eaf2,0xb6d6df]:id==='zaz'?[0x9ca4d8,0x83c7be]:id==='dino'?[0xb1aa55,0x859849]:[0x6a9c4d,0x86b965];
  grass.setColorAt(count,new T.Color(palette[i%2]));count++;
 }
 grass.count=count;grass.receiveShadow=true;if(count)root.add(grass);
 const rippleGroup=new T.Group();root.add(rippleGroup);
 const ripples:T.Mesh[]=[];
 const water=id==='forest'?[8,-5,2.7]:id==='dino'?[8,-6,3.1]:id==='ohrid'?[7,-6,5]:id==='snow'?[7,-5,2.7]:null;
 if(water){
  const [x,z,r]=water,geo=new T.RingGeometry(.96,1,40);owned.push(geo);
  const m=new T.MeshBasicMaterial({color:0xc0eff0,transparent:true,opacity:.3,side:T.DoubleSide,depthWrite:false});owned.push(m);
  for(let i=0;i<3;i++){const o=new T.Mesh(geo,m);o.rotation.x=-Math.PI/2;o.position.set(x+Math.cos(i*2)*r*.35,H(x,z)+.105,z+Math.sin(i*2)*r*.35);rippleGroup.add(o);ripples.push(o);}
 }
 const butterflies:T.Group[]=[];
 if(id==='forest'||id==='ohrid'||id==='zaz'){
  for(let i=0;i<5;i++){
   const b=new T.Group();root.add(b);butterflies.push(b);
   for(const s of [-1,1]){
    const wing=ball(b,i%2?0xf1b2cf:0xffce70,s*.10,0,0,.12,.035,.14);
    wing.castShadow=false;
   }
   const body=ball(b,0x705743,0,0,0,.035,.04,.13);body.castShadow=false;
  }
 }
 return {animate(t:number){
  ripples.forEach((o,i)=>{const s=.13+((t*.24+i/3)%1)*.48;o.scale.set(s,s,1);});
  butterflies.forEach((b,i)=>{b.position.set(Math.sin(t*.48+i*2)*3+Math.cos(i*1.9)*7,1.1+Math.sin(t*1.7+i)*.22,Math.cos(t*.45+i)*3+Math.sin(i*1.9)*7);b.rotation.z=Math.sin(t*14+i)*.35;b.rotation.y=t*.6+i;});
 },dispose(){owned.forEach(o=>o.dispose());grass.dispose();}};
}
