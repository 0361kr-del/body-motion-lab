import {MODES,STAGES,CONNECTIONS,frameAt,bloodAt,advance,beatAt} from './circulation-data.mjs';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const NS='http://www.w3.org/2000/svg';
const state={position:0,mode:'rest',playing:false,speed:1,beatTime:0,exchangeRunning:false,view:'flow'};
let viewer=null,loadingViewer=false,last=0,raf=0,wasHidden=false,drawnStage=-1;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(reduced)state.speed=.5;
$('#speed').value=String(state.speed);
const paths=STAGES.map(s=>document.getElementById(s.path));
const pathPoints=paths.map(p=>{const len=p.getTotalLength();return Array.from({length:121},(_,i)=>{const q=p.getPointAtLength(i/120*len);return {x:q.x,y:q.y}})});
function point(index,f){const a=Math.max(0,Math.min(120,f*120)),i=Math.floor(a),p=pathPoints[index][i],q=pathPoints[index][Math.min(120,i+1)],t=a-i;return {x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t}}
function svg(tag,attrs,parent){const n=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,v);parent.append(n);return n}
const bloodDots=Array.from({length:18},()=>svg('circle',{r:4},$('#bloodDots')));
const microDots=Array.from({length:6},()=>{const g=svg('g',{},$('#microParticles'));svg('circle',{r:13},g);const text=svg('text',{'text-anchor':'middle',y:4},g);return {g,circle:g.firstChild,text}});
STAGES.forEach((stage,i)=>{const b=document.createElement('button');b.innerHTML=`<span class="step-num">${i+1}</span><span>${stage.name}</span>`;b.setAttribute('aria-pressed','false');b.onclick=()=>jump(i);$('#route').append(b)});
function color(oxygen){const low=[98,166,230],high=[243,119,135];return `rgb(${low.map((v,i)=>Math.round(v+(high[i]-v)*oxygen)).join(',')})`}
function updateStage(){
 const {index}=frameAt(state.position),s=STAGES[index];
 if(index===drawnStage)return;drawnStage=index;
 $('#organName').textContent=s.organ;$('#stageTitle').textContent=s.title;$('#stageText').textContent=s.text;$('#stageNote').textContent=s.note;
 $('#positionText').textContent=s.name;
 $$('#route button').forEach((b,i)=>{b.classList.toggle('active',i===index);b.setAttribute('aria-pressed',String(i===index))});
 paths.forEach((p,i)=>p.classList.toggle('selected',i===index));
 const exchange=index===1||index===4;
 $('#exchangeControls').hidden=!exchange;
 $('#microHeading').textContent=index===1?'폐에서 주고받기':index===4?'온몸에서 주고받기':'심장과 혈관';
 $('#microTop').textContent='혈액';
 $('#microBottom').textContent=index===1?'폐 속 공기':index===4?'몸의 세포':'혈관을 따라 이동해요';
 $('#microBottomBand').setAttribute('opacity',index===1||index===4?'1':'.35');
 $('#microCaption').textContent=index===1?'산소: 폐 → 혈액  /  이산화 탄소: 혈액 → 폐':index===4?'산소·영양소: 혈액 → 세포  /  이산화 탄소: 세포 → 혈액':'심장이 오므라들면 혈액을 밀어내요.';
 $('#micro').setAttribute('aria-label',$('#microCaption').textContent);
 $('#microKey').textContent=index===4?'O₂ 산소 · 영 영양소 · CO₂ 이산화 탄소':'O₂ 산소 · CO₂ 이산화 탄소';
 viewer?.select(s.pick);
}
function draw(){
 updateStage();const {index,fraction}=frameAt(state.position),b=bloodAt(state.position),p=point(index,fraction);
 $('#traveler').setAttribute('transform',`translate(${p.x},${p.y})`);$('#travelerCore').setAttribute('fill',color(b.oxygen));
 $('#seek').value=state.position;$('#seek').setAttribute('aria-valuetext',`${STAGES[index].name} ${Math.round(fraction*100)}%`);
 $('#exchangeSeek').value=Math.round(fraction*100);$('#exchangePercent').textContent=`${Math.round(fraction*100)}%`;
 bloodDots.forEach((dot,i)=>{const pos=(state.position+i/3)%6,fr=frameAt(pos),pt=point(fr.index,fr.fraction);dot.setAttribute('cx',pt.x);dot.setAttribute('cy',pt.y);dot.setAttribute('fill',color(bloodAt(pos).oxygen))});
 const beat=beatAt(state.beatTime,state.mode);
 $('#heartShape').setAttribute('transform',`translate(360 260) scale(${beat.scale}) translate(-360 -260)`);
 $('#beatIcon').style.transform=`scale(${1+(1-beat.scale)*4})`;
 microDots.forEach(({g,circle,text},i)=>{
  const co2=i>=4,nutrient=index===4&&i>=2&&i<4;
  const exchange=index===1||index===4;
  const startY=index===1?(co2?48:120):(co2?120:48),endY=index===1?(co2?120:48):(co2?48:120);
  const t=exchange?fraction:0;
  const x=exchange?38+i*56:22+((state.position*70+i*55)%310),y=exchange?startY+(endY-startY)*t:48;
  g.setAttribute('transform',`translate(${x},${y})`);
  circle.setAttribute('fill',co2?'#b6b8cf':nutrient?'#f4cb78':'#8be8cc');
  text.textContent=co2?'CO₂':nutrient?'영':'O₂';text.setAttribute('fill','#132530');
 });
 viewer?.render(state.view==='three');
}
function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
function tick(now){
 raf=0;if(document.hidden){last=0;return}
 if(last && now-last<1000/30){schedule();return}
 const delta=last?Math.min((now-last)/1000,.1):0;last=now;
 if(state.playing){
  state.beatTime+=delta*state.speed;
  const next=advance(state.position,delta,state.mode,state.speed,$('#stepPause').checked);state.position=next.position;
  if(next.stop){state.playing=false;$('#play').textContent='이어서 보기';$('#playStatus').textContent=state.position===6?'한 바퀴를 돌았어요. 다시 이어 볼까요?':'멈춰서 관찰해 보세요.'}
 }else if(state.exchangeRunning){
  const f=frameAt(state.position);state.position=Math.min(f.index+.999,state.position+delta/2.6);
  if(state.position>=f.index+.999){state.exchangeRunning=false;$('#exchange').textContent='교환 다시 보기';$('#playStatus').textContent='물질 교환을 관찰했어요.'}
 }
 draw();if(state.playing||state.exchangeRunning||state.view==='three')schedule();else last=0;
}
function stop(){state.playing=false;state.exchangeRunning=false;$('#play').textContent='이어서 보기';$('#exchange').textContent='물질 교환 살펴보기';last=0}
function jump(position){stop();state.position=frameAt(position).position;$('#playStatus').textContent='이동 위치를 바꿨어요.';draw();schedule()}
$('#play').onclick=()=>{
 if(state.playing){stop();$('#playStatus').textContent='잠시 멈췄어요.'}
 else {state.exchangeRunning=false;if(state.position>=6)state.position=0;state.playing=true;$('#play').textContent='잠시 멈춤';$('#playStatus').textContent='흰 테두리 혈액을 따라가 보세요.'}
 draw();schedule();
};
$('#restart').onclick=()=>{jump(0);state.beatTime=0;$('#play').textContent='여행 시작';$('#playStatus').textContent='처음으로 돌아왔어요.';draw()};
$('#next').onclick=()=>jump((frameAt(state.position).index+1)%6);
$('#seek').oninput=e=>jump(+e.target.value);
$('#speed').onchange=e=>{state.speed=+e.target.value;last=0};
$('#exchangeSeek').oninput=e=>{const index=frameAt(state.position).index;jump(index+Math.min(.999,+e.target.value/100))};
$('#exchange').onclick=()=>{const {index}=frameAt(state.position);stop();state.position=index;state.exchangeRunning=true;$('#exchange').textContent='교환 처음부터 보기';$('#playStatus').textContent='물질이 이동하는 방향을 살펴보세요.';draw();schedule()};
$$('[data-stage]').forEach(n=>{const pick=()=>jump(+n.dataset.stage);n.onclick=pick;n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}}});
$$('[data-mode]').forEach(b=>b.onclick=()=>{
 state.mode=b.dataset.mode;last=0;$('#bpm').textContent=MODES[state.mode].bpm;
 $$('[data-mode]').forEach(n=>{const on=n.dataset.mode===state.mode;n.classList.toggle('active',on);n.setAttribute('aria-pressed',String(on))});
 $$('[data-col]').forEach(n=>n.classList.toggle('selected',n.dataset.col===state.mode));
 $('#modeExplain').textContent=state.mode==='exercise'?'운동하면 근육에 산소가 더 필요해서, 심장이 더 빨리 뛰고 혈액을 더 많이 보내요.':'휴식할 때도 혈액은 계속 순환해요.';
 $('#playStatus').textContent=state.playing?'바뀐 혈액 이동 속도를 비교해 보세요.':'여행을 재생해 두 상태를 비교해 보세요.';
 draw();schedule();
});
function view(which){state.view=which;$('#bloodMap').toggleAttribute('hidden',which==='three');$('#threeStage').hidden=which!=='three';['flow','three'].forEach(v=>{const b=$('#'+v+'View');b.classList.toggle('active',v===which);b.setAttribute('aria-pressed',String(v===which))});schedule()}
$('#flowView').onclick=()=>view('flow');
$('#threeView').onclick=async()=>{
 view('three');if(viewer||loadingViewer)return;loadingViewer=true;$('#threeView').disabled=true;
 try{const {createCirculationViewer}=await import('./circulation-3d.js');viewer=await createCirculationViewer($('#threeStage'),id=>jump(id==='lungs'?1:0));viewer.select(STAGES[frameAt(state.position).index].pick);viewer.heartOnly($('#heartOnly').getAttribute('aria-pressed')==='true')}
 catch(error){$('#threeStatus').textContent='3D 모형을 열지 못했어요. 혈액의 길 화면은 계속 사용할 수 있어요. 3D 기관을 누르면 다시 시도해요.';console.warn('Circulation 3D unavailable:',error.message)}
 finally{loadingViewer=false;$('#threeView').disabled=false;schedule()}
};
$('#threeReset').onclick=()=>viewer?.reset();
$('#heartOnly').onclick=()=>{const b=$('#heartOnly'),on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));viewer?.heartOnly(on)};
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else $('#playStatus').textContent='이 브라우저는 전체화면을 지원하지 않아요.'}catch{$('#playStatus').textContent='전체화면 전환을 지원하지 않는 환경이에요.'}};
document.addEventListener('fullscreenchange',()=>$('#fullscreen').textContent=document.fullscreenElement?'화면 줄이기':'교실 화면');
function connection(id){
 const digestion=id==='digestion',breathing=id==='breathing';
 $$('[data-connection]').forEach(b=>{const on=b.dataset.connection===id;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
 $('#connectionTitle').textContent=digestion?'영양소도 혈액을 타고':CONNECTIONS[id].koTitle;
 $('#connectionText').textContent=digestion?'작은창자에서 흡수된 영양소가 혈액 등을 통해 온몸으로 운반돼요.':CONNECTIONS[id].text;
 $('#connectionQuestion').textContent=digestion?'음식물이 그대로 혈관 속을 흐르는 걸까요?':CONNECTIONS[id].question;
 const link=CONNECTIONS[id]?.link||(digestion?['digestion.html','소화기관 다시 관찰하기']:null);$('#connectionLink').hidden=!link;if(link){$('#connectionLink').setAttribute('href',link[0]);$('#connectionLink').textContent=link[1]}
 const nodes=digestion?[['작은창자','흡수'],['간','혈액을 거쳐'],['순환','심장·폐를 거쳐'],['온몸','영양소 전달']]:breathing?[['폐 속 공기','산소'],['혈액','심장을 거쳐'],['온몸','세포에 전달']]:[['혈액','노폐물·여분의 물'],['콩팥','거르기'],['오줌','방광에 모여요']];
 $('#connectionDiagram').replaceChildren();nodes.forEach(([title,sub],i)=>{if(i){const arrow=document.createElement('span');arrow.className='connection-arrow';arrow.textContent='→';$('#connectionDiagram').append(arrow)}const n=document.createElement('div');n.className='connection-node';n.innerHTML=`${title}<small>${sub}</small>`;$('#connectionDiagram').append(n)});
 const note=document.createElement('p');note.textContent=digestion?'포도당 등의 이동 예 · 음식물 자체가 이동하지 않아요.':breathing?'이산화 탄소는 온몸에서 혈액을 거쳐 폐 속 공기로 이동해요.':'걸러진 혈액은 다시 순환해요. 혈액 전체가 오줌이 되지 않아요.';$('#connectionDiagram').append(note);
 $('#connectionDiagram').setAttribute('aria-label',$('#connectionTitle').textContent);
}
$$('[data-connection]').forEach(b=>b.onclick=()=>connection(b.dataset.connection));
$$('[data-answer]').forEach(b=>b.onclick=()=>{$$('[data-answer]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));$('#quizFeedback').textContent=b.dataset.answer==='0'?'맞아요! 운동하는 근육에 산소와 영양소를 더 많이 전달해야 해요.':b.dataset.answer==='1'?'혈액은 사라지지 않고 다시 심장으로 돌아와요. 운동하는 근육에 필요한 것을 생각해 보세요.':'영양소는 소화기관에서 흡수돼요. 폐에서 혈액이 받는 것은 산소예요.'});
document.addEventListener('visibilitychange',()=>{if(document.hidden){wasHidden=true;if(raf)cancelAnimationFrame(raf);raf=0;last=0}else if(wasHidden){wasHidden=false;last=0;schedule()}});
window.addEventListener('pagehide',()=>{if(raf)cancelAnimationFrame(raf);raf=0;viewer?.dispose();viewer=null;state.view='flow'});
window.addEventListener('pageshow',e=>{if(e.persisted){view('flow');last=0;schedule()}});
// 기존 루트의 서비스 워커를 사용. 직접 URL로 접속해도 같은 캐시 범위로 등록합니다.
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>{});
// 펌프 실험: 같은 10초 동안 빠르게 누르면 더 많은 물이 이동해요(심장 박동과 혈액량 비교).
const pump={which:'slow',running:false,count:0,timer:0,endAt:0,offset:0,results:{}};
function pumpWhich(which){if(pump.running)return;pump.which=which;[['slow','#pumpSlow'],['fast','#pumpFast']].forEach(([w,id])=>{const on=w===which;$(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',String(on))});$('#pumpStatus').textContent=which==='slow'?'천천히, 일정하게 눌러요. ‘10초 시작’을 눌러요.':'최대한 빠르게 눌러요. ‘10초 시작’을 눌러요.'}
function pumpFinish(){
 clearInterval(pump.timer);pump.running=false;$('#pumpPress').disabled=true;$('#pumpStart').disabled=false;
 const amount=pump.count*2;pump.results[pump.which]=amount;
 const key=pump.which==='slow'?'Slow':'Fast';$('#pump'+key+'Count').textContent=pump.count+'번';$('#pump'+key+'Amount').textContent=amount+' mL';
 $('#pumpStatus').textContent=`10초 동안 ${pump.count}번 눌러 물 ${amount} mL를 옮겼어요.`;
 const {slow,fast}=pump.results;
 $('#pumpCompare').textContent=slow!=null&&fast!=null?(fast>slow?`빠르게 누를 때 ${fast-slow} mL 더 옮겼어요. 심장이 빨리 뛰면 같은 시간에 더 많은 혈액을 보낼 수 있어요.`:'빠르게 누른 결과가 더 적거나 같아요. 다시 해 보세요.'):'두 가지 빠르기를 모두 해 보세요.';
}
$('#pumpSlow').onclick=()=>pumpWhich('slow');$('#pumpFast').onclick=()=>pumpWhich('fast');
$('#pumpStart').onclick=()=>{pump.running=true;pump.count=0;pump.endAt=performance.now()+10000;$('#pumpLevel').setAttribute('height','0');$('#pumpLevel').setAttribute('y','158');$('#pumpPress').disabled=false;$('#pumpStart').disabled=true;$('#pumpPress').focus();$('#pumpStatus').textContent='펌프 꾹! 10초';pump.timer=setInterval(()=>{const left=Math.max(0,(pump.endAt-performance.now())/1000);$('#pumpStatus').textContent=`${left.toFixed(1)}초 남았어요 · ${pump.count}번`;if(left<=0)pumpFinish()},100)};
$('#pumpPress').onclick=()=>{if(!pump.running)return;pump.count++;pump.offset-=24;$('#pumpFlow').style.strokeDashoffset=String(pump.offset);const h=Math.min(40,pump.count*.9);$('#pumpLevel').setAttribute('height',String(h));$('#pumpLevel').setAttribute('y',String(158-h));const bulb=$('#pumpBulb');bulb.classList.toggle('squeeze',false);void bulb.getBoundingClientRect?.();bulb.classList.toggle('squeeze',true)};
$$('[data-col="rest"]').forEach(n=>n.classList.add('selected'));
connection('digestion');draw();
