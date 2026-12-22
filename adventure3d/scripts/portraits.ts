import * as T from 'three';
import {makeActor} from '../src/models';
import {createWorld} from '../src/world';
import {allHeroes,zones} from '../src/rules';
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;
const camera=new T.PerspectiveCamera(37,1,.03,120);
const scene=new T.Scene();
scene.add(new T.HemisphereLight(0xfff8e8,0xb7a0db,2.13));
const sun=new T.DirectionalLight(0xffe3bd,2.45);sun.position.set(5,9,7);scene.add(sun);
const rim=new T.DirectionalLight(0xffdf95,2.5);rim.position.set(-6,4,-7);scene.add(rim);
const draw=()=>{renderer.render(scene,camera);return renderer.domElement.toDataURL('image/webp',.88)};
(window as any).paint=async()=>{
 const images:Record<string,string>={};renderer.setSize(128,128);
 for(const id of allHeroes){
  const a=makeActor(id);scene.add(a.root);a.update(0,0,0,0);
  const bounds=new T.Box3().setFromObject(a.root.getObjectByName('Head')!),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
  camera.position.set(.19,center.y+.03,center.z+Math.max(size.x,size.y)*1.91);camera.lookAt(center);
  images[id]=draw();a.dispose();a.root.removeFromParent();
 }
 renderer.setSize(336,164);camera.aspect=336/164;camera.fov=48;camera.updateProjectionMatrix();
 for(const z of zones){
  const w=createWorld(z.id);scene.add(w.group);scene.background=new T.Color(z.sky);scene.fog=new T.FogExp2(z.sky,.024);
  const [x,y,d,tx,ty,tz]=({forest:[-1,5,9,-6,1,-4],garage:[-4,4,1,-8,1.4,-7],zaz:[3,4,9,-2,1,-10],snow:[1,5,6,4,1,-7],mine:[2,2.7,10,0,1,-11],dino:[3,6,4,7,.6,-6],ohrid:[12,6,3,6,.4,-7]})[z.id];
  camera.position.set(x,y,d);camera.lookAt(tx,ty,tz);images[z.id]=draw();w.dispose();
 }
 renderer.dispose();return images;
};
