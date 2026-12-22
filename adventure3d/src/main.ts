import {art} from './portraits';
function picture(key:string){const img=new Image();img.alt='';img.draggable=false;img.src=art[key];return img;}
import * as T from 'three';
import './style.css';
import {makeActor,loadCharacterModel,disposeModels,type Actor} from './models';
import {createWorld,height,type World} from './world';
import {disposeMaterials} from './materials';
import {Sound} from './audio';
import {showcase,bios} from './showcase';
import {allHeroes,heroNames,zones,zoneIds,npcRoster,zoneWords,readSave,collect,questComplete,finishSticker,stepDelta,blocked,type HeroId,type ZoneId} from './rules';
function boot(){
const $=<E extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<E>(s)!;
const sceneHost=$('#scene'),hud=$('#hud'),title=$('#title-screen'),panel=$<HTMLDialogElement>('#panel');
const content=$('#panel-content'),prompt=$('#prompt'),toast=$('#toast');
const sound=new Sound(),storageKey='bibi-storybook-3d-v1';
let saved=readSave(null);
try{saved=readSave(localStorage.getItem(storageKey));}catch{}
sound.enabled=saved.sound;
function save(){try{localStorage.setItem(storageKey,JSON.stringify(saved));}catch{}}
let toastTimer=0;
function message(s:string){toast.textContent=s;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>toast.classList.remove('show'),2600);}
let renderer:T.WebGLRenderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}
catch{const e=$('#error');title.hidden=true;e.hidden=false;e.textContent='3D приказот не е достапен. Вклучи WebGL или пробај друг прелистувач.';return;}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,window.innerWidth<700?1.4:2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.outputColorSpace=T.SRGBColorSpace;
sceneHost.append(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.08,100);
const hemi=new T.HemisphereLight(0xfff8e8,0xb7a0db,2.06);scene.add(hemi);
const sun=new T.DirectionalLight(0xffe3bd,2.42);sun.position.set(12,24,9);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:1,far:70});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;scene.add(sun);
const rim=new T.DirectionalLight(0xffdf95,2.18);rim.position.set(-12,9,-14);scene.add(rim);
const skyMat=new T.ShaderMaterial({side:T.BackSide,toneMapped:false,uniforms:{top:{value:new T.Color(0x87c9ec)},bottom:{value:new T.Color(0xffe6c8)}},
 vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 top;uniform vec3 bottom;varying vec3 v;
 void main(){
  vec3 dir=normalize(v);
  float h=dir.y;
  vec3 col=mix(bottom,top,smoothstep(-.04,.46,h));
  float u=atan(dir.x,-dir.z);
  float light=distance(dir,normalize(vec3(.46,.37,-1.)));
  col=mix(col,vec3(1.,.87,.53),.7*exp(-light*6.));
  col=mix(col,vec3(1.,.98,.77),1.-smoothstep(.044,.047,light));
  for(int i=0;i<2;i++){
   float t=float(i);
   float a=u*8.+t*3.6;
   float dx=fract(a)-.5;
   float cy=.18+.118*t+.06*sin(floor(a)*7.65);
   float cloud=length(vec2(dx*.22,h-cy+.008));
   cloud=min(cloud,length(vec2((dx+.20)*.18,h-cy+.019))+.012);
   cloud=min(cloud,length(vec2((dx-.21)*.18,h-cy+.022))+.015);
   col=mix(col,vec3(1.,.969,.857),(1.-smoothstep(.036,.041,cloud))*smoothstep(-.045,-.03,h-cy)*(.77-.26*t));
  }
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`});
const sky=new T.Mesh(new T.SphereGeometry(75,32,16),skyMat);scene.add(sky);
let world:World|undefined,actor:Actor|undefined;
let zone:ZoneId=saved.zone,hero:HeroId=saved.hero;
let x=0,z=15,y=0,yaw=0,pitch=.12,vy=0,grounded=true,coyote=.12,jumpQueued=false,wave=0,active=false,elapsed=0,idle=0,frame=0,last=0,paused=false;
const keys=new Set<string>(),stick={x:0,y:0},velocity=new T.Vector3(),camPos=new T.Vector3(),look=new T.Vector3();
let nearbyPerson=-1,nearPortal=false,nearPick=-1;
const motesGeo=new T.BufferGeometry(),motesPos=new Float32Array(120*3);
for(let i=0;i<120;i++){motesPos[i*3]=Math.sin(i*78.23)*20;motesPos[i*3+1]=.5+(i*1.618%1)*4;motesPos[i*3+2]=Math.cos(i*31.7)*20;}
motesGeo.setAttribute('position',new T.BufferAttribute(motesPos,3));
const moteMat=new T.PointsMaterial({color:0xffdd99,size:.07,transparent:true,opacity:.65,depthWrite:false});
const motes=new T.Points(motesGeo,moteMat);scene.add(motes);
const cast=[makeActor('bibi'),makeActor('bobi'),makeActor('zhizhi')];
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
const brush=shadowCanvas.getContext('2d')!,fade=brush.createRadialGradient(64,64,1,64,64,64);
fade.addColorStop(0,'rgba(39,30,45,.56)');fade.addColorStop(.42,'rgba(40,26,37,.29)');fade.addColorStop(1,'rgba(35,20,40,0)');brush.fillStyle=fade;brush.fillRect(0,0,128,128);
const dark=new T.CanvasTexture(shadowCanvas),shadeMat=new T.MeshBasicMaterial({map:dark,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),shadeGeo=new T.PlaneGeometry(1.4,.86);
function shade(){const o=new T.Mesh(shadeGeo,shadeMat);o.rotation.x=-Math.PI/2;scene.add(o);return o;}
const shadows=cast.map(()=>shade()),playerShadow=shade();
for(const a of cast)scene.add(a.root);
function intro(t:number){
 const portrait=camera.aspect<.94;
 const center=portrait?0:.42;
 const offset=portrait?0:Math.min(1.45,camera.aspect*.67);
 const d=portrait?Math.max(3.8,3.23/camera.aspect):Math.max(3.73,5.37/camera.aspect);
 const dx=Math.sin(t*.32)*.095;
 camera.position.set(center-offset+dx,1.36,15+d);
 camera.lookAt(center-offset,portrait?.37:1.08,15);
 cast.forEach((a,i)=>{
  const xx=center+[-.11,.89,-1.20][i],zz=[15.18,15,14.77][i];
  const base=height(xx,zz,zone)+.025;
  a.root.position.set(xx,base,zz);a.root.rotation.y=[-.11,-.48,.13][i]+dx*.3;
  if(i===2)a.root.scale.setScalar(1.16);
  a.update(t+i*.41,0,0,i===1?.76+.17*Math.sin(4*t):.05);
  shadows[i].position.set(xx,base+.015,zz);
 });
}
function endIntro(){
 for(const a of cast){a.root.removeFromParent();a.dispose();}
 for(const sh of shadows)sh.removeFromParent();
 if(actor)actor.root.visible=true;
 if(world){world.portal.visible=true;for(const p of world.people)p.actor.root.visible=true;}
}

function resize(){const w=window.innerWidth,h=window.innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();
function setHero(id:HeroId){
 if(actor){actor.root.removeFromParent();actor.dispose();}
 hero=id;saved.hero=id;actor=makeActor(id);scene.add(actor.root);actor.root.position.set(x,height(x,z,zone),z);
 $('#hero-name').textContent=heroNames[id];$('#portrait').replaceChildren(picture(id));save();
}
function setZone(id:ZoneId){
 if(!zoneIds.includes(id))return;
 if(world){world.dispose();world.group.removeFromParent();}
 zone=id;saved.zone=id;world=createWorld(id);scene.add(world.group);
 const info=zones.find(z=>z.id===id)!;
 scene.background=new T.Color(info.sky);scene.fog=new T.FogExp2(info.sky,.026);
 skyMat.uniforms.top.value.setHex(({forest:0x1acde5,garage:0x61add2,zaz:0x784ab6,dino:0xf69362,ohrid:0x339fdd,mine:0x53426c,snow:0x528dc7})[id]);skyMat.uniforms.bottom.value.setHex(id==='zaz'?0xffb8cc:id==='mine'?0xc3a2ec:0xffddab);
 x=0;z=15;y=height(x,z,id);yaw=0;pitch=.12;vy=0;grounded=true;coyote=.12;idle=0;
 camPos.set(0,y+2.6,20);setHero(hero);$('#location').textContent=info.name;
 $('#letter').textContent=info.letter;$('#quest-name').textContent='Буквата '+info.letter;updateProgress();save();
}
function updateProgress(){
 $('#stars').textContent='★ '+saved.stickers.length;const n=saved.progress[zone]?.length||0;$('#progress').textContent=n+'/8 · '+(saved.quests.includes(zone)?'Квиз ✓':'Разговор');
}
function celebrate(){
 if(finishSticker(saved)){updateProgress();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const burst=document.createElement('div');burst.className='confetti';burst.setAttribute('aria-hidden','true');
   for(let i=0;i<36;i++){const star=document.createElement('i');star.textContent='✦';star.style.setProperty('--x',Math.random()*100+'%');star.style.setProperty('--delay',Math.random()*.45+'s');star.style.color=['#ffce70','#80e3cb','#f5a9d7'][i%3];burst.append(star);}
   document.body.append(burst);window.setTimeout(()=>burst.remove(),2600);
  }
  sound.win();message('Браво! Нова сликичка во албумот!');save();}
}
let viewer:ReturnType<typeof showcase>|undefined;
function clearViewer(){viewer?.dispose();viewer=undefined;}
function openPanel(kind:string){
 if(!active)return;
 clearViewer();paused=true;keys.clear();stick.x=stick.y=0;content.replaceChildren();content.dataset.kind=kind;
 const heading:Record<string,string>={maps:'Карта на светови',heroes:'Ликови',album:'Албум со сликички',help:'Помош',quest:'Разговор'};
 $('#panel-title').textContent=heading[kind]||'Авантура';
 const add=(label:string,action:()=>void,detail='')=>{
  const b=document.createElement('button');b.className='card';const strong=document.createElement('strong');strong.textContent=label;b.append(strong);
  if(detail){const small=document.createElement('small');small.textContent=detail;b.append(small);}
  b.addEventListener('click',()=>{sound.click();action();});content.append(b);return b;
 };
 if(kind==='maps'||kind==='album')for(const z of zones){
  const album=kind==='album',earned=saved.stickers.includes(z.id);
  const label=(album?(earned?'✦ ':'☆ '):'')+z.name;
  const detail=album?(earned?'Сликичка отклучена':'Собери 8 предмети и реши квиз'):z.letter+' · '+(z.id===zone?'Тука':'Патувај');
  const card=add(label,()=>{if(z.id!==zone)setZone(z.id);closePanel();message(z.name);},detail);
  card.prepend(picture(z.id));card.classList.toggle('selected',zone===z.id);
  card.classList.toggle('locked',album&&!earned);
  card.title='Патувај · '+z.name;
 }
 if(kind==='heroes'){
  let selected=hero;
  const stage=document.createElement('div');stage.className='showcase';content.append(stage);
  const bio=document.createElement('p');bio.className='showcase-note';content.append(bio);
  const grid=document.createElement('div');grid.className='hero-grid';content.append(grid);
  const choose=document.createElement('button');choose.className='primary';choose.textContent='Избери лик';content.append(choose);
  const buttons=new Map<HeroId,HTMLButtonElement>();
  const refresh=()=>{bio.textContent=heroNames[selected]+' · '+bios[selected];for(const [id,b] of buttons){b.classList.toggle('selected',id===selected);b.setAttribute('aria-pressed',String(id===selected));}};
  for(const id of allHeroes){const b=document.createElement('button');b.className='card';b.textContent=heroNames[id];b.prepend(picture(id));buttons.set(id,b);grid.append(b);b.addEventListener('click',()=>{selected=id;viewer?.select(id);refresh();sound.click();});}
  choose.addEventListener('click',()=>{setHero(selected);closePanel();});refresh();
  try{viewer=showcase(stage,selected);}catch{stage.textContent='3D прегледот не е достапен.';}
 }
 if(kind==='help'){
  const p=document.createElement('p');p.textContent='WASD / стрелки — движење. Shift — трчање. Space — скок. E — разговор, портал или собирање. Влечи за камерата. M — звук. На допир користи го џојстикот и копчињата. Собери 5 букви и 3 предмети, па реши го квизот со ликот.';content.append(p);
 }
 if(kind==='quest'){
  const info=zones.find(z=>z.id===zone)!;
  if(world&&nearbyPerson>=0)$('#panel-title').textContent=heroNames[world.people[nearbyPerson].id];
  const p=document.createElement('p');p.textContent='Кој збор почнува на буквата '+info.letter+'?';content.append(p);
  const opts=['Море','Куќа'];opts.splice((zoneIds.indexOf(zone)+nearbyPerson+1)%3,0,info.word);
  for(const word of opts)add(word,()=>{
   if(word===info.word){questComplete(saved);save();updateProgress();closePanel();sound.collect();message('Точно! Одлично!');celebrate();}
   else p.textContent='Пробај повторно! Побарај збор на '+info.letter+'.';
  });
 }
 if(!panel.open)panel.showModal();
}
function closePanel(){clearViewer();if(panel.open)panel.close();paused=false;last=0;}
panel.addEventListener('close',()=>{clearViewer();if(paused){paused=false;last=0;keys.clear();}});
$('#close').addEventListener('click',closePanel);
document.querySelectorAll<HTMLButtonElement>('[data-panel]').forEach(b=>b.addEventListener('click',()=>{sound.unlock();openPanel(b.dataset.panel!);}));
$('#hero-button').addEventListener('click',()=>openPanel('heroes'));
function toggleSound(){saved.sound=!saved.sound;sound.enabled=saved.sound;if(saved.sound)sound.unlock();save();$('#sound').setAttribute('aria-pressed',String(saved.sound));$('#sound').classList.toggle('muted',!saved.sound);message(saved.sound?'Звук вклучен':'Звук исклучен');}
$('#sound').addEventListener('click',toggleSound);
function interact(){
 if(!active||paused||!world)return;
 if(nearPick>=0){const p=world.pickups.find(p=>p.index===nearPick)!;
  if(collect(saved,p.index)){save();sound.collect();updateProgress();message(p.index<5?'Буква собрана!':zoneWords[zone][p.index-5]);celebrate();}return;
 }
 if(nearPortal){openPanel('maps');return;}
 if(nearbyPerson>=0){if(saved.quests.includes(zone)){message('Квизот е решен. Продолжи со истражување!');wave=1;}else openPanel('quest');}
}
function jump(){if(active&&!paused)jumpQueued=true;}
window.addEventListener('keydown',e=>{
 if((e.target as HTMLElement)?.matches('button')&&e.key==='Enter')return;
 const k=e.key.toLowerCase();
 if(['arrowup','arrowdown','arrowleft','arrowright',' ','w','a','s','d','shift','e','q','r','m'].includes(k)&&active&&!paused)e.preventDefault();
 if(!active||paused)return;keys.add(k);
 if(!e.repeat){if(k===' ')jump();if(k==='e')interact();if(k==='m')toggleSound();}
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();stick.x=stick.y=0;});
document.addEventListener('visibilitychange',()=>{last=0;keys.clear();stick.x=stick.y=0;});
let drag:{id:number;x:number;y:number;distance:number}|null=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(!active||paused)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0};renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.distance+=Math.hypot(dx,dy);yaw+=dx*.006;pitch=Math.max(-.15,Math.min(.65,pitch+dy*.004));drag.x=e.clientX;drag.y=e.clientY;});
renderer.domElement.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId&&drag.distance<8)interact();drag=null;});
renderer.domElement.addEventListener('pointercancel',()=>{drag=null;});
const stickEl=$('#stick'),knob=$('#knob');let stickId=-1;
function moveStick(e:PointerEvent){const r=stickEl.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,n=Math.max(r.width*.32,Math.hypot(dx,dy));stick.x=dx/n;stick.y=dy/n;knob.style.transform='translate('+stick.x*27+'px,'+stick.y*27+'px)';}
stickEl.addEventListener('pointerdown',e=>{stickId=e.pointerId;stickEl.setPointerCapture(e.pointerId);moveStick(e);});
stickEl.addEventListener('pointermove',e=>{if(e.pointerId===stickId)moveStick(e);});
for(const ev of ['pointerup','pointercancel'])stickEl.addEventListener(ev,()=>{stickId=-1;stick.x=stick.y=0;knob.style.transform='';});
$('#jump-touch').addEventListener('pointerdown',e=>{e.preventDefault();jump();});
$('#use-touch').addEventListener('pointerdown',e=>{e.preventDefault();interact();});
$('#play').addEventListener('click',()=>{sound.unlock();sound.click();active=true;endIntro();title.hidden=true;hud.hidden=false;last=0;});
$('#sound').setAttribute('aria-pressed',String(saved.sound));
$('#sound').classList.toggle('muted',!saved.sound);
const mini=$<HTMLCanvasElement>('#mini'),mc=mini.getContext('2d')!;
function minimap(){
 const w=mini.width,h=mini.height;mc.clearRect(0,0,w,h);mc.save();mc.beginPath();mc.arc(w/2,h/2,w/2-3,0,Math.PI*2);mc.clip();
 mc.fillStyle='#264b54';mc.fillRect(0,0,w,h);const S=3.45,X=(v:number)=>w/2+v*S,Z=(v:number)=>h/2+v*S;
 if(world){
  mc.fillStyle='#668d80';for(const o of world.obstacles){mc.beginPath();mc.arc(X(o.x),Z(o.z),Math.max(1,o.r*S),0,7);mc.fill();}
  mc.fillStyle='#ffdc83';for(const p of world.pickups)if(!(saved.progress[zone]||[]).includes(p.index)){mc.beginPath();mc.arc(X(p.x),Z(p.z),3,0,7);mc.fill();}
  mc.fillStyle='#a6f0df';for(const p of world.people){mc.beginPath();mc.arc(X(p.x),Z(p.z),3,0,7);mc.fill();}
 }
 mc.strokeStyle='#7de9e4';mc.lineWidth=3;mc.beginPath();mc.arc(X(0),Z(11),5,0,7);mc.stroke();
 mc.translate(X(x),Z(z));mc.rotate(yaw);mc.fillStyle='white';mc.beginPath();mc.moveTo(0,-7);mc.lineTo(5,5);mc.lineTo(-5,5);mc.closePath();mc.fill();mc.restore();
}
function update(dt:number){
 if(!world||!actor)return;
 elapsed+=dt;world.animate(elapsed,saved.progress[zone]||[]);
 if(!active||paused){actor.update(elapsed,0,0,0);return;}
 if(keys.has('q'))yaw-=dt*1.7;if(keys.has('r'))yaw+=dt*1.7;
 let f=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)-stick.y;
 let s=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+stick.x;
 const n=Math.max(1,Math.hypot(f,s));f/=n;s/=n;
 const speed=keys.has('shift')?5.8:3.6,dx=(Math.sin(yaw)*f+Math.cos(yaw)*s)*speed*dt,dz=(-Math.cos(yaw)*f+Math.sin(yaw)*s)*speed*dt;
 const obstacles=[...world.obstacles,...world.people.map(p=>({x:p.x,z:p.z,r:.40}))];
 if(!blocked(x+dx,z,obstacles))x+=dx;if(!blocked(x,z+dz,obstacles))z+=dz;
 if(grounded)coyote=.12;else coyote=Math.max(0,coyote-dt);
 if(jumpQueued&&coyote>0){vy=5.1;grounded=false;coyote=0;sound.tone(370,0,.10);}jumpQueued=false;
 vy-=13*dt;y+=vy*dt;const floor=height(x,z,zone);
 if(y<=floor){y=floor;vy=0;grounded=true;}else grounded=false;
 const moving=Math.hypot(dx,dz)>0.0001;
 if(moving){const target=Math.atan2(dx,dz),a=actor.root.rotation.y;actor.root.rotation.y+=Math.atan2(Math.sin(target-a),Math.cos(target-a))*Math.min(1,dt*12);idle=0;}else idle+=dt;
 playerShadow.position.set(x,floor+.045,z);playerShadow.scale.setScalar(1/(1+Math.max(0,y-floor)*.65));actor.root.position.set(x,y,z);wave=Math.max(0,wave-dt);actor.update(elapsed,moving?speed/5.8:0,grounded?0:Math.max(0,vy)/5,wave*(1+.28*Math.sin(18*elapsed)));
 const done=saved.progress[zone]||[];nearPick=-1;nearbyPerson=-1;
 for(const p of world.pickups)if(!done.includes(p.index)&&Math.hypot(x-p.x,z-p.z)<1.45){nearPick=p.index;break;}
 for(let i=0;i<world.people.length;i++)if(Math.hypot(x-world.people[i].x,z-world.people[i].z)<1.7){nearbyPerson=i;break;}
 nearPortal=Math.hypot(x,z-11)<1.5;
 let hint='';
 if(idle>6){
  const remaining=world.pickups.filter(o=>!done.includes(o.index));
  const targets=remaining.length?remaining:saved.quests.includes(zone)?[{x:0,z:11}]:world.people;
  const nearest=targets.reduce((a,b)=>Math.hypot(x-a.x,z-a.z)<Math.hypot(x-b.x,z-b.z)?a:b);
  const angle=Math.atan2(nearest.x-x,z-nearest.z)-yaw;
  hint='↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)%8+8)%8]+'  '+(remaining.length?'Следен предмет':saved.quests.includes(zone)?'Портал':'Разговор')+' · '+Math.ceil(Math.hypot(x-nearest.x,z-nearest.z))+' м';
 }
 const label=nearPick>=0?'E · Собери':nearPortal?'E · Портал':nearbyPerson>=0?'E · '+heroNames[world.people[nearbyPerson].id]:hint;
 if(prompt.textContent!==label){prompt.textContent=label;prompt.hidden=!label;}
 motes.position.y=Math.sin(elapsed*.7)*.22;minimap();
}
function render(now:number){
 frame=requestAnimationFrame(render);const dt=stepDelta(last?(now-last)/1000:0);last=now;
 if(document.hidden||paused)return;update(dt);
 if(!active){intro(elapsed);}
 else{
  const fx=Math.sin(yaw),fz=-Math.cos(yaw),dist=4.5;
  let d=dist;
  for(let k=.7;k<dist;k+=.2){const cx=x-fx*k,cz=z-fz*k;if(world?.obstacles.some(o=>Math.hypot(cx-o.x,cz-o.z)<o.r+.2)){d=Math.max(.7,k-.25);break;}}
  const desired=new T.Vector3(x-fx*d,y+2.0+pitch*2.2,z-fz*d);
  desired.y=Math.max(desired.y,height(desired.x,desired.z,zone)+.5);
  camPos.lerp(desired,1-Math.exp(-dt*9));camera.position.copy(camPos);
  look.set(x+fx*1.1,y+1.12,z+fz*1.1);camera.lookAt(look);
 }
 sky.position.copy(camera.position);renderer.render(scene,camera);
}
setZone(zone);if(actor)actor.root.visible=false;if(world){world.portal.visible=false;for(const p of world.people)p.actor.root.visible=false;}prompt.hidden=true;frame=requestAnimationFrame(render);
// Optional integration point for authorized custom GLB assets.
Object.assign(window,{loadCharacterModel:async(id:HeroId,url:string)=>{if(!allHeroes.includes(id))throw Error('Unknown character');await loadCharacterModel(id,url);if(id===hero)setHero(id);}});
window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);dark.dispose();shadeGeo.dispose();shadeMat.dispose();world?.dispose();actor?.dispose();sound.dispose();renderer.dispose();motesGeo.dispose();moteMat.dispose();sky.geometry.dispose();skyMat.dispose();disposeModels();disposeMaterials();},{once:true});

}
boot();
