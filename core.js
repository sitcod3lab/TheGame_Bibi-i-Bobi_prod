export const WORLD = {width:1200,height:720};
export const heroes = [
 {id:'bibi',name:'Bibi',hair:'#211e2a',light:'#504258',shirt:'#efb832',trim:'#9859ae',skin:'#ffcf9c',style:'pigtails'},
 {id:'bobi',name:'Bobi',hair:'#873d29',light:'#b65d39',shirt:'#69a744',trim:'#b3d66c',skin:'#efb988',style:'tuft'},
 {id:'gogo',name:'Gogo',hair:'#69452c',light:'#ae7850',shirt:'#42a991',trim:'#ffe29a',skin:'#f5bd8c',style:'cap'},
 {id:'zazi',name:'Zazi',hair:'#246d85',light:'#42b8b1',shirt:'#42b8b1',trim:'#9ce0cb',skin:'#42b8b1',style:'creature'},
 {id:'zina',name:'Zina',hair:'#b4782e',light:'#f0b63e',shirt:'#f0b63e',trim:'#ffe397',skin:'#f0b63e',style:'creature'},
 {id:'daro',name:'Daro',hair:'#286c80',light:'#42a8ab',shirt:'#42a8ab',trim:'#8dd9d0',skin:'#42a8ab',style:'creature'},
 {id:'zizi',name:'Zizhi',hair:'#ad508c',light:'#e98cba',shirt:'#e98cba',trim:'#ffcae3',skin:'#e98cba',style:'creature'}
];
export const maps = [
 {id:'meadow',name:'Sunny Meadow',subtitle:'Garden trail',ground:'#9ecb70',edge:'#78ab59',path:'#edce91',sky:'#bce9ef',spawn:[170,480],stars:[[280,265],[455,515],[610,220],[820,470],[1030,290]],obstacles:[[110,170,64],[265,140,48],[420,250,51],[730,115,54],[970,145,67],[1090,520,56],[650,565,55],[120,600,43]]},
 {id:'lake',name:'Crystal Lake',subtitle:'Lakeside discovery',ground:'#9bcb91',edge:'#70a96d',path:'#e9cf99',sky:'#b6e6f4',spawn:[140,480],stars:[[240,260],[395,575],[590,535],[840,545],[1040,420]],water:[730,235,320,170],obstacles:[[110,160,60],[305,130,57],[340,300,48],[1110,180,50],[1050,635,50],[725,655,40]]},
 {id:'snow',name:'Snowmanville',subtitle:'Winter village',ground:'#e5f1f5',edge:'#bad7e4',path:'#c0d8df',sky:'#c2e0f5',spawn:[150,490],stars:[[245,285],[420,550],[600,260],[810,525],[1030,350]],obstacles:[[110,150,60],[300,145,63],[490,145,65],[760,145,65],[980,150,65],[1100,570,50],[660,610,42]]},
 {id:'alphabet',name:'Alphabet Garden',subtitle:'Letter discovery trail',ground:'#a4ce85',edge:'#80ae72',path:'#edcf99',sky:'#bce8f0',spawn:[150,480],stars:[[270,265],[455,535],[620,230],[810,475],[1030,290]],obstacles:[[100,150,52],[300,140,48],[445,245,46],[740,120,52],[965,140,60],[1090,530,53],[650,590,48]]}
];
export function canStand(map,x,y,r=16){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<r||y<r||x>WORLD.width-r||y>WORLD.height-r)return false;
 if(map.water){const [cx,cy,rx,ry]=map.water;if(((x-cx)/(rx+r))**2+((y-cy)/(ry+r))**2<1)return false;}
 return !map.obstacles.some(([a,b,s])=>Math.hypot(x-a,y-b)<s+r);
}
export function move(map,p,dx,dy){
 let x=p.x,y=p.y;
 if(canStand(map,x+dx,y))x+=dx;
 if(canStand(map,x,y+dy))y+=dy;
 return {x,y};
}
export function direction(x,y){const n=Math.hypot(x,y);return n>1? [x/n,y/n]:[x,y];}
export function nearbyStars(map,p,collected){return map.stars.flatMap(([x,y],i)=>!collected.includes(i)&&Math.hypot(p.x-x,p.y-y)<38?[i]:[]);}
export function parseSave(raw){
 const result={hero:'bibi',map:'meadow',collected:{}};
 try{const s=JSON.parse(raw);if(heroes.some(h=>h.id===s.hero))result.hero=s.hero;if(maps.some(m=>m.id===s.map))result.map=s.map;
 for(const m of maps){const a=s.collected?.[m.id];if(Array.isArray(a))result.collected[m.id]=[...new Set(a.filter(i=>Number.isInteger(i)&&i>=0&&i<m.stars.length))];}
 }catch{}return result;
}

