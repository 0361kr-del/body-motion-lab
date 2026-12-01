import {MODES,STAGES,STAGE_COUNT,APPARATUS,APPARATUS_CHOICES,CONNECTIONS,frameAt,cargoAt,advance,beatAt} from './circulation-data.mjs';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const NS='http://www.w3.org/2000/svg';
const state={position:0,mode:'rest',playing:false,speed:1,beatTime:0,exchangeRunning:false,view:'flow'};
let viewer=null,loadingViewer=false,last=0,raf=0,wasHidden=false,drawnStage=-1;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(reduced)state.speed=.5;
$('#speed').value=String(state.speed);
const SAMPLES=120;
function sample(id){const p=document.getElementById(id),len=p.getTotalLength();return Array.from({length:SAMPLES+1},(_,i)=>{const q=p.getPointAtLength(i/SAMPLES*len);return {x:q.x,y:q.y}})}
function at(points,f){const a=Math.max(0,Math.min(SAMPLES,f*SAMPLES)),i=Math.floor(a),p=points[i],q=points[Math.min(SAMPLES,i+1)],t=a-i;return {x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t}}
const stagePoints=STAGES.map(s=>sample(s.path));
const loopPoints=['loopHead','loopArmR','loopArmL','loopTrunk','loopLegL'].map(sample);
function point(index,f){return at(stagePoints[index],f)}
function svg(tag,attrs,parent){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent.append(n);return n}
// 배경 혈액: 온몸의 여러 혈관에서 동시에 순환하는 모습
const bloodDots=Array.from({length:20},(_,i)=>({loop:i<15?i%5:-1,offset:(i*.37)%1,node:svg('circle',{r:4,fill:'#e9717f'},$('#bloodDots'))}));
// 확대 그림: 산소·영양소(아래로 전달), 이산화 탄소·노폐물(위로 받음)
const MICRO=[{text:'O₂',fill:'#8be8cc',give:true},{text:'영',fill:'#f4cb78',give:true},{text:'O₂',fill:'#8be8cc',give:true},{text:'영',fill:'#f4cb78',give:true},{text:'CO₂',fill:'#b6b8cf',give:false},{text:'노',fill:'#c8a98d',give:false},{text:'CO₂',fill:'#b6b8cf',give:false},{text:'노',fill:'#c8a98d',give:false}];
const microDots=MICRO.map(m=>{const g=svg('g',{},$('#microParticles'));svg('circle',{r:13,fill:m.fill},g);const t=svg('text',{'text-anchor':'middle',y:4,fill:'#132530'},g);t.textContent=m.text;return {...m,g}});
STAGES.forEach((stage,i)=>{const b=document.createElement('button');b.type='button';b.innerHTML=`<span class="step-num">${i+1}</span><span>${stage.name}</span>`;b.setAttribute('aria-pressed','false');b.onclick=()=>jump(i);$('#route').append(b)});
function updateStage(){
 const {index}=frameAt(state.position),s=STAGES[index];
 if(index===drawnStage)return;drawnStage=index;
 $('#organName').textContent=s.organ;$('#stageTitle').textContent=s.title;$('#stageText').textContent=s.text;$('#stageNote').textContent=s.note;
 $('#positionText').textContent=s.name;
 $$('#route button').forEach((b,i)=>{b.classList.toggle('active',i===index);b.setAttribute('aria-pressed',String(i===index))});
 $$('[data-stage]').forEach(n=>n.classList.toggle('selected',Number(n.dataset.stage)===index));
 STAGES.forEach((st,i)=>document.getElementById(st.path).classList.toggle('selected',i===index));
 const exchange=index===2;
 $('#exchangeControls').hidden=!exchange;
 $('#microHeading').textContent=exchange?'온몸에서 주고받기':index===3?'심장으로 돌아가며 싣고 가는 것':'혈액이 싣고 가는 것';
 $('#microBottomBand').setAttribute('opacity',exchange?'1':'.35');
 $('#microCaption').textContent=exchange?'산소·영양소: 혈액 → 몸  /  이산화 탄소·노폐물: 몸 → 혈액':index===3?'몸에서 생긴 이산화 탄소와 노폐물을 운반해요.':index===0?'심장이 펌프 작용으로 혈액을 밀어내요.':'우리 몸에 필요한 영양소와 산소를 운반해요.';
 $('#micro').setAttribute('aria-label',$('#microCaption').textContent);
 viewer?.select(s.pick);
}
function draw(){
 updateStage();const {index,fraction}=frameAt(state.position),p=point(index,fraction),cargo=cargoAt(state.position);
 $('#traveler').setAttribute('transform',`translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`);
 const label=cargo.give>=.5?'산소·영양소':'이산화 탄소·노폐물';
 if($('#cargoText').textContent!==label){$('#cargoText').textContent=label;$('#cargoBox').setAttribute('width',String(label.length*13+20))}
 $('#cargo').setAttribute('class',cargo.give>=.5?'cargo give':'cargo take');
 $('#seek').value=state.position;$('#seek').setAttribute('aria-valuetext',`${STAGES[index].name} ${Math.round(fraction*100)}%`);
 $('#exchangeSeek').value=Math.round(fraction*100);$('#exchangePercent').textContent=`${Math.round(fraction*100)}%`;
 bloodDots.forEach(d=>{let pt;if(d.loop<0){const pos=(state.position+d.offset*STAGE_COUNT)%STAGE_COUNT,f=frameAt(pos);pt=point(f.index,f.fraction)}else pt=at(loopPoints[d.loop],(state.position/STAGE_COUNT*1.6+d.offset)%1);d.node.setAttribute('cx',pt.x.toFixed(1));d.node.setAttribute('cy',pt.y.toFixed(1))});
 const beat=beatAt(state.beatTime,state.mode);
 $('#heartShape').setAttribute('transform',`translate(386 200) scale(${beat.scale}) translate(-386 -200)`);
 $('#beatIcon').style.transform=`scale(${1+(1-beat.scale)*3})`;
 microDots.forEach(({g,give},i)=>{
  const exchange=index===2,slot=i%4;
  let x,y,visible;
  if(exchange){x=40+i*40;const t=fraction;y=give?48+(120-48)*t:120-(120-48)*t;visible=true}
  else{const carried=index===3?!give:give;visible=carried;x=26+((state.position*60+slot*80)%310);y=48}
  g.setAttribute('transform',`translate(${x.toFixed(1)},${y.toFixed(1)})`);g.setAttribute('opacity',visible?'1':'0');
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
  if(next.stop){state.playing=false;$('#play').textContent='이어서 보기';$('#playStatus').textContent=state.position===STAGE_COUNT?'한 바퀴를 돌아 심장으로 돌아왔어요. 다시 이어 볼까요?':'멈춰서 관찰해 보세요.'}
 }else if(state.exchangeRunning){
  const f=frameAt(state.position);state.position=Math.min(f.index+.999,state.position+delta/2.6);
  if(state.position>=f.index+.999){state.exchangeRunning=false;$('#exchange').textContent='주고받기 다시 보기';$('#playStatus').textContent='주고받는 물질을 관찰했어요.'}
 }
 draw();
 // 멈춘 상태에서는 반복 그리기를 쉬어 태블릿의 부담을 줄입니다.
 if(state.playing||state.exchangeRunning||state.view==='three')schedule();else last=0;
}
function stop(){state.playing=false;state.exchangeRunning=false;$('#play').textContent='이어서 보기';$('#exchange').textContent='주고받기 살펴보기';last=0}
function jump(position){stop();state.position=frameAt(position).position;$('#playStatus').textContent='이동 위치를 바꿨어요.';draw();schedule()}
$('#play').onclick=()=>{
 if(state.playing){stop();$('#playStatus').textContent='잠시 멈췄어요.'}
 else {state.exchangeRunning=false;if(state.position>=STAGE_COUNT)state.position=0;state.playing=true;$('#play').textContent='잠시 멈춤';$('#playStatus').textContent='흰 테두리 혈액을 따라가 보세요.'}
 draw();schedule();
};
$('#restart').onclick=()=>{jump(0);state.beatTime=0;$('#play').textContent='여행 시작';$('#playStatus').textContent='처음으로 돌아왔어요.';draw()};
$('#next').onclick=()=>jump((frameAt(state.position).index+1)%STAGE_COUNT);
$('#seek').oninput=e=>jump(+e.target.value);
$('#speed').onchange=e=>{state.speed=+e.target.value;last=0};
$('#exchangeSeek').oninput=e=>{const index=frameAt(state.position).index;jump(index+Math.min(.999,+e.target.value/100))};
$('#exchange').onclick=()=>{const {index}=frameAt(state.position);stop();state.position=index;state.exchangeRunning=true;$('#exchange').textContent='처음부터 보기';$('#playStatus').textContent='물질이 이동하는 방향을 살펴보세요.';draw();schedule()};
$$('[data-stage]').forEach(n=>{const pick=()=>jump(+n.dataset.stage);n.onclick=pick;n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}}});
$$('[data-mode]').forEach(b=>b.onclick=()=>{
 state.mode=b.dataset.mode;last=0;$('#bpm').textContent=MODES[state.mode].bpm;
 $$('[data-mode]').forEach(n=>{const on=n.dataset.mode===state.mode;n.classList.toggle('active',on);n.setAttribute('aria-pressed',String(on))});
 $$('[data-col]').forEach(n=>n.classList.toggle('selected',n.dataset.col===state.mode));
 $('#modeExplain').textContent=state.mode==='exercise'?'운동하면 심장이 더 빨리 뛰고, 혈액이 더 빨리 돌아요. 7차시에서 직접 관찰해 봐요.':'휴식할 때도 혈액은 계속 순환해요.';
 $('#playStatus').textContent=state.playing?'바뀐 빠르기를 비교해 보세요.':'여행을 재생해 두 상태를 비교해 보세요.';
 draw();schedule();
});
function view(which){state.view=which;$('#bloodMap').toggleAttribute('hidden',which==='three');$('#threeStage').hidden=which!=='three';['flow','three'].forEach(v=>{const b=$('#'+v+'View');b.classList.toggle('active',v===which);b.setAttribute('aria-pressed',String(v===which))});schedule()}
$('#flowView').onclick=()=>view('flow');
$('#threeView').onclick=async()=>{
 view('three');if(viewer||loadingViewer)return;loadingViewer=true;$('#threeView').disabled=true;
 try{const {createCirculationViewer}=await import('./circulation-3d.js');viewer=await createCirculationViewer($('#threeStage'),()=>jump(0));viewer.select('heart');viewer.heartOnly($('#showLungs').getAttribute('aria-pressed')!=='true')}
 catch(error){$('#threeStatus').textContent='3D 모형을 열지 못했어요. 혈액의 길 화면은 계속 사용할 수 있어요. 3D 심장을 누르면 다시 시도해요.';console.warn('Circulation 3D unavailable:',error.message)}
 finally{loadingViewer=false;$('#threeView').disabled=false;schedule()}
};
$('#threeReset').onclick=()=>viewer?.reset();
$('#showLungs').onclick=()=>{const b=$('#showLungs'),on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));viewer?.heartOnly(!on)};
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else $('#playStatus').textContent='이 브라우저는 전체화면을 지원하지 않아요.'}catch{$('#playStatus').textContent='전체화면 전환을 지원하지 않는 환경이에요.'}};
document.addEventListener('fullscreenchange',()=>$('#fullscreen').textContent=document.fullscreenElement?'화면 줄이기':'교실 화면');

// 다른 차시와의 연결
function connection(id){
 const c=CONNECTIONS[id];
 $$('[data-connection]').forEach(b=>{const on=b.dataset.connection===id;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
 $('#connectionTitle').textContent=c.koTitle;$('#connectionText').textContent=c.text;$('#connectionQuestion').textContent=c.question;
 $('#connectionLink').hidden=!c.link;if(c.link){$('#connectionLink').setAttribute('href',c.link[0]);$('#connectionLink').textContent=c.link[1]}
 const box=$('#connectionDiagram');box.replaceChildren();
 c.nodes.forEach(([title,sub],i)=>{if(i){const arrow=document.createElement('span');arrow.className='connection-arrow';arrow.textContent='→';box.append(arrow)}const n=document.createElement('div');n.className='connection-node';n.innerHTML=`${title}<small>${sub}</small>`;box.append(n)});
 const note=document.createElement('p');note.textContent=c.note;box.append(note);box.setAttribute('aria-label',c.koTitle);
}
$$('[data-connection]').forEach(b=>b.onclick=()=>connection(b.dataset.connection));

// 순환기관 실험 장치: 펌프를 눌렀다 떼면 붉은 색소 물이 관을 따라 순환해요.
const pump={count:0,offset:0};
$('#pumpPress').onclick=()=>{
 pump.count++;pump.offset-=48;$('#pumpFlow').style.strokeDashoffset=String(pump.offset);
 $('#pumpInFlow').setAttribute('opacity','1');$('#pumpInFlow').style.strokeDashoffset=String(pump.offset);
 const bulb=$('#pumpBulb');bulb.classList.toggle('squeeze',false);void bulb.getBoundingClientRect?.();bulb.classList.toggle('squeeze',true);
 $('#pumpCount').textContent=String(pump.count);
 $('#pumpStatus').textContent=pump.count<3?'붉은 색소 물이 펌프의 관을 따라 올라가 투명 관으로 이동해요.':'투명 관을 지난 붉은 색소 물이 다시 플라스크로 돌아와요. 계속 눌렀다 떼면 계속 순환해요.';
};
$('#pumpReset').onclick=()=>{pump.count=0;pump.offset=0;$('#pumpFlow').style.strokeDashoffset='0';$('#pumpInFlow').setAttribute('opacity','0');$('#pumpCount').textContent='0';$('#pumpStatus').textContent='펌프를 눌렀다 떼 보세요.'};
const apparatusAnswers={};
APPARATUS.forEach(part=>{const row=document.createElement('div');row.className='model-row';row.setAttribute('role','group');row.setAttribute('aria-label',part.label+'는 우리 몸의 무엇에 해당할까요?');const name=document.createElement('span');name.textContent=part.label;row.append(name);
 APPARATUS_CHOICES.forEach(choice=>{const b=document.createElement('button');b.type='button';b.textContent=choice;b.dataset.part=part.id;b.dataset.choice=choice;b.setAttribute('aria-pressed','false');b.onclick=()=>{apparatusAnswers[part.id]=choice;for(const n of row.querySelectorAll('button')){n.setAttribute('aria-pressed',String(n===b));n.classList.toggle('right',n===b&&choice===part.answer);n.classList.toggle('wrong',n===b&&choice!==part.answer)}apparatusFeedback()};row.append(b)});
 $('#apparatusRows').append(row)});
function apparatusFeedback(){
 const done=APPARATUS.filter(p=>apparatusAnswers[p.id]),right=done.filter(p=>apparatusAnswers[p.id]===p.answer);
 $('#apparatusFeedback').textContent=right.length===APPARATUS.length?'모두 맞았어요! 펌프를 눌렀다 떼면 붉은 색소 물이 순환하는 것처럼, 심장이 펌프 작용을 하여 혈액이 혈관을 따라 온몸으로 순환해요.':done.length>right.length?'다시 생각해 보세요. 밀어 주는 것, 지나가는 통로, 이동하는 것을 비교해 봐요.':`${right.length} / ${APPARATUS.length} 맞았어요.`;
}

// 확인 문제
const QUIZ=[
 {q:'순환기관에 해당하는 것은?',choices:['심장과 혈관','폐와 숨관','위와 작은창자'],answer:0,right:'맞아요! 순환기관에는 심장과 혈관이 있어요.',wrong:['','폐와 숨관은 호흡기관이에요.','위와 작은창자는 소화기관이에요.']},
 {q:'혈액이 하는 일로 알맞은 것은?',choices:['음식물을 잘게 쪼갠다','영양소와 산소, 노폐물과 이산화 탄소를 운반한다','공기가 드나드는 통로가 된다'],answer:1,right:'맞아요! 혈액은 필요한 영양소와 산소를 운반하고, 몸에서 생긴 노폐물과 이산화 탄소를 운반해요.',wrong:['음식물을 잘게 쪼개는 것은 소화기관이 하는 일이에요.','','공기가 드나드는 곳은 호흡기관이에요.']},
 {q:'순환기관 실험 장치에서 펌프는 우리 몸의 무엇에 해당할까요?',choices:['혈관','혈액','심장'],answer:2,right:'맞아요! 펌프는 심장, 투명 관은 혈관, 붉은 색소 물은 혈액에 해당해요.',wrong:['혈관에 해당하는 것은 투명 관이에요.','혈액에 해당하는 것은 붉은 색소 물이에요.','']}
];
QUIZ.forEach((item,qi)=>{const box=document.createElement('div');box.className='quiz-item';const h=document.createElement('h3');h.textContent=`${qi+1}. ${item.q}`;const choices=document.createElement('div');choices.className='quiz-choices';choices.setAttribute('role','group');choices.setAttribute('aria-label',item.q);const fb=document.createElement('p');fb.className='quiz-feedback';fb.setAttribute('role','status');fb.textContent='생각한 답을 골라 보세요.';
 item.choices.forEach((text,ci)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-pressed','false');b.onclick=()=>{for(const n of choices.querySelectorAll('button'))n.setAttribute('aria-pressed',String(n===b));fb.textContent=ci===item.answer?item.right:item.wrong[ci];fb.classList.toggle('ok',ci===item.answer)};choices.append(b)});
 box.append(h,choices,fb);$('#quizItems').append(box)});

document.addEventListener('visibilitychange',()=>{if(document.hidden){wasHidden=true;if(raf)cancelAnimationFrame(raf);raf=0;last=0}else if(wasHidden){wasHidden=false;last=0;schedule()}});
window.addEventListener('pagehide',()=>{if(raf)cancelAnimationFrame(raf);raf=0;viewer?.dispose();viewer=null;state.view='flow'});
window.addEventListener('pageshow',e=>{if(e.persisted){view('flow');last=0;schedule()}});
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>{});
$$('[data-col="rest"]').forEach(n=>n.classList.add('selected'));
connection('digestion');draw();
