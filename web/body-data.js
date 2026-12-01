import {ATLAS_PARTS} from './atlas-data.js';
const B=0xe9d8b5,R=0xb96851,U=0x658db4;

export const BONE_FUNCTIONS=[
  '우리 몸의 형태를 만들어요',
  '몸을 지탱해요',
  '몸속에 있는 여러 기관을 보호해요'
];

export const TEXTBOOK_GROUPS=[
  {id:'g_skull',label:'머리뼈',tissue:'bone',region:'upper',color:B,organ:'brain',
   description:'둥근 모양이에요. 머리의 형태를 만들고, 속에 있는 뇌를 보호해요.',
   more:'머리뼈 속에 뇌가 있어요. ‘뼈가 지킴이’를 눌러 관찰해 보세요.'},
  {id:'g_arm_bone',label:'팔뼈',tissue:'bone',region:'upper',color:B,
   description:'곧고 긴 막대 모양이에요. 팔의 형태를 만들고 팔을 지탱해요.',
   more:'근육의 길이가 줄어들거나 늘어나면서 팔뼈가 움직여요.'},
  {id:'g_ribs',label:'갈비뼈',tissue:'bone',region:'upper',color:B,organ:'heart',
   description:'휘어진 모양이에요. 가슴의 형태를 만들고, 속에 있는 심장과 폐를 보호해요.',
   more:'휘어진 뼈 여러 개가 가슴을 둘러싸고 있어요.'},
  {id:'g_spine',label:'척추뼈',tissue:'bone',region:'upper',color:B,
   description:'짧은 뼈 여러 개가 위아래로 이어진 모양이에요. 몸의 형태를 만들고 몸을 지탱해요.',
   more:'짧은 뼈 여러 개가 이어져 있어 몸을 구부리고 펼 수 있어요.'},
  {id:'g_leg_bone',label:'다리뼈',tissue:'bone',region:'lower',color:B,
   description:'팔뼈보다 더 길고 두꺼운 모양이에요. 다리의 형태를 만들고 몸을 지탱해요.',
   more:'다리뼈는 우리 몸의 무게를 받쳐 줘요.'},
  {id:'g_face_muscle',label:'얼굴 근육',tissue:'muscle',region:'upper',color:R,
   description:'얼굴에 있는 근육이에요. 눈을 깜빡이거나 웃고, 음식을 씹을 때 얼굴을 움직이게 해요.',
   more:'근육은 붉은색이며 가늘게 갈라져 있어요.'},
  {id:'g_chest_muscle',label:'가슴 근육',tissue:'muscle',region:'upper',color:R,
   description:'가슴에 있는 넓은 근육이에요. 뼈에 연결되어 팔과 어깨를 움직이게 해요.',
   more:'근육은 뼈를 둘러싸고 있으며 온몸에 있어요.'},
  {id:'g_arm_muscle',label:'팔 근육',tissue:'muscle',region:'upper',color:R,
   description:'위팔 안쪽 근육과 위팔 바깥쪽 근육이 함께 작용하여 팔을 구부리고 펴요.',
   more:'팔을 구부릴 때 위팔 안쪽 근육의 길이는 줄어들고, 위팔 바깥쪽 근육의 길이는 늘어나요.'},
  {id:'g_abdomen_muscle',label:'배 근육',tissue:'muscle',region:'upper',color:R,
   description:'배에 있는 근육이에요. 뼈에 연결되어 몸통을 구부리고 움직이게 해요.',
   more:'근육은 종류에 따라 모양과 크기가 다양해요.'},
  {id:'g_leg_muscle',label:'다리 근육',tissue:'muscle',region:'lower',color:R,
   description:'허벅지 앞쪽 근육과 허벅지 뒤쪽 근육이 함께 작용하여 다리를 구부리고 펴요.',
   more:'허벅지 앞쪽 근육의 길이가 줄어들면서 구부린 다리가 펴져요.'}
];

export const ORGANS=[
  {id:'brain',label:'뇌',tissue:'organ',region:'upper',zone:'head',segment:'torso',color:0xe8a4aa,pair:false,
   protector:'g_skull',banner:'뼈가 뇌를 감싸 보호해요.',
   description:'생각하고 느끼며 몸의 움직임을 조절해요. 머리뼈가 감싸 보호해요.',
   url:'./models/body/brain.glb'},
  {id:'heart',label:'심장',tissue:'organ',region:'upper',zone:'trunk',segment:'torso',color:0xc93b4b,pair:false,
   protector:'g_ribs',banner:'갈비뼈가 심장과 폐를 감싸 보호해요.',
   description:'온몸으로 혈액을 보내는 중요한 기관이에요. 갈비뼈가 감싸 보호해요.',
   url:'./models/body/heart.glb'},
  {id:'lungs',label:'폐',tissue:'organ',region:'upper',zone:'trunk',segment:'torso',color:0xd87c8d,pair:false,
   protector:'g_ribs',banner:'갈비뼈가 심장과 폐를 감싸 보호해요.',
   description:'숨을 들이마시고 내쉬는 기관이에요. 갈비뼈가 감싸 보호해요.',
   url:'./models/body/lungs.glb'}
];

// [id, Korean textbook label, tissue, region, motion segment, color, bilateral, description, group, academic, moreInfo]
const rows=[
['skull','머리뼈','bone','upper','torso',B,false,'머리의 형태를 만들고, 속에 있는 뇌를 보호해요.','g_skull','',''],
['spine','척추뼈','bone','upper','torso',B,false,'작은 뼈들이 길게 이어져 몸의 형태를 만들고 지탱해요.','g_spine','척추',''],
['ribs','갈비뼈','bone','upper','torso',B,true,'가슴의 형태를 만들고, 심장과 폐를 보호해요.','g_ribs','','좌우 여러 쌍의 휘어진 뼈로 가슴을 둘러싸요.'],
['sternum','가슴 앞쪽 뼈','bone','upper','torso',B,false,'가슴 가운데에 있어 갈비뼈를 이어 주고 심장과 폐를 보호해요.','g_ribs','복장뼈','갈비뼈가 연골을 통해 이 뼈와 연결돼요.'],
['costal','갈비뼈 앞쪽 연골','bone','upper','torso',0xadc4c2,true,'갈비뼈와 가슴 앞쪽 뼈를 부드럽게 이어 줘요.','g_ribs','갈비연골','뼈보다 말랑말랑한 부분이에요.'],
['pelvis','골반뼈','bone','both','torso',B,true,'몸통을 지탱하고 다리뼈와 연결되는 튼튼한 뼈예요.','g_leg_bone','골반뼈','몸통의 무게를 양다리로 고르게 전달해요.'],
['sacrum','엉치뼈','bone','both','torso',B,false,'척추뼈의 아래쪽에서 골반뼈와 이어져 몸을 지탱해요.','g_spine','엉치뼈','척추뼈와 골반뼈를 단단히 연결해요.'],
['scapula','어깨뼈','bone','upper','torso',B,true,'등 위쪽의 납작한 뼈로 팔뼈가 움직이도록 지탱해요.','g_arm_bone','어깨뼈','뒷면으로 돌려 관찰하면 삼각형 모양이 잘 보여요.'],
['clavicle','빗장뼈','bone','upper','torso',B,true,'가슴 위쪽에서 어깨와 몸통을 연결해 형태를 만들어요.','g_arm_bone','빗장뼈','어깨가 앞쪽으로 무너지지 않게 지탱해 줘요.'],
['humerus','위쪽 팔뼈','bone','upper','arm',B,true,'어깨와 팔꿈치 사이의 긴 팔뼈예요. 팔을 구부려도 뼈의 길이는 그대로예요.','g_arm_bone','위팔뼈','위팔 안쪽 근육과 위팔 바깥쪽 근육이 이 뼈 주변에 붙어 있어요.'],
['radius','아래쪽 팔뼈(엄지 쪽)','bone','upper','forearm',B,true,'팔꿈치와 손목 사이의 엄지손가락 쪽 팔뼈예요.','g_arm_bone','노뼈','손목을 돌릴 때 함께 움직여요.'],
['ulna','아래쪽 팔뼈(새끼 쪽)','bone','upper','forearm',B,true,'팔꿈치와 손목 사이의 새끼손가락 쪽 팔뼈예요.','g_arm_bone','자뼈','팔꿈치의 단단한 부분을 만들어요.'],
['hand','손뼈','bone','upper','forearm',B,true,'여러 개의 작은 뼈가 모여 손의 형태를 만들고 지탱해요.','g_arm_bone','손뼈','손목뼈·손허리뼈·손가락뼈로 이루어져 있어요.'],
['pectoralis','가슴 앞쪽 근육','muscle','upper','torso',R,true,'가슴 앞쪽의 넓은 근육이에요. 팔을 앞으로 모을 때 쓰여요.','g_chest_muscle','큰가슴근',''],
['rectus_abdominis','배 앞쪽 근육','muscle','upper','torso',R,true,'배 앞쪽의 근육이에요. 몸통을 구부리고 바른 자세를 유지해요.','g_abdomen_muscle','배곧은근',''],
['external_oblique','배 옆쪽 근육','muscle','upper','torso',0xaa6f58,true,'배 옆쪽의 넓은 근육이에요. 몸통을 돌리거나 구부릴 때 쓰여요.','g_abdomen_muscle','배바깥빗근',''],
['latissimus','등 아래쪽 근육','muscle','upper','torso',0x8b6570,true,'등 아래쪽의 넓은 근육이에요. 뒷면에서 잘 관찰할 수 있어요.','g_chest_muscle','넓은등근',''],
['trapezius','목·등 위쪽 근육','muscle','upper','torso',0xad7663,true,'목 뒤와 등 위쪽에 있어 어깨를 들어 올리고 지탱해요.','g_chest_muscle','등세모근',''],
['serratus','가슴 옆쪽 근육','muscle','upper','torso',0xb5836c,true,'갈비뼈 옆쪽에서 어깨뼈로 이어져 팔을 앞으로 밀 때 쓰여요.','g_chest_muscle','앞톱니근',''],
['neck','목 근육','muscle','upper','torso',R,true,'목 옆쪽에 있어 고개를 돌리거나 구부릴 때 쓰여요.','g_face_muscle','목빗근',''],
['face','얼굴 씹는 근육','muscle','upper','torso',R,true,'턱을 움직여 음식을 씹을 때 쓰이는 얼굴 근육이에요.','g_face_muscle','관자근·깨물근',''],
['deltoid','어깨 근육','muscle','upper','shoulder',R,true,'어깨를 감싸고 있어 팔을 들어 올릴 때 쓰여요.','g_arm_muscle','어깨세모근',''],
['biceps_brachii','위팔 안쪽 근육','muscle','upper','arm',R,true,'위팔 안쪽에 있어요. 팔을 구부릴 때 길이가 줄어들고 볼록해지며 팔뼈를 당겨요.','g_arm_muscle','','팔을 펼 때는 길이가 늘어나고 평평해져요.'],
['triceps_brachii','위팔 바깥쪽 근육','muscle','upper','arm',U,true,'위팔 바깥쪽에 있어요. 팔을 펼 때 길이가 줄어들며 팔뼈를 당겨요.','g_arm_muscle','','팔을 구부릴 때는 길이가 늘어나고 평평해져요.'],
['brachialis','위팔 안쪽 깊은 근육','muscle','upper','arm',0x9e6258,true,'위팔 안쪽 근육 아래에서 팔을 구부리는 일을 도와요.','g_arm_muscle','위팔근',''],
['brachioradialis','팔꿈치를 구부리는 아래팔 근육','muscle','upper','forearm',0xab7963,true,'팔꿈치를 지나 아래팔로 이어져 팔을 구부리는 데 도움을 줘요.','g_arm_muscle','위팔노근',''],
['flexor_carpi_radialis','손목을 구부리는 근육','muscle','upper','forearm',0xb17d67,true,'아래팔에서 손목 쪽으로 이어져 손목을 구부릴 때 쓰여요.','g_arm_muscle','손목굽힘근',''],
['femur','허벅지 다리뼈','bone','lower','thigh',B,true,'골반과 무릎 사이의 길고 튼튼한 다리뼈예요. 몸을 지탱해요.','g_leg_bone','넙다리뼈','우리 몸에서 가장 길고 단단한 뼈예요.'],
['patella','무릎뼈','bone','lower','thigh',B,true,'무릎 앞쪽의 작은 뼈로 무릎 관절을 보호해요.','g_leg_bone','무릎뼈','다리 근육의 힘이 잘 전달되도록 도와요.'],
['tibia','종아리 안쪽 다리뼈','bone','lower','shin',B,true,'종아리 안쪽의 굵은 다리뼈로 몸무게를 지탱해요.','g_leg_bone','정강뼈',''],
['fibula','종아리 바깥쪽 다리뼈','bone','lower','shin',B,true,'종아리 바깥쪽의 가늘고 긴 다리뼈로 다리 형태를 만들어요.','g_leg_bone','종아리뼈',''],
['foot','발뼈','bone','lower','shin',B,true,'여러 작은 뼈가 모여 발의 형태를 만들고 몸을 지탱해요.','g_leg_bone','발뼈','발목·발등·발가락 뼈들이 걷기를 도와요.'],
['gluteus','엉덩이 근육','muscle','lower','torso',0x9e6470,true,'엉덩이의 큰 근육으로 일어서거나 다리를 움직일 때 쓰여요.','g_leg_muscle','볼기근',''],
['quads','허벅지 앞쪽 근육','muscle','lower','thigh',R,true,'허벅지 앞쪽에 있어요. 무릎을 펼 때 길이가 줄어들며 다리뼈를 당겨요.','g_leg_muscle','','무릎을 구부릴 때는 길이가 늘어나고 평평해져요.'],
['hamstrings','허벅지 뒤쪽 근육','muscle','lower','thigh',U,true,'허벅지 뒤쪽에 있어요. 무릎을 구부릴 때 길이가 줄어들고 볼록해지며 다리뼈를 당겨요.','g_leg_muscle','','무릎을 펼 때는 길이가 늘어나고 평평해져요.'],
['sartorius','허벅지 빗근','muscle','lower','thigh',0xaa7b64,true,'허벅지를 비스듬히 가로지르는 길고 가느다란 근육이에요.','g_leg_muscle','넙다리빗근',''],
['calf','종아리 뒤쪽 근육','muscle','lower','shin',0x9f6871,true,'종아리 뒤쪽에 있어 발뒤꿈치를 들어 올릴 때 쓰여요.','g_leg_muscle','장딴지근·가자미근',''],
['shin','종아리 앞쪽 근육','muscle','lower','shin',R,true,'종아리 앞쪽에서 발끝을 들어 올릴 때 쓰여요.','g_leg_muscle','앞정강근','']
];

const CORE_PARTS=rows.map(([id,label,tissue,region,segment,color,pair,description,group,academic,moreInfo])=>({
  id,label,tissue,region,segment,color,pair,description,group,academic,moreInfo,url:`./models/body/${id}.glb`
}));
const zoneFor=p=>['skull','face','neck'].includes(p.id)?'head':['pelvis','sacrum','gluteus'].includes(p.id)?'pelvis':p.id==='hand'?'hands':p.id==='foot'?'feet':['arm','forearm','shoulder'].includes(p.segment)?'arms':['thigh','shin'].includes(p.segment)?'legs':'trunk';
const groupForAtlas=p=>{
  if(p.zone==='head')return 'g_face_muscle';
  if(p.zone==='arms'||p.zone==='hands')return 'g_arm_muscle';
  if(p.zone==='pelvis'||p.zone==='legs'||p.zone==='feet')return 'g_leg_muscle';
  if(p.id.includes('abdomen')||p.id.includes('oblique')||p.id.includes('pyramidalis')||p.id.includes('quadratus'))return 'g_abdomen_muscle';
  return 'g_chest_muscle';
};
export const PARTS=[
  ...CORE_PARTS.map(p=>({...p,zone:zoneFor(p),detail:false})),
  ...ATLAS_PARTS.map(p=>({...p,group:groupForAtlas(p),academic:p.english||''}))
];
export const ZONES={head:'머리·목',trunk:'몸통',arms:'팔',hands:'손',pelvis:'골반·엉덩이',legs:'다리',feet:'발'};
export const REGIONS={
  head:{title:'얼굴·목',center:1.49,height:.46,width:.3,hint:'얼굴 근육과 목 근육을 확대해 관찰해요. 카메라에서는 얼굴을 따로 추적해요.'},
  upper:{title:'상반신',center:1.17,height:1.17,width:.82,hint:'머리뼈·갈비뼈·척추뼈·팔뼈와 근육을 함께 관찰해요.'},
  lower:{title:'하반신',center:.48,height:1.12,width:.6,hint:'골반에서 발까지, 몸을 지탱하는 다리뼈와 다리 근육을 관찰해요.'},
  full:{title:'전신',center:.83,height:1.92,width:.82,hint:'머리부터 발까지 우리 몸의 뼈와 근육을 한눈에 관찰해요.'}
};
export const inRegion=(p,r)=>r==='head'?p.zone==='head':r==='full'||p.region===r||p.region==='both';
export const renderParts=(r,detail,zones)=>PARTS.filter(p=>inRegion(p,r)&&(!p.detail||detail)&&zones.has(p.zone));
export function jointWeights(part,y){if(part.segment==='torso')return [1,0];if(part.tissue==='bone')return [1,0];if(part.segment==='shoulder')return [Math.max(0,Math.min(1,(1.35-y)/.12)),0];const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};if(part.segment==='arm')return [smooth(1.015,1.11,y),1-smooth(1.015,1.11,y)];if(part.segment==='forearm')return [smooth(1.015,1.11,y),1-smooth(1.015,1.11,y)];if(part.segment==='thigh')return [smooth(.38,.47,y),1-smooth(.38,.47,y)];return [0,1]}
