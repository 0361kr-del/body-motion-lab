import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import * as Data from '../web/circulation-data.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>fs.readFileSync(path.join(root,p),'utf8');

// 교과서 범위: 심장 → 혈관을 따라 온몸 → 다시 심장, 4단계
assert.deepEqual(Data.STAGES.map(s=>s.id),['heart','to-body','body','return']);
assert.equal(Data.STAGE_COUNT,4);
for(const mode of ['rest','exercise']){
 let position=0;
 for(let n=0;n<2000;n++){const r=Data.advance(position,1/30,mode,1,false);assert(r.position>=0&&r.position<4);assert(!r.stop);position=r.position}
 assert.deepEqual(Data.advance(0,20,mode,1,true),{position:1,stop:true});
 assert.deepEqual(Data.advance(3.99,1,mode,1,true),{position:4,stop:true});
 assert.deepEqual(Data.advance(2,0,mode,1),{position:2,stop:false});
}
assert(Data.advance(0,1,'exercise').position>Data.advance(0,1,'rest').position);
for(const p of [-10,0,.5,1,2,2.5,3,4,99,NaN]){const f=Data.frameAt(p),c=Data.cargoAt(p);assert(f.index>=0&&f.index<4);assert(f.fraction>=0&&f.fraction<=1);assert.equal(c.give+c.take,1)}
// 나가는 혈액은 산소·영양소, 돌아오는 혈액은 이산화 탄소·노폐물. 주고받기 구간에서 연속으로 바뀜
assert.equal(Data.cargoAt(.5).give,1);assert.equal(Data.cargoAt(1.5).give,1);assert.equal(Data.cargoAt(2.5).give,.5);assert.equal(Data.cargoAt(3.5).take,1);
for(const p of [2,3])assert(Math.abs(Data.cargoAt(p-.00001).give-Data.cargoAt(p).give)<.0001);
assert(Data.beatAt(.1).scale<1);assert.equal(Data.beatAt(.5).scale,1);
assert.deepEqual(Data.APPARATUS.map(a=>a.answer),['심장','혈관','혈액']);
// 지도서 유의점: 다루지 않는 용어·개념이 학생 화면에 없음
const studentText=read('web/circulation.html').replace(/<details class="teacher">[\s\S]*?<\/details>/,'')+read('web/circulation-data.mjs')+read('web/circulation.js');
for(const word of ['동맥','정맥','폐순환','체순환','심장의 오른쪽','심장의 왼쪽','판막','피가','기관지'])assert(!studentText.includes(word),`교과서 범위 밖 표현: ${word}`);

// DOM 없이 화면 코드의 상태 변화를 검사합니다. 경로 좌표는 대체값이며 실제 화면 모양을 검증하지 않습니다.
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.attributes={};this.dataset={};this.style={};this.value='';this.checked=false;this.hidden=false;this.disabled=false;this.textContent='';this.innerHTML='';const cls=new Set();this.classList={toggle:(c,on)=>{if(on===undefined?!cls.has(c):on)cls.add(c);else cls.delete(c)},add:c=>cls.add(c),remove:c=>cls.delete(c),contains:c=>cls.has(c)}}
 append(...n){this.children.push(...n)}replaceChildren(...children){this.children=children}get firstChild(){return this.children[0]}
 setAttribute(k,v){this.attributes[k]=String(v)}getAttribute(k){return this.attributes[k]??null}toggleAttribute(k,on){if(on)this.setAttribute(k,'');else delete this.attributes[k]}
 querySelectorAll(s){assert.equal(s,'button');return this.children.filter(c=>c.tag==='button')}
 addEventListener(){}focus(){}getTotalLength(){return 120}getPointAtLength(v){return {x:v,y:120-v}}
}
const html=read('web/circulation.html');
const idList=[...html.matchAll(/\sid="([^"]+)"/g)].map(x=>x[1]);
assert.equal(new Set(idList).size,idList.length,'중복 id 없음');
const ids=Object.fromEntries(idList.map(id=>['#'+id,new Element()]));
const make=(key,values)=>values.map(v=>{const n=new Element('button');n.dataset[key]=v;return n});
const groups={stage:make('stage',[...html.matchAll(/data-stage="(\d)"/g)].map(m=>m[1])),mode:make('mode',['rest','exercise']),col:make('col',['rest','exercise','rest','exercise']),connection:make('connection',['digestion','breathing','excretion'])};
ids['#stepPause'].checked=true;
const listeners={},windowListeners={};let requested=0;
const document={hidden:false,querySelector:s=>{assert(ids[s],`Unknown selector ${s}`);return ids[s]},getElementById:id=>ids['#'+id],querySelectorAll:s=>{if(s==='#route button')return ids['#route'].children;const m=s.match(/^\[data-(\w+)(?:="([^"]+)")?\]$/);assert(m,`Unknown selector ${s}`);return groups[m[1]].filter(e=>!m[2]||e.dataset[m[1]]===m[2])},createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),addEventListener:(k,fn)=>listeners[k]=fn};
const context=vm.createContext({...Data,document,window:{addEventListener:(k,fn)=>windowListeners[k]=fn},navigator:{},location:{protocol:'http:'},matchMedia:()=>({matches:false}),console,requestAnimationFrame:()=>++requested,cancelAnimationFrame(){}});
vm.runInContext(read('web/circulation.js').replace(/^import [^;]+;\n/,''),context);
const run=s=>vm.runInContext(s,context),position=()=>run('state.position');
assert.equal(ids['#route'].children.length,4);assert.equal(ids['#stageTitle'].textContent,Data.STAGES[0].title);
assert.equal(ids['#cargoText'].textContent,'산소·영양소');
ids['#play'].onclick();run('tick(100);tick(200)');assert(position()>0);ids['#play'].onclick();const paused=position();run('tick(300)');assert.equal(position(),paused);
run('jump(1.99)');ids['#play'].onclick();run('tick(400);tick(500)');assert.equal(position(),2);assert.equal(run('state.playing'),false);assert.equal(ids['#exchangeControls'].hidden,false);
ids['#exchangeSeek'].oninput({target:{value:'100'}});assert.equal(position(),2.999);assert.equal(ids['#cargoText'].textContent,'이산화 탄소·노폐물');
ids['#exchange'].onclick();for(let i=0;i<40;i++)run(`tick(${600+i*100})`);assert.equal(position(),2.999);assert.equal(run('state.exchangeRunning'),false);
groups.stage.find(n=>n.dataset.stage==='0').onclick();assert.equal(ids['#organName'].textContent,'심장');assert.equal(ids['#exchangeControls'].hidden,true);
ids['#next'].onclick();ids['#next'].onclick();ids['#next'].onclick();assert.equal(position(),3);ids['#next'].onclick();assert.equal(position(),0);
groups.mode[1].onclick();assert.equal(ids['#bpm'].textContent,120);assert.equal(run('state.mode'),'exercise');
ids['#seek'].oninput({target:{value:'4'}});ids['#play'].onclick();assert.equal(position(),0);assert.equal(run('state.playing'),true);
ids['#stepPause'].checked=false;run('state.position=3.99;tick(5000);tick(5100)');assert(position()<1);assert.equal(run('state.playing'),true);
document.hidden=true;listeners.visibilitychange();const hiddenPos=position();run('tick(9999)');assert.equal(position(),hiddenPos);document.hidden=false;listeners.visibilitychange();run('tick(11000)');assert.equal(position(),hiddenPos);
// 연결
for(const node of groups.connection){node.onclick();assert(ids['#connectionDiagram'].children.length>0)}assert.match(ids['#connectionText'].textContent,/콩팥/);assert.equal(ids['#connectionLink'].getAttribute('href'),'excretion.html');
groups.connection[1].onclick();assert.equal(ids['#connectionLink'].getAttribute('href'),'respiration.html');groups.connection[0].onclick();assert.equal(ids['#connectionLink'].getAttribute('href'),'digestion.html');
// 실험 장치
for(let i=0;i<4;i++)ids['#pumpPress'].onclick();assert.equal(ids['#pumpCount'].textContent,'4');assert.match(ids['#pumpStatus'].textContent,/순환/);ids['#pumpReset'].onclick();assert.equal(ids['#pumpCount'].textContent,'0');
const rows=ids['#apparatusRows'].children;assert.equal(rows.length,3);
rows[0].children.find(b=>b.dataset?.choice==='혈관').onclick();assert.match(ids['#apparatusFeedback'].textContent,/다시/);
for(const [i,c] of [[0,'심장'],[1,'혈관'],[2,'혈액']])rows[i].children.find(b=>b.dataset?.choice===c).onclick();assert.match(ids['#apparatusFeedback'].textContent,/모두 맞았어요/);
// 퀴즈
const quiz=ids['#quizItems'].children;assert.equal(quiz.length,3);
for(const [qi,correct] of [[0,0],[1,1],[2,2]]){const [,choices,fb]=quiz[qi].children;for(const c of choices.children){c.onclick();assert(fb.textContent.length>5)}choices.children[correct].onclick();assert.match(fb.textContent,/맞아요/)}
run("view('three')");assert.equal(ids['#bloodMap'].getAttribute('hidden'),'');assert.equal(ids['#threeStage'].hidden,false);ids['#flowView'].onclick();assert.equal(ids['#bloodMap'].getAttribute('hidden'),null);
ids['#restart'].onclick();assert.equal(position(),0);assert.equal(run('state.playing'),false);
for(const p of [0,1,1.999,2,2.5,3,3.999,4]){run(`jump(${p})`);for(const n of [...ids['#bloodDots'].children,...ids['#microParticles'].children,ids['#traveler']])for(const value of Object.values(n.attributes))assert(!/NaN|Infinity/.test(value))}
// 오프라인 자산과 첫 화면 연결
const assets=Array.from(read('web/sw.js').matchAll(/'\.\/([^']*)'/g),m=>m[1]);
const dist=path.join(root,'site-source/dist');
if(fs.existsSync(dist))for(const asset of assets)assert(fs.existsSync(path.join(dist,asset))||fs.existsSync(path.join(root,'web',asset)),`Missing offline asset: ${asset}`);
for(const name of ['circulation.html','circulation.css','circulation.js','circulation-data.mjs','circulation-3d.js','qwop.html','digestion.html'])assert(assets.includes(name));
for(const name of ['digestion.html','qwop.html','circulation.html','respiration.html','excretion.html'])assert(read('web/index.html').includes(`href="${name}"`));
assert(read('web/index.html').includes('id="cardObserve"'));assert(read('web/index.html').includes('id="cardMotion"'));
console.log('PASS: textbook loop (heart → vessels → body → heart), cargo continuity, pause/resume, exchange, manual controls, hidden-tab suspension, connections, apparatus model, quiz, SVG coordinates and offline asset paths');
