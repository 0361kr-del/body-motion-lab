// 4차시 순환기관의 교육용 모형. 교과서 범위(심장·혈관, 심장 → 혈관을 따라 온몸 → 심장)에 맞춰 단순화했습니다.
// 속도와 수치는 생리학적 계산값이 아닌 비교용 예시입니다.
export const MODES = Object.freeze({
  rest: {name:'휴식', bpm:75, flow:1, need:'보통', lapSeconds:12},
  exercise: {name:'운동', bpm:120, flow:1.8, need:'많음', lapSeconds:7}
});
export const STAGE_COUNT = 4;
export const STAGES = [
  {id:'heart', name:'심장', organ:'심장', title:'펌프 작용으로 혈액을 내보내요', text:'심장은 가슴 가운데에서 왼쪽으로 약간 치우쳐 있고, 주먹만 한 크기의 둥근 주머니 모양이에요. 펌프 작용을 하여 혈액을 온몸으로 끊임없이 보내요.', note:'혈액이 산소를 얻는 곳은 5차시 호흡기관에서 알아봐요.', path:'heartOut', pick:'heart'},
  {id:'to-body', name:'혈관을 따라 온몸으로', organ:'혈관', title:'혈관은 혈액이 이동하는 통로예요', text:'혈관은 가늘고 긴 관 모양으로 온몸에 퍼져 있어요. 심장에서 나온 혈액은 혈관을 따라 온몸으로 이동해요.', note:'혈액은 영양소와 산소를 싣고 이동해요.', path:'toBody', pick:'heart'},
  {id:'body', name:'온몸에서 주고받기', organ:'온몸', title:'필요한 것은 주고, 생긴 것은 받아요', text:'혈액은 우리 몸에 필요한 영양소와 산소를 운반해 전달해요. 그리고 몸에서 생긴 노폐물과 이산화 탄소를 받아 운반해요.', note:'노폐물은 우리 몸에서 생명 활동을 하면서 만들어진 물질로, 몸에 필요가 없거나 해가 되는 물질이에요.', path:'bodyExchange', pick:'heart'},
  {id:'return', name:'다시 심장으로', organ:'혈관', title:'혈액은 다시 심장으로 돌아와요', text:'혈액은 혈관을 따라 다시 심장으로 돌아와요. 이 과정을 반복하며 혈액이 온몸을 돌아요. 이것을 혈액 순환이라고 해요.', note:'혈액은 사라지지 않고 혈관을 따라 계속 돌아요.', path:'toHeart', pick:'heart'}
];
export function frameAt(value){
  const p = Number.isFinite(Number(value)) ? Math.max(0,Math.min(STAGE_COUNT,Number(value))) : 0;
  const index = Math.min(STAGE_COUNT-1,Math.floor(p));
  return {position:p,index,fraction:p-index};
}
// 혈액이 싣고 있는 물질의 상대적인 양(0~1). 실제 농도가 아닙니다.
export function cargoAt(value){
  const {index,fraction}=frameAt(value);
  const give = index<2 ? 1 : index===2 ? 1-fraction : 0;
  return {give, take:1-give}; // give: 산소·영양소, take: 이산화 탄소·노폐물
}
export function advance(position,seconds,mode='rest',speed=1,stepPause=false){
  const p=frameAt(position).position;
  const delta=Math.max(0,Number.isFinite(seconds)?seconds:0)*STAGE_COUNT/MODES[mode].lapSeconds*speed;
  const end=p+delta;
  if(stepPause && end>=Math.min(STAGE_COUNT,Math.floor(p)+1)) return {position:Math.min(STAGE_COUNT,Math.floor(p)+1),stop:true};
  return {position:end>=STAGE_COUNT?end%STAGE_COUNT:end,stop:false};
}
export function beatAt(seconds,mode='rest'){
  const phase=(seconds*MODES[mode].bpm/60)%1;
  return {phase,contracting:phase<.35,scale:phase<.35?1-.08*Math.sin(phase/.35*Math.PI):1};
}
// 순환기관 실험 장치(교과서 활동)와 우리 몸의 대응
export const APPARATUS=[
  {id:'pump', label:'펌프', answer:'심장'},
  {id:'tube', label:'투명 관', answer:'혈관'},
  {id:'water', label:'붉은 색소 물', answer:'혈액'}
];
export const APPARATUS_CHOICES=['심장','혈관','혈액'];
// 다른 차시와의 연결. link가 있으면 해당 차시로 이동하는 링크를 보여 줍니다.
export const CONNECTIONS={
  digestion:{lesson:3,link:['digestion.html','3차시 소화 여행 다시 보기'],koTitle:'영양소도 혈액을 타고',text:'작은창자에서 흡수된 영양소는 혈액을 따라 온몸으로 운반돼요.',question:'음식물이 그대로 혈관 속을 흐르는 걸까요?',nodes:[['작은창자','영양소 흡수'],['혈액','운반'],['온몸','영양소 전달']],note:'음식물이 아니라, 잘게 분해되어 흡수된 영양소가 운반돼요.'},
  breathing:{lesson:5,link:['respiration.html','5차시 숨의 여행 관찰하기'],koTitle:'호흡기관과 연결',text:'폐로 들어온 공기 중에 있는 산소는 혈액으로 이동하고, 온몸을 돌고 온 혈액에 있는 이산화 탄소는 폐로 이동하여 몸 밖으로 나가요.',question:'들이마신 공기 속 산소는 어떻게 발끝까지 갈까요?',nodes:[['폐','산소가 혈액으로'],['혈액','온몸으로 운반'],['온몸','산소 전달']],note:'이산화 탄소는 반대로 혈액을 따라 폐로 와서 몸 밖으로 나가요.'},
  excretion:{lesson:6,link:['excretion.html','6차시 노폐물의 여행 관찰하기'],koTitle:'배설기관과 연결',text:'콩팥은 혈액에 있는 노폐물을 걸러 내요. 노폐물이 걸러진 혈액은 다시 혈관을 따라 온몸을 순환해요.',question:'혈액 속 노폐물은 어떤 기관에서 걸러질까요?',nodes:[['온몸','노폐물이 생겨요'],['혈액','운반'],['콩팥','걸러 내요']],note:'걸러진 노폐물은 오줌이 되어 몸 밖으로 나가요.'}
};
