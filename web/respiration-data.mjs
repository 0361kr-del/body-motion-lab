// 5차시 호흡기관의 교육용 모형. 교과서 범위(코, 숨관, 숨관가지, 폐)에 맞춰 단순화했습니다.
// 호흡 수는 7차시와 연결되는 비교용 예시이며 개인의 측정값이 아닙니다.
export const MODES = Object.freeze({
  rest: {name:'휴식', perMinute:15, depth:'보통', depthScale:1},
  exercise: {name:'운동', perMinute:30, depth:'깊게', depthScale:1.35}
});

// 학생이 누르는 호흡기관 정보. id는 지도·3D·순서 버튼이 함께 사용합니다.
export const ORGANS = [
  {id:'nose', name:'코', title:'공기가 드나드는 곳', text:'얼굴에 있고 2개의 구멍이 있어요. 숨을 쉴 때 공기가 드나드는 곳이에요.', question:'숨을 들이마실 때 공기가 가장 먼저 들어오는 곳은 어디일까요?', hint:'코예요. 코로 들어온 공기는 숨관으로 이동해요.'},
  {id:'trachea', name:'숨관', title:'공기가 이동하는 굵은 통로', text:'코와 숨관가지를 연결하는 굵고 곧은 관 모양이에요. 공기가 이동하는 통로예요.', question:'숨관은 어떤 두 곳을 연결할까요?', hint:'코와 숨관가지를 연결해요.'},
  {id:'bronchi', name:'숨관가지', title:'폐 속에 퍼져 있는 공기의 통로', text:'나뭇가지 모양으로 폐 속에 퍼져 있어요. 숨관과 폐를 이어 주는 관으로, 공기가 이동하는 통로예요.', question:'숨관가지라는 이름은 어떤 생김새에서 왔을까요?', hint:'숨관에서 나뭇가지처럼 갈라져 폐 속에 퍼져 있어서 숨관가지라고 해요.'},
  {id:'lungs', name:'폐', title:'산소를 받아들이고 이산화 탄소를 내보내요', text:'가슴 좌우에 1쌍이 있고 주머니 모양이에요. 몸 밖에서 들어온 공기 중에 있는 산소를 받아들이고, 몸 안에서 생긴 이산화 탄소를 몸 밖으로 내보내요.', question:'숨을 들이마시면 폐의 모습은 어떻게 달라질까요?', hint:'공기가 들어와 폐가 커져요. 숨을 내쉬면 다시 작아져요.'},
  {id:'blood', name:'폐와 혈액', title:'산소는 혈액으로, 이산화 탄소는 폐로', text:'폐로 들어온 공기 중에 있는 산소는 혈액으로 이동해요. 온몸을 돌고 온 혈액에 있는 이산화 탄소는 폐로 이동하여 몸 밖으로 나가요.', question:'혈액으로 이동한 산소는 무엇을 따라 온몸으로 갈까요?', hint:'4차시에서 배운 것처럼 혈액이 혈관을 따라 온몸으로 산소를 운반해요.'},
  {id:'exhale', name:'내쉬기', title:'공기가 몸 밖으로 나가요', text:'숨을 내쉴 때 몸 안의 공기는 폐, 숨관가지, 숨관, 코를 거쳐 몸 밖으로 나가요. 들이마실 때와 반대 순서예요.', question:'숨을 내쉴 때 공기가 이동하는 순서를 말해 볼까요?', hint:'폐 → 숨관가지 → 숨관 → 코'}
];

export const ROUTE_IN = ['코','숨관','숨관가지','폐'];
export const ROUTE_OUT = [...ROUTE_IN].reverse();

export function clamp01(v){const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.min(1,n)):0}

// 자동 숨쉬기: 시간(초)을 받아 0(내쉰 상태)~1(들이마신 상태)의 숨 상태를 돌려줍니다.
export function breathAt(seconds,mode='rest'){
  const period=60/MODES[mode].perMinute;
  const t=Number.isFinite(seconds)?seconds:0;
  const phase=((t/period)%1+1)%1;
  const value=phase<.4 ? (1-Math.cos(phase/.4*Math.PI))/2 : (1+Math.cos((phase-.4)/.6*Math.PI))/2;
  return {phase,value,inhaling:phase<.4};
}

// 손으로 꾹 누르기: 누르는 동안 들이마시고, 떼면 내쉽니다.
export function manualStep(value,seconds,holding,mode='rest'){
  const dt=Math.max(0,Math.min(.25,Number.isFinite(seconds)?seconds:0));
  const rate=MODES[mode].perMinute/15*(holding?.85:.6);
  return clamp01(clamp01(value)+(holding?1:-1)*dt*rate);
}

// 공기 알갱이: 경로 위의 위치(0=몸 밖, 1=폐 깊은 곳)와 이산화 탄소가 많아진 정도(0~1).
export function airPosition(base,breath){return clamp01(clamp01(base)*.5+clamp01(breath)*.5)}
// 폐에 들어간 공기는 산소를 혈액에 주고 이산화 탄소를 받아 '내쉬는 공기'가 되고, 몸 밖으로 나가면 바깥 공기와 섞여요.
export function updateUsed(used,zone,seconds){
  const dt=Math.max(0,Math.min(.25,Number.isFinite(seconds)?seconds:0)),u=clamp01(used);
  if(zone==='lungs')return Math.min(1,u+dt*1.6);
  if(zone==='outside')return Math.max(0,u-dt*1.2);
  return u;
}
// bounds: 경로 위에서 코·숨관·숨관가지·폐가 시작하는 위치(0~1). 화면의 실제 경로 길이로 계산해 넘깁니다.
export const DEFAULT_BOUNDS=Object.freeze({nose:.3,trachea:.42,bronchi:.72,lungs:.84});
export function organAt(position,bounds=DEFAULT_BOUNDS){
  const p=clamp01(position);
  return p<bounds.nose?'outside':p<bounds.trachea?'nose':p<bounds.bronchi?'trachea':p<bounds.lungs?'bronchi':'lungs';
}

// 호흡 수 세기(7차시 연결): 15초 동안 센 횟수로 1분 호흡 수를 어림합니다.
export const COUNT_SECONDS=15;
export function perMinuteFromCount(count,seconds=COUNT_SECONDS){
  const c=Math.max(0,Math.floor(Number(count)||0));
  return seconds>0?Math.round(c*60/seconds):0;
}

// 교과서 ‘나만의 호흡기관 모형 만들기’
export const MODEL_PARTS=[
  {id:'nosePic', label:'코 그림', answer:'코'},
  {id:'longStraw', label:'긴 빨대', answer:'숨관'},
  {id:'shortStraw', label:'짧은 빨대와 종이봉투에 그린 그림', answer:'숨관가지'},
  {id:'bag', label:'종이봉투', answer:'폐'}
];
export const MODEL_CHOICES=['코','숨관','숨관가지','폐'];
