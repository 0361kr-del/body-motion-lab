// 순환기관의 교육용 모형. 속도와 수치는 생리학적 계산값이 아닌 비교용 예시입니다.
export const MODES = Object.freeze({
  rest: {name:'휴식', bpm:75, flow:1, need:'보통', lapSeconds:18},
  exercise: {name:'운동', bpm:120, flow:1.8, need:'많음', lapSeconds:10}
});
export const STAGES = [
  {id:'to-lung', name:'심장 → 폐', organ:'심장의 오른쪽', title:'폐로 혈액을 보내요', text:'온몸에서 돌아온 혈액을 폐로 보내요.', note:'심장은 근육이 오므라들 때 혈액을 밀어내요.', rich:false, path:'toLung', pick:'heart'},
  {id:'lung', name:'폐에서 교환', organ:'폐의 가는 혈관', title:'산소를 받고, 이산화 탄소를 내보내요', text:'폐 속 공기의 산소가 혈액으로, 혈액의 이산화 탄소가 폐 속으로 이동해요.', note:'공기와 혈액이 통째로 섞이지는 않아요.', path:'lungExchange', pick:'lungs'},
  {id:'to-heart', name:'폐 → 심장', organ:'심장의 왼쪽', title:'산소가 많은 혈액이 돌아와요', text:'폐에서 산소를 받은 혈액이 심장의 왼쪽으로 돌아와요.', note:'폐를 다녀온 뒤, 다시 심장을 거쳐 온몸으로 가요.', rich:true, path:'toHeart', pick:'heart'},
  {id:'to-body', name:'심장 → 온몸', organ:'온몸으로 가는 혈관', title:'산소와 영양소를 실어 날라요', text:'심장이 혈액을 온몸으로 보내요. 혈액은 산소와 흡수된 영양소를 운반해요.', note:'영양소는 소화기관에서 흡수돼요. 폐가 영양소를 만들지는 않아요.', rich:true, path:'toBody', pick:'heart'},
  {id:'body', name:'온몸에서 교환', organ:'온몸의 가는 혈관', title:'몸에 필요한 물질을 전달해요', text:'혈액에서 몸의 세포로 산소와 영양소가 이동해요. 세포에서 생긴 이산화 탄소는 혈액으로 이동해요.', note:'운동할 때 근육은 산소와 영양소를 더 많이 사용해요.', path:'bodyExchange', pick:'heart'},
  {id:'return', name:'온몸 → 심장', organ:'심장으로 돌아오는 혈관', title:'혈액은 다시 심장으로 돌아와요', text:'산소가 줄어든 혈액이 심장의 오른쪽으로 돌아와요. 다시 폐로 가며 순환을 이어 가요.', note:'혈액은 몸속의 연결된 혈관을 따라 계속 돌아요.', rich:false, path:'toRight', pick:'heart'}
];
export function frameAt(value){
  const p = Number.isFinite(Number(value)) ? Math.max(0,Math.min(6,Number(value))) : 0;
  const index = Math.min(5,Math.floor(p));
  return {position:p,index,fraction:p-index};
}
export function bloodAt(value){
  const {index,fraction}=frameAt(value);
  const oxygen = index===1 ? fraction : index===4 ? 1-fraction : STAGES[index].rich ? 1 : 0;
  return {oxygen,carbonDioxide:1-oxygen}; // 상대적인 많고 적음이며 실제 농도가 아닙니다.
}
export function advance(position,seconds,mode='rest',speed=1,stepPause=false){
  const p=frameAt(position).position;
  const delta=Math.max(0,Number.isFinite(seconds)?seconds:0)*6/MODES[mode].lapSeconds*speed;
  const end=p+delta;
  if(stepPause && end>=Math.min(6,Math.floor(p)+1)) return {position:Math.min(6,Math.floor(p)+1),stop:true};
  return {position:end>=6?end%6:end,stop:false};
}
export function beatAt(seconds,mode='rest'){
  const phase=(seconds*MODES[mode].bpm/60)%1;
  return {phase,contracting:phase<.35,scale:phase<.35?1-.065*Math.sin(phase/.35*Math.PI):1};
}
// 후속 차시는 이 연결 데이터를 활용해 독립 페이지로 확장할 수 있습니다.
export const CONNECTIONS={
  breathing:{lesson:5,link:['respiration.html','5차시 숨의 여행 관찰하기'],koTitle:'호흡기관과 연결',text:'폐에서 받은 산소를 혈액이 온몸으로 옮겨요. 혈액이 가져온 이산화 탄소는 폐를 거쳐 몸 밖으로 나가요.',question:'들이마신 공기의 산소는 어떻게 발끝까지 갈까요?'},
  excretion:{lesson:6,koTitle:'배설기관과 연결',text:'콩팥은 혈액에서 노폐물과 여분의 물을 걸러 오줌을 만들어요. 걸러진 혈액은 다시 순환해요.',question:'혈액 속 노폐물은 어떤 기관에서 걸러질까요?'}
};
