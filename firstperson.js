import {fpWorlds,fpCanStand,fpMove,fpNearby,fpVector,storyClues,fpBearing,fpTarget,fpStamina} from './fp-world.js';
import {createRenderer} from './fp-render.js';
export function createFirstPerson(canvas,mini,{getCollected,onCollect,onStatus}){
 const renderer=createRenderer(canvas),mapCtx=mini.getContext('2d');canvas=renderer.canvas||canvas;
 let status='';
 let world=fpWorlds.meadow,id='meadow',friendHero='bobi',p=[...world.spawn],yaw=0,pitch=0,time=0,active=false;
 let selected=null,stamina=1,exhausted=false,touchSprint=false;
 const guide=document.querySelector('#guide-name'),arrow=document.querySelector('#guide-arrow');
 const energy=document.querySelector('#energy'),runButton=document.querySelector('#run-toggle');
 const keys=new Set(),held=new Set();let drag=null;
 const controls=new Set(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','q','e','Shift']);
 const norm=k=>k.length===1?k.toLowerCase():k;
 function clear(){keys.clear();held.clear();drag=null;touchSprint=false;runButton.setAttribute('aria-pressed','false');}
 function down(e){let k=norm(e.key);if(active&&controls.has(k)&&!['BUTTON','INPUT'].includes(document.activeElement?.tagName)){e.preventDefault();keys.add(k);}}
 function up(e){keys.delete(norm(e.key));}
 function pointerDown(e){if(!active||document.pointerLockElement===canvas)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.focus();}
 function pointerMove(e){
  if(!active)return;
  if(document.pointerLockElement===canvas)return;
  if(!drag||drag.id!==e.pointerId)return;
  yaw+=(e.clientX-drag.x)*.005;pitch=Math.max(-1,Math.min(1,pitch-(e.clientY-drag.y)*.005));
  drag.x=e.clientX;drag.y=e.clientY;
 }
 function pointerUp(e){if(drag?.id===e.pointerId)drag=null;}
 window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);
 canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);
 // Pointer lock sends mouse movement to the document.
 const lockedMove=e=>{if(active&&document.pointerLockElement===canvas){yaw+=e.movementX*.0027;pitch=Math.max(-1,Math.min(1,pitch-e.movementY*.0027));}};
 document.addEventListener('mousemove',lockedMove);
 canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp);
 const pads=[...document.querySelectorAll('[data-fp-key]')];
 const padHandlers=pads.map(b=>{
  const start=e=>{e.preventDefault();if(!active)return;held.add(b.dataset.fpKey);b.setPointerCapture(e.pointerId);};
  const stop=()=>held.delete(b.dataset.fpKey);
  b.addEventListener('pointerdown',start);b.addEventListener('pointerup',stop);b.addEventListener('pointercancel',stop);
  return ()=>{b.removeEventListener('pointerdown',start);b.removeEventListener('pointerup',stop);b.removeEventListener('pointercancel',stop);};
 });
 function setWorld(next,hero,keepPosition=false){
  id=next;world=fpWorlds[id];friendHero=(['bibi','bobi','gogo','zazi','zina','daro','zizi'][(['bibi','bobi','gogo','zazi','zina','daro','zizi'].indexOf(hero)+1)%7])||'bobi';
  if(!keepPosition){p=[...world.spawn];yaw=0;pitch=0;selected=null;stamina=1;exhausted=false;}
  clear();renderer.setWorld(world,id,friendHero);
 }
 function cycleTarget(){
  const got=getCollected(id),remaining=world.stars.map((_,i)=>i).filter(i=>!got.includes(i));
  const current=fpTarget(world,p,got,selected);
  selected=remaining.length?remaining[(remaining.indexOf(current)+1)%remaining.length]:null;
  canvas.focus();
 }
 function toggleRun(){touchSprint=!touchSprint;runButton.setAttribute('aria-pressed',String(touchSprint));}
 runButton.addEventListener('click',toggleRun);
 function setActive(value){active=value;clear();if(!value&&document.pointerLockElement===canvas)document.exitPointerLock();}
 function drawMini(got){
  const c=mapCtx,w=mini.width,h=mini.height,sx=w/24,sz=h/18;
  c.clearRect(0,0,w,h);c.fillStyle='#203b35';c.fillRect(0,0,w,h);
  if(world.lake){const [x,z,rx,rz]=world.lake;c.fillStyle='#50a9c5';c.beginPath();c.ellipse(x*sx,z*sz,rx*sx,rz*sz,0,0,Math.PI*2);c.fill();}
  c.fillStyle='#83a774';for(const [x,z] of [...world.trees,...world.houses,...world.rocks])c.fillRect(x*sx-3,z*sz-3,6,6);
  c.fillStyle='#ffd061';world.stars.forEach(([x,z],i)=>{if(!got.includes(i)){c.beginPath();c.arc(x*sx,z*sz,3,0,Math.PI*2);c.fill();}});
  const target=fpTarget(world,p,got,selected);
  if(target!==null){const [x,z]=world.stars[target];c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(x*sx,z*sz,6,0,Math.PI*2);c.stroke();}
  c.save();c.translate(p[0]*sx,p[1]*sz);c.rotate(yaw);c.fillStyle='#fff';c.beginPath();c.moveTo(0,-8);c.lineTo(5,5);c.lineTo(-5,5);c.closePath();c.fill();c.restore();
 }
 function tick(dt){
  if(!active)return;dt=Math.min(.12,Math.max(0,dt));time+=dt;
  const has=k=>keys.has(k)||held.has(k);
  yaw+=((has('e')||has('ArrowRight')?1:0)-(has('q')||has('ArrowLeft')?1:0))*dt*1.8;
  const f=(has('w')||has('ArrowUp')?1:0)-(has('s')||has('ArrowDown')?1:0);
  const s=(has('d')?1:0)-(has('a')?1:0);
  const [dx,dz]=fpVector(yaw,f,s);
  const motion=fpStamina(stamina,dt,!!(f||s),has('Shift')||touchSprint,exhausted);
  stamina=motion.value;exhausted=motion.exhausted;
  const speed=motion.running?6:3.8;p=fpMove(world,p,dx*dt*speed,dz*dt*speed);
  energy.value=stamina;
  const got=getCollected(id);const found=fpNearby(world,p,got);if(found.length)onCollect(id,found);
  const updated=getCollected(id);
  const target=fpTarget(world,p,updated,selected);
  if(selected!==null&&updated.includes(selected))selected=null;
  if(target===null){guide.textContent='All landmarks found';arrow.hidden=true;}
  else{
   const bearing=fpBearing(p,world.stars[target],yaw);
   const label=storyClues[id][target]+' · '+Math.ceil(bearing.distance)+' m';
   if(guide.textContent!==label)guide.textContent=label;
   arrow.hidden=false;arrow.style.transform='rotate('+bearing.angle+'rad)';
  }
  renderer.render({x:p[0],z:p[1],yaw,pitch,world,got:updated,time,friendHero});drawMini(updated);
  const nearest=world.stars.reduce((best,[x,z],i)=>updated.includes(i)?best:Math.min(best,Math.hypot(x-p[0],z-p[1])),Infinity);
  const label=Number.isFinite(nearest)?Math.ceil(nearest)+' m to nearest star':'World complete!';if(label!==status){status=label;onStatus(label);}
 }
 function lock(){if(active&&canvas.requestPointerLock){canvas.focus();const result=canvas.requestPointerLock();result?.catch?.(()=>onStatus('Mouse lock unavailable. Drag to look.'));}}
 function dispose(){setActive(false);renderer.dispose();runButton.removeEventListener('click',toggleRun);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('mousemove',lockedMove);canvas.removeEventListener('pointerdown',pointerDown);canvas.removeEventListener('pointermove',pointerMove);canvas.removeEventListener('pointerup',pointerUp);canvas.removeEventListener('pointercancel',pointerUp);padHandlers.forEach(f=>f());}
 return {setWorld,setActive,tick,lock,dispose,cycleTarget};
}

