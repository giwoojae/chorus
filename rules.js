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
// 크리스마스 버닝: 12월 24일 저녁 6시부터 27일 밤 11시 59분까지. 포인트, 상자, 조각은 두 배, 입장권은 두 곡에 한 장. 음표는 그대로
const EVENT = { name: "크리스마스 버닝", start: Date.UTC(2026, 11, 24, 9), end: Date.UTC(2026, 11, 27, 15), x: 2, ticket: 2 };
const burning = t => t >= EVENT.start && t < EVENT.end, boost = t => burning(t) ? EVENT.x : 1;
const EV0 = winKey(EVENT.start), EV1 = winKey(EVENT.end - 1);   // 이벤트의 첫 구간과 마지막 구간
// 크리스마스 당일(12월 25일 0시~밤 12시)에 들어온 사람에게 10회 뽑기권을 한 장 준다. 쓰지 않은 뽑기권은 뒤에도 남는다
const GIFT = { name: "크리스마스 선물", start: Date.UTC(2026, 11, 24, 15), end: Date.UTC(2026, 11, 25, 15), n: 1 };
const giveGift = (g, t) => { if (g.gx || t < GIFT.start || t >= GIFT.end) return false; g.gx = t; g.tc = (g.tc || 0) + GIFT.n; return true; };
const evSongs = wins => Object.keys(wins).reduce((n, k) => n + (k >= EV0 && k <= EV1 ? wins[k] : 0), 0);
const WIN_NAME = ["새벽", "오전 6~12시", "오후 12~6시", "저녁 6~12시"];
const winName = k => { const [d, b] = k.split("/"); return `${+d.slice(5, 7)}월 ${+d.slice(8)}일 ${WIN_NAME[+b]}`; };
// 같은 횟수는 같은 등수(1, 1, 3). 0번은 등수 없음
const ranked = (list, f) => { const v = list.filter(x => f(x) > 0).sort((a, b) => f(b) - f(a)); return v.map(x => ({ x, n: f(x), r: 1 + v.filter(y => f(y) > f(x)).length })); };

// 수집품: 종류, 이름, 등급(0 일반 1 희귀 2 영웅 3 전설, -1은 처음부터 있는 것)
const KINDS = { mon: "몬스터", rare: "특별", house: "집", deco: "정원", bg: "배경", skin: "내 모습" };
const GRADES = ["일반", "희귀", "영웅", "전설"];
const ITEMS = {
  s_a: ["skin", "한결", -1], s_b: ["skin", "보리", -1], s_c: ["skin", "도윤", -1], s_rocker: ["skin", "번개 로커", 1], s_dj: ["skin", "디제이 민트", 1], s_knight: ["skin", "왕관 기사", 2],
  s_astro: ["skin", "우주 비행사", 2], s_wizard: ["skin", "별 마법사", 2], s_dragon: ["skin", "드래곤 로드", 3], s_dancer: ["skin", "스트릿 댄서", 1], s_singer: ["skin", "통기타 가수", 1], s_skier: ["skin", "눈꽃 스키어", 1],
  s_pirate: ["skin", "해적 선장", 2], s_ninja: ["skin", "사이버 닌자", 2], s_maestro: ["skin", "은하 지휘자", 3],
  s_pajama: ["skin", "꿀잠 파자마", 1], s_dino: ["skin", "공룡 잠옷", 1], s_bee: ["skin", "꿀벌 래퍼", 1], s_boba: ["skin", "버블티 덕후", 1], s_ghost: ["skin", "꼬마 유령", 2], s_nyang: ["skin", "냥후드 건반", 2],
  m_lizard: ["mon", "스피커룡", 2], m_sheep: ["mon", "찌릿양", 1], m_penguin: ["mon", "헤드펭", 1], m_cat: ["mon", "고스트냥", 2], m_bear: ["mon", "마라곰", 0], m_dragon: ["mon", "골드래곤", 3],
  m_hamster: ["mon", "목청햄", 0], m_duck: ["mon", "폴짝오리", 0], m_seal: ["mon", "울보물개", 1], m_hedge: ["mon", "뿌뿌도치", 0], m_fox: ["mon", "바이올여우", 2], m_corgi: ["mon", "둥둥코기", 1],
  m_dino: ["mon", "꾸벅공룡", 0], m_turtle: ["mon", "북거북", 0], m_frog: ["mon", "우쿨개굴", 0], m_robot: ["mon", "삐빅봇", 2], m_phoenix: ["mon", "크리스탈 피닉스", 3], m_whale: ["mon", "별고래", 3],
  m_rabbit: ["mon", "짝짝토끼", 0], m_chick: ["mon", "방울병아리", 0], m_mouse: ["mon", "리코더쥐", 0], m_panda: ["mon", "탬버린판다", 0], m_elephant: ["mon", "색소코끼리", 1], m_parrot: ["mon", "트럼펫앵무", 1],
  m_raccoon: ["mon", "흥얼너구리", 1], m_koala: ["mon", "하모코알라", 1], m_deer: ["mon", "오로라사슴", 2], m_chameleon: ["mon", "네온카멜레온", 2], m_cheetah: ["mon", "번개치타", 2], m_unicorn: ["mon", "달빛 유니콘", 3],
  w_bear: ["rare", "각성 마라곰", 2], w_sheep: ["rare", "각성 찌릿양", 3], w_frog: ["rare", "각성 우쿨개굴", 2], w_hamster: ["rare", "각성 목청햄", 2], w_dino: ["rare", "각성 꾸벅공룡", 2], w_turtle: ["rare", "각성 북거북", 2],
  w_penguin: ["rare", "각성 헤드펭", 3], w_corgi: ["rare", "각성 둥둥코기", 3], w_hedge: ["rare", "각성 뿌뿌도치", 2], w_seal: ["rare", "각성 울보물개", 3], z_lizard: ["rare", "반짝 스피커룡", 3], z_cat: ["rare", "반짝 고스트냥", 3],
  z_dragon: ["rare", "반짝 골드래곤", 3], z_duck: ["rare", "반짝 폴짝오리", 1], z_fox: ["rare", "반짝 바이올여우", 3], z_robot: ["rare", "반짝 삐빅봇", 3], z_phoenix: ["rare", "반짝 크리스탈 피닉스", 3], z_whale: ["rare", "반짝 별고래", 3],
  z_rabbit: ["rare", "반짝 짝짝토끼", 1], z_chick: ["rare", "반짝 방울병아리", 1], z_mouse: ["rare", "반짝 리코더쥐", 1], z_panda: ["rare", "반짝 탬버린판다", 1], z_elephant: ["rare", "반짝 색소코끼리", 2], z_parrot: ["rare", "반짝 트럼펫앵무", 2],
  z_raccoon: ["rare", "반짝 흥얼너구리", 2], z_koala: ["rare", "반짝 하모코알라", 2], z_deer: ["rare", "반짝 오로라사슴", 3], z_chameleon: ["rare", "반짝 네온카멜레온", 3], z_cheetah: ["rare", "반짝 번개치타", 3], z_unicorn: ["rare", "반짝 달빛 유니콘", 3],
  h_cottage: ["house", "버섯지붕 집", 0], h_cabin: ["house", "통나무집", 0], h_igloo: ["house", "이글루", 1], h_boombox: ["house", "붐박스 하우스", 2], h_stage: ["house", "야외 공연장", 2], h_castle: ["house", "황금 성", 3],
  h_brick: ["house", "빨간 벽돌집", 0], h_tree: ["house", "트리하우스", 1], h_mill: ["house", "풍차집", 1], h_light: ["house", "등대집", 1], h_lodge: ["house", "크리스마스 산장", 2], h_cloud: ["house", "구름 궁전", 3],
  d_apple: ["deco", "사과나무", 0], d_palm: ["deco", "야자나무", 0], d_flower: ["deco", "꽃덤불", 0], d_pond: ["deco", "연못", 1], d_bench: ["deco", "기타 벤치", 1], d_fountain: ["deco", "분수", 1],
  d_gramo: ["deco", "축음기", 1], d_drum: ["deco", "드럼 세트", 1], d_piano: ["deco", "화이트 피아노", 2], d_lamp: ["deco", "음표 가로등", 0], d_tent: ["deco", "캠핑 텐트", 0], d_statue: ["deco", "황금 음표상", 2],
  d_pine: ["deco", "소나무", 0], d_sun: ["deco", "해바라기밭", 0], d_shroom: ["deco", "버섯 무리", 0], d_fence: ["deco", "나무 울타리", 0], d_post: ["deco", "우체통", 0], d_path: ["deco", "돌길", 0],
  d_swing: ["deco", "그네", 0], d_picnic: ["deco", "피크닉 매트", 0], d_snowman: ["deco", "눈사람", 1], d_fire: ["deco", "모닥불", 1], d_cherry: ["deco", "벚꽃나무", 1], d_hammock: ["deco", "해먹", 1],
  d_xylo: ["deco", "실로폰 다리", 1], d_xmas: ["deco", "크리스마스트리", 1], d_speaker: ["deco", "대형 스피커", 2], d_balloon: ["deco", "열기구", 2], d_carousel: ["deco", "회전목마", 2], d_rainbow: ["deco", "무지개 폭포", 3],
  b_base: ["bg", "기본 섬", -1], b_sunset: ["bg", "노을 섬", 1], b_cherry: ["bg", "벚꽃 섬", 1], b_snow: ["bg", "눈 내리는 섬", 2], b_night: ["bg", "밤하늘 섬", 2], b_sea: ["bg", "바닷속 섬", 2],
  b_aurora: ["bg", "오로라 섬", 3],
  // 12월 25일 신규
  m_mammoth: ["mon", "빙하 맘모스", 3], m_wolf: ["mon", "트럼본늑대", 2], s_santa: ["skin", "한밤의 산타", 2], m_croc: ["mon", "아코디악어", 1], m_octo: ["mon", "둥둥문어", 1], s_cocoa: ["skin", "코코아 알바", 1],
  m_clam: ["mon", "캐스터네조개", 0], m_bird: ["mon", "삑삑참새", 0], m_cookie: ["mon", "생강쿠키몬", 0], m_puffer: ["mon", "마라카복어", 0]
};
// 날마다 아침 6시에 새로 나오는 것. 그때까지는 뽑기, 도감, 조각 교환에 없다. 하루 10종: 전설 1, 영웅 2, 희귀 3, 일반 4
const DEBUT = {
  "2026-12-25": ["m_mammoth", "m_wolf", "s_santa", "m_croc", "m_octo", "s_cocoa", "m_clam", "m_bird", "m_cookie", "m_puffer"]
};
const NEWEST = Object.keys(DEBUT).sort().pop();   // 이 화면이 아는 가장 늦은 신규 날짜. 서버는 화면이 모르는 신규를 뽑기에서 뺀다
const knows = (k, d) => !Object.keys(DEBUT).some(x => DEBUT[x].includes(k) && !(x <= String(d || "")));
const OUT = Object.fromEntries(Object.entries(DEBUT).flatMap(([d, v]) => v.map(k => [k, Date.parse(d + "T06:00:00+09:00")])));
const clock_ = () => typeof now === "function" ? now() : Date.now();   // 학생 화면은 서버에 맞춘 시각을 쓴다
const SOON = { includes: k => OUT[k] > clock_() };
const isNew = k => OUT[k] <= clock_() && clock_() < OUT[k] + DAY;      // 나온 지 하루가 안 된 것
// 묶음: 넷을 다 모으면 상자를 받는다
const SETS = { "캠핑": ["h_cabin", "d_tent", "d_fire", "d_hammock"], "겨울": ["h_igloo", "d_snowman", "d_xmas", "s_skier"], "밴드": ["d_drum", "d_bench", "s_rocker", "m_corgi"], "숲속": ["h_cottage", "d_shroom", "d_pine", "d_apple"], "소풍": ["d_picnic", "d_swing", "d_flower", "d_sun"], "바닷가": ["d_palm", "h_light", "m_seal", "s_pirate"], "공연": ["h_stage", "d_speaker", "s_dj", "d_lamp"], "우주": ["s_astro", "m_robot", "s_wizard", "m_whale"], "동화": ["h_castle", "s_knight", "m_unicorn", "d_carousel"], "클래식": ["d_piano", "d_gramo", "m_fox", "s_maestro"] };
// 모두가 처음부터 가진 것
const FIRST = ["h_cottage", "d_apple", "d_flower", "d_lamp", "d_bench", "d_fence", "m_hamster"];
const GACHA = { cost: 100, cost10: 900, every: 10, gift: 2, dayFirst: 1, dayGoal: 5, twice: ["2026-12-29", "2026-12-30"], odds: [50, 35, 12, 3], pity: 20, dup: [5, 10, 25, 60], price: [25, 50, 120, 300], setBox: 2, place: 24 };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const itemOf = k => has(ITEMS, k) && !SOON.includes(k) ? ITEMS[k] : null;
const pool = g => Object.keys(ITEMS).filter(k => ITEMS[k][2] === g && !SOON.includes(k));
const setsDone = own => Object.keys(SETS).filter(s => SETS[s].every(k => own[k])).length;
// 하루 5곡을 채운 날마다 상자 하나(대회 전날과 당일은 둘). wins는 { "날짜/구간": 횟수 }
const dayCount = (wins, day) => Object.keys(wins).reduce((n, k) => n + (k.slice(0, 10) === day ? wins[k] : 0), 0);
const dayBox = day => GACHA.twice.includes(day) ? 2 : 1;
const dayBoxes = wins => [...new Set(Object.keys(wins).map(k => k.slice(0, 10)))].reduce((n, d) => { const c = dayCount(wins, d); return n + (c >= 1 ? GACHA.dayFirst : 0) + (c >= GACHA.dayGoal ? dayBox(d) : 0); }, 0);
// 이벤트 동안 노래로 받은 상자만큼 더 준다. 끝난 때와 시작한 때의 상자 수를 견주므로 이벤트 전과 뒤의 곡은 그대로다
const until = (wins, ok) => Object.fromEntries(Object.entries(wins).filter(([k]) => ok(k)));
const songBoxes = (total, wins) => Math.floor(total / GACHA.every) + dayBoxes(wins);
const eventBoxes = (total, wins) => { const n = evSongs(wins); if (!n) return 0; const end = total - Object.keys(wins).reduce((s, k) => s + (k > EV1 ? wins[k] : 0), 0); return (EVENT.x - 1) * (songBoxes(end, until(wins, k => k <= EV1)) - songBoxes(end - n, until(wins, k => k < EV0))); };
// 받은 상자 수: 첫 선물 + 10곡마다 하나 + 하루 목표 + 이벤트 + 묶음 완성 보너스
const boxesEarned = (total, own, wins) => GACHA.gift + songBoxes(total, wins) + eventBoxes(total, wins) + GACHA.setBox * setsDone(own);
const G0 = () => ({ own: {}, shard: 0, pity: 0, opened: 0 });
