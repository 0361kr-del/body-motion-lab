const $=s=>document.querySelector(s),canvas=$('#canvas'),ctx=canvas.getContext('2d'),video=$('#video');
let layer='both',part='arm',bend=90,playing=false,mode='demo',model,stream,points=null,lastDetect=0,lastVideo=-1,front=true,busy=false,generation=0,speaking=false;
const status=t=>$('#status').textContent=t;
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const angle=(a,b,c)=>{let u=[a.x-b.x,a.y-b.y],v=[c.x-b.x,c.y-b.y];return Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/(Math.hypot(...u)*Math.hypot(...v)||1))))*180/Math.PI};
function line(a,b,color,width){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke()}
function circle(p,r,color){ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
function bone(a,b,width=11){line(a,b,'#a0aa8b',width+3);line(a,b,'#f9edc9',width);for(const t of [.06,.94]){const p=lerp(a,b,t);circle(p,width*.68,'#f9edc9')}}
function muscle(a,b,side,contract,color,scale=1){const len=Math.hypot(b.x-a.x,b.y-a.y),nx=-(b.y-a.y)/len,ny=(b.x-a.x)/len;const offset=13*scale,start=.13+contract*.12,end=.87-contract*.12;let p=lerp(a,b,start),q=lerp(a,b,end);p.x+=nx*offset*side;p.y+=ny*offset*side;q.x+=nx*offset*side;q.y+=ny*offset*side;const mid=lerp(p,q,.5),width=(9+contract*13)*scale;line(a,p,'#e9d2b0',3*scale);line(q,b,'#e9d2b0',3*scale);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.bezierCurveTo(mid.x+nx*width,mid.y+ny*width,q.x+nx*width,q.y+ny*width,q.x,q.y);ctx.bezierCurveTo(mid.x-nx*width,mid.y-ny*width,p.x-nx*width,p.y-ny*width,p.x,p.y);ctx.fillStyle=color;ctx.fill();for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.quadraticCurveTo(mid.x+nx*i*width*.55,mid.y+ny*i*width*.55,q.x,q.y);ctx.strokeStyle='#ffffff38';ctx.lineWidth=1;ctx.stroke()}}
function label(text,p,dx=35,dy=0){const x=p.x+dx,y=p.y+dy;ctx.font='bold 15px Arial';const w=ctx.measureText(text).width;line(p,{x:x+(dx<0?w:0),y},'#adc4b288',1);ctx.fillStyle='#12312de8';ctx.fillRect(x-7,y-14,w+14,27);ctx.fillStyle='#e9f0da';ctx.fillText(text,x,y+5)}
function demoPose(){let p=Array.from({length:33},()=>({x:450,y:350,visibility:1}));p[0]={x:450,y:98};p[11]={x:365,y:205};p[12]={x:535,y:205};p[13]={x:320,y:335};p[14]={x:580,y:335};let f=(part==='arm'?bend:30)*Math.PI/180;for(const [j,sign] of [[15,-1],[16,1]]){const e=p[j-2];p[j]={x:e.x+sign*Math.sin(f+.15)*125,y:e.y+Math.cos(f+.15)*125}}p[23]={x:395,y:405};p[24]={x:505,y:405};p[25]={x:382,y:525};p[26]={x:518,y:525};f=(part==='leg'?bend:5)*Math.PI/180;p[27]={x:382-Math.sin(f)*120,y:525+Math.cos(f)*120};p[28]={x:518+Math.sin(f)*120,y:525+Math.cos(f)*120};return p}
function valid(p,ids){return ids.every(i=>p[i]&&(p[i].visibility??1)>.55)}
function render(p){
  ctx.clearRect(0,0,900,720);if(!p)return;
  const isCam=mode==='camera';ctx.globalAlpha=Number($('#opacity').value)/100;
  if(!isCam){for(let x=50;x<900;x+=50)for(let y=20;y<720;y+=50)circle({x,y},1,'#ffffff0c');ctx.beginPath();ctx.ellipse(450,675,130,13,0,0,7);ctx.fillStyle='#091f1e50';ctx.fill();circle(p[0],44,'#40615a');line({x:450,y:145},{x:450,y:192},'#40615a',32)}
  let scale=Math.max(.35,Math.min(1.5,Math.hypot(p[11].x-p[12].x,p[11].y-p[12].y)/170));
  if(valid(p,[11,12,23,24])&&layer!=='muscle'){const shoulder=lerp(p[11],p[12],.5),hip=lerp(p[23],p[24],.5);bone(p[11],p[12],7*scale);bone(shoulder,hip,9*scale);for(let i=1;i<6;i++){let c=lerp(shoulder,hip,i*.115),w=scale*(68-i*4);ctx.beginPath();ctx.ellipse(c.x,c.y,w,16*scale,0,0,Math.PI);ctx.strokeStyle='#e3dfbb';ctx.lineWidth=5*scale;ctx.stroke()}bone(p[23],p[24],16*scale)}
  for(const [a,b,c,isLeg,sign] of [[11,13,15,false,-1],[12,14,16,false,1],[23,25,27,true,-1],[24,26,28,true,1]]){
    if(!valid(p,[a,b,c]))continue;
    const flex=Math.max(0,Math.min(1,(180-angle(p[a],p[b],p[c]))/125));
    if(layer!=='muscle'){bone(p[a],p[b],(isLeg?13:10)*scale);const dx=5*scale;bone({x:p[b].x-dx,y:p[b].y},{x:p[c].x-dx,y:p[c].y},5*scale);bone({x:p[b].x+dx,y:p[b].y},{x:p[c].x+dx,y:p[c].y},5*scale)}
    if(layer!=='bone'){muscle(p[a],p[b],sign,isLeg?1-flex:flex,'#fa9475',scale);muscle(p[a],p[b],-sign,isLeg?flex:1-flex,'#7fcfc5',scale);muscle(p[b],p[c],sign,.25,'#d98d70',scale*.6)}
    circle(p[b],7*scale,'#f3e7c3');circle(p[c],5*scale,'#f3e7c3');
  }
  ctx.globalAlpha=1;
  if($('#names').checked){
    const ids=part==='arm'?[11,13,15]:[23,25,27];
    if(valid(p,ids)){
      let [a,b]=ids;
      label(part==='arm'?'팔뼈':'다리뼈',lerp(p[a],p[b],.45),-115,-20);
      label(part==='arm'?'팔꿈치':'무릎',p[b],-95,20);
      if(layer!=='bone')label(part==='arm'?'팔 안쪽·바깥쪽 근육':'허벅지 앞·뒤쪽 근육',lerp(p[a],p[b],.6),40,-30);
    }
  }
}
function lesson(v){
  $('#degrees').textContent=Math.round(v)+'°';
  const arm=part==='arm',f=Math.max(0,Math.min(1,v/125));
  $('#frontName').textContent=arm?'위팔 안쪽 근육':'허벅지 앞쪽 근육';
  $('#backName').textContent=arm?'위팔 바깥쪽 근육':'허벅지 뒤쪽 근육';
  const isBent=v>45;
  $('#frontState').textContent=isBent===arm?'줄어듦 · 볼록':'늘어남 · 평평';
  $('#backState').textContent=isBent===arm?'늘어남 · 평평':'줄어듦 · 볼록';
  $('#frontLen').textContent=String(Math.round(arm?100-34*f:100+16*f));
  $('#backLen').textContent=String(Math.round(arm?100+18*f:100-32*f));
  $('#lesson').textContent=arm
    ?'팔을 구부리면 위팔 안쪽 근육의 길이가 줄어들고 볼록해지며, 위팔 바깥쪽 근육은 길이가 늘어나고 평평해져요.'
    :'무릎을 구부리면 허벅지 뒤쪽 근육의 길이가 줄어들고 볼록해지며, 펼 때는 허벅지 앞쪽 근육의 길이가 줄어들어요.';
}
function stopCamera(){generation++;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;points=null;video.style.display='none'}
function setMode(m){mode=m;$('#demo').classList.toggle('active',m==='demo');$('#camera').classList.toggle('active',m==='camera');$('#demoControls').hidden=m==='camera';$('#cameraTip').hidden=m==='demo';$('#flip').hidden=m==='demo';$('#badge').textContent=m==='demo'?'모형 관찰 중':'카메라 관찰 중'}
async function startCamera(){if(busy)return;busy=true;$('#camera').disabled=true;$('#flip').disabled=true;stopCamera();const ticket=generation;playing=false;$('#play').textContent='▶ 자동 움직임 시작';setMode('camera');status('카메라와 자세 인식 모형을 준비하고 있어요…');try{if(!navigator.mediaDevices?.getUserMedia)throw Error('unsupported');const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:front?'user':'environment',width:{ideal:640},height:{ideal:480},frameRate:{ideal:20,max:24}},audio:false});if(ticket!==generation){s.getTracks().forEach(t=>t.stop());return}stream=s;video.srcObject=s;await video.play();if(!model){const {FilesetResolver,PoseLandmarker}=await import('./vendor/vision_bundle.mjs');const files=await FilesetResolver.forVisionTasks('./vendor');model=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'./vendor/pose.task',delegate:'CPU'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5})}if(ticket!==generation)return;video.style.display='block';video.style.transform=front?'scaleX(-1)':'none';lastVideo=-1;status('팔이나 다리 전체가 보이게 서 주세요.');}catch(e){if(ticket!==generation)return;stopCamera();setMode('demo');const messages={NotAllowedError:'카메라 권한이 필요해요. 주소창의 사이트 설정에서 허용한 뒤 다시 눌러 주세요.',NotFoundError:'카메라를 찾을 수 없어요. 웹캠 연결을 확인해 주세요.',NotReadableError:'다른 앱에서 카메라를 사용 중일 수 있어요. 해당 앱을 닫고 다시 시도해 주세요.'};status(messages[e.name]||'카메라 또는 자세 인식 모형을 준비하지 못했어요. 모형 탐구는 계속 사용할 수 있어요.');}finally{busy=false;$('#camera').disabled=false;$('#flip').disabled=false}}

$('#fontToggle').onclick=()=>{const on=document.body.classList.toggle('large-text');$('#fontToggle').textContent=on?'가 보통':'가+ 크게';$('#fontToggle').setAttribute('aria-pressed',on)};
$('#speakBtn').onclick=()=>{const s=globalThis.speechSynthesis;if(!s){status('소리 읽어주기를 지원하지 않아요.');return}if(speaking){s.cancel();speaking=false;$('#speakBtn').textContent='🔊 읽어주기';$('#speakBtn').setAttribute('aria-pressed','false');return}s.cancel();const u=new SpeechSynthesisUtterance($('#lesson').textContent);u.lang='ko-KR';u.onend=u.onerror=()=>{speaking=false;$('#speakBtn').textContent='🔊 읽어주기';$('#speakBtn').setAttribute('aria-pressed','false')};speaking=true;$('#speakBtn').textContent='⏹ 멈추기';$('#speakBtn').setAttribute('aria-pressed','true');s.speak(u)};
$('#camera').onclick=startCamera;$('#demo').onclick=()=>{stopCamera();setMode('demo');status('모형의 팔과 다리를 움직여 보세요.')};$('#flip').onclick=()=>{front=!front;startCamera()};$('#bend').oninput=e=>{bend=+e.target.value;playing=false;$('#play').textContent='▶ 자동 움직임 시작'};$('#play').onclick=()=>{playing=!playing;$('#play').textContent=playing?'Ⅱ 움직임 멈추기':'▶ 자동 움직임 시작'};
document.querySelectorAll('[data-layer]').forEach(b=>b.onclick=()=>{layer=b.dataset.layer;document.querySelectorAll('[data-layer]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',x===b)})});
document.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{part=b.dataset.part;document.querySelectorAll('[data-part]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',x===b)})});
$('#teacher').onclick=()=>{const on=document.body.classList.toggle('teacher');$('#teacher').textContent=on?'기본 화면':'교실 화면';if(on)document.documentElement.requestFullscreen?.().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen?.()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='camera'){$('#demo').click();status('화면을 벗어나 카메라를 껐어요. 다시 시작하려면 내 몸으로 탐구를 눌러 주세요.')}});
window.addEventListener('pagehide',stopCamera);
function frame(t){if(mode==='demo'){if(playing){bend=(Math.sin(t/1300)+1)*62.5;$('#bend').value=bend}render(demoPose());lesson(bend)}else if(model&&stream&&video.readyState>=2){if(t-lastDetect>100&&video.currentTime!==lastVideo){lastDetect=t;lastVideo=video.currentTime;try{const result=model.detectForVideo(video,t);const raw=result.landmarks[0];const ids=part==='arm'?[11,13,15]:[23,25,27];if(raw){const r=video.videoWidth/video.videoHeight;let w=900,h=900/r;if(h>720){h=720;w=720*r}points=raw.map(p=>({x:(900-w)/2+(front?1-p.x:p.x)*w,y:(720-h)/2+p.y*h,visibility:p.visibility}));if(valid(points,ids)){lesson(180-angle(...ids.map(i=>points[i])));status('움직임을 관찰하고 있어요 · 천천히 구부렸다 펴 보세요.')}else{status('관찰할 관절이 가려졌어요. 팔이나 다리 전체를 보여 주세요.');$('#frontState').textContent='관찰 대기';$('#backState').textContent='관찰 대기'}}else{points=null;status('사람을 찾고 있어요. 밝은 곳에서 몸 전체가 보이게 서 주세요.');$('#frontState').textContent='관찰 대기';$('#backState').textContent='관찰 대기'}}catch(e){stopCamera();setMode('demo');status('자세 인식이 중단됐어요. 카메라를 다시 시작해 주세요.')}}render(points)}else{ctx.clearRect(0,0,900,720)}requestAnimationFrame(frame)}
requestAnimationFrame(frame);
new ResizeObserver(()=>{const s=$('.stage'),w=s.clientWidth,h=s.clientHeight,k=Math.min(w/900,h/720);Object.assign(video.style,{width:900*k+'px',height:720*k+'px',left:(w-900*k)/2+'px',top:(h-720*k)/2+'px'})}).observe($('.stage'));
