import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import * as Data from '../web/circulation-data.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
// Timing and exchange invariants: correct order, no reverse flow, pause boundaries,
// exercise faster than rest, both color endpoints continuous at every boundary.
assert.deepEqual(Data.STAGES.map(s=>s.id),['to-lung','lung','to-heart','to-body','body','return']);
for(const mode of ['rest','exercise']){
 let position=0;
 for(let n=0;n<2000;n++){const r=Data.advance(position,1/30,mode,1,false);assert(r.position>=0&&r.position<6);assert(!r.stop);position=r.position}
 assert.deepEqual(Data.advance(0,20,mode,1,true),{position:1,stop:true});
 assert.deepEqual(Data.advance(5.99,1,mode,1,true),{position:6,stop:true});
 assert.deepEqual(Data.advance(2,0,mode,1),{position:2,stop:false});
}
assert(Data.advance(0,1,'exercise').position>Data.advance(0,1,'rest').position);
for(const p of [-10,0,.5,1,1.5,2,3,4,4.5,5,6,99,NaN]){
 const f=Data.frameAt(p),b=Data.bloodAt(p);assert(f.index>=0&&f.index<6);assert(f.fraction>=0&&f.fraction<=1);assert(b.oxygen>=0&&b.oxygen<=1);assert.equal(b.oxygen+b.carbonDioxide,1);
}
assert.equal(Data.bloodAt(1).oxygen,0);assert.equal(Data.bloodAt(1.5).oxygen,.5);assert.equal(Data.bloodAt(2).oxygen,1);assert.equal(Data.bloodAt(4).oxygen,1);assert.equal(Data.bloodAt(5).oxygen,0);
for(let p=1;p<=6;p++)assert(Math.abs(Data.bloodAt(p-.00001).oxygen-Data.bloodAt(p).oxygen)<.00002);
assert(Data.beatAt(.1).scale<1);assert.equal(Data.beatAt(.5).scale,1);
// DOM-independent integration harness. Geometry is stubbed; this verifies handlers,
// state transitions and finite coordinates, not visual appearance or WebGL rendering.
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.attributes={};this.dataset={};this.style={};this.value='';this.checked=false;this.hidden=false;this.textContent='';this.classList={toggle(){},add(){},remove(){}}}
 append(n){this.children.push(n)}replaceChildren(...children){this.children=children}get firstChild(){return this.children[0]}
 setAttribute(k,v){this.attributes[k]=String(v)}getAttribute(k){return this.attributes[k]??null}toggleAttribute(k,on){if(on)this.setAttribute(k,'');else delete this.attributes[k]}
 addEventListener(){}focus(){}getTotalLength(){return 120}getPointAtLength(v){return {x:v,y:120-v}}
}
const html=read('web/circulation.html');
const ids=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(x=>['#'+x[1],new Element()]));
assert.equal(Object.keys(ids).length,[...html.matchAll(/id="/g)].length,'No duplicate IDs');
const make=(key,values)=>values.map(v=>{const n=new Element('button');n.dataset[key]=v;return n});
const groups={stage:make('stage',['1','0','3','4']),mode:make('mode',['rest','exercise']),col:make('col',['rest','exercise','rest','exercise']),connection:make('connection',['digestion','breathing','excretion']),answer:make('answer',['0','1','2'])};
ids['#stepPause'].checked=true;
const listeners={},windowListeners={};let requested=0;
const document={hidden:false,querySelector:s=>{assert(ids[s],`Unknown selector ${s}`);return ids[s]},getElementById:id=>ids['#'+id],querySelectorAll:s=>{if(s==='#route button')return ids['#route'].children;const m=s.match(/^\[data-(\w+)(?:="([^"]+)")?\]$/);assert(m,`Unknown selector ${s}`);return groups[m[1]].filter(e=>!m[2]||e.dataset[m[1]]===m[2])},createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),addEventListener:(k,fn)=>listeners[k]=fn};
let fakeNow=0;const intervals=[];
const context=vm.createContext({...Data,performance:{now:()=>fakeNow},setInterval:fn=>intervals.push(fn),clearInterval(){},document,window:{addEventListener:(k,fn)=>windowListeners[k]=fn},navigator:{},location:{protocol:'http:'},matchMedia:()=>({matches:false}),console,requestAnimationFrame:()=>++requested,cancelAnimationFrame(){}});
const source=read('web/circulation.js').replace(/^import .*;\n/,'');
vm.runInContext(source,context);
const run=s=>vm.runInContext(s,context),position=()=>run('state.position');
assert.equal(ids['#route'].children.length,6);assert.equal(ids['#stageTitle'].textContent,Data.STAGES[0].title);
ids['#play'].onclick();run('tick(100);tick(200)');assert(position()>0);ids['#play'].onclick();const paused=position();run('tick(300)');assert.equal(position(),paused);
run('jump(.99)');ids['#play'].onclick();run('tick(400);tick(500)');assert.equal(position(),1);assert.equal(run('state.playing'),false);assert.equal(ids['#exchangeControls'].hidden,false);
ids['#exchangeSeek'].oninput({target:{value:'100'}});assert.equal(position(),1.999);assert.equal(Data.frameAt(position()).index,1);
ids['#exchange'].onclick();for(let i=0;i<40;i++)run(`tick(${600+i*100})`);assert.equal(position(),1.999);assert.equal(run('state.exchangeRunning'),false);
groups.stage.find(n=>n.dataset.stage==='4').onclick();assert.equal(ids['#stageTitle'].textContent,Data.STAGES[4].title);assert.equal(ids['#exchangeControls'].hidden,false);assert.match(ids['#microKey'].textContent,/영양소/);
ids['#next'].onclick();assert.equal(position(),5);assert.equal(ids['#exchangeControls'].hidden,true);ids['#next'].onclick();assert.equal(position(),0);
groups.mode[1].onclick();assert.equal(ids['#bpm'].textContent,120);assert.equal(run('state.mode'),'exercise');
ids['#seek'].oninput({target:{value:'6'}});ids['#next'].onclick();assert.equal(position(),0);ids['#seek'].oninput({target:{value:'6'}});ids['#play'].onclick();assert.equal(position(),0);assert.equal(run('state.playing'),true);
ids['#stepPause'].checked=false;run('state.position=5.99;tick(5000);tick(5100)');assert(position()<1);assert.equal(run('state.playing'),true);
document.hidden=true;listeners.visibilitychange();const hiddenPos=position();run('tick(9999)');assert.equal(position(),hiddenPos);document.hidden=false;listeners.visibilitychange();run('tick(11000)');assert.equal(position(),hiddenPos);
for(const node of groups.connection){node.onclick();assert(ids['#connectionDiagram'].children.length>0)}assert.match(ids['#connectionText'].textContent,/콩팥/);
groups.connection[1].onclick();assert.equal(ids['#connectionLink'].hidden,false);assert.equal(ids['#connectionLink'].getAttribute('href'),'respiration.html');groups.connection[2].onclick();assert.equal(ids['#connectionLink'].hidden,true);groups.connection[0].onclick();assert.equal(ids['#connectionLink'].getAttribute('href'),'digestion.html');
for(const node of groups.answer)node.onclick();assert.match(ids['#quizFeedback'].textContent,/산소/);groups.answer[0].onclick();assert.match(ids['#quizFeedback'].textContent,/맞아요/);
run("view('three')");assert.equal(ids['#bloodMap'].getAttribute('hidden'),'');assert.equal(ids['#threeStage'].hidden,false);ids['#flowView'].onclick();assert.equal(ids['#bloodMap'].getAttribute('hidden'),null);
// 펌프 실험: 빠르게 누른 쪽이 더 많은 물을 옮김
ids['#pumpStart'].onclick();for(let i=0;i<6;i++)ids['#pumpPress'].onclick();fakeNow=10001;intervals.at(-1)();assert.equal(ids['#pumpSlowAmount'].textContent,'12 mL');assert.equal(ids['#pumpPress'].disabled,true);
ids['#pumpFast'].onclick();ids['#pumpStart'].onclick();for(let i=0;i<15;i++)ids['#pumpPress'].onclick();fakeNow=30000;intervals.at(-1)();assert.equal(ids['#pumpFastAmount'].textContent,'30 mL');assert.match(ids['#pumpCompare'].textContent,/18 mL 더/);
ids['#restart'].onclick();assert.equal(position(),0);assert.equal(run('state.playing'),false);
for(const p of [0,1,1.999,2,3,4,4.999,5,6]){run(`jump(${p})`);for(const n of [...ids['#bloodDots'].children,...ids['#microParticles'].children,ids['#traveler']])for(const value of Object.values(n.attributes))assert(!/NaN|Infinity/.test(value))}
// Cross-page references and SW coverage, including all restored dependencies.
const assets=Array.from(read('web/sw.js').matchAll(/'\.\/([^']*)'/g),m=>m[1]);
for(const asset of assets)assert(fs.existsSync(path.join(root,'site-source/dist',asset)),`Missing offline asset: ${asset}`);
for(const name of ['circulation.html','circulation.css','circulation.js','circulation-data.mjs','circulation-3d.js','qwop.html','digestion.html'])assert(assets.includes(name));
for(const name of ['digestion.html','qwop.html','circulation.html','respiration.html'])assert(read('web/index.html').includes(`href="${name}"`));
assert(read('web/index.html').includes('id="cardObserve"'));assert(read('web/index.html').includes('id="cardMotion"'));
console.log('PASS: circulation timing, oxygen continuity, pause/resume, loop, exchange scrubbing, manual controls, hidden-tab suspension, connections, quiz, SVG visibility and offline asset paths');
