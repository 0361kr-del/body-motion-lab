import {ORGANS,ROUTE,CLAY_STEPS,clamp01,urineRate,decayBoost,drinkWater,stepBladder,bladderMessage,checkOrder,URGE_LEVEL} from './excretion-data.mjs';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const NS='http://www.w3.org/2000/svg';
const state={playing:false,voiding:false,level:.15,boost:0,flow:0,speed:1,organ:'kidney'};
let last=0,raf=0,wasHidden=false;
if(matchMedia('(prefers-reduced-motion: reduce)').matches)state.speed=.5;
$('#speed').value=String(state.speed);
const SAMPLES=100;
function sample(id){const p=document.getElementById(id),len=p.getTotalLength();return Array.from({length:SAMPLES+1},(_,i)=>{const q=p.getPointAtLength(i/SAMPLES*len);return {x:q.x,y:q.y}})}
function at(points,f){const a=clamp01(f)*SAMPLES,i=Math.floor(a),p=points[i],q=points[Math.min(SAMPLES,i+1)],t=a-i;return {x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t}}
function svg(tag,attrs,parent){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent.append(n);return n}
const bloodPaths=[sample('bloodL'),sample('bloodR')];
const ureterPaths=[sample('ureterL'),sample('ureterR')],urethraPath=sample('urethra');
// 콩팥을 지나기 전(경로의 약 45%)에는 혈액에 노폐물이 섞여 있고, 지난 뒤에는 걸러져 있어요.
const FILTER_AT=.45;
const bloodDots=Array.from({length:16},(_,i)=>({path:bloodPaths[i%2],offset:(i*.13)%1,node:svg('g',{},$('#bloodDots'))}));
bloodDots.forEach(d=>{svg('circle',{r:5,fill:'#e9717f'},d.node);d.waste=svg('circle',{r:3,fill:'#a77a4f',cx:4,cy:-3},d.node)});
const urineDots=Array.from({length:8},(_,i)=>({path:ureterPaths[i%2],offset:i/8,node:svg('circle',{r:4.5,fill:'#e6c95a'},$('#urineDots'))}));
const outDots=Array.from({length:4},(_,i)=>({offset:i/4,node:svg('circle',{r:4.5,fill:'#e6c95a',opacity:0},$('#urineDots'))}));
const microDots=Array.from({length:6},(_,i)=>{const g=svg('g',{},$('#microParticles'));const waste=i<4;svg('circle',{r:13,fill:waste?'#c8a98d':'#e9717f'},g);const t=svg('text',{'text-anchor':'middle',y:4,fill:'#132530'},g);t.textContent=waste?'노':'혈';return {g,waste}});

ORGANS.forEach((organ,i)=>{const b=document.createElement('button');b.type='button';b.dataset.route=organ.id;b.innerHTML=`<span class="step-num">${i+1}</span><span>${organ.name}</span>`;b.setAttribute('aria-pressed','false');b.onclick=()=>selectOrgan(organ.id,true);$('#route').append(b)});
function particle(word){const c=word.charCodeAt(word.length-1)-0xac00;return c>=0&&c<11172&&c%28?'을':'를'}
function setStatus(t){$('#playStatus').textContent=t}
function selectOrgan(id,fromUser=false){
 const o=ORGANS.find(x=>x.id===id)||ORGANS[0];state.organ=o.id;
 $('#organName').textContent=o.name;$('#organTitle').textContent=o.title;$('#organText').textContent=o.text;
 $('#organQuestion').textContent='함께 생각해요 · '+o.question;$('#organHint').textContent='생각을 말해 본 뒤 열어 보세요: '+o.hint;$('.think').open=false;
 $$('#route button').forEach(b=>{const on=b.dataset.route===o.id;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
 $$('[data-organ]').forEach(n=>n.classList.toggle('selected',n.dataset.organ===o.id||(o.id==='blood'&&n.dataset.organ==='kidney')));
 $('#microPanel').classList.toggle('focus',o.id==='kidney'||o.id==='blood');
 if(fromUser)setStatus(`${o.name}${particle(o.name)} 살펴보세요.`);
 draw();
}
function draw(){
 const flow=state.flow;
 bloodDots.forEach(d=>{const f=(flow*.35+d.offset)%1,p=at(d.path,f);d.node.setAttribute('transform',`translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`);d.waste.setAttribute('opacity',f<FILTER_AT?'1':'0')});
 const rate=urineRate(state.boost);
 urineDots.forEach(d=>{const f=(flow*rate*12+d.offset)%1,p=at(d.path,f);d.node.setAttribute('cx',p.x.toFixed(1));d.node.setAttribute('cy',p.y.toFixed(1));d.node.setAttribute('opacity',state.playing||state.voiding?'1':'.35')});
 outDots.forEach(d=>{const f=(flow*.9+d.offset)%1,p=at(urethraPath,f);d.node.setAttribute('cx',p.x.toFixed(1));d.node.setAttribute('cy',p.y.toFixed(1));d.node.setAttribute('opacity',state.voiding&&state.level>0?'1':'0')});
 microDots.forEach(({g,waste},i)=>{const slot=waste?i:i-4;const f=(flow*.25+slot*.25)%1;let x,y;if(waste){x=50+slot*70;y=48+(120-48)*f}else{x=40+((flow*60+slot*170)%290);y=48}g.setAttribute('transform',`translate(${x.toFixed(1)},${y.toFixed(1)})`)});
 const h=68*state.level;$('#urineFill').setAttribute('y',String((454-h).toFixed(1)));$('#urineFill').setAttribute('height',String(h.toFixed(1)));
 const pct=Math.round(state.level*100);$('#levelText').textContent=String(pct);$('#bladderBar').style.width=pct+'%';$('#bladderMeter').setAttribute('aria-valuenow',String(pct));
 $('#bladderMeter').classList.toggle('urge',state.level>=URGE_LEVEL);
 $('#bladderStatus').textContent=state.voiding?(state.level>0?'방광에 모인 오줌이 요도를 통해 몸 밖으로 나가요.':'방광이 비었어요.'):bladderMessage(state.level);
 $('#mapCaption').textContent=state.voiding?'방광 → 요도 → 몸 밖':'혈액 → 콩팥 → 오줌관 → 방광 → 요도 → 몸 밖';
}
function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
function tick(now){
 raf=0;if(document.hidden){last=0;return}
 if(last&&now-last<1000/30){schedule();return}
 const dt=last?Math.min((now-last)/1000,.1)*state.speed:0;last=now;
 if(state.playing||state.voiding){
  state.flow+=dt;
  const before=state.level;
  state.level=stepBladder(state.level,dt,{rate:state.playing?urineRate(state.boost):0,voiding:state.voiding});
  state.boost=decayBoost(state.boost,dt);
  if(before<URGE_LEVEL&&state.level>=URGE_LEVEL&&!state.voiding)setStatus('방광이 가득 찼어요. ‘꾹 누르면 오줌 누기’를 눌러 보세요.');
 }
 draw();
 if(state.playing||state.voiding)schedule();else last=0;
}
function setPlaying(on){state.playing=on;$('#play').textContent=on?'잠시 멈춤':'관찰 시작';$('#play').setAttribute('aria-pressed',String(on));last=0;schedule()}
$('#play').onclick=()=>{setPlaying(!state.playing);setStatus(state.playing?'혈액 속 노폐물(갈색 점)이 콩팥에서 걸러져 오줌(노란 점)이 되는 모습을 보세요.':'잠시 멈췄어요.')};
$('#drink').onclick=()=>{state.boost=drinkWater(state.boost);if(!state.playing)setPlaying(true);setStatus('물을 마셨어요. 오줌이 더 빨리 만들어져 방광이 금방 차요.')};
function voiding(on){if(on===state.voiding)return;state.voiding=on;const b=$('#void');b.classList.toggle('pressed',on);b.setAttribute('aria-pressed',String(on));setStatus(on?'오줌을 눠요: 방광 → 요도 → 몸 밖':'오줌 누기를 멈췄어요.');last=0;schedule();draw()}
const voidBtn=$('#void');
voidBtn.addEventListener('pointerdown',e=>{e.preventDefault();voidBtn.setPointerCapture?.(e.pointerId);voiding(true)});
for(const type of ['pointerup','pointercancel','lostpointercapture','blur'])voidBtn.addEventListener(type,()=>voiding(false));
voidBtn.addEventListener('contextmenu',e=>e.preventDefault());
voidBtn.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)voiding(true)}});
voidBtn.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();voiding(false)}});
$('#speed').onchange=e=>{state.speed=+e.target.value;last=0};
$$('[data-organ]').forEach(n=>{const pick=()=>selectOrgan(n.dataset.organ,true);n.addEventListener('click',pick);n.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}})});
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else setStatus('이 브라우저는 전체화면을 지원하지 않아요.')}catch{setStatus('전체화면 전환을 지원하지 않는 환경이에요.')}};
document.addEventListener('fullscreenchange',()=>$('#fullscreen').textContent=document.fullscreenElement?'화면 줄이기':'교실 화면');

// 순서 맞히기: 섞어 놓은 기관을 오줌이 지나는 순서대로 눌러요.
const SHUFFLED=['방광','요도','콩팥','오줌관'];let picked=[];
SHUFFLED.forEach(name=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.dataset.choice=name;b.onclick=()=>{if(b.disabled)return;const next=[...picked,name],r=checkOrder(next);
 if(!r.ok){$('#orderFeedback').textContent=`${name}${particle(name)} 지나기 전에 거쳐야 할 곳이 있어요. 다시 생각해 보세요.`;b.classList.add('wrong');setTimeout(()=>b.classList.remove('wrong'),700);return}
 picked=next;b.disabled=true;b.classList.add('right');const chip=document.createElement('span');chip.textContent=name;$('#orderPicked').append(chip);
 $('#orderFeedback').textContent=r.done?'모두 맞았어요! 콩팥 → 오줌관 → 방광 → 요도 → 몸 밖':`좋아요! 다음 기관을 눌러 보세요.`};$('#orderChoices').append(b)});
$('#orderReset').onclick=()=>{picked=[];$('#orderPicked').replaceChildren();for(const b of $('#orderChoices').querySelectorAll('button')){b.disabled=false;b.classList.remove('right')}$('#orderFeedback').textContent='첫 번째 기관을 눌러 보세요.'};

// 색점토 모형 단계 체크
CLAY_STEPS.forEach((text,i)=>{const li=document.createElement('li');const b=document.createElement('button');b.type='button';b.textContent=`${i+1}. ${text}`;b.setAttribute('aria-pressed','false');b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));const done=[...$('#claySteps').querySelectorAll('button')].filter(x=>x.getAttribute('aria-pressed')==='true').length;$('#clayFeedback').textContent=done===CLAY_STEPS.length?'모형을 완성했어요! 콩팥 → 오줌관 → 방광 → 요도 순서로 설명해 보세요.':`${done} / ${CLAY_STEPS.length} 단계 완료`};li.append(b);$('#claySteps').append(li)});

// 다른 차시와의 연결
const CONNECTIONS={
 circulation:{title:'노폐물은 혈액을 따라 콩팥으로',text:'혈액은 몸에서 생긴 노폐물을 운반해요. 콩팥은 혈액에 있는 노폐물을 걸러 내고, 노폐물이 걸러진 혈액은 다시 혈관을 따라 온몸을 순환해요.',question:'4차시에서 혈액이 온몸에서 받아 오던 것은 무엇이었나요?',link:['circulation.html','4차시 혈액의 여행 다시 보기'],nodes:[['온몸','노폐물이 생겨요'],['혈액','운반'],['콩팥','걸러 내요'],['혈액','다시 온몸으로']],note:'걸러진 노폐물은 오줌이 되어 몸 밖으로 나가요.'},
 breathing:{title:'이산화 탄소는 폐로',text:'몸에서 생긴 이산화 탄소는 혈액을 따라 폐로 이동하여 숨을 내쉴 때 몸 밖으로 나가요. 혈액에 있는 노폐물은 콩팥에서 걸러져 오줌으로 나가요.',question:'몸에서 생긴 것이 몸 밖으로 나가는 길을 두 가지 말해 볼까요?',link:['respiration.html','5차시 숨의 여행 다시 보기'],nodes:[['혈액','이산화 탄소'],['폐','숨을 내쉴 때'],['혈액','노폐물'],['콩팥','오줌으로']],note:'호흡기관과 배설기관 모두 혈액과 연결되어 있어요.'},
 digestion:{title:'오줌과 음식물 찌꺼기는 달라요',text:'오줌은 콩팥이 혈액에서 걸러 낸 노폐물로 만들어져요. 항문으로 나가는 것은 소화되고 흡수되지 않은 음식물 찌꺼기예요.',question:'오줌과 음식물 찌꺼기는 각각 어떤 기관을 지나 몸 밖으로 나갈까요?',link:['digestion.html','3차시 소화 여행 다시 보기'],nodes:[['콩팥','오줌'],['방광·요도','몸 밖'],['큰창자','음식물 찌꺼기'],['항문','몸 밖']],note:'배설은 우리 몸에 생긴 노폐물을 몸 밖으로 내보내는 과정이에요.'}
};
function connection(id){
 const c=CONNECTIONS[id];
 $$('[data-connection]').forEach(b=>{const on=b.dataset.connection===id;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
 $('#connectionTitle').textContent=c.title;$('#connectionText').textContent=c.text;$('#connectionQuestion').textContent=c.question;
 const a=$('#connectionLink');a.hidden=!c.link;if(c.link){a.setAttribute('href',c.link[0]);a.textContent=c.link[1]}
 const box=$('#connectionDiagram');box.replaceChildren();
 c.nodes.forEach(([title,sub],i)=>{if(i){const arrow=document.createElement('span');arrow.className='connection-arrow';arrow.textContent='→';box.append(arrow)}const n=document.createElement('div');n.className='connection-node';n.innerHTML=`${title}<small>${sub}</small>`;box.append(n)});
 const note=document.createElement('p');note.textContent=c.note;box.append(note);box.setAttribute('aria-label',c.title);
}
$$('[data-connection]').forEach(b=>b.onclick=()=>connection(b.dataset.connection));

// 확인 문제
const QUIZ=[
 {q:'배설기관에 해당하지 않는 것은?',choices:['콩팥','방광','폐','요도'],answer:2,right:'맞아요! 폐는 호흡기관이에요. 배설기관에는 콩팥, 오줌관, 방광, 요도 등이 있어요.',wrong:['콩팥은 배설기관이에요.','방광은 배설기관이에요.','','요도는 배설기관이에요.']},
 {q:'혈액에 있는 노폐물을 걸러 내는 기관은?',choices:['방광','콩팥','오줌관'],answer:1,right:'맞아요! 강낭콩 모양의 콩팥이 혈액에 있는 노폐물을 걸러 내요.',wrong:['방광은 오줌을 모아 두었다가 내보내요.','','오줌관은 오줌이 콩팥에서 방광으로 이동하는 통로예요.']},
 {q:'걸러진 노폐물이 오줌이 되어 몸 밖으로 나가는 순서는?',choices:['콩팥 → 오줌관 → 방광 → 요도','콩팥 → 방광 → 오줌관 → 요도','방광 → 콩팥 → 요도 → 오줌관'],answer:0,right:'맞아요! 오줌은 오줌관을 지나 방광에 모였다가 요도를 통해 몸 밖으로 나가요.',wrong:['','오줌관을 지나야 방광에 모일 수 있어요.','노폐물은 먼저 콩팥에서 걸러져요.']}
];
QUIZ.forEach((item,qi)=>{const box=document.createElement('div');box.className='quiz-item';const h=document.createElement('h3');h.textContent=`${qi+1}. ${item.q}`;const choices=document.createElement('div');choices.className='quiz-choices';choices.setAttribute('role','group');choices.setAttribute('aria-label',item.q);const fb=document.createElement('p');fb.className='quiz-feedback';fb.setAttribute('role','status');fb.textContent='생각한 답을 골라 보세요.';
 item.choices.forEach((text,ci)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-pressed','false');b.onclick=()=>{for(const n of choices.querySelectorAll('button'))n.setAttribute('aria-pressed',String(n===b));fb.textContent=ci===item.answer?item.right:item.wrong[ci];fb.classList.toggle('ok',ci===item.answer)};choices.append(b)});
 box.append(h,choices,fb);$('#quizItems').append(box)});

document.addEventListener('visibilitychange',()=>{if(document.hidden){wasHidden=true;if(raf)cancelAnimationFrame(raf);raf=0;last=0;voiding(false)}else if(wasHidden){wasHidden=false;last=0;schedule()}});
window.addEventListener('pagehide',()=>{if(raf)cancelAnimationFrame(raf);raf=0});
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>{});
connection('circulation');selectOrgan('kidney');draw();
