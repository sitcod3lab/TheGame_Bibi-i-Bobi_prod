import {eggCourses,eggThemes,eggKinds,eggSpawn,eggStep,eggNear,eggReadSave,eggPickup,eggDeliver,eggAdvance,eggUpgrade} from './egg-core.js';
import {createRenderer} from './fp-render.js';
export function createEggAdventure(canvas,{onMessage,onCourse}){
 const $=s=>document.querySelector(s),key='bibi-egg-trail-v1';
 let save;try{save=eggReadSave(localStorage.getItem(key));}catch{save=eggReadSave(null);}
 let id=save.carry?.world||'meadow',hero='bibi',course=eggCourses[id],p=eggSpawn(course),pitch=-.10;
 let active=false,jump=false,drag=null,time=0,uiTime=0,saveTime=0;
 const renderer=createRenderer(canvas),view=renderer.canvas||canvas;canvas=view;
 const keys=new Set(),pads=new Set();
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify(save));}catch{}};
 const clear=()=>{keys.clear();pads.clear();jump=false;drag=null;};
 const friend=()=>(['bibi','bobi','gogo','zazi','zina','daro','zizi'][(['bibi','bobi','gogo','zazi','zina','daro','zizi'].indexOf(hero)+1)%7]||'bobi');
 const rebuild=()=>renderer.setWorld(course,id,friend());
 function ui(){
  const delivered=save.delivered[id].length;
  const player='Playing as '+hero[0].toUpperCase()+hero.slice(1);if($('#egg-player').textContent!==player)$('#egg-player').textContent=player;
  $('#egg-coins').textContent=String(save.coins);$('#egg-count').textContent=delivered+'/3 delivered';
  $('#egg-pets').textContent=eggKinds.map((k,i)=>k+' × '+save.pets[i]).join(' · ');
  $('#egg-queue').textContent=save.queue.length?save.queue.length+' egg(s) incubating':'Incubator ready';
  for(const type of ['hatch','bonus']){
   const level=save[type+'Level'],cost=(type==='hatch'?40:60)*(level+1),b=$('#egg-'+type);
   b.textContent=(type==='hatch'?'Faster hatching':'Pet income')+' · '+(level>=3?'MAX':cost+' coins');
   b.disabled=level>=3||save.coins<cost;
  }
  $('#egg-round').disabled=delivered!==3||!!save.carry;
  let prompt='Jump across the platforms to a nest.';
  if(save.carry)prompt=eggNear(p,course.platforms[0],1.6)&&p.grounded?'Press E to deliver your egg.':'Carry the egg back to the home arch.';
  else if(p.grounded&&course.platforms.some(q=>q.nest!==null&&!save.delivered[id].includes(q.nest)&&eggNear(p,q)))prompt='Press E to collect the egg.';
  else if(delivered===3)prompt='Course complete! Start a new round below.';
  if($('#egg-prompt').textContent!==prompt)$('#egg-prompt').textContent=prompt;
  const goals=save.carry?[course.platforms[0]]:course.platforms.filter(q=>q.nest!==null&&!save.delivered[id].includes(q.nest));
  const q=goals.reduce((a,b)=>!a||Math.hypot(b.x-p.x,b.z-p.z)<Math.hypot(a.x-p.x,a.z-p.z)?b:a,null);
  const arrow=$('#egg-arrow');arrow.hidden=!q;
  $('#egg-guide').textContent=q?(save.carry?'Home arch':'Nearest nest')+' · '+Math.ceil(Math.hypot(q.x-p.x,q.z-p.z))+' m':'Course complete';
  if(q){const a=Math.atan2(q.x-p.x,-(q.z-p.z))-p.yaw;arrow.style.transform='rotate('+a+'rad)';}
  const action=$('#egg-action');action.textContent=save.carry?'Deliver egg':'Collect egg';
  action.disabled=!p.grounded||!(save.carry?eggNear(p,course.platforms[0],1.6):course.platforms.some(q=>q.nest!==null&&!save.delivered[id].includes(q.nest)&&eggNear(p,q)));
 }
 function interact(){
  if(!active)return;
  if(eggDeliver(course,p,save,Date.now())){persist();ui();onMessage('Egg delivered! Incubation started.');}
  else if(eggPickup(course,p,save)){persist();ui();onMessage('Egg collected. Return to the home arch!');}
  else onMessage(save.carry?'Bring the egg to the home arch.':'Get close to a nest to collect an egg.');
 }
 function respawn(){
  const q=course.platforms[p.checkpoint]||course.platforms[0];
  p={...p,x:q.x,z:q.z,y:q.y,vy:0,grounded:true};jump=false;clear();ui();onMessage('Returned to checkpoint.');
 }
 function down(e){
  if(!active)return;const k=e.key.length===1?e.key.toLowerCase():e.key;
  if(['BUTTON','INPUT'].includes(document.activeElement?.tagName))return;
  if(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','e'].includes(k)){
   e.preventDefault();keys.add(k);if(!e.repeat&&k===' ')jump=true;if(!e.repeat&&k==='e')interact();
  }
 }
 const up=e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key);
 const pd=e=>{if(!active||document.pointerLockElement===canvas)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.focus();};
 const pm=e=>{if(!active||document.pointerLockElement===canvas||drag?.id!==e.pointerId)return;p.yaw+=(e.clientX-drag.x)*.005;pitch=Math.max(-.8,Math.min(.8,pitch-(e.clientY-drag.y)*.005));drag.x=e.clientX;drag.y=e.clientY;};
 const pu=e=>{if(drag?.id===e.pointerId)drag=null;};
 const mouse=e=>{if(active&&document.pointerLockElement===canvas){p.yaw+=e.movementX*.0027;pitch=Math.max(-.8,Math.min(.8,pitch-e.movementY*.0027));}};
 window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);
 canvas.addEventListener('pointerdown',pd);canvas.addEventListener('pointermove',pm);canvas.addEventListener('pointerup',pu);canvas.addEventListener('pointercancel',pu);document.addEventListener('mousemove',mouse);
 for(const b of document.querySelectorAll('[data-egg-key]')){
  const k=b.dataset.eggKey;
  b.addEventListener('pointerdown',e=>{e.preventDefault();if(!active)return;b.setPointerCapture(e.pointerId);if(k==='jump')jump=true;else if(k==='interact')interact();else pads.add(k);});
  for(const ev of ['pointerup','pointercancel'])b.addEventListener(ev,()=>pads.delete(k));
 }
 $('#egg-lock').onclick=()=>lock();
 $('#egg-action').onclick=()=>{interact();canvas.focus();};
 $('#egg-hatch').onclick=()=>{if(eggUpgrade(save,'hatch')){persist();ui();onMessage('Incubator upgraded.');}canvas.focus();};
 $('#egg-bonus').onclick=()=>{if(eggUpgrade(save,'bonus')){persist();ui();onMessage('Pet income upgraded.');}canvas.focus();};
 $('#egg-round').onclick=()=>{if(save.delivered[id].length===3&&!save.carry){save.delivered[id]=[];p=eggSpawn(course);pitch=-.1;persist();ui();onMessage('New course round ready.');}canvas.focus();};
 function setCourse(next,nextHero){
  if(!eggCourses[next]||(save.carry&&save.carry.world!==next))return false;
  if(next!==id){id=next;course=eggCourses[id];p=eggSpawn(course);pitch=-.1;}
  hero=nextHero;rebuild();clear();ui();return true;
 }
 function setActive(v){active=v;clear();if(!v&&document.pointerLockElement===canvas)document.exitPointerLock();if(v){rebuild();ui();}}
 function lock(){if(active&&canvas.requestPointerLock){canvas.focus();canvas.requestPointerLock()?.catch?.(()=>onMessage('Mouse lock unavailable. Drag to look.'));}}
 function tick(dt){
  if(!active)return;dt=Math.max(0,Math.min(.08,dt));time+=dt;uiTime+=dt;saveTime+=dt;
  const has=k=>keys.has(k)||pads.has(k);
  p.yaw+=((has('ArrowRight')||has('turnR')?1:0)-(has('ArrowLeft')||has('turnL')?1:0))*dt*1.8;
  const forward=(has('w')||has('ArrowUp')||has('forward')?1:0)-(has('s')||has('ArrowDown')||has('back')?1:0);
  const side=(has('d')||has('right')?1:0)-(has('a')||has('left')?1:0);
  const old=p;p=eggStep(course,p,{forward,side,jump},dt);jump=false;
  if(p.y===course.platforms[p.checkpoint].y&&old.y< -4.8)onMessage('Back at your checkpoint.');
  const changed=eggAdvance(save,Date.now(),dt);if(changed||saveTime>=2){persist();saveTime=0;}
  if(uiTime>=.2){ui();uiTime=0;}
  renderer.render({x:p.x,z:p.z,eyeY:p.y+1.48,yaw:p.yaw,pitch,world:course,got:[],time,friendHero:friend(),
   eggState:{delivered:save.delivered[id],carry:save.carry,pets:save.pets}});
 }
 // Finish any incubations that elapsed while the page was closed.
 if(eggAdvance(save,Date.now(),0))persist();
 rebuild();ui();return {setCourse,setActive,tick,respawn,lock,courseId:()=>id,carrying:()=>!!save.carry,focus:()=>canvas.focus()};
}

