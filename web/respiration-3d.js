// 기존 앱의 폐·심장·갈비뼈·가로막 모형을 재사용하며, 3D 화면을 열 때만 불러옵니다.
// 기관·기관지는 3D 자료가 없어 위치를 알려 주는 단순한 관으로 만듭니다.
import * as T from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {DRACOLoader} from './vendor/DRACOLoader.js';
import {OrbitControls} from './vendor/OrbitControls.js';

const PARTS=[
 {id:'lungs',url:'./models/body/lungs.glb',color:0xf08fa2,opacity:.62},
 {id:'heart',url:'./models/body/heart.glb',color:0xc9576b,opacity:1},
 {id:'diaphragm',url:'./models/atlas/m_diaphragm_chest.glb',color:0xe8b46f,opacity:.4},
 {id:'ribs',url:'./models/body/ribs.glb',color:0xe7e1d2,opacity:.55,mirror:true},
 {id:'ribs',url:'./models/body/costal.glb',color:0xbfd7de,opacity:.45,mirror:true},
 {id:'ribs',url:'./models/body/sternum.glb',color:0xe7e1d2,opacity:.55}
];

function mirrored(geometry){
 const g=geometry.clone();g.scale(-1,1,1);
 if(g.index){const a=g.index.array;for(let i=0;i<a.length;i+=3){const v=a[i+1];a[i+1]=a[i+2];a[i+2]=v}}
 return g;
}

export async function createRespirationViewer(host,onPick){
 const status=host.querySelector('#threeStatus');
 const renderer=new T.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.domElement.setAttribute('aria-label','폐와 기관, 기관지, 갈비뼈, 가로막의 3D 모형. 손가락으로 돌릴 수 있어요.');
 host.prepend(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.001,20),group=new T.Group(),meshes=[];
 scene.add(group,new T.HemisphereLight(0xe1f5ff,0x43536d,2));const sun=new T.DirectionalLight(0xffe7d4,2.4);sun.position.set(1,2,3);scene.add(sun);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.enablePan=false;
 const decoder=new DRACOLoader().setDecoderPath('./vendor/').setWorkerLimit(1),loader=new GLTFLoader().setDRACOLoader(decoder);
 let alive=true,center=new T.Vector3(),distance=1,lastWidth=0,lastHeight=0;
 const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h||(w===lastWidth&&h===lastHeight))return;lastWidth=w;lastHeight=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};
 const observer=new ResizeObserver(resize);observer.observe(host);
 const dispose=()=>{if(!alive)return;alive=false;observer.disconnect();controls.dispose();decoder.dispose();for(const m of meshes){m.geometry.dispose();m.material.dispose()}renderer.dispose();renderer.domElement.remove()};
 const material=(color,opacity)=>new T.MeshStandardMaterial({color,roughness:.65,transparent:opacity<1,opacity,depthWrite:opacity>=1,side:T.DoubleSide});
 const add=(geometry,id,color,opacity)=>{geometry.computeVertexNormals();const mesh=new T.Mesh(geometry,material(color,opacity));mesh.userData.id=id;mesh.renderOrder=opacity<1?1:0;group.add(mesh);meshes.push(mesh);return mesh};
 // 숨쉬기 움직임을 위한 기준점(폐 위쪽 가운데)과 가로막
 const lungPivot=new T.Vector3(0,1.37,.1);
 try{
  for(const part of PARTS){
   status.textContent=`${part.id==='lungs'?'폐':part.id==='heart'?'심장':part.id==='diaphragm'?'가로막':'갈비뼈'} 모형 불러오는 중…`;
   const gltf=await loader.loadAsync(part.url);gltf.scene.updateMatrixWorld(true);
   gltf.scene.traverse(o=>{if(!o.isMesh)return;const geometry=o.geometry.clone();geometry.applyMatrix4(o.matrixWorld);add(geometry,part.id,part.color,part.opacity);if(part.mirror)add(mirrored(geometry),part.id,part.color,part.opacity);o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())});
  }
  // 기관과 기관지: 폐 사이 가운데에서 내려와 두 갈래로 나뉘는 단순한 관
  const lungBox=new T.Box3();meshes.filter(m=>m.userData.id==='lungs').forEach(m=>lungBox.expandByObject(m));
  const top=lungBox.max.y,z=(lungBox.min.z+lungBox.max.z)/2+.01,split=top-.09;
  lungPivot.set(0,top,z);
  const trachea=new T.CatmullRomCurve3([new T.Vector3(0,top+.07,z+.02),new T.Vector3(0,top,z),new T.Vector3(0,split,z-.005)]);
  add(new T.TubeGeometry(trachea,16,.009,10,false),'trachea',0xd6ecf4,1);
  for(const side of [-1,1]){
   const curve=new T.CatmullRomCurve3([new T.Vector3(0,split,z-.005),new T.Vector3(side*.025,split-.02,z-.008),new T.Vector3(side*.05,split-.045,z-.01)]);
   add(new T.TubeGeometry(curve,12,.0065,8,false),'bronchi',0xbfe4f2,1);
  }
  const box=new T.Box3();meshes.filter(m=>m.userData.id!=='ribs').forEach(m=>box.expandByObject(m));center=box.getCenter(new T.Vector3());const size=box.getSize(new T.Vector3());distance=Math.max(size.x,size.y,size.z)*2.3;
  controls.minDistance=distance*.45;controls.maxDistance=distance*2.5;
 }catch(e){dispose();throw e}finally{decoder.dispose()}
 const reset=()=>{controls.target.copy(center);camera.position.copy(center).add(new T.Vector3(0,0,distance));controls.update();resize()};reset();
 let down=null;
 renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
 renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>8)return;const r=renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);const order=['trachea','bronchi','heart','lungs','diaphragm','ribs'];const hits=ray.intersectObjects(meshes.filter(m=>m.visible));hits.sort((a,b)=>order.indexOf(a.object.userData.id)-order.indexOf(b.object.userData.id));const id=hits[0]?.object.userData.id;if(id&&['trachea','bronchi','lungs'].includes(id))onPick(id)});
 let lost=false;
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;status.textContent='3D 표시가 중단됐어요. 숨의 길을 계속 관찰하거나 페이지를 새로 열어 주세요.'});
 status.textContent='손가락으로 돌려 보세요 · 기관과 기관지는 위치를 알려 주는 단순한 관이에요.';
 const lungs=meshes.filter(m=>m.userData.id==='lungs'),diaphragm=meshes.filter(m=>m.userData.id==='diaphragm');
 return {
  reset,dispose,
  select(id){const target=id==='alveoli'||id==='exhale'?'lungs':id;meshes.forEach(m=>{m.material.emissive.setHex(m.userData.id===target?0x3a3a22:0);m.material.emissiveIntensity=.6})},
  ribs(on){meshes.filter(m=>m.userData.id==='ribs').forEach(m=>m.visible=on)},
  diaphragm(on){meshes.filter(m=>m.userData.id==='diaphragm').forEach(m=>m.visible=on)},
  heart(on){meshes.filter(m=>m.userData.id==='heart').forEach(m=>m.visible=on)},
  // 숨의 크기(0~약 1.35)에 따라 폐를 키우고 가로막을 내립니다. 쉽게 보이도록 과장한 움직임입니다.
  setBreath(k){const s=Math.max(0,k);lungs.forEach(m=>{m.scale.set(1+.05*s,1+.07*s,1+.04*s);m.position.copy(lungPivot).multiplyScalar(1).sub(lungPivot.clone().multiply(m.scale))});diaphragm.forEach(m=>m.position.set(0,-.018*s,0))},
  render(visible){if(visible&&alive&&!lost){resize();controls.update();renderer.render(scene,camera)}}
 };
}
