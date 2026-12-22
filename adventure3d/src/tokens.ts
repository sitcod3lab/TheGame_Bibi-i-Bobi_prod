import * as T from 'three';
import {ball,box,spike,tube} from './models';
import {mat} from './materials';

export interface TokenResources {dispose:()=>void}
export function makeTokens(){
 const owned:(T.Texture|T.Material|T.BufferGeometry)[]=[];
 function label(text:string,large=false){
  const c=document.createElement('canvas');c.width=256;c.height=large?256:80;
  const g=c.getContext('2d')!;
  if(!large){g.fillStyle='#20434b';g.beginPath();g.roundRect(5,6,246,68,24);g.fill();g.strokeStyle='#f7d68c';g.lineWidth=4;g.stroke();}
  g.textAlign='center';g.textBaseline='middle';g.font=large?'900 166px system-ui':'750 42px system-ui';
  g.lineWidth=large?9:2;g.strokeStyle=large?'#79451d':'#20434b';g.strokeText(text,128,c.height/2+3);g.fillStyle=large?'#fff1ae':'#fff2d5';g.fillText(text,128,c.height/2+3);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;owned.push(tex);return tex;
 }
 function letter(p:T.Group,text:string){
  const tex=label(text,true),m=new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,depthWrite:false});
  const geo=new T.PlaneGeometry(.55,.55);owned.push(m,geo);
  for(const s of [-1,1]){const face=new T.Mesh(geo,m);face.position.z=s*.10;if(s<0)face.rotation.y=Math.PI;p.add(face);}
 }
 function tag(p:T.Group,text:string){
  const m=new T.SpriteMaterial({map:label(text),transparent:true,depthWrite:false});owned.push(m);
  const s=new T.Sprite(m);s.position.y=.55;s.scale.set(1.08,.34,1);p.add(s);
 }
 function picture(p:T.Group,word:string){
  const B=(c:number,x:number,y:number,z:number,a:number,b:number,d:number)=>ball(p,c,x,y,z,a,b,d);
  const Q=(c:number,x:number,y:number,z:number,a:number,b:number,d:number)=>box(p,c,x,y,z,a,b,d);
  switch(word){
   case 'Жаба':
    B(0x6bbd65,0,0,0,.29,.17,.22);
    for(const s of [-1,1]){B(0x6bbd65,s*.14,.14,.11,.11,.11,.10);B(0x233f39,s*.14,.17,.19,.044,.05,.036);B(0x8ac873,s*.24,-.10,-.09,.12,.09,.15);}break;
   case 'Жирафа':
    B(0xeab74a,0,-.06,0,.22,.14,.14);B(0xeab74a,0,.13,.04,.09,.25,.09);B(0xf4c35b,0,.31,.09,.14,.12,.15);
    for(const s of [-1,1]){B(0xa76c34,s*.07,.42,.08,.035,.06,.035);B(0x49382c,s*.075,.34,.20,.031,.034,.026);B(0xa76c34,s*.14,-.04,.10,.04,.04,.03);}break;
   case 'Желка':
    B(0x58894c,0,0,0,.24,.19,.26);B(0x92bc62,0,-.03,.26,.12,.11,.13);
    for(const s of [-1,1])for(const z of [-.14,.13])B(0x82ad59,s*.21,-.11,z,.10,.07,.09);break;
   case 'Жито':
    for(let i=-1;i<=1;i++){B(0x80a953,i*.09,-.10,0,.025,.23,.025);for(let j=0;j<3;j++)B(0xe7b75e,i*.09+(j%2?.025:-.025),.02+j*.075,0,.055,.065,.045);}break;
   case 'Желуд':
    B(0xb97638,0,-.06,0,.18,.22,.18);B(0x765332,0,.09,0,.20,.10,.20);B(0x765332,0,.20,0,.035,.08,.035);break;
   case 'Робот':
    Q(0x70aeba,0,-.08,0,.29,.30,.18);Q(0xe5f0ed,0,.16,0,.34,.20,.22);
    for(const s of [-1,1])B(0x328e9d,s*.075,.17,.115,.044,.055,.028);break;
   case 'Рачка':
    Q(0x9b714b,0,0,0,.38,.10,.10);B(0xe3b66b,-.18,0,0,.08,.10,.10);B(0xe3b66b,.18,0,0,.08,.10,.10);break;
   case 'Радио':
    Q(0xc18445,0,0,0,.43,.29,.18);B(0x355c6b,-.10,0,.10,.10,.10,.035);B(0xf1cf7e,.12,0,.11,.045,.045,.025);break;
   case 'Ѕвезда':{
    const shape=new T.Shape();for(let i=0;i<10;i++){let a=Math.PI/2+i*Math.PI/5,r=i%2?.13:.29;let x=Math.cos(a)*r,y=Math.sin(a)*r;i?shape.lineTo(x,y):shape.moveTo(x,y);}shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:true,bevelSize:.025,bevelThickness:.02,bevelSegments:2});owned.push(geo);const m=new T.Mesh(geo,mat(0xffcf64,'metal',.25));p.add(m);break;
   }
   case 'Ѕвонче':
    B(0xe9b74d,0,0,0,.19,.22,.19);B(0xf7d179,0,-.15,0,.23,.045,.23);B(0x93612f,0,.22,0,.04,.06,.04);break;
   case 'Ѕид':
    for(let y=0;y<3;y++)for(let x=0;x<2;x++)Q(y%2?0xb892c2:0x977eaf,(x-.5)*.20,(y-1)*.13,0,.19,.12,.16);break;
   case 'Езеро':
    B(0x58b9d0,0,0,0,.28,.07,.24);B(0x9ac66b,.10,.06,0,.075,.025,.075);break;
   case 'Едро':
    Q(0x996546,0,-.10,0,.42,.08,.21);
    {const geo=new T.ConeGeometry(.22,.36,3);owned.push(geo);const m=new T.Mesh(geo,mat(0xf4e5b9));m.position.y=.08;p.add(m);}break;
   case 'Елка':
    for(let i=0;i<3;i++)spike(p,0x4c9d64,0,-.06+i*.12,0,.22-i*.05,.24,.22-i*.05);break;
   case 'Џем':
    B(0xb34d72,0,-.01,0,.17,.23,.17);Q(0xe8b45f,0,.18,0,.28,.065,.28);Q(0xf3d8a5,0,-.02,.14,.20,.10,.03);break;
   case 'Џеб':
    Q(0x657da7,0,0,0,.35,.33,.12);Q(0x94a8c4,0,.13,.07,.35,.07,.05);break;
   case 'Џин':
    B(0x78b9b8,0,.03,0,.18,.23,.17);B(0xffdf9b,0,.14,.12,.10,.12,.08);
    {const geo=new T.TorusGeometry(.12,.035,8,20,Math.PI*1.5);owned.push(geo);const m=new T.Mesh(geo,mat(0x78b9b8));m.position.y=-.19;p.add(m);}break;
   case 'Снешко':
    B(0xf0f5f5,0,-.10,0,.22,.21,.21);B(0xf0f5f5,0,.17,0,.15,.15,.15);B(0xf69c40,0,.16,.15,.045,.045,.10);Q(0x395b71,0,.30,0,.23,.08,.22);break;
   case 'Снег':
    for(let i=0;i<3;i++){const a=i*Math.PI/3;const bar=Q(0xb9ebf9,0,0,0,.045,.45,.045);bar.rotation.z=a;}break;
   case 'Санка':
    Q(0xb55744,0,0,0,.34,.09,.24);
    for(const s of [-1,1])tube(p,0xd9aa69,[[s*.16,-.14,-.20],[s*.16,-.14,.13],[s*.16,-.04,.23]],.025);break;
   default:B(0xe5ad58,0,0,0,.2,.2,.2);
  }
  tag(p,word);
 }
 return {letter,picture,dispose(){for(const o of owned)o.dispose();owned.length=0;}};
}
