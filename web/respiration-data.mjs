// 호흡기관의 교육용 모형. 호흡 수·공기 성분은 대략적인 비교용 예시이며 개인의 측정값이 아닙니다.
export const MODES = Object.freeze({
  rest: {name:'휴식', perMinute:15, depth:'보통', depthScale:1},
  exercise: {name:'운동', perMinute:30, depth:'깊게', depthScale:1.35}
});

// 학생이 누르는 기관 정보. id는 지도·3D·순서 버튼이 함께 사용합니다.
export const ORGANS = [
  {id:'nose', name:'코', title:'공기가 들어오는 입구', text:'숨을 들이마시면 공기가 코로 들어와요. 코 안의 털과 끈끈한 물질이 먼지를 거르고, 공기를 따뜻하고 촉촉하게 해요.', question:'코로 숨 쉬는 것이 입으로 숨 쉬는 것보다 좋은 까닭은 무엇일까요?', hint:'코는 먼지를 거르고 차갑고 마른 공기를 데우고 적셔서 기관과 폐를 보호해요.'},
  {id:'trachea', name:'기관', title:'공기가 지나가는 굵은 관', text:'목에서 가슴까지 이어진 관이에요. 단단한 연골 고리가 있어 관이 쉽게 막히지 않아요. 기관은 음식물이 지나가는 식도의 앞쪽에 있어요.', question:'목 앞쪽을 살짝 만져 보면 오톨도톨한 고리가 느껴질까요?', hint:'네, 기관을 둘러싼 연골 고리예요. 너무 세게 누르지는 마세요.'},
  {id:'bronchi', name:'기관지', title:'양쪽 폐로 갈라지는 관', text:'기관의 끝이 두 갈래로 나뉘어 양쪽 폐로 들어가요. 폐 속에서 나뭇가지처럼 점점 더 가늘게 갈라져요.', question:'기관지가 여러 갈래로 갈라지면 공기는 폐의 어디까지 갈 수 있을까요?', hint:'가는 관을 따라 폐 구석구석의 작은 공기주머니까지 공기가 전달돼요.'},
  {id:'lungs', name:'폐', title:'산소를 받아들이는 기관', text:'가슴 속 좌우에 하나씩 있어요. 갈비뼈가 폐를 감싸 보호해요. 숨을 들이마시면 부풀고, 내쉬면 작아져요.', question:'심장이 있는 쪽인 왼쪽 폐가 오른쪽 폐보다 조금 작은 까닭은 무엇일까요?', hint:'심장이 가슴 가운데에서 약간 왼쪽에 있어서, 왼쪽 폐에 심장이 들어갈 자리가 있어요.'},
  {id:'alveoli', name:'공기주머니', title:'산소와 이산화 탄소를 주고받아요', text:'기관지 끝에는 아주 작은 공기주머니(폐포)가 많이 있어요. 공기주머니를 둘러싼 가는 혈관과 산소·이산화 탄소를 주고받아요.', question:'폐에서 받은 산소는 무엇을 타고 온몸으로 갈까요?', hint:'혈액을 타고 가요. 4차시에서 본 것처럼 심장이 혈액을 온몸으로 보내요.'},
  {id:'exhale', name:'내쉬기', title:'이산화 탄소를 몸 밖으로', text:'숨을 내쉬면 폐 속의 공기가 기관지 → 기관 → 코를 거쳐 몸 밖으로 나가요. 들이마신 길을 거꾸로 지나가요.', question:'추운 날 내쉰 숨이 하얗게 보이는 까닭은 무엇일까요?', hint:'내쉰 숨에 들어 있는 수증기가 찬 공기를 만나 작은 물방울이 되기 때문이에요.'}
];

export const ROUTE_IN = ['코','기관','기관지','폐'];

// 들이마신 공기와 내쉰 공기의 대략적인 비율(%)입니다. 개인·상황마다 다릅니다.
export const AIR = Object.freeze({
  inhaled:{oxygen:21, carbonDioxide:0.04},
  exhaled:{oxygen:16, carbonDioxide:4}
});

export function clamp01(v){const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.min(1,n)):0}

// 자동 숨쉬기: 시간(초)을 받아 0(내쉰 상태)~1(들이마신 상태)의 숨 상태를 돌려줍니다.
export function breathAt(seconds,mode='rest'){
  const period=60/MODES[mode].perMinute;
  const t=Number.isFinite(seconds)?seconds:0;
  const phase=((t/period)%1+1)%1;
  // 들이마시기 40%, 내쉬기 60%로 나눈 부드러운 곡선
  const value=phase<.4 ? (1-Math.cos(phase/.4*Math.PI))/2 : (1+Math.cos((phase-.4)/.6*Math.PI))/2;
  return {phase,value,inhaling:phase<.4};
}

// 손으로 꾹 누르기: 누르는 동안 들이마시고, 떼면 내쉽니다.
export function manualStep(value,seconds,holding,mode='rest'){
  const dt=Math.max(0,Math.min(.25,Number.isFinite(seconds)?seconds:0));
  const rate=MODES[mode].perMinute/15*(holding?.85:.6);
  return clamp01(clamp01(value)+(holding?1:-1)*dt*rate);
}

// 공기 알갱이: 경로 위의 위치(0=몸 밖, 1=폐 깊은 곳)와 이산화 탄소가 섞인 정도(0~1).
export function airPosition(base,breath){return clamp01(clamp01(base)*.5+clamp01(breath)*.5)}
// zone이 폐이면 산소를 내주고 이산화 탄소를 받아 점점 '쓴 공기'가 되고, 몸 밖으로 나가면 바깥 공기와 섞여 다시 신선해집니다.
export function updateUsed(used,zone,seconds){
  const dt=Math.max(0,Math.min(.25,Number.isFinite(seconds)?seconds:0)),u=clamp01(used);
  if(zone==='lungs')return Math.min(1,u+dt*1.6);
  if(zone==='outside')return Math.max(0,u-dt*1.2);
  return u;
}

// 숨 상태에서 현재 공기가 지나는 기관 이름을 고릅니다.
// bounds: 경로 위에서 코·기관·기관지·폐가 시작하는 위치(0~1). 화면의 실제 경로 길이로 계산해 넘깁니다.
export const DEFAULT_BOUNDS=Object.freeze({nose:.3,trachea:.42,bronchi:.72,lungs:.84});
export function organAt(position,bounds=DEFAULT_BOUNDS){
  const p=clamp01(position);
  return p<bounds.nose?'outside':p<bounds.trachea?'nose':p<bounds.bronchi?'trachea':p<bounds.lungs?'bronchi':'lungs';
}

// 호흡 수 세기: 15초 동안 센 횟수로 1분 호흡 수를 어림합니다.
export const COUNT_SECONDS=15;
export function perMinuteFromCount(count,seconds=COUNT_SECONDS){
  const c=Math.max(0,Math.floor(Number(count)||0));
  return seconds>0?Math.round(c*60/seconds):0;
}

export const MODEL_PARTS=[
  {id:'straw', label:'굵은 빨대', answer:'기관'},
  {id:'branch', label:'두 갈래로 나뉜 빨대', answer:'기관지'},
  {id:'bag', label:'비닐봉지(풍선)', answer:'폐'}
];
export const MODEL_CHOICES=['기관','기관지','폐'];
