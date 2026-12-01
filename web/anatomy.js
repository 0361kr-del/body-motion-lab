import * as T from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {DRACOLoader} from './vendor/DRACOLoader.js';
import {OrbitControls} from './vendor/OrbitControls.js';

const $=s=>document.querySelector(s),stage=$('#stage'),video=$('#video');
const meta=[
  ['humerus','팔뼈 (위팔뼈)','bone',0xf0dfb8,'어깨에서 팔꿈치까지 이어지는 긴 팔뼈예요. 팔을 구부려도 뼈의 길이는 그대로예요.'],
  ['radius','팔뼈 (노뼈)','bone',0xf0dfb8,'아래쪽 팔뼈 중 엄지손가락 쪽에 있는 뼈예요.'],
  ['ulna','팔뼈 (자뼈)','bone',0xe5d2a7,'아래쪽 팔뼈 중 새끼손가락 쪽 뼈예요. 팔꿈치의 단단한 부분을 만들어요.'],
  ['biceps_brachii','위팔 안쪽 근육','muscle',0xbf654b,'위팔 안쪽에 있어요. 팔을 구부릴 때 길이가 줄어들고 볼록해지며 팔뼈를 당겨요.'],
  ['triceps_brachii','위팔 바깥쪽 근육','muscle',0x638cb4,'위팔 바깥쪽에 있어요. 팔을 펼 때 길이가 줄어들고 볼록해지며 팔뼈를 당겨요.'],
  ['scapula','어깨뼈','bone',0xe0cea5,'등 위쪽의 납작한 뼈로 팔뼈를 지탱해요.',true],
  ['clavicle','빗장뼈','bone',0xe0cea5,'어깨와 몸통을 연결해 형태를 만들어요.',true],
  ['deltoid','어깨 근육 (어깨세모근)','muscle',0xa76859,'어깨를 덮는 근육으로 팔을 들어 올릴 때 쓰여요.',true],
  ['brachialis','위팔 안쪽 깊은 근육 (위팔근)','muscle',0x9e6156,'위팔 안쪽 근육 아래에서 팔을 구부리는 일을 도와요.',true],
  ['brachioradialis','팔꿈치를 구부리는 아래팔 근육 (위팔노근)','muscle',0xa47560,'팔꿈치를 지나 아래팔로 이어져 팔을 구부리는 데 도움을 줘요.',true],
  ['flexor_carpi_radialis','손목을 구부리는 근육','muscle',0xb27b64,'아래팔에 있으며 손목을 구부릴 때 쓰여요.',true]
];
let renderer,scene,camera,arCamera,controls,root,upper,lower,skeleton,loaded=false,angle=55,playing=false,layer='both',mode='model',selected='biceps_brachii',stream=null,pose=null,front=true,busy=false,epoch=0,lastDetect=0,lastVideo=-1,tracked=false,speaking=false;
const objects=[],labels=[],pivot=new T.Vector3(-.217,1.05,.07),shoulder=new T.Vector3(.052,.28,0),wrist=new T.Vector3(-.04,-.225,.025),axis=new T.Vector3(1,0,0),arUpperQ=new T.Quaternion(),arLowerQ=new T.Quaternion();
const status=s=>$('#status').textContent=s;

function init(){
  renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setClearColor(0,0);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.35;
  stage.prepend(renderer.domElement);
  scene=new T.Scene();
  camera=new T.PerspectiveCamera(36,1,.01,20);
  arCamera=new T.OrthographicCamera(-1,1,1,-1,.01,20);arCamera.position.z=5;
  root=new T.Group();scene.add(root);
  upper=new T.Bone();lower=new T.Bone();upper.add(lower);root.add(upper);
  skeleton=new T.Skeleton([upper,lower]);
  scene.add(new T.HemisphereLight(0xcce4ff,0x493326,2));
  const key=new T.DirectionalLight(0xffead6,3.2);key.position.set(1,2,3);scene.add(key);
  const rim=new T.DirectionalLight(0x8db9e2,2.3);rim.position.set(-2,1,-2);scene.add(rim);
  controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.dampingFactor=.08;controls.minDistance=.35;controls.maxDistance=2.4;
  controls.target.set(.015,.07,.015);setView('side');
  new ResizeObserver(resize).observe(stage);
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();playing=false;stop();status('3D 표시가 중단됐어요. 페이지를 새로고침해 주세요.');$('#loading').hidden=false;$('#loading').textContent='3D 화면을 복구하려면 새로고침해 주세요.'});
  resize();
}
function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();arCamera.left=-w/h;arCamera.right=w/h;arCamera.updateProjectionMatrix()}
function setView(view){const pos={front:[.02,.09,1.05],side:[.82,.2,.82],back:[.04,.12,-1.05]};camera.position.set(...pos[view]);controls.target.set(.015,.07,.015);controls.update();document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===view);b.setAttribute('aria-pressed',b.dataset.view===view)})}
function addMesh(source,data){
  const [id,name,type,color,description,context]=data;
  const geo=source.geometry.clone();source.updateWorldMatrix(true,false);geo.applyMatrix4(source.matrixWorld);geo.translate(-pivot.x,-pivot.y,-pivot.z);geo.computeVertexNormals();
  const p=geo.attributes.position,indices=[],weights=[],target=p.array.slice();
  const forearm=['radius','ulna','flexor_carpi_radialis'].includes(id),muscle=type==='muscle';
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    let w=forearm?1:0;if(muscle&&!forearm&&id!=='deltoid')w=1-T.MathUtils.smoothstep(y,-.035,.06);
    indices.push(0,1,0,0);weights.push(1-w,w,0,0);
    if(['biceps_brachii','triceps_brachii','brachialis'].includes(id)){
      const u=T.MathUtils.clamp((y-.025)/.235,0,1),envelope=Math.sin(Math.PI*u),contract=id==='triceps_brachii'?-.15:.28;
      const cx=.052*T.MathUtils.clamp(y/.28,0,1),cz=id==='triceps_brachii'?-.026:.024;
      const zBoost=id==='biceps_brachii'&&z>cz?2.0:1.5;
      target[i*3]=cx+(x-cx)*(1+contract*envelope);
      target[i*3+1]=y-(y-.15)*contract*envelope;
      target[i*3+2]=cz+(z-cz)*(1+contract*zBoost*envelope);
    }
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  if(muscle){geo.morphAttributes.position=[new T.Float32BufferAttribute(target,3)];geo.morphTargetsRelative=false}
  const material=new T.MeshStandardMaterial({color,roughness:muscle?.57:.73,metalness:0,transparent:muscle,opacity:muscle?.85:1,side:T.DoubleSide,depthWrite:!muscle});
  const mesh=new T.SkinnedMesh(geo,material);mesh.name=id;mesh.frustumCulled=false;root.add(mesh);mesh.bind(skeleton,new T.Matrix4());
  objects.push({mesh,data});
  if(!context){
    const el=document.createElement('div');el.className='annotation';el.style.setProperty('--color','#'+color.toString(16).padStart(6,'0'));
    el.innerHTML='<b></b><span>'+name+'</span><em></em>';
    $('#labels').append(el);
    const bounds=new T.Box3().setFromBufferAttribute(p),loc=bounds.getCenter(new T.Vector3());
    labels.push({el,em:el.querySelector('em'),loc,id,forearm});
  }
}
function applyVisibility(){
  for(const {mesh,data}of objects){
    const type=data[2];
    mesh.visible=(layer==='both'||layer===type)&&(!data[5]||$('#context').checked);
    mesh.material.opacity=type==='muscle'?+$('#opacity').value/100:1;
    mesh.material.emissive.setHex(mesh.name===selected?0x182d3f:0);mesh.material.emissiveIntensity=.35;
  }
  $('#opacityValue').textContent=$('#opacity').value+'%';
  document.querySelectorAll('[data-layer]').forEach(b=>{b.classList.toggle('active',b.dataset.layer===layer);b.setAttribute('aria-pressed',b.dataset.layer===layer)});
}
function updateAngle(v){
  angle=T.MathUtils.clamp(v,0,125);
  $('#angle').textContent=Math.round(angle);$('#bend').value=angle;
  const f=angle/125;
  for(const {mesh}of objects)if(mesh.morphTargetInfluences)mesh.morphTargetInfluences[0]=f;
  const biLen=Math.round(100-34*f),triLen=Math.round(100+18*f);
  $('#bicepsLen').textContent=String(biLen);$('#tricepsLen').textContent=String(triLen);
  const biSt=angle<25?'늘어남 · 평평':angle>55?'줄어듦 · 볼록':'점점 줄어듦';
  const triSt=angle<25?'줄어듦 · 볼록':angle>55?'늘어남 · 평평':'점점 늘어남';
  $('#bicepsState').textContent=biSt;$('#tricepsState').textContent=triSt;
  $('#bicepsMeter').style.width=(90-f*50)+'%';$('#tricepsMeter').style.width=(40+f*50)+'%';
  for(const item of labels){
    if(item.id==='biceps_brachii')item.em.textContent=angle>55?' · 줄어듦 · 볼록':angle<25?' · 늘어남 · 평평':'';
    if(item.id==='triceps_brachii')item.em.textContent=angle>55?' · 늘어남 · 평평':angle<25?' · 줄어듦 · 볼록':'';
  }
  if(mode==='model'){upper.quaternion.identity();lower.quaternion.setFromAxisAngle(axis,-angle*Math.PI/180)}
}
function select(id){
  selected=id;const d=meta.find(x=>x[0]===id);
  $('#partInfo').innerHTML='<strong>'+d[1]+'</strong><p>'+d[4]+'</p>';
  document.querySelectorAll('[data-part]').forEach(b=>{b.classList.toggle('active',b.dataset.part===id);b.setAttribute('aria-pressed',b.dataset.part===id)});
  if(layer!==d[2]&&layer!=='both')layer=d[2];
  applyVisibility();
}
for(const d of meta.filter(x=>!x[5])){
  const b=document.createElement('button');b.dataset.part=d[0];
  b.innerHTML='<i style="background:#'+d[3].toString(16).padStart(6,'0')+'"></i>'+d[1];
  b.onclick=()=>select(d[0]);$('#parts').append(b);
}
async function load(){
  const draco=new DRACOLoader();draco.setDecoderPath('./vendor/');draco.setWorkerLimit(1);
  const loader=new GLTFLoader().setDRACOLoader(draco);let count=0;
  try{
    for(const d of meta){
      const gltf=await loader.loadAsync('./models/'+d[0]+'_right.glb');
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse(obj=>{if(obj.isMesh)addMesh(obj,d)});
      count++;$('#loading').textContent=`해부학 모델 불러오는 중 · ${count}/${meta.length}`;
    }
    loaded=true;$('#loading').hidden=true;$('#cameraMode').disabled=false;$('#play').disabled=false;$('#bend').disabled=false;
    applyVisibility();select(selected);updateAngle(angle);
    status('옆면에서 팔을 구부려 위팔 안쪽 근육이 볼록해지는 모습을 관찰해요.');
    window.__anatomyReady={models:objects.length,vertices:objects.reduce((n,o)=>n+o.mesh.geometry.attributes.position.count,0)};
  }catch(e){$('#loading').textContent='3D 모델을 불러오지 못했어요. 연결을 확인하고 새로고침해 주세요.';status('모델 로딩 실패: '+e.message);console.error(e)}
  finally{draco.dispose()}
}
function labelPositions(){
  if(!loaded)return;root.updateMatrixWorld(true);const cam=mode==='model'?camera:arCamera;
  for(const item of labels){
    const obj=objects.find(x=>x.mesh.name===item.id);
    item.el.hidden=!$('#names').checked||!obj.mesh.visible||!root.visible||mode==='camera';
    if(item.el.hidden)continue;
    const p=item.loc.clone();if(item.forearm)p.applyQuaternion(lower.quaternion);p.applyQuaternion(upper.quaternion);p.applyMatrix4(root.matrixWorld);p.project(cam);
    const x=(p.x+1)*stage.clientWidth/2,y=(1-p.y)*stage.clientHeight/2;
    const dx={humerus:-80,radius:-80,ulna:65,biceps_brachii:105,triceps_brachii:-110}[item.id]||0;
    item.el.style.left=Math.max(85,Math.min(stage.clientWidth-85,x+dx))+'px';
    item.el.style.top=Math.max(76,Math.min(stage.clientHeight-50,y+(item.id==='triceps_brachii'?-45:0)))+'px';
    item.el.hidden=p.z>1||p.z<-1;
  }
}
function stop(){epoch++;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.hidden=true;tracked=false;mode='model';root.visible=true;root.position.set(0,0,0);root.scale.setScalar(1);upper.quaternion.identity();controls.enabled=true;$('#bend').disabled=!loaded;$('#play').disabled=!loaded;$('#flip').hidden=true;$('#stopCamera').hidden=true;$('#modelMode').classList.add('active');$('#cameraMode').classList.remove('active');$('#viewTitle').textContent='오른팔 · 3D 해부학 모형';$('#gesture').textContent='드래그하여 회전 · 휠 또는 두 손가락으로 확대';$('.viewtools').hidden=false;updateAngle(angle)}
async function start(){if(busy||!loaded)return;stop();const ticket=epoch;busy=true;playing=false;$('#play').textContent='▶ 자동 움직임';$('#cameraMode').disabled=true;$('#flip').disabled=true;status('카메라와 자세 인식 모델을 준비하고 있어요…');try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:front?'user':'environment',width:{ideal:640},height:{ideal:480},frameRate:{ideal:15,max:20}},audio:false});if(ticket!==epoch){s.getTracks().forEach(t=>t.stop());return}stream=s;video.srcObject=s;await video.play();if(!pose){const{FilesetResolver,PoseLandmarker}=await import('./vendor/vision_bundle.mjs');pose=await PoseLandmarker.createFromOptions(await FilesetResolver.forVisionTasks('./vendor'),{baseOptions:{modelAssetPath:'./vendor/pose.task',delegate:'CPU'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.6,minTrackingConfidence:.6})}if(ticket!==epoch)return;mode='camera';video.hidden=false;video.style.transform=front?'scaleX(-1)':'none';root.visible=false;controls.enabled=false;$('#bend').disabled=true;$('#play').disabled=true;$('#flip').hidden=false;$('#stopCamera').hidden=false;$('.viewtools').hidden=true;$('#modelMode').classList.remove('active');$('#cameraMode').classList.add('active');$('#viewTitle').textContent='내 오른팔 · 3D 모형 겹쳐 보기';$('#gesture').textContent='오른쪽 어깨·팔꿈치·손목을 모두 보여 주세요';lastVideo=-1;status('오른팔 전체가 보이게 서 주세요.');}catch(e){if(ticket!==epoch)return;stop();status(e.name==='NotAllowedError'?'카메라 권한을 허용해 주세요. 3D 모형은 계속 사용할 수 있어요.':e.name==='NotFoundError'?'카메라를 찾지 못했어요. 웹캠 연결을 확인해 주세요.':'카메라를 시작하지 못했어요. HTTPS 주소와 다른 카메라 앱을 확인해 주세요.');}finally{busy=false;$('#cameraMode').disabled=!loaded;$('#flip').disabled=false}}
function detect(t){if(!stream||video.readyState<2||!pose||t-lastDetect<125||video.currentTime===lastVideo)return;lastDetect=t;lastVideo=video.currentTime;try{const raw=pose.detectForVideo(video,t).landmarks[0];if(!raw||![12,14,16].every(i=>raw[i].visibility>.65)){root.visible=false;tracked=false;status('오른팔이 가려졌어요. 어깨부터 손목까지 보여 주세요.');return}const sw=stage.clientWidth,sh=stage.clientHeight,vw=video.videoWidth,vh=video.videoHeight,k=Math.min(sw/vw,sh/vh);const toWorld=i=>{const p=raw[i];return new T.Vector3(((sw-vw*k)/2+(front?1-p.x:p.x)*vw*k-sw/2)*2/sh,(sh/2-((sh-vh*k)/2+p.y*vh*k))*2/sh,0)};const s=toWorld(12),e=toWorld(14),w=toWorld(16),u=s.clone().sub(e),l=w.clone().sub(e);if(u.length()<.08||l.length()<.06){root.visible=false;tracked=false;status('팔을 카메라와 나란한 평면에서 움직여 주세요.');return}const scale=u.length()/shoulder.length();const qU=new T.Quaternion().setFromUnitVectors(shoulder.clone().normalize(),u.clone().normalize());const qL=new T.Quaternion().setFromUnitVectors(wrist.clone().normalize(),l.clone().normalize());const blend=tracked?.4:1;root.position.lerp(e,blend);root.scale.lerp(new T.Vector3(scale,scale,scale),blend);arUpperQ.slerp(qU,blend);arLowerQ.slerp(qL,blend);upper.quaternion.copy(arUpperQ);lower.quaternion.copy(arUpperQ).invert().multiply(arLowerQ);root.visible=true;tracked=true;updateAngle(180-u.angleTo(l)*180/Math.PI);status('오른팔 추적 중 · 위팔 안쪽 근육의 길이 변화를 관찰해요.')}catch(e){stop();status('자세 인식이 중단됐어요. 카메라 모드를 다시 시작해 주세요.')}}

$('#fontToggle').onclick=()=>{const on=document.body.classList.toggle('large-text');$('#fontToggle').textContent=on?'가 보통':'가+ 크게';$('#fontToggle').setAttribute('aria-pressed',on)};
$('#speakBtn').onclick=()=>{const s=globalThis.speechSynthesis;if(!s){status('소리 읽어주기를 지원하지 않아요.');return}if(speaking){s.cancel();speaking=false;$('#speakBtn').textContent='🔊 읽어주기';$('#speakBtn').setAttribute('aria-pressed','false');return}s.cancel();const u=new SpeechSynthesisUtterance($('#partInfo').textContent+' '+$('#armLesson').textContent);u.lang='ko-KR';u.onend=u.onerror=()=>{speaking=false;$('#speakBtn').textContent='🔊 읽어주기';$('#speakBtn').setAttribute('aria-pressed','false')};speaking=true;$('#speakBtn').textContent='⏹ 멈추기';$('#speakBtn').setAttribute('aria-pressed','true');s.speak(u)};
$('#modelMode').onclick=()=>{stop();status('3D 모형 관찰로 돌아왔어요. 카메라는 꺼졌어요.')};
$('#cameraMode').onclick=start;
$('#flip').onclick=()=>{front=!front;start()};
$('#stopCamera').onclick=()=>$('#modelMode').click();
$('#bend').oninput=e=>{playing=false;$('#play').textContent='▶ 자동 움직임';updateAngle(+e.target.value)};
$('#play').onclick=()=>{playing=!playing;$('#play').textContent=playing?'Ⅱ 움직임 멈추기':'▶ 자동 움직임'};
document.querySelectorAll('[data-layer]').forEach(b=>b.onclick=()=>{layer=b.dataset.layer;applyVisibility()});
$('#opacity').oninput=applyVisibility;$('#context').onchange=applyVisibility;
$('#reset').onclick=()=>setView('side');
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('#viewport').requestFullscreen()}catch{status('이 브라우저에서는 전체 화면을 지원하지 않아요.')}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream){stop();status('화면을 벗어나 카메라를 껐어요.')}});
window.addEventListener('pagehide',()=>{if(stream)stream.getTracks().forEach(t=>t.stop())});
let lastFrame=0;function animate(t){requestAnimationFrame(animate);if(document.hidden||t-lastFrame<30)return;lastFrame=t;if(playing&&mode==='model')updateAngle((1-Math.cos(t/1600))*62.5);if(mode==='camera')detect(t);controls.update();labelPositions();renderer.render(scene,mode==='model'?camera:arCamera)}
try{init();load();requestAnimationFrame(animate)}catch(e){$('#loading').textContent='3D 화면을 시작하지 못했어요. WebGL을 지원하는 브라우저에서 열어 주세요.';status('3D 초기화 실패: '+e.message)}
