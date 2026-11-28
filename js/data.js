/* ============================================================
   TechMatch — 시연용 기준 데이터 (demo seed)
   실제 서비스에서는 이 데이터가 서버/DB에서 내려옵니다.
   ============================================================ */
window.TM = window.TM || {};

TM.STORAGE_KEY = "techmatch.state.v2";

/* ---------- 기술분야 (대분류) ---------- */
TM.fields = [
  { id: "surface",  label: "표면처리·코팅",    short: "표면처리" },
  { id: "joining",  label: "접합·용접",        short: "접합" },
  { id: "material", label: "소재·금속",        short: "소재" },
  { id: "thermal",  label: "열·유체",          short: "열유체" },
  { id: "machining",label: "정밀가공",         short: "정밀가공" },
  { id: "molding",  label: "사출·금형",        short: "사출금형" },
  { id: "vision",   label: "머신비전·AI검사",  short: "비전검사" },
  { id: "sensor",   label: "센서·계측",        short: "센서" },
  { id: "smart",    label: "스마트팩토리·예지보전", short: "예지보전" },
  { id: "robot",    label: "로봇·자동화",      short: "로봇" },
  { id: "battery",  label: "이차전지",         short: "이차전지" },
  { id: "env",      label: "환경·수처리",      short: "수처리" },
  { id: "power",    label: "전력전자·구동",    short: "전력전자" },
  { id: "am",       label: "적층제조(3D프린팅)", short: "적층제조" },
  { id: "bio",      label: "바이오·의료",      short: "바이오" }
];
TM.fieldLabel = function (id) {
  var f = TM.fields.filter(function (x) { return x.id === id; })[0];
  return f ? f.label : id;
};

/* ---------- 업종 → 기술분야 연관도 ---------- */
TM.industryFieldMap = {
  "자동차부품":   { surface: .9, joining: .8, material: .7, machining: .7, vision: .6, molding: .6 },
  "이차전지":     { battery: 1.0, thermal: .9, joining: .8, material: .7, vision: .7, smart: .6 },
  "전자부품":     { vision: .9, sensor: .8, smart: .8, surface: .6, machining: .5, power: .5 },
  "기계·금속":    { machining: .9, material: .8, surface: .7, joining: .7, robot: .6 },
  "사출·성형":    { molding: 1.0, vision: .8, material: .7, robot: .6, machining: .5 },
  "화학·소재":    { material: .9, surface: .8, env: .7, thermal: .6, bio: .4 },
  "섬유·염색":    { env: .9, material: .7, vision: .6, thermal: .6, surface: .5 },
  "식품·제약":    { vision: .7, bio: .7, env: .6, smart: .6, sensor: .5 },
  "반도체장비":   { machining: .9, sensor: .8, vision: .8, surface: .7, power: .6 },
  "의료기기":     { bio: .9, sensor: .8, material: .7, machining: .6, vision: .5 },
  "조선·해양":    { joining: .9, surface: .8, material: .7, thermal: .6, robot: .5 },
  "건설자재":     { material: .8, thermal: .7, env: .6, surface: .5, molding: .5 }
};

/* ---------- 유사어 클러스터 (키워드 정규화) ---------- */
TM.clusters = [
  { id: "plating",   label: "도금·표면처리",  terms: ["도금", "전기도금", "무전해도금", "무전해", "표면처리", "표면개질", "코팅", "내식", "내식성", "부식", "녹", "피막", "파세팅"] },
  { id: "weld",      label: "용접·접합",      terms: ["용접", "접합", "브레이징", "마찰교반", "이종접합", "확산접합", "납땜", "기밀", "누설", "씰링"] },
  { id: "heat",      label: "열처리",         terms: ["열처리", "소결", "어닐링", "시효", "담금질", "변형", "뒤틀림", "잔류응력"] },
  { id: "material",  label: "소재·합금",      terms: ["소재", "합금", "알루미늄", "경량", "복합재", "다이캐스팅", "주조", "금속", "스테인리스"] },
  { id: "battery",   label: "이차전지",       terms: ["배터리", "이차전지", "리튬", "셀", "모듈", "팩", "bms", "충방전", "전해질"] },
  { id: "thermal",   label: "열관리",         terms: ["열관리", "방열", "냉각", "냉각판", "열전도", "히트싱크", "열교환", "온도제어", "열저항"] },
  { id: "vision",    label: "비전·외관검사",  terms: ["머신비전", "비전", "외관검사", "비전검사", "결함검출", "이미지", "카메라", "딥러닝검사", "외관불량", "스크래치"] },
  { id: "ai",        label: "AI·딥러닝",      terms: ["ai", "인공지능", "딥러닝", "머신러닝", "학습", "뉴럴", "데이터분석"] },
  { id: "molding",   label: "사출·금형",      terms: ["사출", "금형", "성형", "수지", "이형", "웰드라인", "수축", "플라스틱", "금형수명"] },
  { id: "robot",     label: "로봇·자동화",    terms: ["로봇", "협동로봇", "자동화", "핸들링", "픽앤플레이스", "그리퍼", "반복정밀도", "위치결정"] },
  { id: "smart",     label: "스마트팩토리·예지보전", terms: ["스마트팩토리", "예지보전", "고장예측", "설비진단", "진동", "iot", "데이터수집", "모니터링", "설비", "phm"] },
  { id: "sensor",    label: "센서·계측",      terms: ["센서", "계측", "측정", "가스센서", "mems", "계량", "정밀측정", "비파괴", "ndt"] },
  { id: "env",       label: "환경·수처리",    terms: ["수처리", "폐수", "정수", "멤브레인", "막분리", "재이용", "슬러지", "탈탄소", "친환경", "재활용", "탄소중립"] },
  { id: "machining", label: "정밀가공",       terms: ["정밀가공", "cnc", "초정밀", "연삭", "절삭", "가공", "치수", "공차", "표면조도"] },
  { id: "am",        label: "적층제조",       terms: ["3d프린팅", "적층제조", "am", "금속프린팅", "slm", "프린팅"] },
  { id: "power",     label: "전력전자",       terms: ["전력전자", "인버터", "컨버터", "모터제어", "구동", "전력변환"] },
  { id: "bio",       label: "바이오·의료",    terms: ["바이오", "의료", "진단", "바이오센서", "항체", "임상", "의료기기"] }
];

/* ---------- 전문가 승인 심사 기준 (가중치 합계 100) ---------- */
TM.approvalChecklist = [
  { key: "career",     label: "기술이전·공정 실무 경력 5년 이상",       weight: 20, required: true },
  { key: "credential", label: "관련 학위 또는 기술사 자격 보유",         weight: 20, required: true },
  { key: "cases",      label: "수요진단 수행 실적 20건 이상",            weight: 15, required: true },
  { key: "education",  label: "기술이전거래 전문교육 이수(최근 3년)",    weight: 15, required: true },
  { key: "conflict",   label: "이해충돌·겸직 신고서 제출",               weight: 10, required: true },
  { key: "nda",        label: "비밀유지서약서(NDA) 제출",                weight: 10, required: true },
  { key: "documents",  label: "경력증명·자격증 원본 확인",               weight: 10, required: true }
];

/* 심사 항목 판정 상태 */
TM.checkStates = [
  { key: "pass",    label: "적합",    cls: "badge--ok" },
  { key: "fail",    label: "부적합",  cls: "badge--risk" },
  { key: "pending", label: "미확인",  cls: "badge--outline" }
];

/* 전문가 승인 상태 */
TM.expertStatus = {
  "승인완료": { cls: "badge--ok",     desc: "진단 배정 가능" },
  "심사중":   { cls: "badge--warn",   desc: "서류 심사 진행 중" },
  "보완요청": { cls: "badge--brand",  desc: "추가 서류 제출 필요" },
  "반려":     { cls: "badge--risk",   desc: "승인 기준 미충족" },
  "갱신대기": { cls: "badge--warn",   desc: "승인 유효기간 만료 — 재심사 필요" }
};

/* ---------- 승인 유효기간 ---------- */
TM.APPROVAL_MONTHS = 24;       /* 승인 유효기간 2년 */
TM.RENEWAL_WARN_DAYS = 60;     /* 만료 60일 전부터 갱신 권고 */

/* ---------- 역할 (권한 분리) ---------- */
/* 실제 서비스에서는 로그인 세션·조직 권한으로 결정되며,
   이 데모에서는 역할 전환기로 화면 권한을 시뮬레이션합니다. */
TM.roles = [
  { id: "reviewer", label: "심사위원",   desc: "전문가 승인 심사·유효기간 갱신 심사", can: ["review", "assign", "report"] },
  { id: "manager",  label: "운영 관리자", desc: "전문가 배정·진단 리포트·계약 트랙 관리", can: ["assign", "report", "contract"] },
  { id: "company",  label: "기업 담당자", desc: "진단 신청·품질평가 작성·신청서 제출", can: ["request", "quality", "demand"] },
  { id: "tlo",      label: "대학 TLO",   desc: "공급기술 등록·계약 조건 협의", can: ["supply", "contract"] }
];
TM.roleById = function (id) {
  return TM.roles.filter(function (r) { return r.id === id; })[0] || TM.roles[0];
};
TM.roleCan = function (roleId, action) {
  return (TM.roleById(roleId).can || []).indexOf(action) >= 0;
};

/* 역할별 화면 접근 안내 (승인 심사는 심사위원 전용) */
TM.approvalRoles = ["reviewer"];

function _ck(pass) {
  return { career: pass, credential: pass, cases: pass, education: pass,
           conflict: pass, nda: pass, documents: pass };
}

/* ---------- 전문가 (기술이전거래 전문가) : 프로필 + 승인 이력 ---------- */
TM.experts = [
  {
    id: "EX-01",
    name: "김도현",
    org: "테크매치 수요진단센터",
    title: "수석 기술이전거래 전문가",
    field: "표면처리·소재",
    fields: ["surface", "material", "env"],
    expertise: ["전기도금", "무전해 코팅", "내식성", "열처리", "폐수 저감"],
    career: 17, cases: 132, rate: 4.9,
    region: "경기 안산",
    email: "kim.dh@techmatch.demo",
    phone: "010-2841-1204",
    intro: "자동차 부품 표면처리 라인 12년 운영 후 기술이전 진단 5년. 도금·코팅 공정 원가와 품질을 동시에 다루는 과제를 주로 수행했습니다.",
    certifications: [
      { name: "기술이전거래사", issuer: "한국기술거래사회", year: "2019", no: "TR-2019-0412" },
      { name: "표면처리기술사", issuer: "한국산업인력공단", year: "2021", no: "PS-2021-0877" }
    ],
    documents: [
      { name: "경력증명서_김도현.pdf", size: "184 KB", kind: "경력", verified: true },
      { name: "자격증_기술이전거래사.pdf", size: "96 KB", kind: "자격", verified: true },
      { name: "비밀유지서약서_김도현.pdf", size: "72 KB", kind: "서약", verified: true },
      { name: "교육이수증_기술사업화.pdf", size: "110 KB", kind: "교육", verified: true }
    ],
    status: "승인완료",
    appliedAt: "2024-11-04",
    approvedAt: "2024-12-02",
    review: {
      score: 100, reviewer: "박정우 심사위원", reviewedAt: "2024-12-02",
      note: "경력·자격·실적 모두 기준을 상회. 표면처리 분야 진단 리드로 배정 적합.",
      checklist: _ck("pass")
    },
    history: [
      { date: "2024-11-04", action: "프로필 등록", by: "김도현", note: "서류 4건 첨부" },
      { date: "2024-11-20", action: "서류 심사", by: "박정우 심사위원", note: "경력증명·자격 원본 확인 완료" },
      { date: "2024-12-02", action: "승인", by: "박정우 심사위원", note: "종합 100점" }
    ]
  },
  {
    id: "EX-02",
    name: "박선영",
    org: "테크매치 수요진단센터",
    title: "책임 기술이전거래 전문가",
    field: "이차전지·열관리",
    fields: ["battery", "thermal", "material"],
    expertise: ["브레이징", "이종접합", "냉각판", "열저항", "기밀 신뢰성"],
    career: 12, cases: 88, rate: 4.8,
    region: "충남 아산",
    email: "park.sy@techmatch.demo",
    phone: "010-3317-8825",
    intro: "배터리 모듈 열관리·접합 공정 진단 전문. 셀 메이커 협력사를 대상으로 열사이클 신뢰성 과제를 다수 수행했습니다.",
    certifications: [
      { name: "기술이전거래사", issuer: "한국기술거래사회", year: "2021", no: "TR-2021-0233" }
    ],
    documents: [
      { name: "경력증명서_박선영.pdf", size: "162 KB", kind: "경력", verified: true },
      { name: "자격증_기술이전거래사.pdf", size: "88 KB", kind: "자격", verified: true },
      { name: "비밀유지서약서_박선영.pdf", size: "70 KB", kind: "서약", verified: true }
    ],
    status: "승인완료",
    appliedAt: "2025-01-13",
    approvedAt: "2025-02-06",
    review: {
      score: 100, reviewer: "박정우 심사위원", reviewedAt: "2025-02-06",
      note: "이차전지 열관리 분야 실적 우수. 교육 이수증은 보완 제출 후 확인.",
      checklist: _ck("pass")
    },
    history: [
      { date: "2025-01-13", action: "프로필 등록", by: "박선영", note: "서류 3건 첨부" },
      { date: "2025-02-06", action: "승인", by: "박정우 심사위원", note: "종합 100점" }
    ]
  },
  {
    id: "EX-03",
    name: "이준호",
    org: "테크매치 수요진단센터",
    title: "수석 기술이전거래 전문가",
    field: "스마트팩토리·로봇",
    fields: ["smart", "robot", "power"],
    expertise: ["예지보전", "설비진단", "협동로봇 셀", "데이터 수집 체계", "MES 연동"],
    career: 14, cases: 104, rate: 4.9,
    region: "경기 부천",
    email: "lee.jh@techmatch.demo",
    phone: "010-5520-4471",
    intro: "스마트공장 구축 8년, 자동화 셀 설계 6년. 데이터 수집 체계가 없는 기업의 예지보전 과제를 단계 설계로 재정의합니다.",
    certifications: [
      { name: "기술이전거래사", issuer: "한국기술거래사회", year: "2018", no: "TR-2018-0190" },
      { name: "스마트팩토리 전문가", issuer: "한국산업기술진흥원", year: "2022", no: "SF-2022-1103" }
    ],
    documents: [
      { name: "경력증명서_이준호.pdf", size: "178 KB", kind: "경력", verified: true },
      { name: "자격증_기술이전거래사.pdf", size: "92 KB", kind: "자격", verified: true },
      { name: "비밀유지서약서_이준호.pdf", size: "68 KB", kind: "서약", verified: true },
      { name: "이해충돌신고서_이준호.pdf", size: "54 KB", kind: "신고", verified: true }
    ],
    status: "승인완료",
    appliedAt: "2024-10-21",
    approvedAt: "2024-11-15",
    review: {
      score: 100, reviewer: "한지수 심사위원", reviewedAt: "2024-11-15",
      note: "자동화·예지보전 양쪽 실적 보유. 진단 리포트 품질 우수.",
      checklist: _ck("pass")
    },
    history: [
      { date: "2024-10-21", action: "프로필 등록", by: "이준호", note: "서류 4건 첨부" },
      { date: "2024-11-15", action: "승인", by: "한지수 심사위원", note: "종합 100점" }
    ]
  },
  {
    id: "EX-04",
    name: "최민지",
    org: "테크매치 수요진단센터",
    title: "선임 기술이전거래 전문가",
    field: "머신비전·AI",
    fields: ["vision", "sensor", "smart"],
    expertise: ["외관검사", "딥러닝 검사", "소량 다품종", "조명 설계", "판정 기준 표준화"],
    career: 9, cases: 61, rate: 4.7,
    region: "인천 남동",
    email: "choi.mj@techmatch.demo",
    phone: "010-6614-2290",
    intro: "머신비전 검사 시스템 도입 컨설팅 6년. 작업자 육안검사를 대체하는 과제에서 판정 기준 표준화를 담당합니다.",
    certifications: [
      { name: "기술이전거래사", issuer: "한국기술거래사회", year: "2022", no: "TR-2022-0551" }
    ],
    documents: [
      { name: "경력증명서_최민지.pdf", size: "146 KB", kind: "경력", verified: true },
      { name: "자격증_기술이전거래사.pdf", size: "84 KB", kind: "자격", verified: true },
      { name: "비밀유지서약서_최민지.pdf", size: "66 KB", kind: "서약", verified: true }
    ],
    status: "승인완료",
    appliedAt: "2025-03-02",
    approvedAt: "2025-03-24",
    review: {
      score: 100, reviewer: "한지수 심사위원", reviewedAt: "2025-03-24",
      note: "경력 기준 충족, 비전 분야 실적 확인. 단독 진단 배정 가능.",
      checklist: _ck("pass")
    },
    history: [
      { date: "2025-03-02", action: "프로필 등록", by: "최민지", note: "서류 3건 첨부" },
      { date: "2025-03-24", action: "승인", by: "한지수 심사위원", note: "종합 100점" }
    ]
  },
  {
    id: "EX-05",
    name: "정하람",
    org: "한국산업기술컨설팅(외부)",
    title: "수석 컨설턴트",
    field: "환경·수처리",
    fields: ["env", "surface", "thermal"],
    expertise: ["폐수 재이용", "막분리", "슬러지 저감", "공정수 순환"],
    career: 8, cases: 34, rate: 0,
    region: "대전 유성",
    email: "jung.hr@example.com",
    phone: "010-7723-5518",
    intro: "염색·도금 폐수 처리 설비 설계 8년. 공정수 재이용률 개선 과제를 주로 수행했습니다.",
    certifications: [
      { name: "수질환경기사", issuer: "한국산업인력공단", year: "2018", no: "WQ-2018-3341" }
    ],
    documents: [
      { name: "경력증명서_정하람.pdf", size: "152 KB", kind: "경력", verified: false },
      { name: "자격증_수질환경기사.pdf", size: "86 KB", kind: "자격", verified: false }
    ],
    status: "심사중",
    appliedAt: "2026-11-21",
    approvedAt: "",
    review: {
      score: 0, reviewer: "", reviewedAt: "",
      note: "교육 이수증과 NDA 서약서가 아직 제출되지 않았습니다.",
      checklist: {
        career: "pass", credential: "pass", cases: "pass",
        education: "fail", conflict: "pass", nda: "fail", documents: "pending"
      }
    },
    history: [
      { date: "2026-11-21", action: "프로필 등록", by: "정하람", note: "서류 2건 첨부" },
      { date: "2026-11-22", action: "서류 심사 착수", by: "한지수 심사위원", note: "교육 이수증·NDA 미제출 확인" }
    ]
  },
  {
    id: "EX-06",
    name: "문성진",
    org: "프리랜서 기술자문",
    title: "기술자문위원",
    field: "정밀가공·금형",
    fields: ["machining", "molding", "am"],
    expertise: ["초정밀 가공", "금형 설계", "사출 조건", "적층제조"],
    career: 6, cases: 22, rate: 0,
    region: "경남 김해",
    email: "moon.sj@example.com",
    phone: "010-4490-7736",
    intro: "정밀가공 현장 6년. 금형·사출 조건 최적화 자문을 수행하고 있습니다.",
    certifications: [],
    documents: [
      { name: "경력증명서_문성진.pdf", size: "132 KB", kind: "경력", verified: true }
    ],
    status: "보완요청",
    appliedAt: "2026-11-12",
    approvedAt: "",
    review: {
      score: 45, reviewer: "한지수 심사위원", reviewedAt: "2026-11-15",
      note: "경력·실적은 충족하나 자격 요건과 NDA 서약서 보완이 필요합니다.",
      checklist: {
        career: "pass", credential: "fail", cases: "pass",
        education: "pending", conflict: "pending", nda: "fail", documents: "pass"
      }
    },
    history: [
      { date: "2026-11-12", action: "프로필 등록", by: "문성진", note: "서류 1건 첨부" },
      { date: "2026-11-15", action: "보완요청", by: "한지수 심사위원", note: "자격증·NDA 제출 요청" }
    ]
  }
];

/* ---------- 전문가 이해충돌 신고 (기업 자문 겸직) ----------
   승인 심사 항목의 'conflict' 는 신고서 제출 여부만 봅니다.
   실제 배정 가능성은 아래 겸직 목록과 신청 기업을 대조해 판단합니다. */
TM.expertConflicts = {
  "EX-01": [
    { company: "한성정밀(주)", role: "기술자문", since: "2025-03", active: true },
    { company: "대성정공(주)", role: "공정 자문", since: "2024-06", active: false }
  ],
  "EX-03": [
    { company: "우진전자(주)", role: "스마트공장 구축 자문", since: "2026-02", active: true }
  ]
};
TM.conflictsOf = function (expert) {
  if (!expert) return [];
  if (Array.isArray(expert.conflicts)) return expert.conflicts;
  return TM.expertConflicts[expert.id] || [];
};

/* ---------- 진단 신청 (기업 → 전문가 배정 대기) ---------- */
TM.diagRequests = [
  {
    id: "TM-RQ-2026-021",
    company: "대성정공(주)",
    industry: "자동차부품",
    region: "경기 시흥",
    field: "surface",
    keywords: ["도금", "내식성", "피막", "불량"],
    urgency: "긴급",
    preferredDate: "2026-12-05",
    memo: "완성차 품질 클레임이 진행 중이라 2주 내 현장 진단이 필요합니다.",
    status: "배정대기",
    expertId: "",
    requestedAt: "2026-11-24",
    source: "기업 신청"
  },
  {
    id: "TM-RQ-2026-020",
    company: "세진전자(주)",
    industry: "전자부품",
    region: "인천 남동",
    field: "vision",
    keywords: ["외관검사", "딥러닝", "육안검사 대체"],
    urgency: "보통",
    preferredDate: "2026-12-18",
    memo: "검사 인력 8명을 재배치할 계획으로 자동화 타당성 검토를 원합니다.",
    status: "배정완료",
    expertId: "EX-04",
    requestedAt: "2026-11-20",
    source: "기업 신청"
  },
  {
    id: "TM-RQ-2026-019",
    company: "남양화학(주)",
    industry: "화학·소재",
    region: "충남 서산",
    field: "env",
    keywords: ["폐수", "재이용", "슬러지", "방류 규제"],
    urgency: "보통",
    preferredDate: "2027-01-08",
    memo: "방류수 기준 강화 대응. 재이용 설비 투자 판단을 위한 진단 요청.",
    status: "배정대기",
    expertId: "",
    requestedAt: "2026-11-18",
    source: "정부사업 연계"
  }
];

/* ---------- 진단 품질평가 (기업 → 전문가) ----------
   승인은 입구 심사, 품질평가는 유지 심사.
   4개 축 평균이 전문가 평판(rate)에 반영됩니다. */
TM.qualityAxes = [
  { key: "expertise", label: "전문성",         desc: "기술 문제를 정확히 짚어냈는가" },
  { key: "clarity",   label: "리포트 명확성",  desc: "원인과 요구사항이 실행 가능하게 정리되었는가" },
  { key: "process",   label: "진행 관리",      desc: "일정·커뮤니케이션이 원활했는가" },
  { key: "outcome",   label: "실무 기여도",    desc: "진단 결과가 실제 개선에 도움이 되었는가" }
];

TM.qualityReviews = [
  {
    id: "TM-QR-2026-012",
    diagnosisId: "TM-DG-2026-007",
    expertId: "EX-01",
    company: "한성정밀(주)",
    by: "기술연구소장",
    date: "2026-11-24",
    scores: { expertise: 5, clarity: 5, process: 4, outcome: 5 },
    comment: "도금 조건 튜닝으로 접근하던 문제를 피막 설계 교체 과제로 재정의해 준 점이 결정적이었습니다. 후처리 슬러지 저감까지 함께 다뤄 준 것이 실무에 바로 도움이 되었습니다.",
    wouldRecommend: true
  },
  {
    id: "TM-QR-2026-011",
    diagnosisId: "TM-DG-2026-006",
    expertId: "EX-02",
    company: "대영테크(주)",
    date: "2026-11-21",
    scores: { expertise: 5, clarity: 4, process: 5, outcome: 4 },
    comment: "접합 온도와 강도의 상충 구조를 공정 윈도우 관점에서 설명해 주셔서 사내 설득이 수월했습니다. 대안 접합 방식 후보를 폭넓게 제시해 주었습니다.",
    wouldRecommend: true
  },
  {
    id: "TM-QR-2026-010",
    diagnosisId: "TM-DG-2026-005",
    expertId: "EX-03",
    company: "우진전자(주)",
    date: "2026-11-14",
    scores: { expertise: 4, clarity: 4, process: 3, outcome: 4 },
    comment: "데이터 수집 체계를 3단계로 나눠 제시한 로드맵이 유용했습니다. 다만 현장 방문 일정 조율에 시간이 걸렸습니다.",
    wouldRecommend: true
  },
  {
    id: "TM-QR-2026-009",
    diagnosisId: "TM-DG-2026-004",
    expertId: "EX-03",
    company: "삼호기계(주)",
    date: "2026-11-10",
    scores: { expertise: 5, clarity: 4, process: 4, outcome: 5 },
    comment: "로봇 정밀도 문제가 아니라 부품 공급 자세 문제라는 진단이 정확했습니다. 셀 단위 통합 설계 방향을 제시받아 발주 방향을 바꿨습니다.",
    wouldRecommend: true
  }
];

/* ---------- 계약·실시 협의 트랙 ---------- */
TM.contractStages = [
  { key: "nda",      label: "NDA 체결",       desc: "비밀유지 협약 및 기술 자료 교환" },
  { key: "proposal", label: "조건 제안",      desc: "실시권 형태·기술료 조건 제시" },
  { key: "negotiate",label: "조건 협의",      desc: "조정 협의 및 정산 방식 확정" },
  { key: "review",   label: "내부 승인",      desc: "TLO·기업 내부 결재" },
  { key: "signed",   label: "계약 체결",      desc: "실시계약서 서명" }
];
TM.contractStageIndex = function (key) {
  for (var i = 0; i < TM.contractStages.length; i++) {
    if (TM.contractStages[i].key === key) return i;
  }
  return -1;
};

TM.contracts = [
  {
    id: "TM-CT-2026-004",
    demandId: "TM-D-2026-014",
    demandTitle: "고내식·균일 피복 대체 표면처리 공정 도입",
    company: "한성정밀(주)",
    supplyId: "TM-S-2026-031",
    supplyTitle: "무전해 Ni-P/나노세라믹 복합 피막 형성 기술",
    university: "한빛대학교 산학협력단",
    matchScore: 79.9,
    stage: "negotiate",
    startedAt: "2026-11-20",
    ndaAt: "2026-11-21",
    proposalAt: "2026-11-24",
    term: { upfront: 3000, running: 2.0, license: "통상실시권", exclusive: false },
    note: "착수금 3,000만원은 합의. 경상기술료 2.0% → 1.7% 조정 협의 중.",
    history: [
      { date: "2026-11-20", action: "트랙 개설", by: "운영 관리자", note: "1순위 매칭 79.9점 B등급" },
      { date: "2026-11-21", action: "NDA 체결", by: "한빛대 산학협력단", note: "양방향 NDA 서명 완료" },
      { date: "2026-11-24", action: "조건 제안", by: "한빛대 산학협력단", note: "착수금 3,000만원 + 경상기술료 2.0%" }
    ]
  },
  {
    id: "TM-CT-2026-003",
    demandId: "TM-D-2026-010",
    demandTitle: "SMT 라인 비계획 정지 원인 분석 및 예지보전 체계 구축",
    company: "우진전자(주)",
    supplyId: "TM-S-2026-026",
    supplyTitle: "설비 진동·전류 기반 예지보전 플랫폼",
    university: "충북대학교 산학협력단",
    matchScore: 84.2,
    stage: "signed",
    startedAt: "2026-11-02",
    ndaAt: "2026-11-03",
    proposalAt: "2026-11-06",
    term: { upfront: 2000, running: 0, license: "통상실시권", exclusive: false },
    note: "설비 8개 라인 패키지. 계약 체결 완료, 12월 착수 예정.",
    history: [
      { date: "2026-11-02", action: "트랙 개설", by: "운영 관리자", note: "1순위 매칭 84.2점 A등급" },
      { date: "2026-11-03", action: "NDA 체결", by: "충북대 산학협력단", note: "서명 완료" },
      { date: "2026-11-06", action: "조건 제안", by: "충북대 산학협력단", note: "착수금 2,000만원 + 설비당 월 9만원" },
      { date: "2026-11-15", action: "계약 체결", by: "양측 대표", note: "실시계약 체결" }
    ]
  },
  {
    id: "TM-CT-2026-002",
    demandId: "TM-D-2026-009",
    demandTitle: "유압밸브 조립 공정 자동화 및 조립 불량 저감",
    company: "삼호기계(주)",
    supplyId: "TM-S-2026-025",
    supplyTitle: "비전 서보 유연 그리퍼 기반 협동로봇 정밀 조립 셀 기술",
    university: "인하대학교 산학협력단",
    matchScore: 71.3,
    stage: "nda",
    startedAt: "2026-11-18",
    ndaAt: "",
    proposalAt: "",
    term: { upfront: 3000, running: 2.2, license: "통상실시권", exclusive: true },
    note: "현장 실사 일정 조율 중. NDA 문안 검토 단계.",
    history: [
      { date: "2026-11-18", action: "트랙 개설", by: "운영 관리자", note: "2순위 매칭 71.3점 B등급" }
    ]
  }
];

/* ---------- 알림 (승인·배정·계약·품질평가) ---------- */
TM.notices = [
  {
    id: "TM-NT-001", type: "approval", unread: true, date: "2026-11-22",
    title: "정하람 전문가 심사 착수",
    body: "교육 이수증·NDA 서약서 미제출로 보완이 필요합니다.",
    href: "diagnosis.html?review=EX-05"
  },
  {
    id: "TM-NT-002", type: "approval", unread: true, date: "2026-11-21",
    title: "문성진 전문가 보완요청 처리",
    body: "자격 요건·NDA 보완 후 재심사가 가능합니다.",
    href: "diagnosis.html?review=EX-06"
  },
  {
    id: "TM-NT-003", type: "renewal", unread: true, date: "2026-11-20",
    title: "최민지 전문가 승인 만료 임박",
    body: "승인 유효기간이 60일 이내로 남았습니다. 갱신 심사를 진행하세요.",
    href: "diagnosis.html#renewal"
  },
  {
    id: "TM-NT-004", type: "request", unread: true, date: "2026-11-24",
    title: "대성정공(주) 긴급 진단 신청",
    body: "완성차 품질 클레임 진행 중 — 2주 내 현장 진단이 필요합니다.",
    href: "diagnosis.html#requests"
  },
  {
    id: "TM-NT-005", type: "contract", unread: false, date: "2026-11-24",
    title: "한성정밀 — 조건 협의 단계 진입",
    body: "경상기술료 2.0% → 1.7% 조정 협의 중입니다.",
    href: "contracts.html#TM-CT-2026-004"
  },
  {
    id: "TM-NT-006", type: "quality", unread: false, date: "2026-11-24",
    title: "한성정밀(주) 진단 품질평가 도착",
    body: "김도현 전문가 — 4개 축 평균 4.75점.",
    href: "diagnosis.html#quality"
  }
];

TM.noticeType = {
  approval: { label: "승인", cls: "badge--brand" },
  renewal:  { label: "갱신", cls: "badge--warn" },
  request:  { label: "신청", cls: "badge--violet" },
  contract: { label: "계약", cls: "badge--ok" },
  quality:  { label: "품질", cls: "badge--outline" }
};

/* ---------- 진단 리포트 초안 템플릿 ---------- */
TM.reportTemplate = {
  symptoms: ["", "", ""],
  rootCauses: [{ title: "", detail: "" }],
  capability: "",
  verifiedNeed: "",
  method: "",
  attendees: "",
  duration: "현장 4시간 + 분석 3일"
};

/* ---------- 지원정책 (국책과제 · 정책자금) ----------
   매칭이 성립한 기업·기술분야에 대해 "현재 신청 가능한 지원사업"을
   함께 제시하기 위한 카탈로그입니다.
   * 시연용 예시 데이터입니다. 실제 공고는 기업마당(bizinfo.go.kr),
     IRIS(iris.go.kr), 범부처통합연구지원시스템에서 확인해야 합니다. */
TM.policyTypes = {
  "국책과제":   { cls: "badge--brand",  desc: "국가 R&D — 기술개발비 지원" },
  "정책자금":   { cls: "badge--teal",   desc: "저리 융자 · 보증 · 이차보전" },
  "사업화지원": { cls: "badge--violet", desc: "기술이전 · 사업화 · 마케팅 비용" },
  "세제지원":   { cls: "badge--ok",     desc: "세액공제 · 감면" }
};

TM.policyStatus = {
  "접수중":   { cls: "badge--ok",      rank: 0 },
  "상시접수": { cls: "badge--teal",    rank: 1 },
  "접수예정": { cls: "badge--warn",    rank: 2 },
  "마감":     { cls: "badge--outline", rank: 3 }
};

TM.policies = [
  {
    id: "TM-PL-2026-001",
    name: "중소기업 기술혁신 개발사업 (혁신성장형)",
    org: "중소벤처기업부",
    agency: "중소기업기술정보진흥단",
    type: "국책과제",
    fields: ["surface", "material", "machining", "molding", "joining"],
    industries: ["자동차부품", "기계·금속", "사출·성형", "화학·소재"],
    trlMin: 4, trlMax: 8,
    support: "과제당 최대 3억원 (총 사업비의 75% 이내)",
    supportMax: 300,
    period: "24개월",
    status: "접수중",
    applyPeriod: "2026-12-01 ~ 2027-01-15",
    url: "https://www.bizinfo.go.kr",
    requirements: [
      "기업부설연구소 또는 연구개발전담부서 보유",
      "최근 3년 평균 매출액 1,000억원 미만",
      "기술료·정부지원금 대응 자부담 확보"
    ],
    note: "공정 개선형 과제는 목표 지표(불량률·수율) 계량화가 평가 핵심입니다."
  },
  {
    id: "TM-PL-2026-002",
    name: "소재·부품·장비 기술개발 (R&D)",
    org: "산업통상자원부",
    agency: "한국산업기술평가관리원",
    type: "국책과제",
    fields: ["material", "surface", "machining", "battery", "power"],
    industries: ["자동차부품", "반도체장비", "이차전지", "기계·금속"],
    trlMin: 3, trlMax: 7,
    support: "과제당 최대 5억원 (2년 이내)",
    supportMax: 500,
    period: "24개월",
    status: "접수예정",
    applyPeriod: "2027-01-05 ~ 2027-02-20",
    url: "https://www.iris.go.kr",
    requirements: [
      "소재·부품·장비 품목 해당성 확인",
      "국산화 대체 효과 또는 공급망 안정 기여 근거",
      "시제품·성능평가 계획 포함"
    ],
    note: "수입 의존 품목의 대체 기술이면 가점이 큽니다. TRL 근거 자료를 미리 정리하세요."
  },
  {
    id: "TM-PL-2026-003",
    name: "스마트공장 구축·고도화 지원",
    org: "중소벤처기업부",
    agency: "스마트제조혁신추진단",
    type: "사업화지원",
    fields: ["smart", "vision", "robot", "sensor"],
    industries: ["자동차부품", "전자부품", "기계·금속", "사출·성형", "식품·제약"],
    trlMin: 5, trlMax: 9,
    support: "구축비의 최대 50%, 기업당 최대 1.5억원",
    supportMax: 150,
    period: "6~10개월",
    status: "접수중",
    applyPeriod: "2026-12-02 ~ 2026-12-31",
    url: "https://www.smart-factory.kr",
    requirements: [
      "제조 현장 보유 (공장등록증명)",
      "중소·중견기업 확인",
      "구축 후 성과지표(생산성·불량률) 제시"
    ],
    note: "검사 자동화·예지보전 과제는 스마트공장 고도화 트랙과 직접 연결됩니다."
  },
  {
    id: "TM-PL-2026-004",
    name: "AI·데이터 활용 제조혁신 바우처",
    org: "중소벤처기업부",
    agency: "중소기업기술정보진흥단",
    type: "사업화지원",
    fields: ["vision", "smart", "sensor", "robot"],
    industries: ["전자부품", "자동차부품", "반도체장비", "의료기기"],
    trlMin: 5, trlMax: 9,
    support: "기업당 최대 1억원 (자부담 30% 이상)",
    supportMax: 100,
    period: "6개월",
    status: "상시접수",
    applyPeriod: "연중 상시 (예산 소진 시 마감)",
    url: "https://www.bizinfo.go.kr",
    requirements: [
      "AI 도입 계획 및 데이터 보유 현황 제출",
      "공급기관(바우처 수행기관) 매칭 필수"
    ],
    note: "외관검사 딥러닝, 설비 예지보전 과제에 적합합니다. 학습 데이터 확보 계획이 필요합니다."
  },
  {
    id: "TM-PL-2026-005",
    name: "혁신성장 정책자금 (시설·운전 융자)",
    org: "중소벤처기업부",
    agency: "중소벤처기업진흥공단",
    type: "정책자금",
    fields: [],
    industries: [],
    trlMin: 1, trlMax: 9,
    support: "기업당 최대 100억원, 금리 연 2%대 (정책자금 기준금리 연동)",
    supportMax: 10000,
    period: "융자 (5~10년 분할상환)",
    status: "상시접수",
    applyPeriod: "연중 상시 (분기별 예산 배정)",
    url: "https://www.kosmes.or.kr",
    requirements: [
      "중소기업 기본 요건 (업종·매출·신용 등)",
      "사업계획서 및 자금 사용 계획",
      "담보·보증 여력 또는 신용도 심사"
    ],
    note: "기술이전 착수금·설비 도입비를 정책자금으로 충당하는 조합이 일반적입니다."
  },
  {
    id: "TM-PL-2026-006",
    name: "기술이전·사업화 보증 (기술보증)",
    org: "기술보증기금",
    agency: "기술보증기금",
    type: "정책자금",
    fields: [],
    industries: [],
    trlMin: 3, trlMax: 9,
    support: "보증 한도 최대 30억원, 보증료 연 0.5~1.5%",
    supportMax: 3000,
    period: "보증 (1~5년)",
    status: "상시접수",
    applyPeriod: "연중 상시",
    url: "https://www.kibo.or.kr",
    requirements: [
      "기술성 평가 (기술보증기금 자체 평가)",
      "이전받은 기술의 권리 관계 확인",
      "사업화 계획 및 매출 전망"
    ],
    note: "대학 보유기술 도입 시 기술이전계약서가 기술성 평가의 핵심 자료가 됩니다."
  },
  {
    id: "TM-PL-2026-007",
    name: "IP-R&D 전략지원 (특허 기반 R&D 기획)",
    org: "특허청",
    agency: "한국특허전략개발원",
    type: "사업화지원",
    fields: ["material", "machining", "surface", "molding"],
    industries: ["기계·금속", "자동차부품", "반도체장비", "건설자재"],
    trlMin: 3, trlMax: 7,
    support: "기업당 최대 1억원 (전략 수립 ~ 8개월)",
    supportMax: 100,
    period: "8개월",
    status: "접수예정",
    applyPeriod: "2027-01-10 ~ 2027-02-10",
    url: "https://www.kipo.go.kr",
    requirements: [
      "특허 출원·등록 실적 또는 예정 과제",
      "IP 전문기관 수행 필수"
    ],
    note: "대학 기술 도입 전 회피설계·권리범위 분석을 함께 받을 수 있습니다."
  },
  {
    id: "TM-PL-2026-008",
    name: "환경기술개발사업 (에코이노베이션)",
    org: "환경부",
    agency: "한국환경산업기술원",
    type: "국책과제",
    fields: ["env", "thermal", "material"],
    industries: ["화학·소재", "섬유·염색", "건설자재", "식품·제약"],
    trlMin: 4, trlMax: 8,
    support: "과제당 최대 3억원",
    supportMax: 300,
    period: "24개월",
    status: "접수중",
    applyPeriod: "2026-12-05 ~ 2027-01-20",
    url: "https://www.keiti.re.kr",
    requirements: [
      "오염물질 저감·재이용 효과 정량 제시",
      "현장 적용 실증 계획 포함"
    ],
    note: "폐수 재이용률·슬러지 저감 과제는 환경기술개발사업과 직접 연결됩니다."
  },
  {
    id: "TM-PL-2026-009",
    name: "에너지기술개발사업 (에너지혁신)",
    org: "산업통상자원부",
    agency: "한국에너지기술평가원",
    type: "국책과제",
    fields: ["battery", "power", "thermal"],
    industries: ["이차전지", "자동차부품", "전자부품"],
    trlMin: 4, trlMax: 8,
    support: "과제당 최대 5억원",
    supportMax: 500,
    period: "24~36개월",
    status: "접수중",
    applyPeriod: "2026-12-08 ~ 2027-01-28",
    url: "https://www.ketep.re.kr",
    requirements: [
      "에너지 효율·성능 개선 효과 계량 목표",
      "안전성 시험 계획 (전지·전력 계통)"
    ],
    note: "배터리 열관리·충방전 효율 과제는 성능 검증 데이터가 평가의 중심입니다."
  },
  {
    id: "TM-PL-2026-010",
    name: "공공연구성과 기술이전 사업화 지원",
    org: "산업통상자원부",
    agency: "한국산업기술진흥원",
    type: "사업화지원",
    fields: [],
    industries: [],
    trlMin: 5, trlMax: 9,
    support: "기업당 최대 1억원 (기술이전 계약 기반)",
    supportMax: 100,
    period: "12개월",
    status: "상시접수",
    applyPeriod: "연중 수시 (예산 소진 시 마감)",
    url: "https://www.kiat.or.kr",
    requirements: [
      "공공연구기관(대학·출연연)과 기술이전계약 체결",
      "이전기술의 사업화 계획 및 매출 목표"
    ],
    note: "테크매치에서 성사된 기술이전 계약이 그대로 신청 근거가 되는 유형입니다."
  },
  {
    id: "TM-PL-2026-011",
    name: "보건의료 기술개발사업 (바이오헬스)",
    org: "보건복지부",
    agency: "한국보건산업진흥원",
    type: "국책과제",
    fields: ["bio", "sensor"],
    industries: ["의료기기", "식품·제약", "전자부품"],
    trlMin: 3, trlMax: 7,
    support: "과제당 최대 3억원",
    supportMax: 300,
    period: "24개월",
    status: "접수예정",
    applyPeriod: "2027-02-02 ~ 2027-03-15",
    url: "https://www.khidi.or.kr",
    requirements: [
      "인허가(식약처) 대응 계획",
      "임상·성능평가 근거 확보 계획"
    ],
    note: "의료기기·바이오센서 과제는 인허가 전략이 평가 항목에 포함됩니다."
  },
  {
    id: "TM-PL-2026-012",
    name: "지역특화 기술혁신 (지역 R&D)",
    org: "중소벤처기업부 · 지방자치단체",
    agency: "지역 테크노파크",
    type: "국책과제",
    fields: [],
    industries: [],
    trlMin: 4, trlMax: 8,
    support: "과제당 최대 1.5억원 (지역 매칭 별도)",
    supportMax: 150,
    period: "18개월",
    status: "접수중",
    applyPeriod: "2026-12-01 ~ 2026-12-26",
    url: "https://www.bizinfo.go.kr",
    requirements: [
      "기업 소재지가 해당 지역 사업 대상 지역일 것",
      "지역 주력산업 연관성"
    ],
    note: "소재지 기반 사업이라 지역 일치가 사실상 필수 요건입니다."
  },
  {
    id: "TM-PL-2026-013",
    name: "연구·인력개발비 세액공제",
    org: "기획재정부 · 국세청",
    agency: "국세청",
    type: "세제지원",
    fields: [],
    industries: [],
    trlMin: 1, trlMax: 9,
    support: "연구·인력개발비의 8~25% 세액공제 (기업 유형별 상이)",
    supportMax: 0,
    period: "사업연도 단위",
    status: "상시접수",
    applyPeriod: "법인세·소득세 신고 시 적용",
    url: "https://www.nts.go.kr",
    requirements: [
      "연구전담요원·연구소 요건 충족",
      "연구개발비 세부 명세 및 증빙 보관"
    ],
    note: "기술이전 대가 및 사업화 컨설팅 비용의 공제 가능 여부는 사전 검토가 필요합니다."
  }
];

/* ---------- 기술수요신청서 ---------- */
TM.demands = [
  {
    id: "TM-D-2026-014",
    company: "한성정밀(주)",
    industry: "자동차부품",
    size: "중소기업 · 매출 380억 · 연구전담 6명",
    region: "경기 안산",
    dept: "기술연구소 표면처리팀",
    contact: "정우식 책임연구원",
    title: "자동차 브레이크 브래킷 전기도금 공정의 내식성 확보 및 폐수 슬러지 저감",
    problem:
      "브레이크 브래킷 아연-니켈 전기도금 라인에서 염수분무 480시간에서 백청이 발생해 완성차 품질기준(720시간)을 충족하지 못하고 있습니다. 도금 두께 편차가 ±4μm로 커서 하부 형상부의 피복이 불균일하고, 3가 크롬 후처리 후 슬러지 발생량이 월 2.4톤에 달해 폐수 처리 비용이 원가의 7%를 차지합니다. 현재는 전류밀도와 욕조 온도를 경험치로 조정하고 있으나 재현성이 낮습니다.",
    goalSpec:
      "염수분무 720시간 무결점, 도금 두께 편차 ±1.5μm 이내, 슬러지 발생량 40% 이상 감소, 기존 라인 설비를 유지한 상태에서 인라인 적용",
    constraints: "기존 전기도금 라인 개조 최소화, 양산 적용 18개월 이내, 자동차부품 IATF 16949 대응 필요",
    keywords: ["전기도금", "내식성", "표면처리", "폐수", "슬러지", "아연니켈", "도금두께"],
    field: "surface",
    trlCurrent: 4,
    trlTarget: 7,
    budget: 180,
    periodMonths: 18,
    ndaNeeded: true,
    source: "expert",
    diagnosisId: "TM-DG-2026-007",
    files: [
      { name: "한성정밀_기술수요신청서_2026.pdf", size: "412 KB", type: "신청서" },
      { name: "염수분무시험_불량사진_및_성적서.pdf", size: "2.1 MB", type: "증빙" }
    ],
    createdAt: "2026-11-19",
    status: "AI분석완료",
    ai: {
      summary:
        "표면처리 공정의 내식성 미달과 폐수 부하가 결합된 복합 과제입니다. 단일 도금 조건 변경만으로는 720시간 기준을 안정적으로 충족하기 어렵고, 피막 조성 제어와 후처리 공정을 함께 설계해야 합니다.",
      problemType: "공정 조건 최적화 + 신소재 피막 적용형",
      keyNeeds: ["균일 피복 두께 제어", "무크롬/저슬러지 후처리", "염수 720h 내식 등급 확보"],
      searchQueries: ["무전해 니켈 복합 코팅", "아연니켈 합금 도금 내식", "도금 폐수 슬러지 저감"],
      risk: "양산 라인 인라인 적용 시 사이클 타임 증가 가능성. 도입 전 파일럿 라인 검증 필요."
    }
  },
  {
    id: "TM-D-2026-013",
    company: "대영테크(주)",
    industry: "이차전지",
    size: "중소기업 · 매출 620억 · 연구전담 11명",
    region: "충남 아산",
    dept: "연구개발부 소재공정팀",
    contact: "오세림 수석연구원",
    title: "이차전지 모듈 냉각 플레이트의 이종 접합부 기밀 신뢰성 확보",
    problem:
      "알루미늄 3003 냉각 플레이트와 6천계 피팅을 브레이징으로 접합하고 있으나, 열사이클 500회 후 접합부 미세 누설(1×10⁻⁶ mbar·L/s 초과)이 12% 발생합니다. 접합 강도 확보를 위해 접합 온도를 높이면 열영향부가 연화되어 내압이 저하되는 상충 문제가 있습니다. 열저항 목표는 0.08 K/W 이하입니다.",
    goalSpec: "열사이클 1,000회 후 누설률 5×10⁻⁷ mbar·L/s 이하, 열저항 0.08 K/W 이하, 접합부 인장강도 모재 대비 70% 이상",
    constraints: "양산 24개월, 셀 모듈 규격 변경 불가, 기존 브레이징 설비 활용 희망",
    keywords: ["브레이징", "이종접합", "기밀", "누설", "열관리", "냉각판", "알루미늄", "열저항"],
    field: "battery",
    trlCurrent: 5,
    trlTarget: 7,
    budget: 250,
    periodMonths: 24,
    ndaNeeded: true,
    source: "expert",
    diagnosisId: "TM-DG-2026-006",
    files: [{ name: "대영테크_수요신청서_v3.pdf", size: "880 KB", type: "신청서" }],
    createdAt: "2026-11-17",
    status: "AI분석완료",
    ai: {
      summary:
        "접합 공정과 열관리 설계가 동시에 걸린 과제입니다. 접합 온도-내압 상충을 해소하려면 접합 방식 자체의 대안(확산접합·마찰교반) 또는 접합부 형상 설계 변경이 필요합니다.",
      problemType: "이종소재 접합 신뢰성 확보형",
      keyNeeds: ["저온 접합 공정", "열사이클 피로 저항", "접합부 비파괴 검사"],
      searchQueries: ["알루미늄 이종 마찰교반 접합", "이차전지 냉각판 확산접합", "배터리 모듈 열관리 설계"],
      risk: "접합 방식 변경 시 기존 설비 투자 회수 계획 재검토 필요."
    }
  },
  {
    id: "TM-D-2026-012",
    company: "세림산업(주)",
    industry: "사출·성형",
    size: "중소기업 · 매출 210억 · 연구전담 4명",
    region: "인천 남동",
    dept: "생산기술연구소",
    contact: "한지훈 팀장",
    title: "사출 성형품 이형 불량 및 외관 전수검사 자동화",
    problem:
      "자동차 내장재 사출품에서 이형 시 국부 늘어남(백화)과 웰드라인 결함이 발생해 불량률이 3.8%입니다. 현재 외관검사를 작업자 육안으로 100% 수행하고 있어 검사 인력 6명이 상시 투입되며, 판정 기준이 작업자 간 15% 편차를 보입니다. 금형 이형 구배와 사출 조건은 시행착오로 조정 중입니다.",
    goalSpec: "외관 불량률 1% 이하, 육안검사 대체 자동검사 시스템 구축, 판정 일치도 98% 이상, 검사 사이클 3초/개",
    constraints: "12개월 내 적용, 조명 환경 변화 대응 필요, 소량 다품종(월 40종) 대응",
    keywords: ["사출", "이형", "외관검사", "머신비전", "웰드라인", "금형", "딥러닝검사"],
    field: "molding",
    trlCurrent: 5,
    trlTarget: 8,
    budget: 120,
    periodMonths: 12,
    ndaNeeded: false,
    source: "self",
    files: [{ name: "세림산업_기술수요신청서_직접작성.pdf", size: "520 KB", type: "신청서" }],
    createdAt: "2026-11-14",
    status: "매칭완료",
    ai: {
      summary:
        "성형 조건 최적화(원인 제거)와 비전 검사(검출 강화)를 분리해 접근해야 합니다. 다품종 소량 대응이 핵심 제약으로, 재학습 비용이 낮은 검사 모델이 유리합니다.",
      problemType: "공정 원인 제거 + 검사 자동화 복합형",
      keyNeeds: ["이형 구배·냉각 설계", "소량 다품종 비전 학습", "결함 유형 분류"],
      searchQueries: ["사출 웰드라인 저감 금형설계", "딥러닝 외관검사 소량 다품종", "이형 불량 예측"],
      risk: "조명/반사 조건이 다른 신규 품종에서 오검출 증가 가능."
    }
  },
  {
    id: "TM-D-2026-011",
    company: "광명금속공업(주)",
    industry: "기계·금속",
    size: "중소기업 · 매출 145억 · 연구전담 3명",
    region: "경남 김해",
    dept: "기술연구부",
    contact: "서현우 주임연구원",
    title: "알루미늄 다이캐스팅 부품 열처리 변형 제어",
    problem:
      "통신장비 하우징용 알루미늄 다이캐스팅 부품을 T5 열처리 후 평탄도가 0.35mm까지 틀어져 후가공 교정 공정이 추가로 필요합니다. 교정 프레스 작업으로 치수는 맞추지만 잔류응력이 남아 사용 중 변형 클레임이 월 2~3건 발생합니다. 목표 평탄도는 0.12mm입니다.",
    goalSpec: "열처리 후 평탄도 0.12mm 이내, 교정 공정 제거, 잔류응력 30% 이상 저감, 인장강도 290MPa 이상 유지",
    constraints: "12개월, 기존 열처리로 2기 활용, 부품 형상 변경 최소화",
    keywords: ["알루미늄", "다이캐스팅", "열처리", "변형", "잔류응력", "평탄도", "경량"],
    field: "material",
    trlCurrent: 4,
    trlTarget: 6,
    budget: 90,
    periodMonths: 12,
    ndaNeeded: false,
    source: "self",
    files: [{ name: "광명금속_수요신청서.pdf", size: "310 KB", type: "신청서" }],
    createdAt: "2026-11-11",
    status: "AI분석완료",
    ai: {
      summary:
        "소재·열처리 영역의 잔류응력 제어 과제입니다. 냉각 이력과 지그 구속 조건 설계가 핵심이며, 적층제조로 대체 형상을 검토할 여지도 있습니다.",
      problemType: "열처리 공정·구속 설계 최적화형",
      keyNeeds: ["냉각 이력 제어", "지그 구속 설계", "잔류응력 예측"],
      searchQueries: ["알루미늄 다이캐스팅 열처리 변형", "잔류응력 저감 열처리", "경량 합금 치수안정성"],
      risk: "합금 등급(ADC12/ADC10)에 따라 최적 조건이 달라 재검증 필요."
    }
  },
  {
    id: "TM-D-2026-010",
    company: "우진전자(주)",
    industry: "전자부품",
    size: "중소기업 · 매출 470억 · 연구전담 8명",
    region: "경기 부천",
    dept: "스마트제조팀",
    contact: "노아름 선임연구원",
    title: "SMT 라인 설비 예지보전 및 미세 피더 고장 예측",
    problem:
      "SMT 라인 8개 중 3개가 비계획 정지 월 평균 11시간을 기록하고 있습니다. 특히 칩 마운터 피더의 간헐적 픽업 실패가 원인의 38%인데, 고장 발생 전 징후를 감지하지 못해 라인 전체가 정지합니다. 현재는 진동/전류 데이터를 수집하지 않고 작업자 감각에 의존합니다.",
    goalSpec: "비계획 정지 50% 감소, 피더 고장 4시간 전 예측 정확도 90% 이상, 설비 8개 라인 표준 적용",
    constraints: "15개월, 기존 MES와 연동, 센서 부착 공간 제한",
    keywords: ["예지보전", "고장예측", "진동", "스마트팩토리", "설비", "IoT", "데이터수집", "SMT"],
    field: "smart",
    trlCurrent: 5,
    trlTarget: 8,
    budget: 150,
    periodMonths: 15,
    ndaNeeded: true,
    source: "expert",
    diagnosisId: "TM-DG-2026-005",
    files: [
      { name: "우진전자_수요신청서.pdf", size: "640 KB", type: "신청서" },
      { name: "설비정지_로그_샘플.csv", size: "1.4 MB", type: "증빙" }
    ],
    createdAt: "2026-11-08",
    status: "매칭완료",
    ai: {
      summary:
        "데이터 수집 체계가 없는 상태에서 알고리즘부터 도입하면 실패 가능성이 높습니다. 센서·수집·라벨링·모델 순의 단계 설계가 필요합니다.",
      problemType: "데이터 기반 예지보전 구축형",
      keyNeeds: ["비침습 센서 부착", "고장 라벨링 체계", "MES 연동 대시보드"],
      searchQueries: ["진동 기반 예지보전 알고리즘", "피더 고장 예측", "스마트팩토리 설비진단"],
      risk: "고장 데이터가 적어 초기 모델 정확도 확보에 시간 소요."
    }
  },
  {
    id: "TM-D-2026-009",
    company: "삼호기계(주)",
    industry: "기계·금속",
    size: "중소기업 · 매출 290억 · 연구전담 5명",
    region: "대구 달성",
    dept: "자동화기술연구소",
    contact: "배준영 책임연구원",
    title: "유압 밸브 조립 공정 협동로봇 적용 및 위치결정 정밀도 확보",
    problem:
      "유압 밸브 조립의 최종 스프링·시트 삽입 공정이 수작업으로 이루어져 조립 불량(누유)이 2.2% 발생하고, 숙련자 3명 의존도가 높습니다. 협동로봇 도입을 검토했으나 조립 공차 ±0.05mm와 부품 공급 자세 편차 때문에 반복 위치결정이 불안정합니다.",
    goalSpec: "조립 불량률 0.5% 이하, 협동로봇 셀 2기 도입, 위치결정 ±0.05mm, 숙련자 1명 3라인 감독 체계",
    constraints: "18개월, 기존 조립 라인 공간 협소, 안전 인증(ISO 10218) 대응",
    keywords: ["협동로봇", "위치결정", "조립", "자동화", "그리퍼", "정밀", "반복정밀도"],
    field: "robot",
    trlCurrent: 4,
    trlTarget: 7,
    budget: 200,
    periodMonths: 18,
    ndaNeeded: true,
    source: "expert",
    diagnosisId: "TM-DG-2026-004",
    files: [{ name: "삼호기계_기술수요신청서.pdf", size: "750 KB", type: "신청서" }],
    createdAt: "2026-11-05",
    status: "AI분석완료",
    ai: {
      summary:
        "로봇 자체 정밀도보다 부품 공급 자세와 그리퍼-비전 연동이 성패를 좌우합니다. 로봇+비전+그리퍼 통합 셀 설계 관점이 필요합니다.",
      problemType: "로봇 셀 통합 설계형",
      keyNeeds: ["비전 기반 자세 보정", "유연 그리퍼", "안전 협동 작업 설계"],
      searchQueries: ["협동로봇 정밀 조립", "비전 서보 그리퍼", "유압밸브 자동조립"],
      risk: "협소 공간 내 안전 거리 확보 실패 시 셀 재배치 필요."
    }
  },
  {
    id: "TM-D-2026-008",
    company: "신우섬유(주)",
    industry: "섬유·염색",
    size: "중소기업 · 매출 180억 · 연구전담 2명",
    region: "대구 서구",
    dept: "생산기술팀",
    contact: "임소라 대리",
    title: "염색 폐수 재이용률 향상 및 염색 색상 균일도 관리",
    problem:
      "염색 공정에서 1일 1,200톤의 폐수가 발생하고 재이용률이 18%에 머물러 용수 비용과 방류 부하가 큽니다. 또한 로트 간 색차(ΔE)가 1.5 이상 발생해 재염색이 월 9회 발생합니다. 색상 판정은 작업자 육안과 분광측색계 수동 측정에 의존합니다.",
    goalSpec: "폐수 재이용률 45% 이상, 색차 ΔE 0.8 이하, 재염색 횟수 50% 감소",
    constraints: "12개월, 염색 설비 교체 불가, 기존 약품 사용 조건 유지",
    keywords: ["폐수", "재이용", "멤브레인", "염색", "색차", "색상", "균일도", "환경"],
    field: "env",
    trlCurrent: 4,
    trlTarget: 7,
    budget: 110,
    periodMonths: 12,
    ndaNeeded: false,
    source: "ai",
    files: [{ name: "신우섬유_수요신청서_AI초안.docx", size: "96 KB", type: "AI초안" }],
    createdAt: "2026-11-20",
    status: "AI분석대기",
    ai: {
      summary:
        "용수 절감(공정)과 색차 관리(품질)가 결합된 과제입니다. 막분리 재이용 설계와 색차 예측·검사 시스템을 각각 매칭하는 것이 효과적입니다.",
      problemType: "공정 재이용 + 품질 계측 복합형",
      keyNeeds: ["염색 폐수 막분리 재이용", "색차 실시간 계측", "염료 투입 자동보정"],
      searchQueries: ["염색 폐수 막분리 재이용", "색차 측정 자동화", "염색 공정 균일도"],
      risk: "재이용수 수질 변동이 색상 재현성에 영향을 줄 수 있어 수질-색차 상관 검증 필요."
    }
  }
];

/* ---------- 공급기술설명서 (대학 산학협력단 TLO) ---------- */
TM.supplies = [
  {
    id: "TM-S-2026-031",
    university: "한빛대학교 산학협력단",
    tlo: "기술사업화센터",
    inventor: "윤태경 교수 (신소재공학과)",
    title: "무전해 Ni-P/나노세라믹 복합 피막 형성 기술",
    summary:
      "무전해 니켈-인 도금욕에 나노 세라믹 입자를 분산시켜 금속 부품 표면에 5~15μm 두께의 균일 복합 피막을 형성하는 기술입니다. 전류 분포에 의존하지 않아 형상이 복잡한 부품에서도 두께 편차가 ±1μm 이내로 유지되며, 염수분무 1,000시간 이상의 내식성을 확보했습니다. 크롬계 후처리를 대체할 수 있어 슬러지 발생을 크게 줄입니다.",
    keywords: ["무전해", "니켈", "복합코팅", "내식성", "도금", "표면처리", "균일두께", "무크롬"],
    field: "surface",
    trl: 7,
    trlEvidence: "자동차 부품 2개사 파일럿 라인 6개월 연속 운전, 염수 1,000h 시험성적서 보유",
    patents: [
      { no: "10-2023-0142877", name: "나노세라믹 분산 무전해 니켈 복합도금 조성물", status: "등록" },
      { no: "10-2024-0038211", name: "복합 피막 열처리 방법", status: "등록" }
    ],
    licenseType: "통상실시권",
    exclusiveAvailable: true,
    evaluations: {
      tech: { score: 88, note: "피막 균일도·밀착력 데이터가 3개 형상에 대해 반복 검증됨. 나노 입자 분산 안정성 확보가 핵심 경쟁력." },
      maturity: { score: 82, note: "TRL 7. 파일럿 라인 연속 운전 완료, 양산 스케일 도금욕 수명(120시간) 검증 완료." },
      market: { score: 79, note: "자동차·전자부품 내식 코팅 시장 성장. 크롬 규제 대응 수요가 견인 요인." },
      business: { score: 74, note: "도금 약품·설비 개조 패키지 판매 모델 가능. 초기 약품 원가가 기존 대비 12% 높음." }
    },
    evalSummary:
      "기술 완성도가 높고 형상 대응력이 우수해 복잡 형상 부품의 내식성 과제에 직접 적용 가능합니다. 다만 기존 전기도금 대비 약품 원가 상승과 욕조 수명 관리가 도입 판단의 주요 변수입니다.",
    application: "자동차 브레이크·서스펜션 부품, 전자 커넥터, 해양 구조 부품",
    licenseFee: "착수금 3,000만원 + 경상기술료 매출 2.0%",
    createdAt: "2026-10-28",
    status: "평가완료",
    files: [{ name: "한빛대_무전해복합피막_기술설명서.pdf", size: "1.8 MB", type: "설명서" }]
  },
  {
    id: "TM-S-2026-030",
    university: "서강대학교 산학협력단",
    tlo: "기술이전센터",
    inventor: "문재현 교수 (기계공학과)",
    title: "이차전지 모듈용 알루미늄 마이크로채널 냉각판 및 저온 확산접합 공정",
    summary:
      "알루미늄 압출재에 마이크로채널을 형성하고 400℃ 이하 저온 확산접합으로 기밀을 확보하는 냉각판 제조 기술입니다. 접합부에 중간층 합금을 적용해 모재 연화 없이 접합 강도를 모재의 85%까지 확보하며, 열사이클 1,200회 시험에서 누설률 1×10⁻⁷ mbar·L/s를 유지했습니다. 열저항은 0.062 K/W입니다.",
    keywords: ["이차전지", "냉각판", "확산접합", "이종접합", "기밀", "열관리", "알루미늄", "열저항"],
    field: "battery",
    trl: 6,
    trlEvidence: "시제 냉각판 20세트 제작, 열사이클·내압 시험 완료. 양산 설비 적용 전 단계",
    patents: [
      { no: "10-2022-0118944", name: "중간층을 이용한 알루미늄 저온 확산접합 방법", status: "등록" },
      { no: "10-2024-0091273", name: "마이크로채널 냉각판 구조", status: "출원" }
    ],
    licenseType: "전용실시권 협의 가능",
    exclusiveAvailable: true,
    evaluations: {
      tech: { score: 85, note: "접합부 조직 분석과 강도 데이터가 체계적. 저온 접합으로 열영향부 연화를 회피한 점이 우수." },
      maturity: { score: 72, note: "TRL 6. 시제품 검증 완료, 양산 택트와 설비 투자 설계는 미완." },
      market: { score: 90, note: "전기차 배터리 열관리 부품 수요 급증. 국내 셀 메이커 협력사 대상 적용성 높음." },
      business: { score: 81, note: "부품 단가 프리미엄 확보 가능. 설비 개조 투자 회수 3.2년 추정." }
    },
    evalSummary:
      "열사이클 신뢰성과 열저항 목표를 모두 만족하는 검증 데이터를 보유해, 기밀 누설 과제의 접합 방식 대안으로 직접 검토 가능합니다. 양산 택트 확보가 남은 과제입니다.",
    application: "EV 배터리 모듈·팩 냉각, 전력변환기 냉각, 데이터센터 액체냉각",
    licenseFee: "착수금 5,000만원 + 경상기술료 매출 1.8%",
    createdAt: "2026-10-22",
    status: "평가완료",
    files: [{ name: "서강대_마이크로채널냉각판_기술설명서.pdf", size: "2.4 MB", type: "설명서" }]
  },
  {
    id: "TM-S-2026-029",
    university: "동아대학교 산학협력단",
    tlo: "산학협력지원팀",
    inventor: "허성민 교수 (재료공학과)",
    title: "알루미늄-구리 이종 마찰교반접합 공정 및 접합부 건전성 평가 기술",
    summary:
      "알루미늄과 구리, 알루미늄과 스테인리스 등 이종 금속을 고상 상태에서 마찰교반접합(FSW)하는 공구 형상·공정 조건 설계 기술입니다. 계면 금속간화합물 두께를 2μm 이하로 제어해 접합 강도와 전기전도성을 동시에 확보합니다. 초음파 비파괴 평가로 접합부 건전성을 인라인 판정하는 기법을 포함합니다.",
    keywords: ["마찰교반", "이종접합", "알루미늄", "구리", "용접", "비파괴", "접합강도", "계면제어"],
    field: "joining",
    trl: 5,
    trlEvidence: "실험실 스케일 접합 시편 300건 평가, 1.2m 길이 시제 접합 성공. 설비 통합 미완",
    patents: [{ no: "10-2023-0077512", name: "이종금속 마찰교반접합 공구 및 방법", status: "등록" }],
    licenseType: "통상실시권",
    exclusiveAvailable: false,
    evaluations: {
      tech: { score: 80, note: "계면 IMC 제어 메커니즘이 명확하고 재현성 있는 데이터 제시. 접합부 평가 기법이 차별적." },
      maturity: { score: 61, note: "TRL 5. 실험실 검증 단계로, 연속 접합 설비와 공정 모니터링 통합이 필요." },
      market: { score: 76, note: "이종접합 수요는 넓으나 FSW 설비 보급률이 제약. 모빌리티 경량화 수요가 기회." },
      business: { score: 63, note: "설비 투자 부담이 커 라이선스 단독보다 공동 개발형 모델이 적합." }
    },
    evalSummary:
      "이종접합 계면 제어 역량은 우수하나 설비 통합이 남아 있어, 즉시 양산 적용보다 공동개발 과제로 접근하는 것이 현실적입니다.",
    application: "배터리 탭·버스바, 모빌리티 경량 구조, 전력 부품",
    licenseFee: "착수금 2,000만원 + 경상기술료 1.5%",
    createdAt: "2026-10-16",
    status: "평가완료",
    files: [{ name: "동아대_이종마찰교반접합_기술설명서.pdf", size: "1.5 MB", type: "설명서" }]
  },
  {
    id: "TM-S-2026-028",
    university: "성남대학교 산학협력단",
    tlo: "기술사업화팀",
    inventor: "차유진 교수 (컴퓨터공학과)",
    title: "소량 다품종 대응 자기지도학습 기반 외관 결함 검사 기술",
    summary:
      "정상 이미지만으로 학습하는 자기지도학습 방식의 외관 결함 검사 기술입니다. 품종당 불량 이미지 20장 이하로도 검출 모델을 구성할 수 있어 다품종 소량 생산 라인에 적합합니다. 조명 변화에 강인한 정규화 전처리와 결함 유형 분류(스크래치·웰드라인·백화·이물) 기능을 포함하며, 검사 사이클 2.1초를 달성했습니다.",
    keywords: ["머신비전", "외관검사", "딥러닝", "AI", "결함검출", "웰드라인", "소량다품종", "사출"],
    field: "vision",
    trl: 8,
    trlEvidence: "사출·주조 3개사 12개 품종 양산 라인 적용, 판정 일치도 98.4% 실증",
    patents: [
      { no: "10-2022-0188320", name: "정상 이미지 기반 결함 검출 방법", status: "등록" },
      { no: "10-2024-0145509", name: "조명 정규화 전처리 장치", status: "등록" }
    ],
    licenseType: "통상실시권",
    exclusiveAvailable: false,
    evaluations: {
      tech: { score: 90, note: "소량 데이터 학습 성능이 정량 비교(기존 대비 재현율 +14%p)로 입증됨. 조명 강인성 확보." },
      maturity: { score: 88, note: "TRL 8. 양산 라인 3개사 적용, 12개 품종 운영 레퍼런스 보유." },
      market: { score: 87, note: "중소 제조사 검사 자동화 수요가 크고, 다품종 트렌드와 정합. 국내 SI 파트너 확보 가능." },
      business: { score: 84, note: "품종당 라이선스 + 유지보수 구독 모델로 반복 매출 가능. 초기 셋업 비용이 진입장벽." }
    },
    evalSummary:
      "양산 적용 레퍼런스와 소량 다품종 대응력이 검증되어, 이형·외관 불량 과제에 가장 빠르게 적용 가능한 기술입니다. 검사 항목 확장 시 재학습 비용이 낮다는 점이 강점입니다.",
    application: "사출·주조 외관검사, 전자부품 실장 검사, 표면 결함 분류",
    licenseFee: "착수금 2,500만원 + 품목당 연 라이선스 1,200만원",
    createdAt: "2026-10-11",
    status: "평가완료",
    files: [{ name: "성남대_자기지도학습_외관검사_기술설명서.pdf", size: "3.2 MB", type: "설명서" }]
  },
  {
    id: "TM-S-2026-027",
    university: "국립경북대학교 산학협력단",
    tlo: "기술이전사업단",
    inventor: "권혁수 교수 (금속재료공학과)",
    title: "다이캐스팅 알루미늄 합금 열처리 변형 예측·제어 기술",
    summary:
      "ADC12 계열 다이캐스팅 합금의 열처리 냉각 이력과 지그 구속 조건을 열-기계 연성 해석으로 예측하고, 평탄도 목표에 맞춰 냉각 곡선을 역설계하는 기술입니다. 구속 지그 형상 최적화를 포함해 열처리 후 평탄도를 0.1mm 이내로 제어했으며, 잔류응력은 기존 대비 38% 저감했습니다.",
    keywords: ["알루미늄", "다이캐스팅", "열처리", "변형", "잔류응력", "평탄도", "냉각", "경량"],
    field: "material",
    trl: 6,
    trlEvidence: "부품 3종 시제 적용, 평탄도 0.08~0.11mm 달성. 열처리로 2기 조건 최적화 완료",
    patents: [{ no: "10-2023-0160033", name: "다이캐스팅 합금 열처리 변형 제어 방법", status: "등록" }],
    licenseType: "통상실시권",
    exclusiveAvailable: true,
    evaluations: {
      tech: { score: 83, note: "해석-실험 상관도 0.91로 예측 신뢰성이 높음. 지그 설계까지 포함한 점이 실용적." },
      maturity: { score: 74, note: "TRL 6. 3개 형상 시제 검증 완료. 양산 열처리로 적용 조건 표준화가 남음." },
      market: { score: 75, note: "통신·전장 하우징 경량화 수요 지속. 교정 공정 제거로 원가 절감 효과가 명확." },
      business: { score: 71, note: "공정 컨설팅 + 지그 설계 패키지 판매 가능. 대형 고객사 의존 리스크 존재." }
    },
    evalSummary:
      "열처리 변형 예측 정확도가 검증되어 교정 공정 제거라는 직접적 원가 효과를 기대할 수 있습니다. 합금 등급별 보정 데이터 확보가 추가로 필요합니다.",
    application: "통신장비 하우징, 전장 부품, 경량 구조 부품",
    licenseFee: "착수금 1,800만원 + 경상기술료 1.6%",
    createdAt: "2026-10-06",
    status: "평가완료",
    files: [{ name: "경북대_다이캐스팅열처리_기술설명서.pdf", size: "1.2 MB", type: "설명서" }]
  },
  {
    id: "TM-S-2026-026",
    university: "충북대학교 산학협력단",
    tlo: "산학협력단 기술사업화부",
    inventor: "남기훈 교수 (산업공학과)",
    title: "비침습 진동·전류 융합 기반 설비 예지보전 플랫폼",
    summary:
      "기존 설비에 자기 부착형 진동·전류 센서를 부착해 5분 주기로 데이터를 수집하고, 설비별 정상 패턴 대비 이상도를 산출하는 예지보전 플랫폼입니다. 고장 라벨이 부족한 환경에서 준지도 학습으로 초기 모델을 구성하며, 주요 부품 고장을 4~12시간 전에 경보합니다. MES/SCADA 연동 API를 제공합니다.",
    keywords: ["예지보전", "진동", "전류", "고장예측", "스마트팩토리", "IoT", "설비진단", "센서"],
    field: "smart",
    trl: 7,
    trlEvidence: "전자부품·금속가공 5개사 62대 설비 적용, 평균 예측 리드타임 6.4시간 실증",
    patents: [
      { no: "10-2022-0093187", name: "진동·전류 융합 설비 이상 진단 방법", status: "등록" },
      { no: "10-2023-0201774", name: "준지도 학습 기반 고장 예측 시스템", status: "등록" }
    ],
    licenseType: "통상실시권",
    exclusiveAvailable: false,
    evaluations: {
      tech: { score: 84, note: "융합 센서 이상도 산출 방식이 특허로 보호되고, 62대 설비 데이터로 검증됨." },
      maturity: { score: 80, note: "TRL 7. 5개사 현장 적용. 센서 배터리 수명(18개월)과 설치 표준화 확보." },
      market: { score: 86, note: "중소 제조사 예지보전 도입률이 낮아 성장 여지가 큼. 정부 스마트공장 예산과 연계 가능." },
      business: { score: 78, note: "설비당 월 구독 모델로 확장성 확보. 초기 센서 투자 부담과 설치 인력 확보가 변수." }
    },
    evalSummary:
      "데이터 수집부터 경보까지 전 과정이 패키지화되어 있어, 사내 데이터 인프라가 없는 중소기업에 적합합니다. 설비별 베이스라인 학습 기간(약 3주)을 일정에 반영해야 합니다.",
    application: "SMT·조립 라인, 사출기, 공작기계, 펌프·압축기",
    licenseFee: "착수금 2,000만원 + 설비당 월 9만원",
    createdAt: "2026-09-30",
    status: "평가완료",
    files: [{ name: "충북대_예지보전플랫폼_기술설명서.pdf", size: "2.0 MB", type: "설명서" }]
  },
  {
    id: "TM-S-2026-025",
    university: "인하대학교 산학협력단",
    tlo: "기술이전센터",
    inventor: "심재원 교수 (기계공학과)",
    title: "비전 서보 유연 그리퍼 기반 협동로봇 정밀 조립 셀 기술",
    summary:
      "협동로봇에 비전 서보와 3지 유연 그리퍼를 통합해 부품 자세 편차를 실시간 보정하는 조립 셀 기술입니다. 공차 ±0.05mm 조립에서 반복 위치결정 편차를 ±0.018mm로 줄였고, 삽입력 감지 기반 compliance 제어로 스프링·시트 삽입 불량을 0.4%까지 낮췄습니다. 셀 레이아웃과 안전 설계 가이드를 포함합니다.",
    keywords: ["협동로봇", "비전", "그리퍼", "조립", "위치결정", "자동화", "정밀", "안전"],
    field: "robot",
    trl: 6,
    trlEvidence: "자동차부품·유압부품 2개사 셀 3기 구축, 6개월 운전 데이터 확보",
    patents: [
      { no: "10-2023-0044129", name: "비전 서보 유연 그리퍼 조립 장치", status: "등록" },
      { no: "10-2024-0112765", name: "삽입력 기반 조립 제어 방법", status: "출원" }
    ],
    licenseType: "통상실시권",
    exclusiveAvailable: true,
    evaluations: {
      tech: { score: 82, note: "위치결정 편차와 삽입 불량 개선이 정량 제시됨. 그리퍼 교체 모듈성이 우수." },
      maturity: { score: 70, note: "TRL 6. 3기 셀 구축 레퍼런스 보유. 품목 확장 시 셋업 재설계 필요." },
      market: { score: 80, note: "인력난·숙련공 부족으로 협동로봇 조립 수요 증가. SI 파트너십으로 확산 가능." },
      business: { score: 76, note: "셀 구축 프로젝트 단위 수익. 로봇 본체는 외부 조달로 원가 구조 단순." }
    },
    evalSummary:
      "정밀 조립 공차와 숙련 인력 의존 문제를 동시에 해결하는 검증된 셀 설계 기술입니다. 협소 공간 적용을 위한 안전 거리 설계 가이드가 포함되어 있어 실행 가능성이 높습니다.",
    application: "유압·공압 밸브 조립, 전자 모듈 조립, 소형 기어박스 조립",
    licenseFee: "착수금 3,000만원 + 경상기술료 2.2%",
    createdAt: "2026-09-24",
    status: "평가완료",
    files: [{ name: "인하대_협동로봇조립셀_기술설명서.pdf", size: "2.7 MB", type: "설명서" }]
  },
  {
    id: "TM-S-2026-024",
    university: "한국과학기술원 산학협력단",
    tlo: "기술사업화센터",
    inventor: "백승훈 교수 (전기및전자공학부)",
    title: "초저전력 MEMS 복합가스 센서 어레이 및 이상 감지 알고리즘",
    summary:
      "4종 MEMS 가스센서 어레이와 온도 변조 구동을 결합해 암모니아·VOC·수소·일산화탄소를 ppb 수준으로 구분 검출하는 기술입니다. 소비전력 12mW로 배터리 구동형 무선 노드에 적용 가능하며, 패턴 인식 알고리즘으로 가스 혼합물을 분류합니다.",
    keywords: ["가스센서", "MEMS", "센서", "IoT", "환경", "모니터링", "저전력", "안전"],
    field: "sensor",
    trl: 4,
    trlEvidence: "웨이퍼 스케일 소자 제작 완료, 실험실 환경 가스 혼합물 분류 정확도 93%. 필드 검증 미실시",
    patents: [{ no: "10-2024-0018812", name: "온도 변조 MEMS 가스센서 어레이", status: "출원" }],
    licenseType: "공동개발 우선 협의",
    exclusiveAvailable: false,
    evaluations: {
      tech: { score: 72, note: "소자 특성은 우수하나 실제 공정 환경에서의 장기 안정성 데이터가 부족." },
      maturity: { score: 42, note: "TRL 4. 실험실 검증 단계로 패키징·필드 검증이 필요." },
      market: { score: 68, note: "산업 안전·환경 모니터링 수요는 크지만 가격 경쟁이 심한 시장." },
      business: { score: 44, note: "양산까지 추가 개발비 소요. 단독 사업화보다 공동개발 적합." }
    },
    evalSummary:
      "센서 원천 기술은 우수하나 성숙도가 낮아 즉시 적용은 어렵습니다. 공정 모니터링 로드맵의 후속 과제로 검토하는 것이 적절합니다.",
    application: "공정 가스 모니터링, 산업 안전, 실내 공기질",
    licenseFee: "공동개발 협의",
    createdAt: "2026-09-18",
    status: "평가완료",
    files: [{ name: "KAIST_MEMS가스센서_기술설명서.pdf", size: "1.6 MB", type: "설명서" }]
  },
  {
    id: "TM-S-2026-023",
    university: "전남대학교 산학협력단",
    tlo: "산학협력단 사업화지원팀",
    inventor: "조은비 교수 (환경에너지공학과)",
    title: "염색·도금 폐수 고도처리 및 공정수 재이용 막분리 시스템",
    summary:
      "세라믹 한외여과와 나노여과를 조합해 염색·도금 폐수의 색도와 중금속을 동시에 제거하고, 처리수를 공정수로 재이용하는 시스템입니다. 막 오염 예측-세정 스케줄 자동화로 막 수명을 1.7배 연장했으며, 재이용률 45~60%를 달성했습니다. 슬러지 발생량은 기존 화학응집 대비 55% 저감됩니다.",
    keywords: ["폐수", "수처리", "멤브레인", "막분리", "재이용", "슬러지", "염색", "환경", "도금"],
    field: "env",
    trl: 6,
    trlEvidence: "염색단지 2개사 6개월 실증 운전, 재이용률 47% 달성. 도금 폐수 1개사 파일럿 진행",
    patents: [
      { no: "10-2022-0155009", name: "세라믹 막 오염 예측 세정 방법", status: "등록" },
      { no: "10-2023-0122884", name: "염색폐수 재이용 처리 시스템", status: "등록" }
    ],
    licenseType: "통상실시권",
    exclusiveAvailable: true,
    evaluations: {
      tech: { score: 81, note: "막 오염 예측 모델과 세정 자동화가 차별적. 재이용 수질 안정성 데이터 확보." },
      maturity: { score: 73, note: "TRL 6. 염색 폐수 6개월 실증 완료. 도금 폐수는 파일럿 단계." },
      market: { score: 83, note: "용수 비용 상승과 방류 규제 강화로 수요 확대. ESG 예산 활용 가능." },
      business: { score: 77, note: "설비 판매 + 운영 위탁 모델. 막 교체 주기 매출이 반복 발생." }
    },
    evalSummary:
      "폐수 재이용률과 슬러지 저감 효과가 실증 수치로 제시되어, 환경 규제 대응 과제에 바로 연결할 수 있습니다. 도금 폐수는 적용 전 파일럿 검증이 필요합니다.",
    application: "염색·도금 폐수 처리, 공정수 재이용, 방류수 규제 대응",
    licenseFee: "착수금 2,200만원 + 경상기술료 1.7%",
    createdAt: "2026-09-12",
    status: "평가완료",
    files: [{ name: "전남대_폐수재이용막분리_기술설명서.pdf", size: "2.1 MB", type: "설명서" }]
  },
  {
    id: "TM-S-2026-022",
    university: "금오공과대학교 산학협력단",
    tlo: "기술사업화센터",
    inventor: "탁영민 교수 (기계시스템공학과)",
    title: "금속 적층제조 기반 경량·복합 형상 부품 설계 및 후처리 기술",
    summary:
      "선택적 레이저 용융(SLM)으로 기존 가공으로 구현이 어려운 내부 채널·격자 구조 부품을 제작하고, 열처리·표면 후처리로 치수 안정성과 피로 수명을 확보하는 기술입니다. 위상최적설계와 결합해 중량 28% 저감 사례를 확보했으며, 잔류응력 예측 모델로 변형을 사전 보정합니다.",
    keywords: ["3D프린팅", "적층제조", "경량", "위상최적설계", "금속", "후처리", "잔류응력", "형상"],
    field: "am",
    trl: 5,
    trlEvidence: "부품 5종 시제 제작·피로 시험 완료. 양산 단가 검증과 후처리 표준화 진행 중",
    patents: [{ no: "10-2023-0188120", name: "적층제조용 내부채널 지지구조 설계 방법", status: "등록" }],
    licenseType: "통상실시권",
    exclusiveAvailable: false,
    evaluations: {
      tech: { score: 77, note: "위상최적설계와 변형 보정 모델의 결합이 실용적. 피로 데이터 일부 확보." },
      maturity: { score: 55, note: "TRL 5. 시제 검증 단계로 양산 단가와 품질 편차 관리가 미확립." },
      market: { score: 72, note: "항공·의료 중심에서 산업부품으로 확장 중이나 아직 단가 장벽 존재." },
      business: { score: 52, note: "초기 투자와 부품 단가가 높아 대량 생산 품목에는 부적합." }
    },
    evalSummary:
      "형상 자유도가 필요한 특수 부품에는 강력하지만, 범용 양산 부품의 원가 경쟁력은 아직 부족합니다. 시제·소량 품목부터 적용하는 것이 바람직합니다.",
    application: "열교환기, 경량 브래킷, 맞춤형 지그, 의료·항공 부품",
    licenseFee: "착수금 1,500만원 + 경상기술료 1.4%",
    createdAt: "2026-09-05",
    status: "평가완료",
    files: [{ name: "금오공대_적층제조_기술설명서.pdf", size: "1.9 MB", type: "설명서" }]
  }
];

/* ---------- 전문가 수요진단 기록 ---------- */
TM.diagnoses = [
  {
    id: "TM-DG-2026-007",
    company: "한성정밀(주)",
    expertId: "EX-01",
    date: "2026-11-18",
    duration: "현장 6시간 + 분석 3일",
    attendees: "기술연구소장, 표면처리팀 3명, 품질팀 1명",
    method: "현장 공정 관찰 · 불량 이력 분석 · 도금욕 분석 · 품질기준 대조",
    symptoms: [
      "염수분무 480h에서 백청 발생, 완성차 기준 720h 미달",
      "도금 두께 편차 ±4μm, 하부 형상부 피복 불균일",
      "3가 크롬 후처리 후 슬러지 월 2.4톤 발생",
      "전류밀도·욕온도 경험치 조정으로 재현성 부족"
    ],
    rootCauses: [
      { title: "전류 분포 불균일", detail: "형상 대응 음극 랙 배치와 보조 음극 미적용으로 하부 전류밀도가 국부적으로 45% 낮음" },
      { title: "피막 조성 제어 미흡", detail: "니켈 비율 변동(11~16%)으로 내식 등급 편차 발생, 욕조 분석 주기 2주로 부족" },
      { title: "후처리 슬러지 부하", detail: "크롬계 후처리 폐액의 고형분 농도가 높아 응집 약품 투입량 과다" }
    ],
    capability: "도금 라인 3개 보유, 욕조 분석 장비(원자흡광) 보유, 전담 연구인력 6명. 열처리·코팅 평가 인프라 없음",
    verifiedNeed:
      "균일 피복이 가능한 대체 피막 기술(무전해 복합 코팅 등) 도입 검토가 필요하며, 동시에 후처리 슬러지 저감 공정 설계가 요구됨. 단순 조건 튜닝이 아닌 피막 설계 변경 과제로 재정의함.",
    priority: "높음",
    demandId: "TM-D-2026-014"
  },
  {
    id: "TM-DG-2026-006",
    company: "대영테크(주)",
    expertId: "EX-02",
    date: "2026-11-16",
    duration: "현장 4시간 + 분석 4일",
    attendees: "연구개발부장, 소재공정팀 4명, 품질 2명",
    method: "접합부 단면 분석 · 열사이클 시험 데이터 검토 · 공정 조건 이력 분석",
    symptoms: [
      "열사이클 500회 후 접합부 미세 누설 12% 발생",
      "접합 온도 상승 시 열영향부 연화로 내압 저하",
      "접합부 비파괴 검사 방법 부재, 전수 기밀시험 의존"
    ],
    rootCauses: [
      { title: "접합 온도-강도 상충 구조", detail: "브레이징 온도가 모재 연화 개시 온도에 근접해 공정 윈도우가 15℃ 이내로 협소" },
      { title: "열팽창 계수 차이", detail: "이종 소재 접합부에 열응력이 집중되어 미세 균열이 누설로 진전" },
      { title: "검사 공백", detail: "접합부 내부 결함을 양산 단계에서 검출할 방법이 없어 불량이 후공정에서 발견" }
    ],
    capability: "열사이클 시험기 2기, 기밀시험 장비 보유. 접합부 단면 분석 외주, 비파괴 검사 내재화 없음",
    verifiedNeed:
      "접합 온도를 낮추면서 기밀을 확보하는 대안 접합 방식(저온 확산접합 등) 도입과 접합부 인라인 비파괴 검사 체계 구축이 필요함. 상충 조건 해소가 핵심.",
    priority: "높음",
    demandId: "TM-D-2026-013"
  },
  {
    id: "TM-DG-2026-005",
    company: "우진전자(주)",
    expertId: "EX-03",
    date: "2026-11-07",
    duration: "현장 5시간 + 분석 5일",
    attendees: "스마트제조팀 3명, 설비팀 2명, 생산기술 1명",
    method: "설비 정지 로그 분석 · 센서 부착 가능 위치 검토 · MES 연동 구조 확인",
    symptoms: [
      "비계획 정지 월 11시간, 피더 픽업 실패가 38%",
      "진동·전류 데이터 미수집, 고장 징후 감지 불가",
      "MES에 정지 코드만 기록, 원인 라벨링 체계 없음"
    ],
    rootCauses: [
      { title: "데이터 수집 부재", detail: "설비 상태 데이터가 없어 고장 예측 모델의 학습 기반이 전무" },
      { title: "정지 원인 코드 미세분류", detail: "정지 코드가 5종으로 뭉쳐 있어 피더 고장을 통계적으로 분리 불가" },
      { title: "센서 부착 공간 제약", detail: "마운터 헤드부 진동 측정 위치가 협소해 상용 센서 장착 불가" }
    ],
    capability: "MES 운영 중(정지 코드 기록), 설비 8개 라인. 데이터 분석 인력 1명, 센서·계측 전문성 부족",
    verifiedNeed:
      "'알고리즘 도입'이 아니라 '데이터 수집 체계 구축 → 라벨링 → 모델' 3단계 과제로 재정의. 비침습·소형 센서 기반 수집 체계가 선행되어야 함.",
    priority: "보통",
    demandId: "TM-D-2026-010"
  },
  {
    id: "TM-DG-2026-004",
    company: "삼호기계(주)",
    expertId: "EX-03",
    date: "2026-11-03",
    duration: "현장 4시간 + 분석 3일",
    attendees: "자동화기술연구소 4명, 생산팀 2명",
    method: "조립 공정 사이클 분석 · 부품 공급 자세 측정 · 로봇 셀 배치 검토",
    symptoms: [
      "수작업 조립 불량(누유) 2.2%, 숙련자 3명 의존",
      "협동로봇 시험 적용 시 위치결정 불안정",
      "부품 공급 자세 편차 ±0.3mm, 그리퍼 파지 실패 반복"
    ],
    rootCauses: [
      { title: "부품 자세 편차", detail: "피더에서 공급되는 밸브 시트 자세가 매번 달라 로봇 고정 위치 학습이 무효화됨" },
      { title: "그리퍼 강성 부족", detail: "범용 2지 그리퍼로는 원통형 부품의 축 정렬이 어려워 삽입 시 걸림 발생" },
      { title: "안전 거리 미확보", detail: "협소 라인에서 협동 작업 안전 거리를 확보하지 못해 속도 제한이 필요" }
    ],
    capability: "조립 라인 3개, 로봇 미도입. 자동화 설계 인력 2명, 비전 시스템 경험 없음",
    verifiedNeed:
      "로봇 정밀도 단독으로는 해결 불가. 비전 서보 + 유연 그리퍼 + 안전 설계가 통합된 '셀 단위' 과제로 접근해야 하며, 부품 공급기 개선이 병행되어야 함.",
    priority: "높음",
    demandId: "TM-D-2026-009"
  }
];

/* ---------- AI 매칭 실행 이력 (대시보드용) ---------- */
TM.activity = [
  { date: "11-20", label: "신우섬유 수요 접수 (AI 초안)", type: "demand" },
  { date: "11-19", label: "한성정밀 AI 분석 완료", type: "analysis" },
  { date: "11-18", label: "한성정밀 현장 수요진단 (김도현)", type: "diagnosis" },
  { date: "11-17", label: "대영테크 AI 분석 완료", type: "analysis" },
  { date: "11-16", label: "대영테크 현장 수요진단 (박선영)", type: "diagnosis" },
  { date: "11-14", label: "세림산업 매칭 확정 (성남대 AI 검사)", type: "match" },
  { date: "11-11", label: "광명금속 수요 접수 (기업 직접 작성)", type: "demand" },
  { date: "11-08", label: "우진전자 매칭 확정 (충북대 예지보전)", type: "match" }
];

TM.stats = {
  totalDemands: 7,
  totalSupplies: 10,
  matchRate: 86,
  avgDaysToMatch: 9.4,
  universities: 8
};
