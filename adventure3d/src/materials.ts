import * as T from 'three';
const mats=new Map<string,T.MeshStandardMaterial>();
const textures=new Map<string,T.CanvasTexture>();
function texture(kind:string):T.CanvasTexture {
 const known=textures.get(kind);if(known)return known;
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d')!;
 let seed=kind.split('').reduce((a,b)=>a+b.charCodeAt(0),21);
 const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 g.fillStyle='#eeeeee';g.fillRect(0,0,128,128);
 if(kind==='wood'){
  for(let y=0;y<128;y+=2){g.strokeStyle='rgba(80,50,30,'+(.05+rand()*.16)+')';g.beginPath();g.moveTo(0,y);g.bezierCurveTo(35,y+rand()*8,80,y-rand()*8,128,y);g.stroke();}
 } else if(kind==='fabric'){
  for(let i=0;i<128;i+=3){g.fillStyle='#e8e8e8';g.fillRect(i,0,1,128);g.fillStyle='#fafafa';g.fillRect(0,i,128,1);}
 } else if(kind==='spots'){
  for(let i=0;i<50;i++){g.fillStyle='#a58251';g.beginPath();g.ellipse(rand()*128,rand()*128,3+rand()*5,3+rand()*5,rand()*3,0,Math.PI*2);g.fill();}
 } else {
  for(let i=0;i<3000;i++){const v=208+Math.floor(rand()*44);g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(rand()*128,rand()*128,1+rand()*2,1+rand()*2);}
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(kind==="spots"?1:2,kind==="spots"?1:2);textures.set(kind,t);return t;
}
export function mat(color:number,kind='',glow=0):T.MeshStandardMaterial {
 const key=color+':'+kind+':'+glow;let m=mats.get(key);if(m)return m;
 const tex=kind&&!['iris','metal','water'].includes(kind)?texture(kind):null;
 m=new T.MeshStandardMaterial({color,roughness:kind==='iris'?.12:kind==='metal'?.25:kind==='water'?.2:.74,metalness:kind==='metal'?.25:0,
 map:tex,bumpMap:tex,bumpScale:kind==='fabric'?.003:kind==='wood'?.045:.025,emissive:color,emissiveIntensity:glow+(kind==="iris"?.26:.085)});
 mats.set(key,m);return m;
}
export function disposeMaterials(){for(const m of mats.values())m.dispose();for(const t of textures.values())t.dispose();mats.clear();textures.clear();}
