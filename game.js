import {WORLD,heroes,maps,canStand,move,direction,nearbyStars,parseSave} from './core.js';
import {createFirstPerson} from './firstperson.js';
import {createEggAdventure} from './egg-adventure.js';
import {characterArt} from './character-art.js';
const portraitImages=Object.fromEntries(Object.entries(characterArt).map(([id,src])=>{const img=new Image();img.src=src;return [id,img];}));
const canvas=document.querySelector('#world');let ctx=canvas.getContext('2d');
const $=s=>document.querySelector(s);
const key='bibi-adventure-v1';
let saved;try{saved=parseSave(localStorage.getItem(key));}catch{saved=parseSave(null);}
let map=maps.find(m=>m.id===saved.map),hero=heroes.find(h=>h.id===saved.hero);
let firstActive=false,fp=null,eggActive=false,egg=null;
let pos={x:map.spawn[0],y:map.spawn[1]},target=null,keys=new Set(),last=0,face=1,walking=false,toastTimer;
function save(){try{localStorage.setItem(key,JSON.stringify(saved));}catch{}}
function toast(s){const el=$('#toast');el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300);}
function fill(c){ctx.fillStyle=c;ctx.fill();}
function ellipse(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);fill(c);}
function poly(points,c,stroke){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();fill(c);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}}
function line(points,c,w){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();}
function grad(x,y,a,b,stops){const g=ctx.createLinearGradient(x,y,a,b);stops.forEach(([n,c])=>g.addColorStop(n,c));return g;}
function box(x,y,w,h,r,c){ctx.beginPath();ctx.roundRect(x,y,w,h,r);fill(c);}
function star(x,y,r,c){let pts=[];for(let i=0;i<10;i++){let a=-Math.PI/2+i*Math.PI/5,s=i%2?r*.47:r;pts.push([x+Math.cos(a)*s,y+Math.sin(a)*s]);}poly(pts,c);}
function rng(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
function ground(){

 ctx.fillStyle=grad(0,0,0,720,[[0,map.edge],[.45,map.ground],[1,map.ground]]);ctx.fillRect(0,0,1200,720);
 const rand=rng(374+maps.indexOf(map)*42);
 for(let i=0;i<650;i++){let x=rand()*1200,y=rand()*720;ellipse(x,y,1+rand()*3,1+rand()*1.5,map.id==='snow'?'#ffffff88':'#426c4021');}
 ctx.beginPath();ctx.moveTo(-60,500);ctx.bezierCurveTo(170,510,240,350,450,390);ctx.bezierCurveTo(650,435,740,610,1260,430);
 ctx.lineCap='round';ctx.strokeStyle=map.id==='snow'?'#a9c6d0':'#c7ac74';ctx.lineWidth=78;ctx.stroke();ctx.strokeStyle=map.path;ctx.lineWidth=69;ctx.stroke();
 // Painted ground cover in small clusters
 for(let i=0;i<44;i++){
  const x=rand()*1200,y=rand()*720;
  if(!canStand(map,x,y,28))continue;
  if(map.id==='snow'){
   ellipse(x,y,15,4,'#b9d6e344');ellipse(x-3,y-2,10,3,'#ffffff99');
  }else{
   ellipse(x,y,15,5,'#5b995144');
   for(let j=0;j<4;j++){const xx=x-10+j*7,yy=y-(j%2)*5;line([[xx,yy+2],[xx+1,yy-3]],'#568849',1.5);ellipse(xx+1,yy-4,3,3,['#f8c17d','#f5a4b8','#f6e3a0','#ecebc1'][j]);}
  }
 }
 for(let i=0;i<110;i++){let x=rand()*1200,y=rand()*720;if(!canStand(map,x,y,10))continue;
 if(map.id==='snow'){ellipse(x,y,5,2,'#ffffff');continue;}
 if(i%3===0){line([[x,y+5],[x+2,y-3]],'#558747',2);ellipse(x+2,y-4,4,4,['#f49aab','#fff1ae','#f5f1da'][i%3]);ellipse(x+2,y-4,1.5,1.5,'#d29545');}
 else{line([[x-4,y],[x-1,y-4],[x+1,y]],'#68984f',1.5);}
 }
 if(map.water){const [x,y,rx,ry]=map.water;
 ellipse(x,y,rx+16,ry+14,'#b8a778');ellipse(x,y,rx+8,ry+7,'#e4d194');
 ellipse(x,y,rx,ry,grad(x,y-ry,x,y+ry,[[0,'#68b6ce'],[.55,'#439ab9'],[1,'#8ad6d4']]));
 ctx.save();ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.clip();
 for(let i=0;i<65;i++){let a=x-rx+rand()*rx*2,b=y-ry+rand()*ry*2;line([[a,b],[a+12+rand()*30,b]],'#d2f4ef75',2);}
 for(let i=0;i<7;i++){let a=x-rx+40+rand()*(rx*2-80),b=y+ry*.5+rand()*ry*.3;ellipse(a,b,12,6,'#63a877');ellipse(a+3,b-3,4,4,'#ffd2df');}
 ctx.restore();
 // Wooden pier along the southern shore
 box(696,370,68,93,5,'#87613f');for(let j=0;j<8;j++)box(700,374+j*11,60,8,2,j%2?'#c89558':'#d4a568');
 for(const bx of [696,760]){box(bx,370,5,15,2,'#765439');box(bx,450,5,15,2,'#765439');}
 // A little sailboat on the water
 ctx.save();ctx.translate(800,230);
 ellipse(0,11,38,7,'#287b9855');poly([[-32,0],[32,0],[20,12],[-19,12]],'#a8603e','#754832');
 line([[0,-54],[0,1]],'#76533f',3);poly([[-3,-51],[-3,-4],[-29,-4]],'#fff0c5','#be9a6e');
 poly([[4,-43],[4,-4],[25,-4]],'#f2a76f','#b77b51');ctx.restore();
 }
}
function tree(x,y,s,snow=false){
 ctx.save();ctx.translate(x,y);ctx.scale(s/55,s/55);
 ellipse(5,9,55,15,'#263e3330');box(-8,-36,16,43,4,'#825436');
 if(snow){
 for(let j=0;j<3;j++){let yy=-28-j*25,ww=49-j*10;poly([[-ww,yy],[0,yy-60],[ww,yy]],j===0?'#367e70':'#439487','#31685c');poly([[-ww*.75,yy-13],[0,yy-60],[ww*.76,yy-13],[ww*.22,yy-21],[-ww*.05,yy-14],[-ww*.38,yy-22]],'#eaf7fc');}
 }else{
 ellipse(-22,-55,34,32,'#518e50');ellipse(24,-57,34,35,'#599c53');
 ellipse(0,-78,42,37,grad(-30,-110,30,-35,[[0,'#b7df75'],[.48,'#76b955'],[1,'#4c8b46']]));
 ellipse(-15,-87,15,7,'#c5e88b80');
 // Leaf clusters and branch details
 for(const [lx,ly,lr] of [[-27,-73,9],[-13,-98,10],[11,-95,9],[27,-78,11],[-3,-65,10]]){
  ellipse(lx,ly,lr,lr*.58,'#a5d46c88');ellipse(lx-3,ly-3,lr*.48,lr*.19,'#d2e89599');
 }
 line([[-5,-16],[-4,-36],[-16,-49]],'#9d6843',3);
 line([[3,-23],[5,-39],[17,-49]],'#9d6843',3);
 for(let i=0;i<4;i++){let a=i*17-24,b=-52-(i%2)*20;ellipse(a,b,5,5,'#f7b457');ellipse(a-1,b-2,2,2,'#ffdc84');}
 }
 ctx.restore();
}
function house(x,y,s,snow=false){
 ctx.save();ctx.translate(x,y);ctx.scale(s/60,s/60);
 ellipse(6,10,66,16,'#263e3330');
 box(-47,-61,94,65,5,grad(-45,-60,45,4,[[0,'#ffe3a4'],[1,'#d99960']]));
 poly([[-57,-58],[0,-104],[57,-58],[46,-50],[0,-89],[-48,-50]],snow?'#567995':'#a34e42','#70473d');
 if(!snow){for(let j=0;j<3;j++){const yy=-94+j*11,ww=12+j*13;line([[-ww,yy+10],[0,yy],[ww,yy+10]],'#c77b59',2);}}
 box(25,-87,11,21,2,'#9d6650');box(23,-89,15,5,2,'#ba7856');
 if(snow)poly([[-58,-62],[0,-111],[58,-62],[44,-64],[30,-69],[11,-71],[0,-83],[-17,-71],[-32,-73]],'#f5fbff');
 box(-10,-31,21,35,4,'#855538');ellipse(6,-13,2,2,'#f3c760');
 for(const xx of [-34,20]){box(xx,-44,15,18,3,'#845b43');box(xx+2,-42,11,13,2,'#83c9d4');line([[xx+7,-42],[xx+7,-29]],'#f5dfac',1.5);}
 ctx.restore();
}
function character(x,y,h,scale=1,phase=0,flip=1){
 const portrait=portraitImages[h.id];
 if(portrait?.complete&&portrait.naturalWidth){
  ctx.save();ctx.translate(x,y);ctx.scale(scale*flip,scale);
  ellipse(0,2,23,7,'#24374438');
  const height=88,width=height*portrait.naturalWidth/portrait.naturalHeight;
  ctx.translate(0,-Math.abs(Math.sin(phase))*1.5);ctx.drawImage(portrait,-width/2,-height,width,height);ctx.restore();return;
 }
 ctx.save();ctx.translate(x,y);ctx.scale(scale*flip,scale);
 const step=Math.sin(phase)*3;
 ellipse(0,2,23,7,'#24374438');
 // shoes and legs
 line([[-8,-20],[-9+step,-5]],'#35475c',8);line([[8,-20],[9-step,-5]],'#35475c',8);
 ellipse(-10+step,-4,8,5,'#293b50');ellipse(10-step,-4,8,5,'#293b50');
 line([[-13,-38],[-22,-23+step]],h.shirt,9);line([[13,-38],[22,-23-step]],h.shirt,9);
 ellipse(-22,-21+step,5,6,h.skin);ellipse(22,-21-step,5,6,h.skin);
 poly([[-13,-42],[13,-42],[16,-18],[-16,-18]],grad(-14,-40,15,-17,[[0,h.trim],[.28,h.shirt],[1,h.shirt]]),'#344354');
 line([[-10,-21],[10,-21]],h.trim,3);
 // Scarf, pockets and a small embroidered badge
 poly([[-12,-42],[11,-42],[9,-36],[-9,-36]],h.trim,'#655447');
 poly([[4,-37],[10,-37],[12,-26],[7,-27]],h.trim);
 line([[-10,-29],[-5,-29]],'#ffffff88',2);
 ellipse(-5,-33,2,2,'#ffe8a1');
 if(h.style==='pigtails'){ellipse(-21,-57,10,14,h.hair);ellipse(21,-57,10,14,h.hair);ellipse(-18,-51,4,4,h.trim);ellipse(18,-51,4,4,h.trim);}
 ellipse(0,-58,21,22,h.hair);
 ellipse(0,-54,17,17,grad(-14,-68,15,-39,[[0,'#ffe0b4'],[1,h.skin]]));
 ellipse(-17,-52,4,5,h.skin);ellipse(17,-52,4,5,h.skin);
 ctx.beginPath();ctx.moveTo(-19,-58);ctx.bezierCurveTo(-21,-84,17,-86,20,-60);ctx.quadraticCurveTo(8,-59,4,-69);ctx.quadraticCurveTo(-6,-58,-19,-58);fill(grad(-15,-80,12,-55,[[0,h.light],[1,h.hair]]));
 for(const xx of [-7,7]){ellipse(xx,-54,3.1,4.5,'#273341');ellipse(xx-1,-56,1,1.5,'white');}
 ellipse(-11,-47,4,2,'#ec9281');ellipse(11,-47,4,2,'#ec9281');
 ctx.beginPath();ctx.arc(0,-48,5,0.15,Math.PI-.15);ctx.strokeStyle='#9e5147';ctx.lineWidth=1.8;ctx.stroke();
 if(h.style==='cap'){ellipse(0,-73,19,8,h.shirt);box(-18,-73,39,5,3,h.trim);}
 if(h.style==='pigtails'){
 ellipse(10,-68,4,3,h.trim);
 poly([[-20,-66],[-27,-70],[-26,-61],[-19,-64]],h.trim);
 poly([[20,-66],[27,-70],[26,-61],[19,-64]],h.trim);
 }else if(h.style==='tuft'){poly([[-8,-75],[-4,-84],[1,-76],[8,-81],[9,-73]],h.light);}
 ctx.restore();
}
function snowman(x,y){
 ctx.save();ctx.translate(x,y);ellipse(3,4,23,6,'#7497a647');
 ellipse(0,-15,20,20,'#b7d3df');ellipse(-2,-17,18,18,'#f5fcff');
 ellipse(0,-39,13,13,'#f5fcff');box(-13,-30,26,5,2,'#d96d60');
 ellipse(-5,-41,2,2,'#344955');ellipse(4,-41,2,2,'#344955');
 poly([[1,-38],[12,-36],[1,-34]],'#ea9045');
 for(let j=0;j<3;j++)ellipse(0,-20+j*6,2,2,'#526574');
 box(-13,-52,26,4,2,'#45647a');box(-9,-61,18,11,3,'#45647a');
 ctx.restore();
}
function signpost(x,y,label){
 ctx.save();ctx.translate(x,y);ellipse(2,4,20,5,'#34483633');
 box(-3,-38,6,41,2,'#8d613a');box(-29,-45,58,22,4,'#8d613a');
 box(-27,-43,54,18,3,'#f1d18e');ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillStyle='#493b30';ctx.fillText(label,0,-30);ctx.restore();
}
function scenery(){
 let objects=map.obstacles.map(([x,y,s],i)=>({y,draw:()=>{if(map.id==='snow'&&i<5)house(x,y,s,true);else if(map.id==='meadow'&&i===3)house(x,y,s,false);else tree(x,y,s,map.id==='snow');}}));
 if(map.id==='snow')objects.push({y:350,draw:()=>snowman(890,350)});
 objects.push({y:390,draw:()=>signpost(330,390,'TRAIL')});
 const got=saved.collected[map.id]||[];
 map.stars.forEach(([x,y],i)=>{if(!got.includes(i))objects.push({y,draw:()=>{ellipse(x,y+4,15,5,'#33463532');ellipse(x,y-15,20,20,'#fff2a85c');star(x,y-15,15,'#b97b26');star(x,y-17,12,'#ffe27d');}});});
 objects.push({y:pos.y,draw:()=>character(pos.x,pos.y,hero,1.35,walking?last*.014:0,face)});
 objects.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());
 if(target){ctx.strokeStyle='#fff8c9';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(target.x,target.y,10,5,0,0,Math.PI*2);ctx.stroke();}
}
function update(dt){
 let dx=(keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('a')?1:0);
 let dy=(keys.has('ArrowDown')||keys.has('s')?1:0)-(keys.has('ArrowUp')||keys.has('w')?1:0);
 if(dx||dy)target=null;
 else if(target){dx=target.x-pos.x;dy=target.y-pos.y;if(Math.hypot(dx,dy)<8){target=null;dx=dy=0;}else{let n=Math.hypot(dx,dy);dx/=n;dy/=n;}}
 [dx,dy]=direction(dx,dy);walking=!!(dx||dy);if(dx)face=dx>0?1:-1;
 if(walking){const next=move(map,pos,dx*215*dt,dy*215*dt);if(target&&Math.hypot(next.x-pos.x,next.y-pos.y)<.05)target=null;pos=next;}
 const got=saved.collected[map.id]??=[];const found=nearbyStars(map,pos,got);
 if(found.length){got.push(...found);save();refreshCount();toast(got.length===map.stars.length?'World complete! ✦':'Story star collected!');}
}
const backgrounds=new Map();
function backdrop(){
 let img=backgrounds.get(map.id);
 if(!img){img=document.createElement('canvas');img.width=WORLD.width;img.height=WORLD.height;const previous=ctx;ctx=img.getContext('2d');ground();ctx=previous;backgrounds.set(map.id,img);}
 ctx.drawImage(img,0,0);
}
function frame(t){const dt=last?Math.min((t-last)/1000,.12):0;last=t;if(eggActive){egg?.tick(dt);}else if(firstActive){fp?.tick(dt);}else{update(Math.min(dt,.035));backdrop();scenery();}requestAnimationFrame(frame);}
function refreshCount(){$('#count').textContent=(saved.collected[map.id]||[]).length+' / '+map.stars.length;}
function refresh(){
 $('.counter').hidden=eggActive;
 $('#mapname').textContent=eggActive?eggThemesForUI[map.id]:map.name;$('#subtitle').textContent=eggActive?'Egg course':map.subtitle;refreshCount();
 document.querySelectorAll('[data-hero]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hero===hero.id)));
 document.querySelectorAll('[data-map]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.map===map.id)));
}
const eggThemesForUI={meadow:'Daisy Gardens',lake:'Crystal Crossing',snow:'Frosty Peaks'};
function travel(m){
 if(eggActive&&!egg.setCourse(m.id,hero.id)){toast('Deliver your carried egg before changing courses.');return;}
 map=m;saved.map=m.id;pos={x:m.spawn[0],y:m.spawn[1]};target=null;keys.clear();fp?.setWorld(m.id,hero.id);save();refresh();(eggActive?$('#eggworld'):firstActive?$('#fpworld'):canvas).focus();toast(eggActive?eggThemesForUI[m.id]:m.name);}
heroes.forEach(h=>{let b=document.createElement('button');b.className='choice';b.dataset.hero=h.id;
 if(characterArt[h.id]){const img=document.createElement('img');img.src=characterArt[h.id];img.alt='';img.className='hero-art';b.append(img,document.createTextNode(h.name));}
 else{let c=document.createElement('canvas');c.width=c.height=100;b.append(c,document.createTextNode(h.name));
  const p=c.getContext('2d'),previous=ctx;ctx=p;ellipse(50,50,48,48,'#dceee5');character(50,88,h,1.05);ctx=previous;}
 $('#heroes').append(b);
 b.addEventListener('click',()=>{hero=h;saved.hero=h.id;fp?.setWorld(map.id,h.id,true);egg?.setCourse(map.id,h.id);save();refresh();(eggActive?$('#eggworld'):firstActive?$('#fpworld'):canvas).focus();});
});
const icons=['🌿','🏞️','❄️'];
maps.forEach((m,i)=>{let b=document.createElement('button');b.className='choice';b.dataset.map=m.id;b.innerHTML='<span class="mapicon" aria-hidden="true">'+icons[i]+'</span>'+m.name+'<small>'+m.subtitle+'</small>';$('#maps').append(b);b.onclick=()=>travel(m);});
const movement=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d']);
function normalized(k){return k.length===1?k.toLowerCase():k;}
window.addEventListener('keydown',e=>{let k=normalized(e.key);if(!firstActive&&!eggActive&&movement.has(k)&&!['BUTTON','INPUT'].includes(document.activeElement?.tagName)){e.preventDefault();keys.add(k);}});
window.addEventListener('keyup',e=>keys.delete(normalized(e.key)));
window.addEventListener('blur',()=>{keys.clear();target=null;});
canvas.addEventListener('pointerdown',e=>{const r=canvas.getBoundingClientRect();const x=(e.clientX-r.left)*WORLD.width/r.width,y=(e.clientY-r.top)*WORLD.height/r.height;if(canStand(map,x,y)){target={x,y};canvas.focus();}else toast('Choose an open spot to walk.');});
$('#reset').onclick=()=>{if(eggActive){egg.respawn();return;}fp?.setWorld(map.id,hero.id);saved.collected[map.id]=[];pos={x:map.spawn[0],y:map.spawn[1]};target=null;keys.clear();save();refresh();toast('World restarted.');};
function leaveEgg(){
 if(!eggActive)return;eggActive=false;egg.setActive(false);
 $('#eggview').hidden=true;$('#egg-panel').hidden=true;$('#eggmode').setAttribute('aria-pressed','false');
 $('#topmode').setAttribute('aria-pressed',String(!firstActive));$('#fpmode').setAttribute('aria-pressed',String(firstActive));
 canvas.hidden=firstActive;$('#fpview').hidden=!firstActive;$('#lock').hidden=!firstActive;$('#fp-tools').hidden=!firstActive;
 $('#reset').textContent='Restart world';refresh();
}
function enterEgg(){
 if(eggActive)return;
 if(!egg){try{egg=createEggAdventure($('#eggworld'),{onMessage:toast});}catch{toast('3D rendering unavailable.');return;}}
 if(!egg.setCourse(map.id,hero.id)){travel(maps.find(m=>m.id===egg.courseId()));egg.setCourse(map.id,hero.id);}
 eggActive=true;firstActive=false;fp?.setActive(false);keys.clear();target=null;
 canvas.hidden=true;$('#fpview').hidden=true;$('#lock').hidden=true;$('#fp-tools').hidden=true;
 $('#eggview').hidden=false;$('#egg-panel').hidden=false;$('#reset').textContent='Return to checkpoint';
 $('#eggmode').setAttribute('aria-pressed','true');$('#topmode').setAttribute('aria-pressed','false');$('#fpmode').setAttribute('aria-pressed','false');
 $('#help').textContent='WASD move · Space jump · E collect / deliver · Drag to look';
 egg.setActive(true);egg.focus();refresh();
}
function setMode(want){
 if(eggActive)leaveEgg();
 if(want===firstActive){$('#help').textContent=want?'WASD to move · Shift to sprint · Drag to look · Q/E to turn':'WASD / arrows to move · Click or tap to walk';return;}
 if(want&&!fp){
  try{fp=createFirstPerson($('#fpworld'),$('#minimap'),{
   getCollected:id=>saved.collected[id]||[],
   onCollect:(id,found)=>{const got=saved.collected[id]??=[];got.push(...found.filter(i=>!got.includes(i)));save();refreshCount();toast(got.length===5?'World complete! ✦':'Story star collected!');},
   onStatus:s=>{$('#fpstatus').textContent=s;}
  });fp.setWorld(map.id,hero.id);}catch(err){toast('First-person view requires WebGL.');return;}
 }
 firstActive=want;keys.clear();target=null;fp?.setActive(want);
 canvas.hidden=want;$('#fpview').hidden=!want;$('#lock').hidden=!want;
 $('#fp-tools').hidden=!want;
 $('#topmode').setAttribute('aria-pressed',String(!want));$('#fpmode').setAttribute('aria-pressed',String(want));
 $('#help').textContent=want?'WASD to move · Shift to sprint · Drag to look · Q/E to turn':'WASD / arrows to move · Click or tap to walk';
 (want?$('#fpworld'):canvas).focus();
}
$('#eggmode').onclick=enterEgg;$('#topmode').onclick=()=>setMode(false);$('#fpmode').onclick=()=>setMode(true);$('#lock').onclick=()=>fp?.lock();
$('#next-guide').onclick=()=>fp?.cycleTarget();
refresh();enterEgg();requestAnimationFrame(frame);
