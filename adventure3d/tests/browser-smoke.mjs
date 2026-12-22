import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const executablePath=process.env.CHROMIUM_PATH;
if(!executablePath)throw Error('Set CHROMIUM_PATH to an installed Chromium executable.');
const url=new URL('../dist/Bibi_Storybook_Adventure.html',import.meta.url).href;
const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
function watch(p){p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text());});}
try{
 const p=await browser.newPage({viewport:{width:800,height:600}});watch(p);
 await p.goto(url);await p.locator('#play').click();
 await p.keyboard.down('w');
 await p.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Портал'),null,{timeout:90000,polling:300});
 await p.keyboard.press('e');await p.keyboard.up('w');
 assert.equal(await p.locator('#panel').evaluate(e=>e.open),true);
 await p.getByRole('button',{name:/Волшебната шума/}).click();
 await p.reload();await p.locator('#play').click();
 await p.keyboard.down('w');
 await p.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Портал'),null,{timeout:90000,polling:300});
 await p.keyboard.down('a');
 await p.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Собери'),null,{timeout:90000,polling:300});
 await p.keyboard.up('w');await p.keyboard.up('a');await p.keyboard.press('e');
 await p.waitForFunction(()=>document.querySelector('#progress').textContent.includes('1/8'));
 await p.keyboard.down('a');
 await p.waitForFunction(()=>/Боцко|Биби|Жаба|Желка/.test(document.querySelector('#prompt').textContent),null,{timeout:30000,polling:300});
 await p.keyboard.up('a');await p.keyboard.press('e');
 await p.getByRole('button',{name:'Жаба',exact:true}).click();
 assert.match(await p.locator('#progress').innerText(),/Квиз ✓/);
 await p.locator('[data-panel=heroes]').click();await p.getByRole('button',{name:'Боби',exact:true}).click();
 await p.getByRole('button',{name:'Избери лик'}).click();assert.equal(await p.locator('#hero-name').innerText(),'Боби');
 await p.locator('[data-panel=maps]').click();await p.getByRole('button',{name:/Планетата Заз/}).click();
 assert.equal(await p.locator('#location').innerText(),'Планетата Заз');
 await p.locator('[data-panel=album]').click();await p.locator('#close').click();
 await p.locator('[data-panel=help]').click();await p.locator('#close').click();
 await p.locator('#sound').click();assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
 await p.keyboard.press('Space');
 for(const width of [360,768,1280,1920]){
  await p.setViewportSize({width,height:720});
  const overflow=await p.locator('.hud-top').evaluate(e=>[...e.querySelectorAll('button')].filter(b=>{const r=b.getBoundingClientRect();return r.left<0||r.right>innerWidth}).length);
  assert.equal(overflow,0,'HUD overflow at '+width);
 }
 await p.reload();await p.locator('#play').click();assert.equal(await p.locator('#hero-name').innerText(),'Боби');
 assert.equal(await p.locator('#location').innerText(),'Планетата Заз');
 await p.close();
 const mobile=await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 const m=await mobile.newPage();watch(m);await m.goto(url);await m.locator('#play').tap();
 assert.equal(await m.locator('#touch').isVisible(),true);
 await m.locator('[data-panel=maps]').tap();await m.getByRole('button',{name:/Снешковград/}).tap();
 assert.equal(await m.locator('#location').innerText(),'Снешковград');
 await mobile.close();
 assert.deepEqual(errors,[]);
 console.log('Browser smoke passed: portal, collection, quiz, gallery, travel, album, sound, save, four layouts and touch.');
}finally{await browser.close();}
