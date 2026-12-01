import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import * as Data from '../web/respiration-data.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>fs.readFileSync(path.join(root,p),'utf8');

// 숨 곡선: 0~1 범위, 시작은 내쉰 상태, 들이마시기 → 내쉬기 순서, 운동이 더 빠름
for(const mode of ['rest','exercise']){
 const period=60/Data.MODES[mode].perMinute;
 assert.equal(Data.breathAt(0,mode).value,0);
 assert(Math.abs(Data.breathAt(period*.4,mode).value-1)<1e-9);
 for(let t=0;t<period*3;t+=period/97){const b=Data.breathAt(t,mode);assert(b.value>=0&&b.value<=1);assert.equal(b.inhaling,b.phase<.4)}
 // 연속성
 for(let t=0;t<period*2;t+=.001)assert(Math.abs(Data.breathAt(t+.001,mode).value-Data.breathAt(t,mode).value)<.02);
}
assert(Data.breathAt(.5,'exercise').value>Data.breathAt(.5,'rest').value);
assert.equal(Data.breathAt(NaN).value,0);
// 손으로 누르기: 누르면 커지고 떼면 작아지며 범위를 벗어나지 않음
let b=0;for(let i=0;i<200;i++)b=Data.manualStep(b,1/30,true);assert.equal(b,1);
for(let i=0;i<400;i++)b=Data.manualStep(b,1/30,false);assert.equal(b,0);
assert.equal(Data.manualStep(.5,99,true),Data.manualStep(.5,.25,true),'큰 시간 간격은 잘라서 계산');
assert(Data.manualStep(0,.1,true,'exercise')>Data.manualStep(0,.1,true,'rest'));
// 공기 위치와 기관 구간
assert.equal(Data.airPosition(0,0),0);assert.equal(Data.airPosition(1,1),1);assert.equal(Data.airPosition(.5,.5),.5);
for(const p of [0,.1,.3,.42,.72,.84,1])assert(['outside','nose','trachea','bronchi','lungs'].includes(Data.organAt(p)));
assert.equal(Data.organAt(0),'outside');assert.equal(Data.organAt(1),'lungs');
const order=['outside','nose','trachea','bronchi','lungs'];let lastIndex=0;
for(let p=0;p<=1;p+=.01){const i=order.indexOf(Data.organAt(p));assert(i>=lastIndex,'코 → 기관 → 기관지 → 폐 순서');lastIndex=i}
// 쓴 공기: 폐에서 늘고 몸 밖에서 줄며, 지나가는 길에서는 그대로
assert(Data.updateUsed(0,'lungs',.1)>0);assert.equal(Data.updateUsed(.5,'trachea',.1),.5);assert(Data.updateUsed(1,'outside',.1)<1);
assert.equal(Data.updateUsed(1,'lungs',10),1);assert.equal(Data.updateUsed(0,'outside',10),0);
assert.equal(Data.perMinuteFromCount(5),20);assert.equal(Data.perMinuteFromCount(-3),0);assert.equal(Data.perMinuteFromCount('x'),0);
assert.deepEqual(Data.MODEL_PARTS.map(p=>p.answer),['코','숨관','숨관가지','폐']);
assert.deepEqual(Data.ORGANS.map(o=>o.id),['nose','trachea','bronchi','lungs','blood','exhale']);
assert.deepEqual(Data.ORGANS.slice(0,4).map(o=>o.name),['코','숨관','숨관가지','폐']);assert.deepEqual(Data.ROUTE_OUT,['폐','숨관가지','숨관','코']);
// 교과서 용어(숨관·숨관가지)와 지도서 유의점(폐포·기체 교환 원리 제외)
const studentText=read('web/respiration.html').replace(/<details class="teacher">[\s\S]*?<\/details>/,'')+read('web/respiration-data.mjs')+read('web/respiration.js');
for(const word of ['기관지','폐포','공기주머니','횡격막','가로막','허파','이산화탄소','질소'])assert(!studentText.includes(word),`교과서 범위 밖 표현: ${word}`);
assert(!/[^흡화환설]기관[을이 과·,]/.test(studentText.replace(/호흡기관|소화기관|순환기관|배설기관|기관은 서로|연결 기관|여러 기관/g,'')),'숨관을 기관으로 쓰지 않음');
for(const o of Data.ORGANS)assert(o.name&&o.title&&o.text&&o.question&&o.hint);

// DOM 없이 화면 코드의 상태 변화를 검사합니다. 경로 좌표는 대체값이며 실제 화면 모양을 검증하지 않습니다.
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.attributes={};this.dataset={};this.style={};this.value='';this.checked=false;this.hidden=false;this.disabled=false;this.open=false;this.textContent='';this.innerHTML='';this.listeners={};const cls=new Set();this.classList={toggle:(c,on)=>{if(on===undefined?!cls.has(c):on)cls.add(c);else cls.delete(c)},add:c=>cls.add(c),remove:c=>cls.delete(c),contains:c=>cls.has(c)}}
 append(...n){this.children.push(...n)}replaceChildren(...children){this.children=children}get firstChild(){return this.children[0]}
 setAttribute(k,v){this.attributes[k]=String(v)}getAttribute(k){return this.attributes[k]??null}toggleAttribute(k,on){if(on)this.setAttribute(k,'');else delete this.attributes[k]}
 addEventListener(k,fn){(this.listeners[k]??=[]).push(fn)}fire(k,e={}){for(const fn of this.listeners[k]||[])fn({preventDefault(){},...e})}
 querySelectorAll(s){assert.equal(s,'button');return this.children.filter(c=>c.tag==='button')}
 focus(){}getTotalLength(){return this.length??400}getPointAtLength(v){return {x:v,y:v/2}}
}
const html=read('web/respiration.html');
const idList=[...html.matchAll(/\sid="([^"]+)"/g)].map(x=>x[1]);
assert.equal(new Set(idList).size,idList.length,'중복 id 없음');
const ids=Object.fromEntries(idList.map(id=>['#'+id,new Element()]));
for(const [id,len] of [['airR',400],['airL',400],['segNose',120],['segTrachea',170],['segBronchi',300],['segLungs',340]])ids['#'+id].length=len;
const make=(key,values)=>values.map(v=>{const n=new Element('button');n.dataset[key]=v;return n});
const groups={organ:make('organ',[...html.matchAll(/data-organ="([^"]+)"/g)].map(m=>m[1])),mode:make('mode',['rest','exercise']),col:make('col',['rest','exercise','rest','exercise']),connection:make('connection',['circulation','digestion','excretion'])};
const think=new Element('details');
let requested=0;const listeners={},windowListeners={};let now=0;const intervals=[];
const document={hidden:false,querySelector:s=>{if(s==='.think')return think;assert(ids[s],`Unknown selector ${s}`);return ids[s]},getElementById:id=>ids['#'+id],querySelectorAll:s=>{if(s==='#route button')return ids['#route'].children;const m=s.match(/^\[data-(\w+)(?:="([^"]+)")?\]$/);assert(m,`Unknown selector ${s}`);return groups[m[1]].filter(e=>!m[2]||e.dataset[m[1]]===m[2])},createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),addEventListener:(k,fn)=>listeners[k]=fn};
const context=vm.createContext({...Data,document,window:{addEventListener:(k,fn)=>windowListeners[k]=fn},navigator:{},location:{protocol:'http:'},matchMedia:()=>({matches:false}),console,requestAnimationFrame:()=>++requested,cancelAnimationFrame(){},performance:{now:()=>now},setInterval:(fn)=>{intervals.push(fn);return intervals.length},clearInterval:(i)=>{intervals[i-1]=null},setTimeout:()=>0});
const source=read('web/respiration.js').replace(/^import [^;]+;\n/,'');
vm.runInContext(source,context);
const run=s=>vm.runInContext(s,context),breath=()=>run('state.breath');
assert.equal(ids['#route'].children.length,6);assert.equal(ids['#organTitle'].textContent,Data.ORGANS[3].title);
assert.equal(run('airDots.length'),16);
// 자동 숨쉬기
ids['#play'].onclick();let t=100;for(let i=0;i<20;i++)run(`tick(${t+=40})`);assert(breath()>0);assert.equal(ids['#play'].textContent,'잠시 멈춤');
ids['#play'].onclick();const paused=breath();run(`tick(${t+=40})`);assert.equal(run('state.playing'),false);
// 꾹 누르기: 누르는 동안 커지고, 떼면 0으로 돌아감
run('state.breath=0');ids['#hold'].fire('pointerdown',{pointerId:1});assert.equal(run('state.holding'),true);
for(let i=0;i<60;i++)run(`tick(${t+=40})`);assert.equal(breath(),1);assert.match(ids['#airWhere'].textContent,/폐/);
ids['#hold'].fire('pointerup');for(let i=0;i<120;i++)run(`tick(${t+=40})`);assert.equal(breath(),0);
// 폐에 들어간 공기는 '쓴 공기'가 되었다가 몸 밖에서 다시 섞임
ids['#hold'].fire('keydown',{key:' '});for(let i=0;i<80;i++)run(`tick(${t+=40})`);assert(run('airDots.some(d=>d.used>.5)'));ids['#hold'].fire('keyup',{key:' '});
for(let i=0;i<200;i++)run(`tick(${t+=40})`);assert.equal(breath(),0);
// 슬라이더 값은 그 자리에 머묾
ids['#seek'].oninput({target:{value:'.6'}});for(let i=0;i<30;i++)run(`tick(${t+=40})`);assert.equal(breath(),.6);
// 기관 선택과 내쉬기
for(const node of groups.organ)node.fire('click');
ids['#route'].children[0].onclick();assert.equal(ids['#organName'].textContent,'코');assert.match(ids['#playStatus'].textContent,/코를 살펴보세요/);
ids['#route'].children[1].onclick();assert.match(ids['#playStatus'].textContent,/숨관을 살펴보세요/);ids['#route'].children[2].onclick();assert.match(ids['#playStatus'].textContent,/숨관가지를 살펴보세요/);assert(ids['#bronchioles'].classList.contains('selected'));
ids['#route'].children[5].onclick();assert.equal(breath(),1);for(let i=0;i<20;i++)run(`tick(${t+=40})`);assert(breath()<1);assert.equal(run('state.lastDirection'),-1);
// 휴식·운동
groups.mode[1].onclick();assert.equal(ids['#rate'].textContent,30);assert.match(ids['#modeExplain'].textContent,/빠르고 깊게/);groups.mode[0].onclick();assert.equal(ids['#rate'].textContent,15);
// 좌표에 NaN 없음
for(const v of [0,.25,.5,.75,1]){run(`state.breath=${v};draw()`);for(const n of [...ids['#airDots'].children,...ids['#microParticles'].children])for(const value of Object.values(n.attributes))assert(!/NaN|Infinity/.test(value))}
// 호흡 수 세기
ids['#countStart'].onclick();assert.equal(ids['#countTap'].disabled,false);for(let i=0;i<4;i++)ids['#countTap'].onclick();now=15001;intervals.filter(Boolean).at(-1)();
assert.equal(ids['#restMinute'].textContent,'약 16번');assert.equal(ids['#countTap'].disabled,true);ids['#countTap'].onclick();assert.equal(run('counter.count'),4);
ids['#countExercise'].onclick();ids['#countStart'].onclick();for(let i=0;i<8;i++)ids['#countTap'].onclick();now=40000;intervals.filter(Boolean).at(-1)();
assert.equal(ids['#exerciseMinute'].textContent,'약 32번');assert.match(ids['#countCompare'].textContent,/16번 더/);
// 모형 맞히기
const rows=ids['#modelRows'].children;assert.equal(rows.length,4);
rows[0].children.find(b=>b.dataset.choice==='폐').onclick();assert.match(ids['#modelFeedback'].textContent,/다시 생각/);
for(const [i,c] of [[0,'코'],[1,'숨관'],[2,'숨관가지'],[3,'폐']])rows[i].children.find(b=>b.dataset.choice===c).onclick();assert.match(ids['#modelFeedback'].textContent,/모두 맞았어요/);
// 연결·퀴즈
groups.connection[0].onclick();assert.equal(ids['#connectionLink'].href,'circulation.html');assert.equal(ids['#connectionLink'].hidden,false);
groups.connection[2].onclick();assert.equal(ids['#connectionLink'].href,'excretion.html');assert.match(ids['#connectionText'].textContent,/콩팥/);
const quiz=ids['#quizItems'].children;assert.equal(quiz.length,3);
for(const item of quiz){const [,choices,fb]=item.children;for(const c of choices.children){c.onclick();assert(fb.textContent.length>5)}}
for(const [qi,correct] of [[0,0],[1,1],[2,1]]){quiz[qi].children[1].children[correct].onclick();assert.match(quiz[qi].children[2].textContent,/맞아요/)}
// 페트병 모형
ids['#bottlePress'].fire('pointerdown',{pointerId:2});assert.match(ids['#bottleStatus'].textContent,/밖으로 나가요/);ids['#bottlePress'].fire('pointerup');assert.match(ids['#bottleStatus'].textContent,/풍선으로 들어가요/);
// 숨겨진 탭에서는 진행 멈춤
ids['#play'].onclick();document.hidden=true;listeners.visibilitychange();const hidden=breath();run(`tick(${t+=5000})`);assert.equal(breath(),hidden);document.hidden=false;listeners.visibilitychange();
run("view('three')");assert.equal(ids['#airMap'].getAttribute('hidden'),'');assert.equal(ids['#threeStage'].hidden,false);ids['#flowView'].onclick();assert.equal(ids['#airMap'].getAttribute('hidden'),null);

// 연결·오프라인 자산
const assets=Array.from(read('web/sw.js').matchAll(/'\.\/([^']*)'/g),m=>m[1]);
for(const name of ['respiration.html','respiration.css','respiration.js','respiration-data.mjs','respiration-3d.js'])assert(assets.includes(name),name);
const dist=path.join(root,'site-source/dist');
if(fs.existsSync(dist))for(const asset of assets)assert(fs.existsSync(path.join(dist,asset))||fs.existsSync(path.join(root,'web',asset)),`Missing offline asset: ${asset}`);
for(const url of [...read('web/respiration-3d.js').matchAll(/url:'\.\/([^']+)'/g)].map(m=>m[1]))assert(assets.includes(url),`3D 모델이 오프라인 목록에 없음: ${url}`);
assert(read('web/index.html').includes('href="respiration.html"'));
assert(read('web/circulation-data.mjs').includes("'respiration.html'"));
console.log('PASS: textbook terms (숨관·숨관가지), breathing curve, hold/keyboard/slider controls, air path order, organ selection, rate count, textbook and bottle models, connections, quiz, hidden-tab suspension and offline assets');
