/*
 * 신경·근육 당김 규칙 — 숫자를 고치고 저장한 뒤 브라우저를 새로고침하면 바로 적용됩니다.
 *
 * 각도 이름 (단위: 도)
 *   hip       엉덩이  +면 앞으로 굽힘, -면 뒤로 폄
 *   knee      무릎    0이면 쭉 편 상태, 커질수록 굽힘
 *   ankle     발목    +면 발등 당김, -면 발끝 폄
 *   inversion 발 안쪽 돌림   (옆 영상으로는 못 재서 화면에서 직접 입력)
 *   abduction 다리 옆으로 벌림 (옆 영상으로는 못 재서 화면에서 직접 입력)
 *
 * 규칙 한 줄 읽는 법:  { angle: 'knee', from: 90, to: 0, weight: 0.5 }
 *   무릎이 90도면 0점, 0도면 만점. 그 사이는 비례. weight는 전체에서 차지하는 비중.
 *   (weight의 합은 1이 되게 해 주세요. 그래야 최고점이 100입니다.)
 */
window.STRETCH_RULES = {
  // 발뒤꿈치→발끝 선이 정강이와 정확히 90도가 아닐 수 있어 더해 주는 보정값.
  // 편하게 서 있는데 발목이 +8도로 나오면 -8 을 넣으세요.
  ankleOffset: 0,

  // 그래프에서 노란 배경으로 표시할 "같이 올라가는 구간".
  // 두 신경이 모두 seconds초 사이에 points점 이상 올라가면 표시합니다.
  compare: { nerves: ['saphenous', 'sciatic'], seconds: 0.8, points: 6 },

  // 신경 점수가 이 값 이상이면 "많이 당겨짐"으로 알립니다. (의학 기준이 아니라 이 도구의 눈금)
  highScore: 75,

  // 운동 분석: 횟수, 슬라이더/텐셔너 구분, 경고
  exercise: {
    focus: 'saphenous',        // 처음에 고를 신경
    rangeLimit: 15,            // 내 움직임 한도(도). 화면에서 바꿀 수 있음
    rangeSteps: [1, 1.5, 2],   // 한도의 몇 배를 넘으면 노랑 / 주황 / 빨강
    riseSteps: [10, 20, 30],   // 같이 지켜보는 신경(watch)이 몇 점 오르면 노랑 / 주황 / 빨강
    window: 4,                 // 최근 몇 초의 움직임을 볼지
    maxSpeed: 200,             // 1초에 이보다 많은 각도(도)가 바뀌면 잘못 잡은 것으로 보고 뺌
    minMove: 6,                // 이보다 작은 흔들림(도)은 횟수로 세지 않음
    // 한 관절이 당긴 만큼 다른 관절이 얼마나 풀어 줬는지의 비율
    sliderRatio: 0.35,         // 이 이상 풀어 주면 슬라이더
    tensionerRatio: 0.2,       // 이보다 덜 풀어 주면 텐셔너 (사이는 섞임)
  },

  // 정면 폼롤러: 골반이 움직인 거리(몸 크기의 %)로 횟수를 세고, 어깨선과 골반선의 어긋남을 본다. 모두 어림한 값
  front: {
    joints: ['slideX', 'slideY'], factors: [],
    wide: [0.35, 0.45],   // 어깨 너비가 몸 크기의 이 비율을 넘으면 정면으로 봄 (정면이던 것은 앞 숫자까지 정면으로 유지)
    bend: [15, 25, 35],   // 몸통이 몇 도 꺾이면 노랑 / 주황 / 빨강
    minMove: 8,           // 몸 크기의 몇 % 이상 움직여야 민 것으로 셀지
    maxSpeed: 300,        // 1초에 이보다 많이(%) 움직이면 잘못 잡은 것으로 봄
    fast: 3,              // 한 번 왕복이 이보다 짧으면(초) 빠르다고 알림
  },

  // 운동 시작: wait초 기다린 뒤 hold초 동안 서 있는 자세를 재서 그 자세를 0도로 삼는다
  baseline: {
    wait: 5,
    hold: 2,
    giveUp: 20, // 다리가 안 보이면 몇 초까지 더 찾아볼지
    still: 6,   // 재는 동안 이보다 많이(도) 움직였으면 0도를 맞추지 않음
    max: 12,    // 이보다 크게(도) 어긋나 있으면 똑바로 선 자세가 아닌 것으로 보고 맞추지 않음
  },

  // 위험 신호(레드 플래그) 목록. level은 셋 중 하나입니다.
  //   emergency 멈추고 바로 응급실 / doctor 멈추고 진료 / caution 주의
  redFlags: [
    { id: 'bladder',  level: 'emergency', text: '소변·대변을 보기 어렵거나 새고, 또는 사타구니·엉덩이 안쪽 감각이 둔하다' },
    { id: 'weakness', level: 'emergency', text: '다리 힘이 갑자기 또는 점점 빠진다 (발목이 안 들려 발이 끌리는 것 포함)' },
    { id: 'both',     level: 'emergency', text: '전에 없던 저림이나 힘 빠짐이 양쪽 다리에 함께 새로 생겼다 (원래 있던 증상이면 체크하지 않기)' },
    { id: 'clot',     level: 'emergency', text: '한쪽 종아리가 붓고 뜨겁고 아프다 (숨이 차거나 가슴이 아프면 바로 119)' },
    { id: 'injury',   level: 'emergency', text: '크게 넘어지거나 부딪힌 뒤 아프고, 발을 딛기 어렵다' },
    { id: 'systemic', level: 'doctor',    text: '열이 나거나 이유 없이 살이 빠졌거나 암을 앓은 적이 있는데, 허리·다리가 아프다' },
    { id: 'night',    level: 'doctor',    text: '가만히 쉬어도, 밤에 누워 있어도 통증이 줄지 않는다' },
    { id: 'tingle',   level: 'caution',   text: '스트레칭할 때 찌릿하거나 저리다' },
    { id: 'linger',   level: 'caution',   text: '스트레칭이 끝난 뒤에도 저림이나 통증이 남는다' },
    { id: 'history',  level: 'caution',   text: '최근 허리·다리를 다쳤거나 수술했다, 또는 디스크·협착증 진단을 받았다' },
  ],

  // watch:   이 신경을 운동할 때 같이 당겨지면 안 되는 신경
  // forward: 다리가 몸 앞으로 몇 도 넘어가면 노랑 / 주황 / 빨강
  nerves: [
    // [근거 약함] 복재신경을 직접 잰 연구는 찾지 못함. 엉덩이를 뒤로 펼 때 당겨진다는 데는 임상 자료들이 같음.
    // 무릎은 자료마다 달라서(펼 때 / 굽힐 때) 두 가지를 다 두고 화면에서 고른다.
    // 똑바로 서 있을 때(모두 0도)가 "많이 당겨짐"이 되지 않도록 엉덩이는 0도부터 센다.
    { id: 'saphenous', name: '복재신경', color: '#257de0', watch: 'sciatic', forward: [5, 12, 20], factors: [
      { angle: 'hip',  from: 0,  to: -30, weight: 0.4 },
      { angle: 'knee', from: 90, to: 0,   weight: 0.6 },
    ], alt: [   // 무릎을 굽힐 때 당겨진다고 볼 때
      { angle: 'hip',  from: 0,  to: -30, weight: 0.4 },
      { angle: 'knee', from: 0,  to: 120, weight: 0.6 },
    ]},
    // [방향은 근거 있음, 비중은 어림] 무릎을 굽힐 때 신경이 움직임(초음파). 복재신경의 '펼 때' 규칙과 반대
    { id: 'femoral', name: '대퇴신경', color: '#00b894', dashed: true, watch: 'sciatic', forward: [5, 12, 20], factors: [
      { angle: 'hip',  from: 0,  to: -30, weight: 0.4 },
      { angle: 'knee', from: 0,  to: 120, weight: 0.6 },
    ]},
    // [방향은 근거 있음, 비중은 어림]
    { id: 'sciatic', name: '좌골신경', color: '#f47230', factors: [
      { angle: 'hip',   from: 0,  to: 90, weight: 0.4 },
      { angle: 'knee',  from: 90, to: 0,  weight: 0.4 },
      { angle: 'ankle', from: 0,  to: 20, weight: 0.2 },
    ]},
    // [방향은 근거 있음, 비중은 연구 숫자에서 어림] 발목 근처에서는 발등 당김의 몫이 크다:
    // 발등 당김만으로 약 3.9%, 다리 들어 올리기 전체로 약 8% 늘어남 → 절반 정도로 잡음
    { id: 'tibial', name: '경골신경', color: '#f2a600', dashed: true, factors: [
      { angle: 'hip',   from: 0,  to: 90, weight: 0.25 },
      { angle: 'knee',  from: 90, to: 0,  weight: 0.25 },
      { angle: 'ankle', from: 0,  to: 20, weight: 0.5 },
    ]},
    // [비중까지 근거 있음] 얕은비골신경 시신 연구: 발끝 폄 59%, 안쪽 돌림 33%, 나머지 약 8%
    { id: 'peroneal', name: '비골신경', color: '#ee7fac', factors: [
      { angle: 'ankle',     from: 0, to: -45, weight: 0.59 },
      { angle: 'inversion', from: 0, to: 30,  weight: 0.33 },
      { angle: 'hip',       from: 0, to: 90,  weight: 0.08 },
    ]},
  ],

  muscles: [
    { id: 'hamstring', name: '햄스트링(허벅지 뒤)', factors: [
      { angle: 'hip',  from: 0,  to: 90, weight: 0.5 },
      { angle: 'knee', from: 90, to: 0,  weight: 0.5 },
    ]},
    { id: 'calf', name: '종아리', factors: [
      { angle: 'ankle', from: -10, to: 20, weight: 0.7 },
      { angle: 'knee',  from: 90,  to: 0,  weight: 0.3 },
    ]},
    { id: 'quadriceps', name: '대퇴사두근(허벅지 앞)', factors: [
      { angle: 'knee', from: 0,  to: 130, weight: 0.6 },
      { angle: 'hip',  from: 20, to: -20, weight: 0.4 },
    ]},
    { id: 'adductor', name: '내전근(허벅지 안쪽)', factors: [
      { angle: 'abduction', from: 0, to: 45, weight: 1 },
    ]},
  ],
};
