// 6차시 배설기관의 교육용 모형. 교과서 범위(콩팥, 오줌관, 방광, 요도 · 배설되는 물질은 오줌)에 맞춰 단순화했습니다.
// 오줌이 만들어지는 빠르기와 방광의 양은 비교를 위한 상대적인 값이며 실제 양이 아닙니다.
export const ORGANS=[
  {id:'kidney', name:'콩팥', title:'혈액에 있는 노폐물을 걸러 내요', text:'등허리 쪽 좌우에 2개가 있고 강낭콩 모양이에요. 혈액에 있는 노폐물을 걸러 내요.', question:'콩팥은 왜 ‘콩팥’이라는 이름이 붙었을까요?', hint:'강낭콩처럼 생겼기 때문이에요. 등허리 쪽 좌우에 하나씩 있어요.'},
  {id:'ureter', name:'오줌관', title:'오줌이 방광으로 이동하는 통로', text:'콩팥과 방광을 연결하고 가늘고 긴 모양이에요. 오줌이 콩팥에서 방광으로 이동하는 통로예요.', question:'오줌관은 어떤 두 기관을 연결할까요?', hint:'콩팥과 방광을 연결해요.'},
  {id:'bladder', name:'방광', title:'오줌을 모아 두었다가 내보내요', text:'작은 공처럼 생겼어요. 콩팥에서 만들어진 오줌을 모아 두었다가 내보내요.', question:'방광이 없다면 어떤 점이 불편할까요?', hint:'오줌을 모아 둘 곳이 없어서 오줌이 계속 나올 거예요.'},
  {id:'urethra', name:'요도', title:'오줌을 몸 밖으로 내보내는 통로', text:'관 모양이에요. 방광에 모인 오줌을 몸 밖으로 내보내는 통로예요.', question:'오줌이 몸 밖으로 나가기 직전에 지나는 곳은 어디일까요?', hint:'요도예요. 방광에 모인 오줌은 요도를 통해 몸 밖으로 나가요.'},
  {id:'blood', name:'콩팥과 혈액', title:'노폐물이 걸러진 혈액은 다시 온몸으로', text:'우리 몸의 노폐물은 혈액을 따라 이동하다가 콩팥에서 걸러져요. 노폐물이 걸러진 혈액은 다시 혈관을 따라 온몸을 순환해요.', question:'우리 몸에 생긴 노폐물을 몸 밖으로 내보내지 않으면 어떻게 될까요?', hint:'노폐물이 몸에 쌓이면 몸에 해로워요. 그래서 배설이 꼭 필요해요.'}
];
export const ROUTE=['콩팥','오줌관','방광','요도'];

export function clamp01(v){const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.min(1,n)):0}
// 오줌이 만들어지는 상대적인 빠르기. 물을 마신 직후 빨라졌다가 점점 원래대로 돌아와요.
export const BASE_RATE=.02;
export function urineRate(waterBoost){return BASE_RATE*(1+3*clamp01(waterBoost))}
export function decayBoost(boost,seconds){const dt=Math.max(0,Number.isFinite(seconds)?seconds:0);return clamp01(boost)*Math.exp(-dt/20)}
export function drinkWater(boost){return clamp01(clamp01(boost)+.6)}
// 방광: 오줌이 모이고(filling), 오줌을 눌 때(voiding) 줄어들어요.
export function stepBladder(level,seconds,{rate=BASE_RATE,voiding=false}={}){
  const dt=Math.max(0,Math.min(.25,Number.isFinite(seconds)?seconds:0));
  const l=clamp01(level)+rate*dt-(voiding?.35*dt:0);
  return clamp01(l);
}
export const URGE_LEVEL=.75;
export function bladderMessage(level){
  const l=clamp01(level);
  return l>=URGE_LEVEL?'방광에 오줌이 가득 찼어요. 오줌이 마려워요!':l>=.4?'방광에 오줌이 모이고 있어요.':'방광에 오줌이 조금 모였어요.';
}
// 오줌이 이동하는 순서 맞히기
export function checkOrder(picked){
  const n=picked.length;
  for(let i=0;i<n;i++)if(picked[i]!==ROUTE[i])return {ok:false,done:false,wrongAt:i};
  return {ok:true,done:n===ROUTE.length};
}
// 나만의 배설기관 모형 만들기(대체 탐구 활동)
export const CLAY_STEPS=['배설기관 모형을 관찰해요.','색점토로 콩팥 2개, 오줌관 2개, 방광, 요도를 만들어요.','흰 종이 위에 올려 위치에 맞게 고정해요.','나만의 배설기관 모형을 보면서 배설기관에 대해 설명해요.'];
