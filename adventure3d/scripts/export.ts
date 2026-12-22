import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {makeActor} from '../src/models';
import {createWorld} from '../src/world';
import {allHeroes,zoneIds} from '../src/rules';
async function write(group:T.Group,path:string,animations:T.AnimationClip[]=[]){
 group.updateMatrixWorld(true);
 const data=await new GLTFExporter().parseAsync(group,{binary:true,animations,onlyVisible:true}) as ArrayBuffer;
 const bytes=new Uint8Array(data);
 let str='';for(let i=0;i<bytes.length;i+=32768)str+=String.fromCharCode(...bytes.subarray(i,i+32768));
 await (window as any).writeAsset(path,btoa(str));
}
(window as any).run=async(which:string)=>{
 if(which==='Characters')for(const id of allHeroes){
  const actor=makeActor(id),nodes:T.Object3D[]=[];
  actor.root.traverse(n=>{if(n.name&&n!==actor.root)nodes.push(n)});
  const clips=['Idle','Walk','Wave'].map((name,index)=>{
   const duration=index===1?Math.PI/4:4.7,times=Array.from({length:49},(_,i)=>duration*i/48);
   const tracks:T.KeyframeTrack[]=[];
   for(const n of nodes){
    const q:number[]=[],pos:number[]=[],scale:number[]=[];
    for(const t of times){
     actor.update(t,index===1?1:0,0,index===2?Math.sin(Math.PI*t/duration)**2*(.9+.28*Math.sin(9*t)):0);
     q.push(...n.quaternion.toArray());pos.push(...n.position.toArray());scale.push(...n.scale.toArray());
    }
    for(const [a,size] of [[q,4],[pos,3],[scale,3]] as const)for(let j=0;j<size;j++)a[a.length-size+j]=a[j];
    tracks.push(new T.QuaternionKeyframeTrack(n.name+'.quaternion',times,q),new T.VectorKeyframeTrack(n.name+'.position',times,pos),new T.VectorKeyframeTrack(n.name+'.scale',times,scale));
   }
   return new T.AnimationClip(name,duration,tracks);
  });
  actor.update(0,0,0,0);await write(actor.root,'Characters/'+id+'.glb',clips);actor.dispose();
 }
 else for(const id of zoneIds){
  const w=createWorld(id);w.group.name=id;
  for(const p of w.people)p.actor.root.removeFromParent();
  for(const p of w.pickups)p.group.removeFromParent();
  await write(w.group,'Worlds/'+id+'.glb');w.dispose();
 }
}
