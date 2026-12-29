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
  highScore: 70,

  // 위험 신호(레드 플래그) 목록. level은 셋 중 하나입니다.
  //   emergency 멈추고 바로 응급실 / doctor 멈추고 진료 / caution 주의
  redFlags: [
    { id: 'bladder',  level: 'emergency', text: '소변·대변을 보기 어렵거나 새고, 또는 사타구니·엉덩이 안쪽 감각이 둔하다' },
    { id: 'weakness', level: 'emergency', text: '다리 힘이 갑자기 또는 점점 빠진다 (발목이 안 들려 발이 끌리는 것 포함)' },
    { id: 'both',     level: 'emergency', text: '양쪽 다리가 함께 저리거나 힘이 빠진다' },
    { id: 'clot',     level: 'emergency', text: '한쪽 종아리가 붓고 뜨겁고 아프다 (숨이 차거나 가슴이 아프면 바로 119)' },
    { id: 'injury',   level: 'emergency', text: '크게 넘어지거나 부딪힌 뒤 아프고, 발을 딛기 어렵다' },
    { id: 'systemic', level: 'doctor',    text: '열이 나거나 이유 없이 살이 빠졌거나 암을 앓은 적이 있는데, 허리·다리가 아프다' },
    { id: 'night',    level: 'doctor',    text: '가만히 쉬어도, 밤에 누워 있어도 통증이 줄지 않는다' },
    { id: 'tingle',   level: 'caution',   text: '스트레칭할 때 찌릿하거나 저리다' },
    { id: 'linger',   level: 'caution',   text: '스트레칭이 끝난 뒤에도 저림이나 통증이 남는다' },
    { id: 'history',  level: 'caution',   text: '최근 허리·다리를 다쳤거나 수술했다, 또는 디스크·협착증 진단을 받았다' },
  ],

  nerves: [
    { id: 'saphenous', name: '복재신경', color: '#257de0', factors: [
      { angle: 'hip',  from: 20, to: -20, weight: 0.5 },
      { angle: 'knee', from: 90, to: 0,   weight: 0.5 },
    ]},
    // 대퇴신경은 허벅지 앞쪽을 지나므로 복재신경과 반대로 무릎을 "굽힐 때" 당겨집니다.
    { id: 'femoral', name: '대퇴신경', color: '#00b894', dashed: true, factors: [
      { angle: 'hip',  from: 20, to: -20, weight: 0.5 },
      { angle: 'knee', from: 0,  to: 120, weight: 0.5 },
    ]},
    { id: 'sciatic', name: '좌골신경', color: '#f47230', factors: [
      { angle: 'hip',   from: 0,  to: 90, weight: 0.4 },
      { angle: 'knee',  from: 90, to: 0,  weight: 0.4 },
      { angle: 'ankle', from: 0,  to: 20, weight: 0.2 },
    ]},
    { id: 'tibial', name: '경골신경', color: '#f2a600', dashed: true, factors: [
      { angle: 'hip',   from: 0,  to: 90, weight: 0.4 },
      { angle: 'knee',  from: 90, to: 0,  weight: 0.4 },
      { angle: 'ankle', from: 0,  to: 20, weight: 0.2 },
    ]},
    { id: 'peroneal', name: '비골신경', color: '#ee7fac', factors: [
      { angle: 'ankle',     from: 0, to: -45, weight: 0.6 },
      { angle: 'inversion', from: 0, to: 30,  weight: 0.4 },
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
