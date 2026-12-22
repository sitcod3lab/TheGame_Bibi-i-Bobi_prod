export const heroNames = {
 bibi:'Биби', bobi:'Боби', zhizhi:'Жижи', r1:'Р1', daro:'Даро', zazi:'Зази', zina:'Зина',
 zik:'Зик', zuf:'Зуф', zuli:'Зули', santa:'Дедо Мраз', bocko:'Боцко', vera:'Вера',
 leona:'Леона', kuki:'Куки', fi:'Фи', alfej:'Алфеј', dzhemail:'Џемаил', gogo:'Снешкото Гого', wolfie:'Волче', frog:'Жаба', turtle:'Желка'
} as const;
export type HeroId = keyof typeof heroNames;
export const zones = [
 {id:'forest',name:'Волшебната шума',letter:'Ж',word:'Жаба',color:0x72c95a,sky:0x95ddd8},
 {id:'garage',name:'Гаражата на Боби',letter:'Р',word:'Робот',color:0xd3b28a,sky:0xffe3ad},
 {id:'zaz',name:'Планетата Заз',letter:'Ѕ',word:'Ѕвезда',color:0xa692d4,sky:0xb6a7ed},
 {id:'dino',name:'Оазата на диносаурусите',letter:'Ж',word:'Жирафа',color:0xd4ab68,sky:0xf7ce98},
 {id:'ohrid',name:'Охридското Езеро',letter:'Е',word:'Езеро',color:0x8cb58c,sky:0xb5e2fa},
 {id:'mine',name:'Рудникот на Џемаил',letter:'Џ',word:'Џем',color:0xb49bc5,sky:0xd6c6f2},
 {id:'snow',name:'Снешковград',letter:'С',word:'Снешко',color:0xdbeaf1,sky:0xb9d9f4}
] as const;
export type ZoneId = typeof zones[number]['id'];
export const zoneIds = zones.map(z=>z.id);
export const pictureWords = ['Жаба','Жирафа','Желка','Жито','Желуд'];
export const allHeroes = Object.keys(heroNames) as HeroId[];
export const npcRoster: Record<ZoneId,HeroId[]> = {
 forest:['bibi','bocko','frog','turtle'], garage:['bobi','r1','fi'], zaz:['zazi','zina','zik','zuf','zuli','santa'],
 dino:['daro','zhizhi','leona'],ohrid:['vera','kuki','wolfie'],mine:['dzhemail','alfej','fi'],snow:['gogo','santa','bobi']
};
export interface Save {version:1; hero:HeroId; zone:ZoneId; sound:boolean; progress:Partial<Record<ZoneId,number[]>>; stickers:ZoneId[]; quests:ZoneId[]}
export function freshSave():Save{return {version:1,hero:'bibi',zone:'forest',sound:true,progress:{},stickers:[],quests:[]};}
export function readSave(raw:string|null):Save {
 const s=freshSave();
 try {
  const v=JSON.parse(raw||'null'); if(!v||v.version!==1)return s;
  if(allHeroes.includes(v.hero))s.hero=v.hero;
  if(zoneIds.includes(v.zone))s.zone=v.zone;
  if(typeof v.sound==='boolean')s.sound=v.sound;
  for(const id of zoneIds)if(Array.isArray(v.progress?.[id]))s.progress[id]=[...new Set<number>(v.progress[id].filter((n:unknown)=>Number.isInteger(n)&&Number(n)>=0&&Number(n)<8))];
  for(const field of ['stickers','quests'] as const)if(Array.isArray(v[field]))s[field]=[...new Set<ZoneId>(v[field].filter((id:ZoneId)=>zoneIds.includes(id)))];
 } catch {} return s;
}
export function collect(s:Save,index:number):boolean {
 if(!Number.isInteger(index)||index<0||index>7)return false;
 const a=s.progress[s.zone]??=[];
 if(a.includes(index))return false;
 a.push(index);s.progress[s.zone]=a;

 return true;
}
export function questComplete(s:Save):void {if(!s.quests.includes(s.zone))s.quests.push(s.zone);}
export function stepDelta(dt:number):number{return Math.max(0,Math.min(.05,Number.isFinite(dt)?dt:0));}
export function blocked(x:number,z:number,obstacles:{x:number;z:number;r:number}[],r=.32):boolean {
 return !Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>22-r||Math.abs(z)>22-r||obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<r+o.r);
}
export const zoneWords:Record<ZoneId,readonly string[]> = {
 forest:['Жаба','Жирафа','Желка'],garage:['Робот','Рачка','Радио'],zaz:['Ѕвезда','Ѕвонче','Ѕид'],
 dino:['Жирафа','Желка','Желуд'],ohrid:['Езеро','Едро','Елка'],mine:['Џем','Џеб','Џин'],snow:['Снешко','Снег','Санка']
};
export function finishSticker(s:Save):boolean {
 if((s.progress[s.zone]?.length||0)!==8||!s.quests.includes(s.zone)||s.stickers.includes(s.zone))return false;
 s.stickers.push(s.zone);return true;
}
