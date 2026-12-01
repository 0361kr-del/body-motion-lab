import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import * as Data from '../web/excretion-data.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>fs.readFileSync(path.join(root,p),'utf8');

// 교과서 범위: 콩팥, 오줌관, 방광, 요도 · 콩팥 → 오줌관 → 방광 → 요도
assert.deepEqual(Data.ORGANS.slice(0,4).map(o=>o.name),['콩팥','오줌관','방광','요도']);
assert.deepEqual(Data.ROUTE,['콩팥','오줌관','방광','요도']);
for(const o of Data.ORGANS)assert(o.title&&o.text&&o.question&&o.hint);
// 방광: 범위 안, 모이면 늘고 오줌을 누면 줄어듦
let level=0;for(let i=0;i<5000;i++){level=Data.stepBladder(level,1/30);assert(level>=0&&level<=1)}assert.equal(level,1);
for(let i=0;i<200;i++)level=Data.stepBladder(level,1/30,{rate:0,voiding:true});assert.equal(level,0);
assert.equal(Data.stepBladder(.5,99),Data.stepBladder(.5,.25),'큰 시간 간격은 잘라서 계산');
assert(Data.urineRate(1)>Data.urineRate(0));assert(Data.decayBoost(1,10)<1);assert.equal(Data.drinkWater(.9),1);
assert.match(Data.bladderMessage(.9),/마려워요/);assert.doesNotMatch(Data.bladderMessage(.1),/마려워요/);
assert.deepEqual(Data.checkOrder(['콩팥','오줌관']),{ok:true,done:false});assert.deepEqual(Data.checkOrder(['콩팥','방광']),{ok:false,done:false,wrongAt:1});assert.equal(Data.checkOrder(Data.ROUTE).done,true);
// 지도서 유의점: 세부 구조·재흡수 등과 교과서에서 쓰지 않는 용어 제외
const studentText=read('web/excretion.html').replace(/<details class="teacher">[\s\S]*?<\/details>/,'')+read('web/excretion-data.mjs')+read('web/excretion.js');
for(const word of ['신장','요관','소변','네프론','사구체','재흡수','세뇨관','피가','이산화탄소'])assert(!studentText.includes(word),`교과서 범위 밖 표현: ${word}`);

// DOM 없이 화면 코드의 상태 변화를 검사합니다. 경로 좌표는 대체값입니다.
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.attributes={};this.dataset={};this.style={};this.value='';this.hidden=false;this.disabled=false;this.open=false;this.textContent='';this.innerHTML='';this.listeners={};const cls=new Set();this.classList={toggle:(c,on)=>{if(on===undefined?!cls.has(c):on)cls.add(c);else cls.delete(c)},add:c=>cls.add(c),remove:c=>cls.delete(c),contains:c=>cls.has(c)}}
 append(...n){this.children.push(...n)}replaceChildren(...c){this.children=c}
 setAttribute(k,v){this.attributes[k]=String(v)}getAttribute(k){return this.attributes[k]??null}
 addEventListener(k,fn){(this.listeners[k]??=[]).push(fn)}fire(k,e={}){for(const fn of this.listeners[k]||[])fn({preventDefault(){},...e})}
 querySelectorAll(s){assert.equal(s,'button');const out=[];const walk=n=>{for(const c of n.children){if(c.tag==='button')out.push(c);walk(c)}};walk(this);return out}
 getTotalLength(){return 100}getPointAtLength(v){return {x:v,y:v*2}}
}
const html=read('web/excretion.html');
const idList=[...html.matchAll(/\sid="([^"]+)"/g)].map(x=>x[1]);
assert.equal(new Set(idList).size,idList.length,'중복 id 없음');
const ids=Object.fromEntries(idList.map(id=>['#'+id,new Element()]));
const make=(key,values)=>values.map(v=>{const n=new Element('button');n.dataset[key]=v;return n});
const groups={organ:make('organ',[...html.matchAll(/data-organ="([^"]+)"/g)].map(m=>m[1])),connection:make('connection',['circulation','breathing','digestion'])};
const think=new Element('details');const timers=[];
const listeners={};
const document={hidden:false,querySelector:s=>{if(s==='.think')return think;assert(ids[s],`Unknown selector ${s}`);return ids[s]},getElementById:id=>ids['#'+id],querySelectorAll:s=>{if(s==='#route button')return ids['#route'].children;const m=s.match(/^\[data-(\w+)(?:="([^"]+)")?\]$/);assert(m,`Unknown selector ${s}`);return groups[m[1]].filter(e=>!m[2]||e.dataset[m[1]]===m[2])},createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),addEventListener:(k,fn)=>listeners[k]=fn};
const context=vm.createContext({...Data,document,window:{addEventListener(){}},navigator:{},location:{protocol:'http:'},matchMedia:()=>({matches:false}),console,requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout:fn=>timers.push(fn)});
vm.runInContext(read('web/excretion.js').replace(/^import [^;]+;\n/,''),context);
const run=s=>vm.runInContext(s,context);
assert.equal(ids['#route'].children.length,5);assert.equal(ids['#organName'].textContent,'콩팥');
// 관찰: 방광이 차고, 물을 마시면 더 빨리 참
run('state.level=0');ids['#play'].onclick();let t=0;for(let i=0;i<60;i++)run(`tick(${t+=40})`);const slow=run('state.level');assert(slow>0);
run('state.level=0');ids['#drink'].onclick();for(let i=0;i<60;i++)run(`tick(${t+=40})`);assert(run('state.level')>slow*1.5,'물을 마시면 방광이 더 빨리 참');
run('state.level=.9;draw()');assert.match(ids['#bladderStatus'].textContent,/마려워요/);
// 오줌 누기: 누르는 동안 방광이 비워짐
ids['#play'].onclick();assert.equal(run('state.playing'),false);ids['#void'].fire('pointerdown',{pointerId:1});for(let i=0;i<120;i++)run(`tick(${t+=40})`);assert.equal(run('state.level'),0);assert.match(ids['#bladderStatus'].textContent,/비었어요/);ids['#void'].fire('pointerup');assert.equal(run('state.voiding'),false);
ids['#void'].fire('keydown',{key:' '});assert.equal(run('state.voiding'),true);ids['#void'].fire('keyup',{key:' '});assert.equal(run('state.voiding'),false);
// 기관 선택
for(const n of groups.organ)n.fire('click');
ids['#route'].children[2].onclick();assert.equal(ids['#organName'].textContent,'방광');assert.match(ids['#playStatus'].textContent,/방광을 살펴보세요/);
ids['#route'].children[3].onclick();assert.match(ids['#playStatus'].textContent,/요도를 살펴보세요/);
// 좌표에 NaN 없음
for(const v of [0,.5,1]){run(`state.level=${v};state.flow=${v*7};draw()`);for(const n of [...ids['#bloodDots'].children,...ids['#urineDots'].children,...ids['#microParticles'].children,ids['#urineFill']])for(const value of Object.values(n.attributes))assert(!/NaN|Infinity/.test(value))}
// 순서 맞히기
const choices=ids['#orderChoices'].children;const by=n=>choices.find(b=>b.dataset.choice===n);
by('방광').onclick();assert.match(ids['#orderFeedback'].textContent,/다시 생각/);assert.equal(ids['#orderPicked'].children.length,0);
for(const n of Data.ROUTE)by(n).onclick();assert.match(ids['#orderFeedback'].textContent,/모두 맞았어요/);assert.equal(ids['#orderPicked'].children.length,4);
ids['#orderReset'].onclick();assert.equal(ids['#orderPicked'].children.length,0);assert.equal(by('콩팥').disabled,false);
// 색점토 단계
const steps=ids['#claySteps'].children.map(li=>li.children[0]);assert.equal(steps.length,4);steps.forEach(b=>b.onclick());assert.match(ids['#clayFeedback'].textContent,/완성/);
// 연결·퀴즈
groups.connection[0].onclick();assert.equal(ids['#connectionLink'].getAttribute('href'),'circulation.html');groups.connection[1].onclick();assert.equal(ids['#connectionLink'].getAttribute('href'),'respiration.html');groups.connection[2].onclick();assert.match(ids['#connectionText'].textContent,/음식물 찌꺼기/);
const quiz=ids['#quizItems'].children;assert.equal(quiz.length,3);
for(const [qi,correct] of [[0,2],[1,1],[2,0]]){const [,c,fb]=quiz[qi].children;for(const b of c.children){b.onclick();assert(fb.textContent.length>5)}c.children[correct].onclick();assert.match(fb.textContent,/맞아요/)}
// 오프라인 자산과 첫 화면
const assets=Array.from(read('web/sw.js').matchAll(/'\.\/([^']*)'/g),m=>m[1]);
for(const name of ['excretion.html','excretion.css','excretion.js','excretion-data.mjs'])assert(assets.includes(name),name);
assert(read('web/index.html').includes('href="excretion.html"'));
for(const f of ['web/circulation-data.mjs','web/respiration.js'])assert(read(f).includes("'excretion.html'"),f);
console.log('PASS: textbook organs and route, bladder filling/voiding, water drinking, organ selection, order game, clay steps, connections, quiz and offline assets');
