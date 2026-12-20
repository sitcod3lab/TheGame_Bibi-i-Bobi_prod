import {characterArt} from './character-art.js';
// Small WebGL renderer with illustrated companion billboards.
const artCache={};
function companionArt(id){
 if(!characterArt[id]||typeof Image==='undefined')return null;
 if(!artCache[id]){
  const entry={image:new Image(),pixels:null};artCache[id]=entry;
  entry.image.onload=()=>{
   const c=document.createElement('canvas');c.width=entry.image.width;c.height=entry.image.height;
   const ctx=c.getContext('2d');ctx.drawImage(entry.image,0,0);
   entry.pixels=ctx.getImageData(0,0,c.width,c.height).data;
  };
  entry.image.src=characterArt[id];
 }
 return artCache[id].pixels?artCache[id]:null;
}
function companionPlane(world,id,yaw){
 if(!characterArt[id])return null;
 const egg=world.kind==='eggtrail',x=world.spawn[0]+(egg?-1.15:1.2),z=world.spawn[1]+(egg?.2:-2.8);
 const art=companionArt(id);if(!art)return null;
 const h=2.05,w=h*art.image.width/art.image.height,rx=Math.cos(yaw)*w/2,rz=Math.sin(yaw)*w/2;
 return {art,points:[[x-rx,.025,z-rz],[x+rx,.025,z+rz],[x+rx,h+.025,z+rz],[x-rx,h+.025,z-rz]]};
}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function mesh(){
 const v=[];
 function tri(a,b,c,col,shade=1){
  const color=rgb(col).map(n=>Math.min(1,n*shade));
  for(const p of [a,b,c])v.push(...p,...color);
 }
 function quad(a,b,c,d,col,s=1){tri(a,b,c,col,s);tri(a,c,d,col,s);}
 function box(x,y,z,w,h,d,col){
  const X=x-w/2,Z=z-d/2,A=x+w/2,B=z+d/2,Y=y+h;
  quad([X,y,Z],[A,y,Z],[A,Y,Z],[X,Y,Z],col,.84);
  quad([A,y,B],[X,y,B],[X,Y,B],[A,Y,B],col,.96);
  quad([X,y,B],[X,y,Z],[X,Y,Z],[X,Y,B],col,.75);
  quad([A,y,Z],[A,y,B],[A,Y,B],[A,Y,Z],col,.89);
  quad([X,Y,Z],[A,Y,Z],[A,Y,B],[X,Y,B],col,1.07);
 }
 function cone(x,y,z,r,top,h,col,n=9){
  for(let i=0;i<n;i++){
   let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;
   const p=[x+Math.cos(a)*r,y,z+Math.sin(a)*r],q=[x+Math.cos(b)*r,y,z+Math.sin(b)*r];
   const s=[x+Math.cos(a)*top,y+h,z+Math.sin(a)*top],t=[x+Math.cos(b)*top,y+h,z+Math.sin(b)*top];
   const l=.78+.22*(.5+.5*Math.cos(a-2.3));quad(p,q,t,s,col,l);
   if(top>0)tri([x,y+h,z],s,t,col,1.04);
  }
 }
 function sphere(x,y,z,rx,ry,rz,col,n=10,m=6){
  const pt=(a,b)=>[x+rx*Math.cos(b)*Math.cos(a),y+ry*Math.sin(b),z+rz*Math.cos(b)*Math.sin(a)];
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,c=-Math.PI/2+j*Math.PI/m,d=-Math.PI/2+(j+1)*Math.PI/m;
   quad(pt(a,c),pt(b,c),pt(b,d),pt(a,d),col,.78+.16*j/m+.1*(.5+.5*Math.cos(a-2.3)));
  }
 }
 function disk(x,y,z,rx,rz,col,n=24){
  for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;tri([x,y,z],[x+rx*Math.cos(a),y,z+rz*Math.sin(a)],[x+rx*Math.cos(b),y,z+rz*Math.sin(b)],col);}
 }
 function tree(x,z,snow){
  disk(x,.018,z,.83,.64,snow?'#bbd4df':'#709e57');
  box(x,0,z,.23,1.4,.23,'#96613f');
  if(snow){
   for(let k=0;k<3;k++){let y=.85+k*.73,r=1.05-k*.23;cone(x,y,z,r,0,1.45,'#398273');cone(x,y+.40,z,r*.81,0,1.13,'#e9f8ff');}
  }else{
   sphere(x,2,z,1.02,1.12,1.02,'#65ac50');
   sphere(x-.63,1.85,z,.62,.73,.65,'#78b952');sphere(x+.58,1.87,z,.67,.77,.67,'#70b34f');
   for(let i=0;i<5;i++){let a=i*1.25;sphere(x+.89*Math.cos(a),1.75+(i%2)*.4,z+.89*Math.sin(a),.13,.13,.13,'#ffc367',7,4);}
  }
 }
 function house(x,z,snow){
  disk(x,.02,z,1.7,1.45,'#a99d78');
  box(x,0,z,2.3,1.75,2,'#efc88c');
  // Roof ridge runs along Z.
  const a=[x-1.37,1.7,z-1.22],b=[x,2.8,z-1.22],c=[x+1.37,1.7,z-1.22];
  const d=[x-1.37,1.7,z+1.22],e=[x,2.8,z+1.22],f=[x+1.37,1.7,z+1.22];
  const roof=snow?'#7b9fba':'#b95945';
  quad(a,b,e,d,roof,.85);quad(b,c,f,e,roof,1.03);tri(a,c,b,'#e9bb7d');tri(d,f,e,'#e9bb7d');
  if(snow){quad([a[0],a[1]+.08,a[2]],[b[0],b[1]+.08,b[2]],[e[0],e[1]+.08,e[2]],[d[0],d[1]+.08,d[2]],'#f4fbff');quad([b[0],b[1]+.08,b[2]],[c[0],c[1]+.08,c[2]],[f[0],f[1]+.08,f[2]],[e[0],e[1]+.08,e[2]],'#f4fbff');}
  box(x,0,z+1.015,.55,1.12,.06,'#835238');box(x+.16,.55,z+1.06,.07,.07,.07,'#ffd47c');
  for(const xx of [-.81,.81]){box(x+xx,.81,z+1.02,.43,.52,.07,'#856349');box(x+xx,.88,z+1.07,.32,.37,.06,'#8ad2dc');}
  box(x+.72,2.05,z-.52,.24,.61,.27,'#a4674e');
 }
 function star(x,y,z,yaw=0){
  const ring=[];for(let i=0;i<10;i++){let a=Math.PI/2+i*Math.PI/5,r=i%2?.19:.42;ring.push([x+Math.cos(a)*r*Math.cos(yaw),y+Math.sin(a)*r,z+Math.cos(a)*r*Math.sin(yaw)]);}
  for(let i=0;i<10;i++){
   tri([x,y,z+.15],ring[i],ring[(i+1)%10],'#ffcb53',i%2?.83:1.12);
   tri([x,y,z-.15],ring[(i+1)%10],ring[i],'#eaa638',.95);
  }
 }
 function friend(x,z,hero){
  const h={bibi:['#292437','#f16b79'],bobi:['#342333','#388bd0'],gogo:['#69452c','#42a991']}[hero]||['#292437','#f16b79'];
  disk(x,.03,z,.38,.3,'#68844e');
  for(const dx of [-.14,.14]){
   box(x+dx,.09,z,.15,.49,.17,'#35475c');
   sphere(x+dx,.09,z+.06,.105,.085,.17,'#293b50',8,4);
  }
  cone(x,.54,z,.30,.23,.57,h[1],10);
  cone(x,1.03,z,.25,.23,.13,'#ffcf77',10);
  box(x+.10,.84,z+.21,.10,.26,.055,'#ffcf77');
  for(const dx of [-.34,.34]){
   box(x+dx,.61,z,.16,.43,.18,h[1]);
   sphere(x+dx,.58,z,.095,.12,.095,'#ffca96',8,4);
  }
  sphere(x,1.42,z,.39,.42,.36,h[0]);
  sphere(x,1.38,z+.17,.30,.31,.27,'#ffca96');
  for(const dx of [-.12,.12]){
   sphere(x+dx,1.42,z+.425,.043,.062,.035,hero==='bibi'?'#3985c2':'#273341',8,4);
   sphere(x+dx-.01,1.45,z+.451,.012,.017,.012,'#fff4df',6,4);
   sphere(x+dx*1.45,1.33,z+.38,.055,.025,.028,'#ef967f',7,4);
  }
  sphere(x,1.27,z+.406,.065,.025,.025,'#a4574c',8,4);
  for(let j=0;j<3;j++)sphere(x-.18+j*.17,1.64+(j===1?.04:0),z+.25,.15,.12,.16,h[0],8,4);
  if(hero==='bibi'){
   for(const side of [-1,1]){
    sphere(x+side*.37,1.45,z,.12,.15,.14,'#ffce66',8,4);
    sphere(x+side*.48,1.35,z-.02,.15,.25,.17,h[0],9,5);
   }
  }
  if(hero==='bobi')for(let i=0;i<3;i++)cone(x-.12+i*.12,1.71,z,.10,0,.15,h[0],6);
  if(hero==='gogo'){cone(x,1.72,z,.32,.23,.13,h[1]);box(x,1.70,z+.28,.43,.045,.28,'#ffe29a');}
 }
 return {v,tri,quad,box,cone,sphere,disk,tree,house,star,friend};
}
function eggObject(m,x,y,z,color,scale=1){
 m.sphere(x,y+.33*scale,z,.23*scale,.34*scale,.23*scale,color,12,8);
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5;
  m.sphere(x+Math.cos(a)*.205*scale,y+(.27+(i%2)*.13)*scale,z+Math.sin(a)*.205*scale,.06*scale,.065*scale,.06*scale,'#fff0ae',7,4);}
}
function eggPet(m,x,y,z,kind){
 const colors=['#f18cb1','#65c8e5','#ae94ed'],c=colors[kind];
 m.sphere(x,y+.25,z,.27,.23,.24,c,10,6);
 for(const side of [-1,1]){
  m.sphere(x+side*.13,y+.3,z+.19,.065,.08,.06,'#26394a',8,4);
  m.cone(x+side*.16,y+.42,z,.09,0,.19,c,7);
 }
 m.sphere(x,y+.18,z+.23,.09,.055,.055,'#fff0c0',8,4);
}
function eggStatic(w,hero){
 const m=mesh(),t=w.theme;
 for(const p of w.platforms){
  m.box(p.x,p.y-.31,p.z,p.w+.08,.19,p.d+.08,t.trim);
  m.box(p.x,p.y-.13,p.z,p.w,.13,p.d,t.top);
  m.box(p.x,p.y-1.02,p.z,p.w*.93,.73,p.d*.93,t.side);
  m.cone(p.x,p.y-1.95,p.z,.35,Math.min(p.w,p.d)*.5,.95,t.side,5);
  if(p.checkpoint){
   m.cone(p.x-p.w/2+.18,p.y,p.z,.07,.07,1.3,'#936344',7);
   m.box(p.x-p.w/2+.43,p.y+1.02,p.z,.53,.28,.06,'#ffe18a');
  }
  if(p.nest!==null){
   m.disk(p.x,p.y+.012,p.z,.66,.58,'#a97943',18);
   m.cone(p.x,p.y+.02,p.z,.55,.46,.12,'#cf9b59',16);
  }
  // Decorative details stay along the outside edge of each landing surface.
  for(const side of [-1,1])for(let j=0;j<3;j++){
   const x=p.x+side*(p.w/2-.13),z=p.z+(j-1)*p.d*.29,y=p.y;
   if(w.id==='meadow'){
    m.cone(x,y,z,.026,.02,.16,'#528d49',5);
    m.sphere(x,y+.18,z,.11,.075,.11,j%2?'#f8cf80':'#f4a4bb',7,4);
    m.sphere(x,y+.22,z,.044,.04,.044,'#ffe8a0',6,4);
   }else if(w.id==='lake'){
    m.cone(x,y,z,.09,.025,.27+(j%2)*.1,'#9de0dc',5);
   }else{
    m.sphere(x,y+.045,z,.13,.08,.13,'#f5fbff',7,4);
   }
  }
 }
 const p=w.platforms[0];
 m.disk(p.x,p.y+.012,p.z,1.15,1.05,'#f4d588',24);
 // Home arch sits behind the landing area.
 for(const dx of [-1.45,1.45]){
  m.box(p.x+dx,p.y,p.z+.95,.18,2.15,.2,'#ad7751');
  m.sphere(p.x+dx,p.y+2.18,p.z+.95,.18,.18,.18,'#ffe298',8,5);
 }
 m.box(p.x,p.y+2.05,p.z+.95,3.1,.23,.23,'#e6ad62');
 if(!characterArt[hero])m.friend(p.x-1.15,p.z+.2,hero);
 // Distant floating scenery and clouds establish depth.
 for(let i=0;i<24;i++){
  const a=i*Math.PI*2/24,x=12+Math.cos(a)*30,z=9+Math.sin(a)*30;
  m.cone(x,-5,z,1,3+(i%3),5+(i%4)*1.2,t.side,7);
  if(i%2===0)m.sphere(x,5+(i%3),z,2,.45,1,'#f0f8fb',8,4);
 }
 return m.v;
}
function dynamicScene(w,got,time,yaw,state){
 const m=mesh();
 if(w.kind==='eggtrail'){
  const delivered=state?.delivered||[],carry=state?.carry;
  for(const p of w.platforms)if(p.nest!==null&&!delivered.includes(p.nest)&&!(carry&&carry.world===w.id&&carry.kind===p.nest))
   eggObject(m,p.x,p.y+.12,p.z,[w.theme.egg,'#ffd579','#9de0d6'][p.nest]);
  const home=w.platforms[0];
  (state?.pets||[]).forEach((n,i)=>{if(n>0)eggPet(m,home.x-.75+i*.75,home.y,home.z-.95,i);});
 }else w.stars.forEach(([a,b],i)=>{if(!got.includes(i))m.star(a,1.05+Math.sin(time*2+i)*.12,b,yaw);});
 return m.v;
}
function staticMesh(w,id,friendHero){
 if(w.kind==='eggtrail')return eggStatic(w,friendHero);
 const m=mesh(),snow=id==='snow';
 m.quad([0,0,0],[24,0,0],[24,0,18],[0,0,18],w.ground);
 let seed=7821;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<290;i++){const x=rand()*24,z=rand()*18;
  m.disk(x,.008,z,.035+rand()*.09,.025+rand()*.07,snow?'#f4fbff':'#80b75d',5);
 }
 // A broad winding trail, built from joined strips.
 // Trail runs east to west, with a gentle bend.
 const trailZ=x=>14-3.2*Math.sin(x*Math.PI/24);
 for(let x=0;x<24;x+=.5){const a=trailZ(x),b=trailZ(x+.5);
  m.quad([x,.018,a-1],[x+.5,.018,b-1],[x+.5,.018,b+1],[x,.018,a+1],w.path);
 }
 if(w.lake){const [x,z,rx,rz]=w.lake;m.disk(x,.035,z,rx+.18,rz+.18,'#d5bb80');m.disk(x,.045,z,rx,rz,'#55a9c7');
  for(let i=0;i<50;i++){let a=rand()*2-1,b=rand()*2-1;if(a*a+b*b<.8)m.disk(x+a*rx,.05,z+b*rz,.20,.025,'#9bd9df',6);}
 }
 // Boundary walls and fence posts.
 const wall=snow?'#b8d1dc':'#8eaa69';
 m.box(12,0,.28,24,.65,.55,wall);m.box(12,0,17.72,24,.65,.55,wall);
 m.box(.28,0,9,.55,.65,18,wall);m.box(23.72,0,9,.55,.65,18,wall);
 for(let x=1;x<24;x+=2){m.box(x,0,.28,.17,1,.17,snow?'#e7f6fc':'#986e48');}
 // Distant mountain silhouettes outside the playable boundary.
 for(let i=0;i<28;i++){const a=i*Math.PI*2/28,x=12+Math.cos(a)*32,z=9+Math.sin(a)*32;
  m.cone(x,-2,z,4+rand()*4,0,6+rand()*8,snow?'#a3bfd4':'#86b8a3',7);
 }
 for(const [x,z] of w.trees)m.tree(x,z,snow);
 for(const [x,z] of w.houses)m.house(x,z,snow);
 // Distinct landmarks help players orient themselves in each world.
 if(id==='meadow'){
  const [x,z]=w.houses[0];
  m.box(x,2.65,z,.18,.66,.18,'#936344');
  m.sphere(x,3.34,z,.15,.15,.15,'#ffd16a');
  for(let i=0;i<6;i++){const a=i*Math.PI/3;
   m.sphere(x+Math.cos(a)*.34,3.34,z+Math.sin(a)*.34,.14,.12,.14,'#f4b5c5',7,4);}
 }
 if(w.lake){
  const [x,z,rx,rz]=w.lake;
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,xx=x+Math.cos(a)*rx*.77,zz=z+Math.sin(a)*rz*.77;
   m.disk(xx,.057,zz,.23,.17,'#70b979',10);
   if(i%3===0)m.sphere(xx,.12,zz,.09,.10,.09,'#f5bdd1',7,4);
  }
  // A low boardwalk extends over the water while the shore remains walkable.
  for(let i=0;i<7;i++)m.box(x-rx-.5+i*.24,.07,z,.22,.10,1.1,i%2?'#b78054':'#ca9466');
 }
 if(snow){
  for(const [x,z] of w.houses){
   m.box(x+.95,1.58,z+1.05,.12,.18,.10,'#ffd479');
   m.cone(x+.95,1.76,z+1.05,.12,0,.10,'#627f94',6);
  }
  if(w.snowman){const [x,z]=w.snowman;
   for(let i=0;i<3;i++)m.sphere(x,.36+i*.19,z+.39,.045,.045,.045,'#506879',7,4);
   for(const dx of [-.11,.11])m.sphere(x+dx,1.03,z+.25,.04,.05,.04,'#405367',7,4);
   m.cone(x,.94,z+.29,.06,0,.10,'#eb904a',6);
  }
 }
 for(const [x,z] of w.rocks){m.sphere(x,.22,z,.5,.34,.44,snow?'#b0c8d4':'#a9a58d');}
 if(w.snowman){const [x,z]=w.snowman;m.sphere(x,.45,z,.43,.45,.43,'#f4fbff');m.sphere(x,.99,z,.29,.29,.29,'#f4fbff');m.cone(x,1.22,z,.23,.19,.16,'#415970');}
 for(let i=0;i<85;i++){const x=1+rand()*22,z=1+rand()*16;
  if(!snow&&!w.lake&&i%2===0||id==='lake'&&i%3===0){
   if(w.lake&&((x-w.lake[0])/w.lake[2])**2+((z-w.lake[1])/w.lake[3])**2<1)continue;
   m.cone(x,.01,z,.035,.025,.17,'#5e994e',5);m.sphere(x,.20,z,.09,.075,.09,i%2?'#f3a1b4':'#ffdc87',6,4);
  }
 }
 if(!characterArt[friendHero])m.friend(w.spawn[0]+1.2,w.spawn[1]-2.8,friendHero);
 return m.v;
}
function createGLRenderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true});if(!gl)throw Error('WebGL is unavailable on this device.');
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
 const prog=gl.createProgram();
 gl.attachShader(prog,shader(gl.VERTEX_SHADER,`attribute vec3 pos;attribute vec3 color;uniform vec3 eye,forward,right,up;uniform float aspect;varying vec3 col;varying float depth;
 void main(){vec3 d=pos-eye;float z=dot(d,forward);float f=1.65;gl_Position=vec4(dot(d,right)*f/aspect,dot(d,up)*f,z*1.002-0.1001,z);col=color;depth=z;}`));
 gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 col;varying float depth;uniform vec3 sky;
 void main(){float fog=clamp((depth-19.0)/28.0,0.0,0.78);gl_FragColor=vec4(mix(col,sky,fog),1.0);}`));
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 const loc=Object.fromEntries(['eye','forward','right','up','aspect','sky'].map(n=>[n,gl.getUniformLocation(prog,n)]));
 const pos=gl.getAttribLocation(prog,'pos'),color=gl.getAttribLocation(prog,'color');
 const fixed=gl.createBuffer(),dynamic=gl.createBuffer();let count=0,sky=[.7,.87,.94];
 const spriteProgram=gl.createProgram();
 gl.attachShader(spriteProgram,shader(gl.VERTEX_SHADER,`attribute vec3 pos;attribute vec2 uv;uniform vec3 eye,forward,right,up;uniform float aspect;varying vec2 tex;
 void main(){vec3 d=pos-eye;float z=dot(d,forward);gl_Position=vec4(dot(d,right)*1.65/aspect,dot(d,up)*1.65,z*1.002-0.1001,z);tex=uv;}`));
 gl.attachShader(spriteProgram,shader(gl.FRAGMENT_SHADER,`precision mediump float;uniform sampler2D art;varying vec2 tex;void main(){vec4 c=texture2D(art,tex);if(c.a<0.4)discard;gl_FragColor=c;}`));
 gl.linkProgram(spriteProgram);if(!gl.getProgramParameter(spriteProgram,gl.LINK_STATUS))throw Error('Companion shader failed');
 const sloc=Object.fromEntries(['eye','forward','right','up','aspect','art'].map(n=>[n,gl.getUniformLocation(spriteProgram,n)]));
 const spos=gl.getAttribLocation(spriteProgram,'pos'),suv=gl.getAttribLocation(spriteProgram,'uv'),sb=gl.createBuffer(),textures=new Map();
 function drawCompanion(state,width,height,eye,forward,right,up){
  const plane=companionPlane(state.world,state.friendHero,state.yaw);if(!plane)return;
  let texture=textures.get(state.friendHero);
  if(!texture){texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,plane.art.image);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);textures.set(state.friendHero,texture);}
  gl.useProgram(spriteProgram);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.uniform3f(sloc.eye,...eye);gl.uniform3f(sloc.forward,...forward);gl.uniform3f(sloc.right,...right);gl.uniform3f(sloc.up,...up);gl.uniform1f(sloc.aspect,width/height);gl.uniform1i(sloc.art,0);
  const [a,b,c,d]=plane.points,verts=[...a,0,1,...b,1,1,...c,1,0,...a,0,1,...c,1,0,...d,0,0];
  gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);
  gl.disableVertexAttribArray(pos);gl.disableVertexAttribArray(color);
  gl.enableVertexAttribArray(spos);gl.enableVertexAttribArray(suv);gl.vertexAttribPointer(spos,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(suv,2,gl.FLOAT,false,20,12);
  gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(spos);gl.disableVertexAttribArray(suv);
 }
 function setWorld(w,id,friendHero){const v=staticMesh(w,id,friendHero);count=v.length/6;sky=rgb(w.sky);gl.bindBuffer(gl.ARRAY_BUFFER,fixed);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);}
 function drawBuffer(buf,n){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(color);gl.vertexAttribPointer(color,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,n);}
 function render(state){
  const {x,z,yaw,pitch,world,got,time,friendHero}=state;
  const ratio=Math.min(2,window.devicePixelRatio||1),width=Math.max(1,Math.round(canvas.clientWidth*ratio)),height=Math.max(1,Math.round(canvas.clientHeight*ratio));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.useProgram(prog);
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  gl.uniform3f(loc.eye,x,state.eyeY??1.48,z);gl.uniform3f(loc.forward,sy*cp,sp,-cy*cp);gl.uniform3f(loc.right,cy,0,sy);gl.uniform3f(loc.up,-sy*sp,cp,cy*sp);
  gl.uniform1f(loc.aspect,width/height);gl.uniform3f(loc.sky,...sky);drawBuffer(fixed,count);
  const v=dynamicScene(world,got,time,yaw,state.eggState);
  gl.bindBuffer(gl.ARRAY_BUFFER,dynamic);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW);drawBuffer(dynamic,v.length/6);
  drawCompanion(state,width,height,[x,state.eyeY??1.48,z],[sy*cp,sp,-cy*cp],[cy,0,sy],[-sy*sp,cp,cy*sp]);
 }
 return {setWorld,render,dispose(){gl.deleteBuffer(fixed);gl.deleteBuffer(dynamic);gl.deleteBuffer(sb);for(const t of textures.values())gl.deleteTexture(t);gl.deleteProgram(spriteProgram);gl.deleteProgram(prog);}};
}

// Canvas 2D fallback for browsers without a working WebGL context.
function triangles(vertices){
 const list=[];
 for(let i=0;i<vertices.length;i+=18){
  const a=vertices.slice(i,i+3),b=vertices.slice(i+6,i+9),c=vertices.slice(i+12,i+15);
  const [red,green,blue]=vertices.slice(i+3,i+6).map(v=>Math.round(v*255));
  const color=((255<<24)|(blue<<16)|(green<<8)|red)>>>0;
  list.push({points:[a,b,c],color,flat:Math.max(a[1],b[1],c[1])<.065});
 }
 return list;
}
function createSoftwareRenderer(canvas){
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas rendering unavailable');
 let fixed=[],lastTime=-1,lastView='';
 function setWorld(w,id,hero){fixed=triangles(staticMesh(w,id,hero));lastView='';}
 function render(state){
  const {x,z,yaw,pitch,world,got,time}=state;
  const scale=Math.min(1,800/Math.max(1,canvas.clientWidth));
  const w=Math.max(1,Math.round(canvas.clientWidth*scale)),h=Math.max(1,Math.round(canvas.clientHeight*scale));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;lastView='';}
  const companion=companionPlane(world,state.friendHero,yaw);
  const signature=[x.toFixed(3),z.toFixed(3),state.eyeY,yaw.toFixed(3),pitch.toFixed(3),got.join(','),JSON.stringify(state.eggState||null),!!companion,w,h].join('|');
  if(signature===lastView&&time-lastTime<.2)return;
  if(signature!==lastView&&lastView&&time-lastTime<1/24)return;
  lastTime=time;lastView=signature;
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  const right=[cy,0,sy],up=[-sy*sp,cp,cy*sp],forward=[sy*cp,sp,-cy*cp];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const project=p=>{const d=[p[0]-x,p[1]-(state.eyeY??1.48),p[2]-z];return [dot(d,right),dot(d,up),dot(d,forward)];};
  const near=.09,f=h*1.65/2;
  const image=ctx.createImageData(w,h),pixels=new Uint32Array(image.data.buffer),depth=new Float32Array(w*h);
  function raster(a,b,c,color){
   const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<.0001)return;
   const minX=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),maxX=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])));
   const minY=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),maxY=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
   const inv=1/area,du=(c[1]-a[1])*inv,dv=-(b[1]-a[1])*inv;
   for(let yy=minY;yy<=maxY;yy++){
    let u=((minX+.5-a[0])*(c[1]-a[1])-(yy+.5-a[1])*(c[0]-a[0]))*inv;
    let v=((b[0]-a[0])*(yy+.5-a[1])-(b[1]-a[1])*(minX+.5-a[0]))*inv;
    let idx=yy*w+minX;
    for(let xx=minX;xx<=maxX;xx++,idx++,u+=du,v+=dv){
     if(u<0||v<0||u+v>1)continue;
     const z=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]);
     if(z>depth[idx]){depth[idx]=z;pixels[idx]=color;}
    }
   }
  }
  function add(t){
   const p=t.points.map(project);if(p.every(v=>v[2]<near)||p.every(v=>v[2]>60))return;
   const clipped=[];
   for(let i=0;i<3;i++){
    const a=p[i],b=p[(i+1)%3],ina=a[2]>=near,inb=b[2]>=near;
    if(ina)clipped.push(a);
    if(ina!==inb){const q=(near-a[2])/(b[2]-a[2]);clipped.push([a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,near]);}
   }
   const pts=clipped.map(([a,b,c])=>[w/2+a*f/c,h/2-b*f/c,1/c]);
   for(let i=1;i+1<pts.length;i++)raster(pts[0],pts[i],pts[i+1],t.color);
  }
  fixed.forEach(add);
  triangles(dynamicScene(world,got,time,yaw,state.eggState)).forEach(add);
  if(companion){
   const projected=companion.points.map(project);
   if(projected.every(p=>p[2]>=near)){
    const screen=projected.map(([a,b,c])=>[w/2+a*f/c,h/2-b*f/c,1/c]);
    const uv=[[0,1],[1,1],[1,0],[0,0]],{pixels,image:art}=companion.art;
    function textureTri(i,j,k){
     const a=screen[i],b=screen[j],c=screen[k],area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<.0001)return;
     const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])));
     const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
     for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++){
      const u=((xx+.5-a[0])*(c[1]-a[1])-(yy+.5-a[1])*(c[0]-a[0]))/area;
      const v=((b[0]-a[0])*(yy+.5-a[1])-(b[1]-a[1])*(xx+.5-a[0]))/area;
      if(u<0||v<0||u+v>1)continue;
      const t=1-u-v,z=t*a[2]+u*b[2]+v*c[2],idx=yy*w+xx;if(z<=depth[idx])continue;
      const tx=Math.min(art.width-1,Math.max(0,Math.floor((t*uv[i][0]*a[2]+u*uv[j][0]*b[2]+v*uv[k][0]*c[2])/z*art.width)));
      const ty=Math.min(art.height-1,Math.max(0,Math.floor((t*uv[i][1]*a[2]+u*uv[j][1]*b[2]+v*uv[k][1]*c[2])/z*art.height)));
      const n=(ty*art.width+tx)*4;if(pixels[n+3]<102)continue;
      pixelsAt(idx,pixels,n,z);
     }
    }
    function pixelsAt(idx,src,n,z){depth[idx]=z;const k=idx*4;image.data[k]=src[n];image.data[k+1]=src[n+1];image.data[k+2]=src[n+2];image.data[k+3]=255;}
    textureTri(0,1,2);textureTri(0,2,3);
   }
  }
  ctx.putImageData(image,0,0);
 }
 return {canvas,setWorld,render,dispose(){fixed=[];}};
}
export function createRenderer(canvas){
 try{return createGLRenderer(canvas);}
 catch{
  // A failed shader may already have claimed the original canvas.
  if(!canvas.getContext('2d')){const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;}
  return createSoftwareRenderer(canvas);
 }
}
