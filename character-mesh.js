// Stylized, original 3D companion meshes. Coordinates are metres, Y up, front +Z.
// Each vertex carries a baked directional light color for the lightweight renderer.
const meshCache = new Map();
function meshColor(hex) {
  return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
}
function makeCompanion(id) {
  if(meshCache.has(id)) return meshCache.get(id);
  const v=[];
  const light=[-.42,.76,.49];
  function surface(fn, col, rows=12, cols=20, start=0, end=Math.PI*2) {
    const base=meshColor(col);
    function point(t,a) {
      const [x,y,z,nx,ny,nz]=fn(t,a);
      const n=Math.hypot(nx,ny,nz)||1;
      const shade=.60+.40*Math.max(0,(nx*light[0]+ny*light[1]+nz*light[2])/n);
      return [x,y,z,...base.map(c=>Math.min(1,c*shade))];
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const t=j/rows,u=(j+1)/rows,a=start+(end-start)*i/cols,b=start+(end-start)*(i+1)/cols;
      const p=point(t,a),q=point(t,b),r=point(u,b),s=point(u,a);
      v.push(...p,...q,...r,...p,...r,...s);
    }
  }
  function oval(x,y,z,rx,ry,rz,col,tilt=0,rows=12,cols=20) {
    const c=Math.cos(tilt),s=Math.sin(tilt);
    surface((t,a)=>{
      const b=(t-.5)*Math.PI, nx=Math.cos(b)*Math.cos(a),ny=Math.sin(b),nz=Math.cos(b)*Math.sin(a);
      const X=rx*nx,Y=ry*ny;
      return [x+c*X-s*Y,y+s*X+c*Y,z+rz*nz,c*nx-s*ny,s*nx+c*ny,nz];
    },col,rows,cols);
  }
  function sleeve(y0,y1,rx0,rx1,rz0,rz1,col) {
    surface((t,a)=>{
      const c=Math.cos(a),s=Math.sin(a);
      return [c*(rx0+(rx1-rx0)*t),y0+(y1-y0)*t,s*(rz0+(rz1-rz0)*t),c,.12,s];
    },col,2,28);
  }
  const skin='#f3bd91',blush='#e89583',ink='#302333',white='#fff3df';
  if(['bibi','bobi','gogo'].includes(id)) {
    const bibi=id==='bibi',bobi=id==='bobi';
    const hair=bibi?'#24202e':bobi?'#a04b30':'#69452c';
    const glint=bibi?'#53445c':bobi?'#c96b42':'#a97549';
    const cloth=bibi?'#f6bc37':bobi?'#72b94d':'#40a991';
    const trim=bibi?'#a65bbc':bobi?'#387743':'#ffe19a';
    oval(0,.89,0,.22,.18,.15,bibi?cloth:'#435e89');
    for(const side of [-1,1]) {
      const x=side*.115;
      oval(x,.57,0,.092,.28,.105,bibi?trim:'#466b9c');
      if(bibi)for(let j=0;j<3;j++)oval(x,.40+j*.115,0,.094,.035,.107,'#e4b5e6');
      oval(x,.24,0,.076,.19,.083,bibi?'#d8a6db':'#466b9c');
      oval(x,.105,.055,.105,.095,.20,bibi?'#77539e':bobi?'#468243':'#397a83');
      oval(x,.105,.185,.085,.066,.077,white);
      for(let k=0;k<2;k++)oval(x,.177-k*.015,.065+k*.05,.064,.012,.015,white,0,6,12);
    }
    if(bibi) {
      sleeve(.69,1.17,.32,.20,.21,.14,cloth);
      sleeve(.69,.73,.322,.31,.213,.204,trim);
      oval(.13,.88,.159,.073,.075,.025,trim);
      oval(.13,.9,.184,.022,.022,.012,'#f9d665',0,6,10);
    } else {
      sleeve(.88,1.18,.235,.20,.16,.14,cloth);
      if(bobi) for(let j=0;j<3;j++) {
        const lo=.89+j*.10,hi=lo+.044;
        const t=(lo-.88)/.30,u=(hi-.88)/.30;
        sleeve(lo,hi,.237-.035*t,.237-.035*u,.162-.02*t,.162-.02*u,trim);
      }
    }
    oval(0,1.19,0,.095,.12,.09,skin);
    sleeve(1.14,1.18,.14,.13,.12,.115,trim);
    for(const side of [-1,1]){
      oval(side*.245,1.05,0,.095,.20,.105,cloth,side*.28);
      oval(side*.30,.91,.015,.066,.15,.073,bibi?cloth:skin,side*.16);
      oval(side*.32,.80,.035,.072,.09,.067,skin);
      oval(side*.27,.82,.076,.032,.058,.035,skin,side*.3,8,12);
    }
    oval(0,1.51,-.035,.315,.34,.285,hair);
    oval(0,1.48,.066,.274,.285,.242,skin);
    for(const side of [-1,1]){
      oval(side*.274,1.45,.015,.069,.093,.06,skin);
      oval(side*.115,1.50,.268,.093,.112,.043,white);
      oval(side*.11,1.502,.302,.053,.078,.025,bibi?'#368caf':'#65954d');
      oval(side*.11,1.505,.320,.028,.050,.014,ink);
      oval(side*.11-.014,1.543,.332,.013,.017,.008,'#fff8e8',0,6,10);
      oval(side*.16,1.394,.255,.069,.032,.024,blush,0,8,14);
      oval(side*.11,1.635,.26,.086,.020,.027,hair,side*-.15,8,14);
    }
    oval(0,1.435,.306,.046,.046,.05,skin,0,8,14);
    // A curved smile follows the cheek surface.
    surface((t,a)=>{
      const x=(t-.5)*.125,y=1.343+.034*(2*t-1)**2,z=.279-.012*(2*t-1)**2;
      return [x,y+Math.cos(a)*.010,z+Math.sin(a)*.012,0,Math.cos(a),Math.sin(a)];
    },'#914c48',14,8);
    // Broad, swept locks preserve a continuous hair silhouette.
    for(let j=0;j<3;j++){
      const x=-.16+j*.15;
      oval(x,1.71-Math.abs(x)*.11,.145,.13,.105,.155,hair,-.55,12,20);
    }
    oval(-.07,1.785,.085,.16,.043,.17,glint,-.30,8,18);
    if(bibi){
      oval(0,1.80,-.13,.105,.09,.11,trim);
      oval(0,1.88,-.24,.16,.18,.17,hair,-.3);
      oval(.035,1.75,-.34,.13,.19,.12,hair,-.3);
      oval(-.04,1.90,-.22,.075,.10,.12,glint);
    } else if(!bobi) {
      oval(0,1.78,-.015,.32,.14,.28,cloth);
      oval(0,1.74,.24,.23,.035,.20,trim);
    } else {
      oval(-.055,1.80,.05,.19,.09,.18,hair,.35);
      oval(-.07,1.84,.08,.12,.035,.12,glint,.35);
    }
  } else {
    const palettes={
      zazi:['#42b8b1','#246d85','#9ce0cb'],
      zina:['#f0b63e','#b4782e','#ffe397'],
      daro:['#42a8ab','#286c80','#8dd9d0'],
      zizi:['#e98cba','#ad508c','#ffcae3']
    };
    const [body,dark,accent]=palettes[id]||palettes.zazi;
    oval(0,.93,0,.36,.42,.29,body);
    oval(0,.91,.23,.24,.28,.10,accent);
    for(const side of [-1,1]){
      oval(side*.33,.93,0,.105,.24,.11,body,side*.35);
      oval(side*.39,.75,.01,.09,.10,.09,accent);
      oval(side*.16,.53,0,.085,.19,.09,dark);
      oval(side*.17,.39,.065,.13,.10,.19,body);
    }
    oval(0,1.43,0,.39,.36,.31,body);
    for(const side of [-1,1]){
      oval(side*.145,1.46,.255,.115,.145,.075,white);
      oval(side*.145,1.46,.316,.068,.095,.038,dark);
      oval(side*.145,1.48,.343,.032,.054,.018,ink);
      oval(side*.145-.02,1.51,.36,.019,.024,.014,white,0,6,10);
      oval(side*.24,1.33,.24,.065,.034,.03,accent);
    }
    oval(0,1.27,.29,.09,.035,.024,dark);
    oval(0,1.78,0,.045,.14,.045,dark);
    oval(0,1.90,0,.105,.105,.105,accent);
    for(let j=0;j<5;j++){
      const a=j*1.25;
      oval(Math.cos(a)*.31,1.59+(j%2)*.07,Math.sin(a)*.23,.067,.056,.05,accent,0,8,12);
    }
    if(id==='zazi'){
      for(const side of [-1,1])oval(side*.33,1.48,-.04,.105,.19,.105,body,side*-.45);
      for(let j=0;j<3;j++)oval((j-1)*.12,.95+(j%2)*.10,.312,.035,.038,.018,dark,0,6,10);
    } else if(id==='zina'){
      for(const side of [-1,1])oval(side*.25,1.70,-.02,.095,.15,.09,accent,side*-.35);
      for(let j=0;j<3;j++)oval((j-1)*.12,.94+(j%2)*.10,.315,.032,.032,.018,body,0,6,10);
    } else if(id==='daro'){
      for(const side of [-1,1])oval(side*.36,1.44,-.02,.13,.105,.11,accent);
      for(let j=0;j<2;j++)oval(0,.84+j*.14,.316,.17,.024,.017,body,0,6,14);
    } else {
      for(const side of [-1,1])oval(side*.28,1.71,0,.09,.16,.085,accent,side*-.45);
    }
    // Creature feet rest on the same ground plane as the human companions.
    for(let i=0;i<v.length;i+=6){v[i]*=1.12;v[i+1]=(v[i+1]-.29)*1.12;v[i+2]*=1.12;}
  }
  const data=new Float32Array(v);meshCache.set(id,data);return data;
}
export function appendCharacter(target,id,x=0,y=0,z=0) {
  const data=makeCompanion(id);
  for(let i=0;i<data.length;i+=6) target.push(data[i]+x,data[i+1]+y,data[i+2]+z,data[i+3],data[i+4],data[i+5]);
}
export function drawCharacterPreview(ctx,id,width,height,angle=0) {
  const data=makeCompanion(id),faces=[],cs=Math.cos(angle),sn=Math.sin(angle);
  const scale=Math.min(height/2.12,width/1.05),ox=width/2,oy=height*.96;
  for(let i=0;i<data.length;i+=18){
    const pts=[];let depth=0;
    for(let k=0;k<3;k++){
      const n=i+k*6,x=data[n],y=data[n+1],z=data[n+2],X=x*cs+z*sn,Z=-x*sn+z*cs;
      pts.push([ox+X*scale,oy-y*scale]);depth+=Z;
    }
    faces.push({pts,depth,color:'rgb('+[3,4,5].map(k=>Math.round(data[i+k]*255)).join(',')+')'});
  }
  faces.sort((a,b)=>a.depth-b.depth);
  for(const {pts,color} of faces){
    ctx.beginPath();ctx.moveTo(...pts[0]);ctx.lineTo(...pts[1]);ctx.lineTo(...pts[2]);ctx.closePath();
    ctx.fillStyle=color;ctx.fill();
  }
}
