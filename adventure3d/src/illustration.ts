import * as T from 'three';
import {ball} from './models';
import {mat} from './materials';
import type {ZoneId} from './rules';

export function storyGrove(p:T.Group,id:ZoneId,H:(x:number,z:number)=>number){
 const snow=id==='snow',alien=id==='zaz',forest=id==='forest',lake=id==='ohrid';
 if(!(forest||lake||snow||alien))return;
 const bark=alien?0x563e85:0x794035;
 const shades=alien?[0x59368a,0x8858be,0xee80cc]:snow?[0x325675,0x79b6ca,0xe7ffff]:[0x105862,0x058e78,0x57bb61];
 function branch(points:number[][],radius:number){
  const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
  const geo=new T.TubeGeometry(curve,12,1,10),pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
   const t=Math.floor(i/11)/12,c=curve.getPointAt(t),r=radius*(1-.81*t+.52*Math.exp(-16*t));
   pos.setXYZ(i,c.x+(pos.getX(i)-c.x)*r,c.y+(pos.getY(i)-c.y)*r,c.z+(pos.getZ(i)-c.z)*r);
  }
  geo.computeVertexNormals();const m=new T.Mesh(geo,mat(bark,'wood'));m.castShadow=true;p.add(m);
 }
 for(const side of [-1,1]){
  const x=side*6,z=12,y=H(x,z);
  branch([[x,y-.18,z],[x+.4*side,y+1.55,z],[x-.38*side,y+3.2,z],[x-1.96*side,y+4.31,z-.15]],.62);
  branch([[x+.19*side,y+1.93,z],[x+1.34*side,y+3.6,z],[x+1.22*side,y+5,z]],.32);
  branch([[x-.2*side,y+3,z],[x-1.94*side,y+3.25,z],[x-2.54*side,y+4,z]],.19);
  for(let j=0;j<32;j++){
   const a=j*2.4,r=3.05*Math.sqrt(j/32),xx=x+Math.sin(a)*r-side*.85,zz=z+Math.cos(a)*r*.64;
   const yy=y+4.98-.31*r+.38*Math.sin(j*5);
   ball(p,shades[j%3],xx,yy,zz,1.41,.95,1.22);
  }
  for(let j=0;j<9;j++){
   const xx=x-side*(.35+j*.33),top=y+3.98+.15*Math.cos(j),len=.45+.36*Math.sin(2*j);
   branch([[xx,top,z+.9],[xx+.08,top-len*.6,z+.87],[xx,top-len,z+.85]],.021);
   for(const s of [-1,1])ball(p,shades[1+j%2],xx+s*.083,top-len+.09*s,z+.86,.073,.151,.04).rotation.z=s*.69;
  }
 }
 for(let j=0;j<46;j++){
  let side=j%2?1:-1,x=side*(3.08+(j%11)*.68),z=9.1-Math.floor(j/11)*5+.41*Math.sin(j),h=.35+.39*(1+Math.cos(5*j));
  ball(p,shades[j%3],x,H(x,z)+.11,z,.83,h,.63);
 }
 // Reuse the same low-poly petal and leaf geometry across the meadow.
 let seed=720;
 function random(){seed=(seed*16807)%2147483647;return seed/2147483647;}
 const petal=new T.SphereGeometry(1,7,4);
 function oval(c:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,a:number){
  const m=new T.Mesh(petal,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.z=a;p.add(m);
 }
 for(let i=0;i<114;i++){
  const side=i%2?1:-1,z=i<42?12.3+random()*4.68:random()*32-16;
  const x=i<42?side*(1.78+random()*3.9):side*(3.1+random()*14);
  if((forest||lake)&&Math.hypot(x-7,z+5)<5.5)continue;
  const y=H(x,z),s=.65+random()*.9;
  for(let j=-2;j<=2;j++)oval(shades[1+Math.abs(j%2)],x+j*.09*s,y+.064*s,z,.068*s,.195*s,.047*s,-j*.51);
  if(snow||i%3===0)continue;
  const c=[0xff6551,0xffc229,0xfff6ca,0xff66a0,0xb48bef][i%5];
  for(let k=0;k<6;k++){
   const a=k*Math.PI/3;
   oval(c,x+.074*s*Math.sin(a),y+(.245+.074*Math.cos(a))*s,z,.043*s,.071*s,.036*s,-a);
  }
  oval(0xffac27,x,y+.245*s,z+.03*s,.058*s,.058*s,.044*s,0);
 }
}
