// Egg Trail simulation. Coordinates and heights are in metres.
const routes={
 alphabet:[[4,15,0,4,3],[7,13,.25,2.8,2.6],[10,11,.5,2.8,2.6],[10,8,.75,2.6,2.5],[7,5.5,1,2.7,2.5],[4,3.5,1.25,3,2.5],[13.4,9.5,.8,2.7,2.6],[16.6,7.5,1.05,2.7,2.6],[20,5.6,1.3,3,2.7],[16.3,4,1.15,2.7,2.5],[12.9,3.3,1.35,3,2.6]],
 meadow:[[4,15,0,4,3],[7,12.7,.25,2.8,2.6],[10,10.8,.5,2.8,2.6],[10,7.5,.75,2.6,2.5],[7,5.4,1,2.7,2.5],[4,3.5,1.25,3,2.5],[13.4,9.2,.8,2.7,2.6],[16.6,7.5,1.05,2.7,2.5],[20,5.6,1.3,3,2.7],[16.3,4,1.15,2.7,2.5],[12.9,3.3,1.35,3,2.6]],
 lake:[[4,15,0,4,3],[7.2,13,.25,2.8,2.6],[10.5,12,.5,2.8,2.6],[12.5,9.3,.75,2.6,2.5],[10.2,6.6,1,2.7,2.5],[7.3,4.2,1.25,3,2.5],[15.8,10.4,.8,2.7,2.6],[19,9.1,1.05,2.7,2.5],[21.3,6.5,1.3,3,2.7],[18,4.5,1.15,2.7,2.5],[14.7,3.3,1.35,3,2.6]],
 snow:[[4,15,0,4,3],[6.8,12.5,.25,2.8,2.6],[9.8,10.9,.5,2.8,2.6],[12.8,9,.8,2.6,2.5],[11.2,5.8,1.1,2.7,2.5],[8.2,3.5,1.4,3,2.5],[15.8,10.1,1.05,2.7,2.6],[18.7,8,1.35,2.7,2.5],[21.2,5.7,1.6,3,2.7],[18,3.2,1.45,2.7,2.5],[14.9,3.2,1.6,3,2.6]]
};
export const eggThemes={
 alphabet:{name:'Alphabet Trail',sky:'#bce8f0',top:'#a4ce85',side:'#97724d',trim:'#d5a565',egg:'#f5a8c7'},
 meadow:{name:'Daisy Gardens',sky:'#a8dced',top:'#91c969',side:'#97724d',trim:'#d5a565',egg:'#f5a8c7'},
 lake:{name:'Crystal Crossing',sky:'#a7dcee',top:'#71bfba',side:'#527f91',trim:'#9fd9d0',egg:'#80d9ef'},
 snow:{name:'Frosty Peaks',sky:'#b8d6f0',top:'#e6f3fa',side:'#6688a8',trim:'#bdd6e6',egg:'#b7a2f0'}
};
export const eggCourses=Object.fromEntries(Object.entries(routes).map(([id,rows])=>[id,{
 kind:'eggtrail',id,sky:eggThemes[id].sky,theme:eggThemes[id],spawn:[4,15],
 platforms:rows.map(([x,z,y,w,d],i)=>({x,z,y,w,d,checkpoint:i===2||i===6,nest:[5,8,10].includes(i)?[5,8,10].indexOf(i):null})),
 trees:[],houses:[],rocks:[]
}]));
export const eggKinds=['Daisy Puff','Ripple Fin','Frost Flit'];
export function eggLanding(course,x,z,oldY,newY){
 if(newY>oldY)return null;
 return course.platforms.filter(p=>oldY>=p.y-.0001&&newY<=p.y&&Math.abs(x-p.x)<=p.w/2+.08&&Math.abs(z-p.z)<=p.d/2+.08).sort((a,b)=>b.y-a.y)[0]||null;
}
export function eggNear(p,platform,r=1.35){return Math.hypot(p.x-platform.x,p.z-platform.z)<=r&&Math.abs(p.y-platform.y)<.45;}
export function eggStep(course,state,input,dt){
 dt=Math.max(0,Math.min(.08,dt));
 const p={...state},n=Math.max(1,Math.ceil(dt/.012)),step=dt/n;
 for(let i=0;i<n;i++){
  const speed=3.8,dx=(Math.sin(p.yaw)*(input.forward||0)+Math.cos(p.yaw)*(input.side||0)),dz=(-Math.cos(p.yaw)*(input.forward||0)+Math.sin(p.yaw)*(input.side||0));
  const mag=Math.max(1,Math.hypot(dx,dz));
  const blocked=(x,z)=>course.platforms.some(q=>p.y<q.y-.16&&Math.abs(x-q.x)<q.w/2+.13&&Math.abs(z-q.z)<q.d/2+.13&&p.y>q.y-1.1);
  const nx=p.x+dx/mag*speed*step,nz=p.z+dz/mag*speed*step;
  if(!blocked(nx,p.z))p.x=nx;if(!blocked(p.x,nz))p.z=nz;
  if(i===0&&input.jump&&p.grounded){p.vy=5.8;p.grounded=false;}
  const oldY=p.y;p.vy-=13*step;const nextY=p.y+p.vy*step;
  const land=eggLanding(course,p.x,p.z,oldY,nextY);
  if(land){p.y=land.y;p.vy=0;p.grounded=true;if(land.checkpoint)p.checkpoint=course.platforms.indexOf(land);}
  else{p.y=nextY;p.grounded=false;}
  if(p.y< -5){const q=course.platforms[p.checkpoint]||course.platforms[0];p.x=q.x;p.z=q.z;p.y=q.y;p.vy=0;p.grounded=true;}
 }
 return p;
}
export function eggSpawn(course){const p=course.platforms[0];return {x:p.x,z:p.z,y:p.y,vy:0,grounded:true,checkpoint:0,yaw:.85};}
export function eggNewSave(){return {version:1,coins:0,pets:[0,0,0],delivered:{meadow:[],lake:[],snow:[],alphabet:[]},queue:[],hatchLevel:0,bonusLevel:0,carry:null,income:0};}
export function eggReadSave(raw){
 const s=eggNewSave();try{
  const a=JSON.parse(raw);if(!a||a.version!==1)return s;
  const int=(v,max)=>Number.isInteger(v)&&v>=0?Math.min(v,max):0;
  s.coins=int(a.coins,1000000);s.hatchLevel=int(a.hatchLevel,3);s.bonusLevel=int(a.bonusLevel,3);
  if(Array.isArray(a.pets))s.pets=s.pets.map((_,i)=>int(a.pets[i],10000));
  for(const id of Object.keys(eggCourses))if(Array.isArray(a.delivered?.[id]))s.delivered[id]=[...new Set(a.delivered[id].filter(i=>Number.isInteger(i)&&i>=0&&i<3))];
  if(Array.isArray(a.queue))s.queue=a.queue.filter(q=>q&&Number.isInteger(q.kind)&&q.kind>=0&&q.kind<3&&Number.isFinite(q.ready)).slice(0,100);
  if(a.carry&&eggCourses[a.carry.world]&&Number.isInteger(a.carry.kind)&&a.carry.kind>=0&&a.carry.kind<3&&!s.delivered[a.carry.world].includes(a.carry.kind))s.carry={world:a.carry.world,kind:a.carry.kind};
  s.income=Number.isFinite(a.income)?Math.max(0,Math.min(9.99,a.income)):0;
 }catch{}return s;
}
export function eggPickup(course,p,save){
 if(save.carry||!p.grounded)return false;
 const q=course.platforms.find(q=>q.nest!==null&&!save.delivered[course.id].includes(q.nest)&&eggNear(p,q));
 if(!q)return false;save.carry={world:course.id,kind:q.nest};return true;
}
export function eggDeliver(course,p,save,now){
 if(!save.carry||save.carry.world!==course.id||!p.grounded||!eggNear(p,course.platforms[0],1.6))return false;
 const kind=save.carry.kind;if(save.delivered[course.id].includes(kind))return false;
 save.delivered[course.id].push(kind);save.coins+=25;save.queue.push({kind,ready:now+(6-save.hatchLevel)*1000});save.carry=null;return true;
}
export function eggAdvance(save,now,dt){
 let changed=false;
 save.queue=save.queue.filter(q=>{if(q.ready<=now){save.pets[q.kind]++;changed=true;return false;}return true;});
 save.income+=Math.max(0,Math.min(.12,dt));
 while(save.income>=10-1e-8){save.income=Math.max(0,save.income-10);const pets=save.pets.reduce((a,b)=>a+b,0);if(pets){save.coins+=pets*(1+save.bonusLevel);changed=true;}}
 return changed;
}
export function eggUpgrade(save,type){
 if(!['hatch','bonus'].includes(type))return false;
 const field=type+'Level',cost=(type==='hatch'?40:60)*(save[field]+1);
 if(save[field]>=3||save.coins<cost)return false;save.coins-=cost;save[field]++;return true;
}

