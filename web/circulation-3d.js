// 기존 앱의 심장·폐 모델과 vendor를 재사용하며 3D 화면을 요청할 때만 로드합니다.
import * as T from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {DRACOLoader} from './vendor/DRACOLoader.js';
import {OrbitControls} from './vendor/OrbitControls.js';
export async function createCirculationViewer(host,onPick){
 const status=host.querySelector('#threeStatus');
 const renderer=new T.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.domElement.setAttribute('aria-label','심장과 폐의 3D 모형. 손가락으로 돌릴 수 있어요.');
 host.prepend(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.001,20),group=new T.Group(),meshes=[];
 scene.add(group,new T.HemisphereLight(0xe1f5ff,0x43536d,2));const sun=new T.DirectionalLight(0xffe7d4,2.5);sun.position.set(1,2,3);scene.add(sun);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.enablePan=false;
 const decoder=new DRACOLoader().setDecoderPath('./vendor/').setWorkerLimit(1),loader=new GLTFLoader().setDRACOLoader(decoder);
 let alive=true,center=new T.Vector3(),distance=1;
 let lastWidth=0,lastHeight=0;
 const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h||(w===lastWidth&&h===lastHeight))return;lastWidth=w;lastHeight=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};const observer=new ResizeObserver(resize);observer.observe(host);
 const dispose=()=>{if(!alive)return;alive=false;observer.disconnect();controls.dispose();decoder.dispose();for(const m of meshes){m.geometry.dispose();m.material.dispose()}renderer.dispose();renderer.domElement.remove()};
 try{
  for(const id of ['heart','lungs']){
   status.textContent=id==='heart'?'심장 모형 불러오는 중…':'폐 모형 불러오는 중…';
   const gltf=await loader.loadAsync(`./models/body/${id}.glb`);gltf.scene.updateMatrixWorld(true);
   gltf.scene.traverse(o=>{if(!o.isMesh)return;const geometry=o.geometry.clone();geometry.applyMatrix4(o.matrixWorld);geometry.computeVertexNormals();const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:id==='heart'?0xee778b:0x85b5d2,roughness:.65,transparent:id==='lungs',opacity:id==='lungs'?.45:1,depthWrite:id!=='lungs',side:T.DoubleSide}));mesh.userData.id=id;group.add(mesh);meshes.push(mesh);o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())});
  }
  const box=new T.Box3().setFromObject(group);center=box.getCenter(new T.Vector3());const size=box.getSize(new T.Vector3());distance=Math.max(size.x,size.y,size.z)*2.5;
  controls.minDistance=distance*.5;controls.maxDistance=distance*2.5;
 }catch(e){dispose();throw e}finally{decoder.dispose()}
 const reset=()=>{controls.target.copy(center);camera.position.copy(center).add(new T.Vector3(0,0,distance));controls.update();resize()};reset();
 let down=null;
 renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
 renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>8)return;const r=renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);const hits=ray.intersectObjects(meshes.filter(m=>m.visible));const hit=hits.find(h=>h.object.userData.id==='heart')||hits[0];if(hit)onPick(hit.object.userData.id)});
 let lost=false;
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;status.textContent='3D 표시가 중단됐어요. 혈액의 길을 계속 관찰하거나 페이지를 새로 열어 주세요.'});
 status.textContent='손가락으로 돌려 보세요 · 심장은 두 폐 사이에서 약간 왼쪽에 있어요.';
 return {reset,dispose,select(id){meshes.forEach(m=>{m.material.emissive.setHex(m.userData.id===id?0x283b35:0);m.material.emissiveIntensity=.5})},heartOnly(on){meshes.filter(m=>m.userData.id==='lungs').forEach(m=>m.visible=!on)},render(visible){if(visible&&alive&&!lost){resize();controls.update();renderer.render(scene,camera)}}};
}
