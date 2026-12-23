// 학생 화면과 구글 시트 서버가 함께 쓰는 규칙. server/build.mjs가 서버 코드 앞에 그대로 붙인다.
const KST = 9 * 3600e3, DAY = 864e5, SONG = 249.1;
const RULE = {
  minGap: 224,                       // 한 곡의 90%(초). 한 학생의 두 재생 끝 시각은 이보다 가까울 수 없다
  perPlay: 10, win: [50, 35, 25, 15, 15], daily: [50, 35, 25],
  start: Date.UTC(2026, 11, 23, 15), // 2026-12-24 0시(한국)부터 집계
  end: Date.UTC(2026, 11, 30, 15),   // 2026-12-30 밤 12시(한국)까지 집계
  grace: 180e3                       // 구간이 끝난 뒤 늦게 도착한 기록을 기다리는 시간
};
const PARTS = { up: "위 화음", main: "주음", down: "아래 화음" };
const MODES = { clear: "선명하게", soft: "자연스럽게", base: "기본", all: "전체 합창", inst: "반주" };
const COUNTED = ["clear", "soft", "base"];
const kd = t => new Date(t + KST);
const block = t => Math.floor(kd(t).getUTCHours() / 6);            // 0은 새벽(집계 안 함)
const winStart = t => Math.floor((t + KST) / 216e5) * 216e5 - KST;
const winKey = t => kd(t).toISOString().slice(0, 10) + "/" + block(t);
const counted = t => block(t) > 0 && t >= RULE.start && t < RULE.end;
const WIN_NAME = ["새벽", "오전 6~12시", "오후 12~6시", "저녁 6~12시"];
const winName = k => { const [d, b] = k.split("/"); return `${+d.slice(5, 7)}월 ${+d.slice(8)}일 ${WIN_NAME[+b]}`; };
// 같은 횟수는 같은 등수(1, 1, 3). 0번은 등수 없음
const ranked = (list, f) => { const v = list.filter(x => f(x) > 0).sort((a, b) => f(b) - f(a)); return v.map(x => ({ x, n: f(x), r: 1 + v.filter(y => f(y) > f(x)).length })); };

// 수집품: 종류, 이름, 등급(0 일반 1 희귀 2 영웅 3 전설, -1은 처음에 고르는 내 모습)
const KINDS = { mon: "몬스터", house: "집", deco: "정원", skin: "내 모습" };
const GRADES = ["일반", "희귀", "영웅", "전설"];
const ITEMS = {
  s_a: ["skin", "한결", -1], s_b: ["skin", "보리", -1], s_c: ["skin", "도윤", -1],
  m_lizard: ["mon", "스피커룡", 2], m_sheep: ["mon", "찌릿양", 1], m_penguin: ["mon", "헤드펭", 1], m_cat: ["mon", "고스트냥", 2], m_bear: ["mon", "마라곰", 0], m_dragon: ["mon", "골드래곤", 3],
  m_hamster: ["mon", "목청햄", 0], m_duck: ["mon", "폴짝오리", 0], m_seal: ["mon", "울보물개", 1], m_hedge: ["mon", "뿌뿌도치", 0], m_fox: ["mon", "바이올여우", 2], m_corgi: ["mon", "둥둥코기", 1],
  m_dino: ["mon", "꾸벅공룡", 0], m_turtle: ["mon", "북거북", 0], m_frog: ["mon", "우쿨개굴", 0], m_robot: ["mon", "삐빅봇", 2], m_phoenix: ["mon", "크리스탈 피닉스", 3], m_whale: ["mon", "별고래", 3],
  h_cottage: ["house", "버섯지붕 집", 0], h_cabin: ["house", "통나무집", 0], h_igloo: ["house", "이글루", 1], h_boombox: ["house", "붐박스 하우스", 2], h_stage: ["house", "야외 공연장", 2], h_castle: ["house", "황금 성", 3],
  d_apple: ["deco", "사과나무", 0], d_palm: ["deco", "야자나무", 0], d_flower: ["deco", "꽃덤불", 0], d_pond: ["deco", "연못", 1], d_bench: ["deco", "기타 벤치", 1], d_fountain: ["deco", "분수", 1],
  d_gramo: ["deco", "축음기", 1], d_drum: ["deco", "드럼 세트", 1], d_piano: ["deco", "화이트 피아노", 2], d_lamp: ["deco", "음표 가로등", 0], d_tent: ["deco", "캠핑 텐트", 0], d_statue: ["deco", "황금 음표상", 2],
  s_rocker: ["skin", "번개 로커", 1], s_dj: ["skin", "디제이 민트", 1], s_knight: ["skin", "왕관 기사", 2], s_astro: ["skin", "우주 비행사", 2], s_wizard: ["skin", "별 마법사", 2], s_dragon: ["skin", "드래곤 로드", 3]
};
const GACHA = { cost: 100, cost10: 900, every: 10, gift: 2, dayGoal: 5, twice: ["2026-12-29", "2026-12-30"], odds: [60, 28, 10, 2], pity: 20, dup: [5, 10, 25, 60], price: [25, 50, 120, 300], setBox: 3, place: 24 };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const itemOf = k => has(ITEMS, k) ? ITEMS[k] : null;
const pool = g => Object.keys(ITEMS).filter(k => ITEMS[k][2] === g);
const setsDone = own => [0, 1, 2, 3].filter(g => pool(g).every(k => own[k])).length;
// 하루 5곡을 채운 날마다 상자 하나(대회 전날과 당일은 둘). wins는 { "날짜/구간": 횟수 }
const dayCount = (wins, day) => Object.keys(wins).reduce((n, k) => n + (k.slice(0, 10) === day ? wins[k] : 0), 0);
const dayBox = day => GACHA.twice.includes(day) ? 2 : 1;
const dayBoxes = wins => [...new Set(Object.keys(wins).map(k => k.slice(0, 10)))].reduce((n, d) => n + (dayCount(wins, d) >= GACHA.dayGoal ? dayBox(d) : 0), 0);
// 받은 상자 수: 첫 선물 + 10곡마다 하나 + 하루 목표 + 등급 도감 완성 보너스
const boxesEarned = (total, own, wins) => GACHA.gift + Math.floor(total / GACHA.every) + dayBoxes(wins) + GACHA.setBox * setsDone(own);
const G0 = () => ({ own: {}, shard: 0, pity: 0, opened: 0 });
