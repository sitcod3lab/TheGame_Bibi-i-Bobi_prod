import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeActor,type Actor} from './models';
import type {HeroId} from './rules';

export const bios:Record<HeroId,string>={
 bibi:'Љубопитна истражувачка што сака да учи и да им помага на другарите.',
 bobi:'Весел другар и пронаоѓач со многу идеи во својата гаража.',
 zhizhi:'Жирафата Жижи го покажува патот до зборовите на буквата Ж.',
 r1:'Малото роботче Р1 ги придружува авантуристите низ световите.',
 daro:'Млад диносаурус што сака да истражува и да запознава нови другари.',
 zazi:'Весело зазулче од планетата Заз.',zina:'Љубопитна жителка на Заз.',
 zik:'Разиграно зазулче со широка насмевка.',zuf:'Поспано зазулче што сака мирни прошетки.',
 zuli:'Нежно зазулче со големо срце.',santa:'Дедо Мраз од Заз носи радост и изненадувања.',
 bocko:'Ежето Боцко ја познава секоја патека во шумата.',vera:'Верверичката Вера сака да собира богатства од природата.',
 leona:'Храбрата лавица Леона го истражува древниот свет.',kuki:'Верното куче Куки е секогаш подготвено за прошетка.',
 fi:'Филимена е мала вештерка со голема фантазија.',alfej:'Алфеј е мудар придружник во рудникот.',
 dzhemail:'Џемаил се грижи за светкавите кристали.',gogo:'Танцувачкиот Снешко Гого ја сака зимата.',
 wolfie:'Волче е љубопитен шумски другар.',frog:'Жабата живее покрај езерцето и ја претставува буквата Ж.',
 turtle:'Желката полека ги истражува шумските патеки.'
};
export function showcase(host:HTMLElement,id:HeroId):{select:(id:HeroId)=>void;dispose:()=>void}{
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;host.append(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,30);
 scene.add(new T.HemisphereLight(0xffefd6,0x9db9da,2.5));
 const light=new T.DirectionalLight(0xffdfaa,3);light.position.set(3,5,4);scene.add(light);
 const rim=new T.DirectionalLight(0x9fe6ff,2);rim.position.set(-3,3,-4);scene.add(rim);
 const standGeo=new T.CylinderGeometry(.74,.82,.12,48),standMat=new T.MeshStandardMaterial({color:0x447379,roughness:.4});
 const stand=new T.Mesh(standGeo,standMat);stand.position.y=-.08;scene.add(stand);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;
 controls.minDistance=2;controls.maxDistance=7;controls.maxPolarAngle=Math.PI*.53;
 let actor:Actor|undefined;
 function select(next:HeroId){
  if(actor){actor.root.removeFromParent();actor.dispose();}
  actor=makeActor(next);scene.add(actor.root);
  const size=new T.Box3().setFromObject(actor.root).getSize(new T.Vector3()),h=Math.max(1.5,size.y);
  controls.target.set(0,h*.47,0);camera.position.set(h*.6,h*.65,h*1.75);controls.update();
 }
 function resize(){const w=host.clientWidth||300,h=host.clientHeight||240;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
 const ro=new ResizeObserver(resize);ro.observe(host);resize();select(id);
 let frame=0,closed=false;
 function draw(t:number){if(closed)return;frame=requestAnimationFrame(draw);actor?.update(t/1000,0,0,0);controls.update();renderer.render(scene,camera);}
 frame=requestAnimationFrame(draw);
 return {select,dispose(){closed=true;cancelAnimationFrame(frame);ro.disconnect();controls.dispose();actor?.dispose();standGeo.dispose();standMat.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}};
}
