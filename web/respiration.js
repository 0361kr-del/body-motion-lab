import {MODES,ORGANS,COUNT_SECONDS,MODEL_PARTS,MODEL_CHOICES,breathAt,manualStep,airPosition,updateUsed,organAt,perMinuteFromCount,clamp01} from './respiration-data.mjs';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const NS='http://www.w3.org/2000/svg';
const ZONE_NAME={outside:'몸 밖',nose:'코',trachea:'숨관',bronchi:'숨관가지',lungs:'폐'};
const state={breath:0,mode:'rest',playing:false,holding:false,speed:1,autoTime:0,exchange:0,organ:'lungs',view:'flow',lastDirection:0,parked:false};
let viewer=null,loadingViewer=false,last=0,raf=0,wasHidden=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(reduced)state.speed=.5;
$('#speed').value=String(state.speed);

// 경로 좌표는 처음 한 번만 계산해 재사용합니다.
const SAMPLES=160;
function sample(id){const p=document.getElementById(id),len=p.getTotalLength();return {len,points:Array.from({length:SAMPLES+1},(_,i)=>{const q=p.getPointAtLength(i/SAMPLES*len);return {x:q.x,y:q.y}})}}
const airPaths=[sample('airR'),sample('airL')];
const total=airPaths[0].len||1;
const bounds={nose:document.getElementById('segNose').getTotalLength()/total,trachea:document.getElementById('segTrachea').getTotalLength()/total,bronchi:document.getElementById('segBronchi').getTotalLength()/total,lungs:document.getElementById('segLungs').getTotalLength()/total};
function point(path,f){const a=clamp01(f)*SAMPLES,i=Math.floor(a),p=path.points[i],q=path.points[Math.min(SAMPLES,i+1)],t=a-i;return {x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t}}
function svg(tag,attrs,parent){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent.append(n);return n}

const AIR_COUNT=16;
const airDots=Array.from({length:AIR_COUNT},(_,i)=>({base:(i+.5)/AIR_COUNT,path:airPaths[i%2],used:0,node:svg('circle',{r:5.5},$('#airDots'))}));
const microDots=Array.from({length:6},(_,i)=>{const g=svg('g',{},$('#microParticles'));const c=svg('circle',{r:14,fill:i<3?'#8be8cc':'#c3b8dc'},g);const t=svg('text',{'text-anchor':'middle',y:4,fill:'#132530'},g);t.textContent=i<3?'O₂':'CO₂';return {g,c,t}});

ORGANS.forEach((organ,i)=>{const b=document.createElement('button');b.type='button';b.dataset.route=organ.id;b.innerHTML=`<span class="step-num">${i+1}</span><span>${organ.name}</span>`;b.setAttribute('aria-pressed','false');b.onclick=()=>selectOrgan(organ.id,true);$('#route').append(b)});

function mix(a,b,t){return `rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')})`}
const FRESH=[139,232,204],USED=[195,184,220];

function selectOrgan(id,fromUser=false){
 const organ=ORGANS.find(o=>o.id===id)||ORGANS[3];state.organ=organ.id;
 $('#organName').textContent=organ.name;$('#organTitle').textContent=organ.title;$('#organText').textContent=organ.text;
 $('#organQuestion').textContent='함께 생각해요 · '+organ.question;$('#organHint').textContent='생각을 말해 본 뒤 열어 보세요: '+organ.hint;
 $('.think').open=false;
 $$('#route button').forEach(b=>{const on=b.dataset.route===organ.id;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
 $$('[data-organ]').forEach(n=>n.classList.toggle('selected',n.dataset.organ===organ.id||(organ.id==='exhale'&&n.dataset.organ!=='blood')));
 $('#bronchioles').classList.toggle('selected',organ.id==='bronchi');
 $('#microPanel').classList.toggle('focus',organ.id==='blood');
 viewer?.select(organ.id);
 if(fromUser&&organ.id==='exhale'){
  // 내쉬기: 들이마신 상태에서 내쉬는 모습을 보여 줍니다.
  stopAuto();state.breath=1;state.holding=false;setStatus('숨을 내쉬어요. 공기가 폐 → 숨관가지 → 숨관 → 코를 거쳐 몸 밖으로 나가요.');
  airDots.forEach(d=>{if(airPosition(d.base,1)>=bounds.lungs)d.used=1});
   state.parked=false;
 }else if(fromUser)setStatus(`${organ.name}${objectParticle(organ.name)} 살펴보세요.`);
 draw();schedule();
}
function objectParticle(word){const c=word.charCodeAt(word.length-1)-0xac00;return c>=0&&c<11172&&c%28?'을':'를'}
function setStatus(text){$('#playStatus').textContent=text}

function draw(){
 const b=state.breath,depth=MODES[state.mode].depthScale;
 const k=b*depth;
 // 숨을 들이마시면 폐가 커지고, 내쉬면 작아져요(움직임은 크게 표현).
 $('#lungR').setAttribute('transform',`translate(344 246) scale(${1+.07*k} ${1+.1*k}) translate(-344 -246)`);
 $('#lungL').setAttribute('transform',`translate(376 246) scale(${1+.07*k} ${1+.1*k}) translate(-376 -246)`);
 $('#bronchioles').setAttribute('transform',`translate(360 300) scale(${1+.07*k} ${1+.1*k}) translate(-360 -300)`);
 $('#ribs').setAttribute('transform',`translate(360 250) scale(${1+.035*k} ${1+.02*k}) translate(-360 -250) translate(0 ${-4*k})`);
 $('#breathIcon').style.transform=`scale(${1+.5*b})`;
 airDots.forEach(d=>{const p=airPosition(d.base,b),pt=point(d.path,p);d.node.setAttribute('cx',pt.x.toFixed(1));d.node.setAttribute('cy',pt.y.toFixed(1));d.node.setAttribute('fill',mix(FRESH,USED,d.used));d.node.setAttribute('opacity',p<bounds.nose*.35?String(.35+p/(bounds.nose*.35)*.65):'1')});
 microDots.forEach(({g},i)=>{const o2=i<3,f=(state.exchange+i%3/3)%1,x=60+(i%3)*90+(o2?0:45),y=o2?48+(124-48)*f:124-(124-48)*f;g.setAttribute('transform',`translate(${x},${y.toFixed(1)})`)});
 $('#seek').value=String(b);
 const dir=state.lastDirection;
 const label=dir>0?'들이마시는 중':dir<0?'내쉬는 중':b>.97?'들이마신 상태':b<.03?'내쉰 상태':'숨의 중간';
 $('#breathText').textContent=label;$('#mapCaption').textContent=label;
 $('#seek').setAttribute('aria-valuetext',`${label} ${Math.round(b*100)}%`);
 const front=organAt(airPosition(.999,b),bounds);
 $('#airWhere').textContent=dir===0&&b<.03?'숨을 들이마시면 바깥 공기가 코로 들어와요':dir<0?'내쉬는 공기: 폐 → 숨관가지 → 숨관 → 코 → 몸 밖':`들이마신 공기의 앞부분: ${ZONE_NAME[front]}`;
 viewer?.setBreath(k);viewer?.render(state.view==='three');
}

function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
function phaseForValue(value){const v=clamp01(value);return Math.acos(1-2*v)/Math.PI*.4}
function tick(now){
 raf=0;if(document.hidden){last=0;return}
 if(last&&now-last<1000/30){schedule();return}
 const dt=last?Math.min((now-last)/1000,.1):0;last=now;
 const before=state.breath;
 if(state.playing){state.autoTime+=dt*state.speed;state.breath=breathAt(state.autoTime,state.mode).value}
 else if(!state.parked)state.breath=manualStep(state.breath,dt*state.speed,state.holding,state.mode);
 const delta=state.breath-before;state.lastDirection=Math.abs(delta)<1e-5?0:Math.sign(delta);
 airDots.forEach(d=>{d.used=updateUsed(d.used,organAt(airPosition(d.base,state.breath),bounds),dt*state.speed)});
 const moving=state.playing||state.holding||(!state.parked&&state.breath>0);
 if(moving)state.exchange=(state.exchange+dt*state.speed*.32)%1;
 draw();
 if(moving||state.view==='three')schedule();else{last=0;state.lastDirection=0;draw()}
}
function stopAuto(){if(!state.playing)return;state.playing=false;$('#play').textContent='자동 숨쉬기';$('#play').setAttribute('aria-pressed','false')}
$('#play').onclick=()=>{
 if(state.playing){stopAuto();setStatus('자동 숨쉬기를 멈췄어요. 손을 떼면 천천히 내쉬어요.')}
 else{state.holding=false;state.parked=false;state.playing=true;state.autoTime=phaseForValue(state.breath)*60/MODES[state.mode].perMinute;$('#play').textContent='잠시 멈춤';$('#play').setAttribute('aria-pressed','true');setStatus('공기가 지나가는 길과 폐의 크기 변화를 살펴보세요.')}
 last=0;draw();schedule();
};
function hold(on){
 if(on===state.holding)return;
 state.parked=false;
 if(on){stopAuto();setStatus('들이마셔요: 코 → 숨관 → 숨관가지 → 폐')}else setStatus('내쉬어요: 폐 → 숨관가지 → 숨관 → 코');
 state.holding=on;$('#hold').classList.toggle('pressed',on);$('#hold').setAttribute('aria-pressed',String(on));schedule();
}
const holdBtn=$('#hold');
holdBtn.addEventListener('pointerdown',e=>{e.preventDefault();holdBtn.setPointerCapture?.(e.pointerId);hold(true)});
for(const type of ['pointerup','pointercancel','lostpointercapture'])holdBtn.addEventListener(type,()=>hold(false));
holdBtn.addEventListener('contextmenu',e=>e.preventDefault());
holdBtn.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)hold(true)}});
holdBtn.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();hold(false)}});
holdBtn.addEventListener('blur',()=>hold(false));
// 슬라이더로 정한 숨의 상태는 그 자리에 머뭅니다(parked). 다른 조작을 하면 다시 움직여요.
$('#seek').oninput=e=>{stopAuto();state.holding=false;state.parked=true;const before=state.breath;state.breath=clamp01(e.target.value);state.lastDirection=Math.sign(state.breath-before);airDots.forEach(d=>{d.used=updateUsed(d.used,organAt(airPosition(d.base,state.breath),bounds),Math.abs(state.breath-before)*4)});setStatus('숨의 상태를 직접 바꿨어요. 공기 알갱이의 위치를 살펴보세요.');draw();state.lastDirection=0;$('#breathText').textContent=state.breath>.97?'들이마신 상태':state.breath<.03?'내쉰 상태':'숨의 중간'};
$('#speed').onchange=e=>{state.speed=+e.target.value;last=0};
$$('[data-organ]').forEach(n=>{const pick=()=>selectOrgan(n.dataset.organ,true);n.addEventListener('click',pick);n.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}})});
$$('[data-mode]').forEach(b=>b.onclick=()=>{
 const value=state.breath;state.mode=b.dataset.mode;
 if(state.playing)state.autoTime=phaseForValue(value)*60/MODES[state.mode].perMinute;
 $('#rate').textContent=MODES[state.mode].perMinute;
 $$('[data-mode]').forEach(n=>{const on=n.dataset.mode===state.mode;n.classList.toggle('active',on);n.setAttribute('aria-pressed',String(on))});
 $$('[data-col]').forEach(n=>n.classList.toggle('selected',n.dataset.col===state.mode));
 $('#modeExplain').textContent=state.mode==='exercise'?'운동하면 숨을 더 빠르고 깊게 쉬어요. 7차시에서 운동할 때 몸에서 일어나는 변화를 직접 관찰해 봐요.':'휴식할 때는 천천히, 고르게 숨을 쉬어요.';
 setStatus(state.playing?'바뀐 숨의 빠르기와 깊이를 비교해 보세요.':'‘자동 숨쉬기’로 두 상태를 비교해 보세요.');
 draw();schedule();
});
function view(which){state.view=which;$('#airMap').toggleAttribute('hidden',which==='three');$('#threeStage').hidden=which!=='three';['flow','three'].forEach(v=>{const b=$('#'+v+'View');b.classList.toggle('active',v===which);b.setAttribute('aria-pressed',String(v===which))});last=0;schedule()}
$('#flowView').onclick=()=>view('flow');
$('#threeView').onclick=async()=>{
 view('three');if(viewer||loadingViewer)return;loadingViewer=true;$('#threeView').disabled=true;
 try{const {createRespirationViewer}=await import('./respiration-3d.js');viewer=await createRespirationViewer($('#threeStage'),id=>selectOrgan(id,true));viewer.select(state.organ);viewer.ribs($('#showRibs').getAttribute('aria-pressed')==='true');viewer.heart($('#showHeart').getAttribute('aria-pressed')==='true')}
 catch(error){$('#threeStatus').textContent='3D 모형을 열지 못했어요. 숨의 길 화면은 계속 사용할 수 있어요. 3D 호흡기관을 누르면 다시 시도해요.';console.warn('Respiration 3D unavailable:',error.message)}
 finally{loadingViewer=false;$('#threeView').disabled=false;schedule()}
};
$('#threeReset').onclick=()=>viewer?.reset();
function toggle(id,fn){const b=$(id);b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));viewer?.[fn](on);schedule()}}
toggle('#showRibs','ribs');toggle('#showHeart','heart');
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else setStatus('이 브라우저는 전체화면을 지원하지 않아요.')}catch{setStatus('전체화면 전환을 지원하지 않는 환경이에요.')}};
document.addEventListener('fullscreenchange',()=>$('#fullscreen').textContent=document.fullscreenElement?'화면 줄이기':'교실 화면');

// 호흡 수 세기
const counter={which:'rest',running:false,count:0,remaining:COUNT_SECONDS,timer:0,endAt:0,results:{rest:null,exercise:null}};
function countWhich(which){if(counter.running)return;counter.which=which;[['rest','#countRest'],['exercise','#countExercise']].forEach(([w,id])=>{const on=w===which;$(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',String(on))});resetCount()}
function showCount(){$('#countTimer').textContent=counter.remaining.toFixed(1);$('#countNumber').textContent=String(counter.count)}
function resetCount(){clearInterval(counter.timer);counter.running=false;counter.count=0;counter.remaining=COUNT_SECONDS;$('#countTap').disabled=true;$('#countStart').disabled=false;$('#countStatus').textContent=counter.which==='rest'?'편하게 앉아서 ‘시작’을 눌러요.':'제자리 뛰기를 30초 한 뒤 바로 ‘시작’을 눌러요.';showCount()}
function finishCount(){
 clearInterval(counter.timer);counter.running=false;counter.remaining=0;$('#countTap').disabled=true;$('#countStart').disabled=false;
 const minute=perMinuteFromCount(counter.count);counter.results[counter.which]={count:counter.count,minute};
 $('#'+counter.which+'Count').textContent=counter.count+'번';$('#'+counter.which+'Minute').textContent='약 '+minute+'번';
 $('#countStatus').textContent=`15초 동안 ${counter.count}번 → 1분에 약 ${minute}번 숨을 쉬어요.`;showCount();
 const {rest,exercise}=counter.results;
 $('#countCompare').textContent=rest&&exercise?(exercise.minute>rest.minute?`제자리 뛰기 후 1분에 약 ${exercise.minute-rest.minute}번 더 숨을 쉬었어요. 운동하면 숨이 빨라져요. 그 까닭은 7차시에서 알아봐요.`:'두 결과가 비슷하거나 반대예요. 다시 재어 보거나, 운동을 조금 더 한 뒤 재어 보세요.'):'두 상태를 모두 재어 비교해 보세요.';
}
$('#countRest').onclick=()=>countWhich('rest');$('#countExercise').onclick=()=>countWhich('exercise');
$('#countStart').onclick=()=>{resetCount();counter.running=true;counter.endAt=performance.now()+COUNT_SECONDS*1000;$('#countTap').disabled=false;$('#countStart').disabled=true;$('#countStatus').textContent='숨을 내쉴 때마다 ‘숨 한 번’을 눌러요.';$('#countTap').focus();counter.timer=setInterval(()=>{counter.remaining=Math.max(0,(counter.endAt-performance.now())/1000);showCount();if(counter.remaining<=0)finishCount()},100)};
$('#countTap').onclick=()=>{if(!counter.running)return;counter.count++;showCount()};
$('#countReset').onclick=resetCount;

// 나만의 호흡기관 모형: 각 부분이 표현하는 호흡기관 맞히기
const modelAnswers={};
MODEL_PARTS.forEach(part=>{const row=document.createElement('div');row.className='model-row';row.setAttribute('role','group');row.setAttribute('aria-label',part.label+'은(는) 어떤 호흡기관을 표현한 것일까요?');const name=document.createElement('span');name.textContent=part.label;row.append(name);
 MODEL_CHOICES.forEach(choice=>{const b=document.createElement('button');b.type='button';b.textContent=choice;b.dataset.part=part.id;b.dataset.choice=choice;b.setAttribute('aria-pressed','false');b.onclick=()=>{modelAnswers[part.id]=choice;row.querySelectorAll('button').forEach(n=>{n.setAttribute('aria-pressed',String(n===b));n.classList.toggle('wrong',n===b&&choice!==part.answer);n.classList.toggle('right',n===b&&choice===part.answer)});modelFeedback()};row.append(b)});
 $('#modelRows').append(row)});
function modelFeedback(){
 const done=MODEL_PARTS.filter(p=>modelAnswers[p.id]),right=done.filter(p=>modelAnswers[p.id]===p.answer);
 $('#modelFeedback').textContent=right.length===MODEL_PARTS.length?'모두 맞았어요! 코 그림은 코, 긴 빨대는 숨관, 짧은 빨대와 종이봉투에 그린 그림은 숨관가지, 종이봉투는 폐를 표현해요.':done.length>right.length?'다시 생각해 보세요. 공기가 드나드는 곳, 굵은 관, 나뭇가지 모양의 관, 주머니 모양을 비교해 봐요.':`${right.length} / ${MODEL_PARTS.length} 맞았어요.`;
}
$('#blowModel').onclick=()=>{const m=$('#strawModel');m.classList.remove('blow');void m.getBoundingClientRect?.();m.classList.add('blow');$('#modelFeedback').textContent='긴 빨대로 바람을 불어 넣으면 공기가 짧은 빨대를 지나 두 종이봉투로 들어가요. 숨을 들이마실 때 공기가 숨관과 숨관가지를 지나 폐로 들어가는 것과 비슷해요.';setTimeout(()=>m.classList.remove('blow'),2200)};

// 페트병 호흡기관 모형: 누르면 풍선에서 공기가 나가고, 손을 놓으면 공기가 풍선으로 들어가요.
const bottle={pressed:false};
function bottleSet(on){
 if(on===bottle.pressed)return;bottle.pressed=on;const b=$('#bottlePress');b.classList.toggle('pressed',on);b.setAttribute('aria-pressed',String(on));
 $('#bottleModel').classList.toggle('squeezed',on);
 $('#bottleStatus').textContent=on?'페트병의 아랫부분을 누르면 풍선에서 빨대를 통해 공기가 밖으로 나가요. 풍선이 작아져요.':'손을 놓으면 빨대를 통해 밖의 공기가 풍선으로 들어가요. 풍선이 커져요.';
}
const bottleBtn=$('#bottlePress');
bottleBtn.addEventListener('pointerdown',e=>{e.preventDefault();bottleBtn.setPointerCapture?.(e.pointerId);bottleSet(true)});
for(const type of ['pointerup','pointercancel','lostpointercapture','blur'])bottleBtn.addEventListener(type,()=>bottleSet(false));
bottleBtn.addEventListener('contextmenu',e=>e.preventDefault());
bottleBtn.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)bottleSet(true)}});
bottleBtn.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();bottleSet(false)}});

// 연결
const CONNECTIONS={
 circulation:{title:'산소는 혈액을 따라 온몸으로',text:'폐로 들어온 공기 중에 있는 산소는 혈액으로 이동해요. 혈액은 혈관을 따라 온몸으로 산소를 운반해요. 온몸을 돌고 온 혈액에 있는 이산화 탄소는 폐로 이동하여 몸 밖으로 나가요.',question:'4차시에서 혈액이 싣고 가던 것은 무엇이었나요?',link:['circulation.html','4차시 혈액의 여행 다시 보기'],nodes:[['폐','산소가 혈액으로'],['심장·혈관','온몸으로 운반'],['온몸','산소 전달']],note:'이산화 탄소는 반대로 혈액을 따라 폐로 와서 숨을 내쉴 때 몸 밖으로 나가요.'},
 digestion:{title:'영양소와 산소를 함께 운반해요',text:'소화기관에서 흡수한 영양소와 폐로 들어온 산소는 모두 혈액을 따라 온몸으로 운반돼요.',question:'밥을 먹는 것과 숨을 쉬는 것은 모두 왜 필요할까요?',link:['digestion.html','3차시 소화 여행 다시 보기'],nodes:[['작은창자','영양소'],['폐','산소'],['혈액','온몸으로 운반']],note:'우리 몸에는 영양소와 산소가 모두 필요해요.'},
 excretion:{title:'몸에서 생긴 것은 몸 밖으로',text:'이산화 탄소는 폐를 거쳐 숨을 내쉴 때 몸 밖으로 나가요. 혈액에 있는 노폐물은 콩팥에서 걸러져 오줌으로 나가요.',question:'몸에서 생긴 노폐물은 어떤 기관에서 걸러질까요?',link:['excretion.html','6차시 노폐물의 여행 관찰하기'],nodes:[['혈액','이산화 탄소'],['폐','몸 밖으로'],['혈액','노폐물'],['콩팥','걸러 내요']],note:'콩팥에서 걸러진 노폐물은 오줌이 되어 몸 밖으로 나가요.'}
};
function connection(id){
 const c=CONNECTIONS[id];
 $$('[data-connection]').forEach(b=>{const on=b.dataset.connection===id;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
 $('#connectionTitle').textContent=c.title;$('#connectionText').textContent=c.text;$('#connectionQuestion').textContent=c.question;
 const a=$('#connectionLink');a.hidden=!c.link;if(c.link){a.href=c.link[0];a.textContent=c.link[1]}
 const box=$('#connectionDiagram');box.replaceChildren();
 c.nodes.forEach(([title,sub],i)=>{if(i){const arrow=document.createElement('span');arrow.className='connection-arrow';arrow.textContent='→';box.append(arrow)}const n=document.createElement('div');n.className='connection-node';n.innerHTML=`${title}<small>${sub}</small>`;box.append(n)});
 const note=document.createElement('p');note.textContent=c.note;box.append(note);box.setAttribute('aria-label',c.title);
}
$$('[data-connection]').forEach(b=>b.onclick=()=>connection(b.dataset.connection));

// 확인 문제
const QUIZ=[
 {q:'숨을 들이마실 때 공기가 이동하는 순서는?',choices:['코 → 숨관 → 숨관가지 → 폐','코 → 숨관가지 → 숨관 → 폐','코 → 식도 → 위 → 폐'],answer:0,right:'맞아요! 몸 밖의 공기는 코, 숨관, 숨관가지를 거쳐 폐로 들어와요.',wrong:['','숨관이 먼저예요. 숨관은 코와 숨관가지를 연결해요.','식도와 위는 음식물이 지나가는 소화기관이에요.']},
 {q:'폐가 하는 일로 알맞은 것은?',choices:['음식물에서 영양소를 흡수한다','공기 중의 산소를 받아들이고, 몸 안에서 생긴 이산화 탄소를 몸 밖으로 내보낸다','혈액을 온몸으로 보내는 펌프 작용을 한다'],answer:1,right:'맞아요! 폐는 산소를 받아들이고 이산화 탄소를 몸 밖으로 내보내요.',wrong:['영양소를 흡수하는 곳은 작은창자예요.','','펌프 작용을 하는 것은 심장이에요.']},
 {q:'숨관가지의 생김새로 알맞은 것은?',choices:['굵고 곧은 관 모양','나뭇가지 모양으로 폐 속에 퍼져 있다','주머니 모양'],answer:1,right:'맞아요! 숨관가지는 나뭇가지 모양으로 폐 속에 퍼져 있어요.',wrong:['굵고 곧은 관 모양은 숨관이에요.','','주머니 모양은 폐예요.']}
];
QUIZ.forEach((item,qi)=>{const box=document.createElement('div');box.className='quiz-item';const h=document.createElement('h3');h.textContent=`${qi+1}. ${item.q}`;const choices=document.createElement('div');choices.className='quiz-choices';choices.setAttribute('role','group');choices.setAttribute('aria-label',item.q);const fb=document.createElement('p');fb.className='quiz-feedback';fb.setAttribute('role','status');fb.textContent='생각한 답을 골라 보세요.';
 item.choices.forEach((text,ci)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-pressed','false');b.onclick=()=>{choices.querySelectorAll('button').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));fb.textContent=ci===item.answer?item.right:item.wrong[ci];fb.classList.toggle('ok',ci===item.answer)};choices.append(b)});
 box.append(h,choices,fb);$('#quizItems').append(box)});

document.addEventListener('visibilitychange',()=>{if(document.hidden){wasHidden=true;if(raf)cancelAnimationFrame(raf);raf=0;last=0;hold(false)}else if(wasHidden){wasHidden=false;last=0;schedule()}});
window.addEventListener('pagehide',()=>{if(raf)cancelAnimationFrame(raf);raf=0;viewer?.dispose();viewer=null;state.view='flow'});
window.addEventListener('pageshow',e=>{if(e.persisted){view('flow');last=0;schedule()}});
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>{});
$$('[data-col="rest"]').forEach(n=>n.classList.add('selected'));
resetCount();connection('circulation');selectOrgan('lungs');draw();
