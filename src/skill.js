// 몬스터마다 하나뿐인 전용 스킬과 전용 증강. 노래 박자를 세다가 저절로 쓴다
// n 이름, h 설명, u 증강 이름과 설명, c 색, cd 반 박자 수(24면 약 10초), f(누가, 증강을 얻었나, 도구)
const Y = "#ffd83d", O = "#ffb36b", G = "#7bea63", V = "#c98bff", B = "#7fe3ff", F = "#ff7f2a", T = "#3fe0c5", TAU = 6.283;
const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

export const SKILL = {
  hamster: { n: "힘껏 한 소절", h: "앞쪽으로 큰 소리를 내질러 적을 밀어냅니다", u: ["두 번째 소절", "뒤쪽으로도 한 번 더 내지릅니다"], c: Y, cd: 22, f(e, a, H) { const t = H.near(e), d = t ? ang(e, t) : 0; for (const b of a ? [0, Math.PI] : [0]) H.later(b ? .3 : 0, () => H.cone(e.x, e.y - 14, d + b, 190, .75, H.P(e) * 1.7, Y, 260)); } },
  cat: { n: "유령 걸음", h: "적 넷 사이를 차례로 뛰어다니며 벱니다", u: ["아홉 번째 걸음", "뛰어다니는 적이 아홉으로 늘어납니다"], c: V, cd: 24, f(e, a, H) { const s = new Set(); let n = a ? 9 : 4; const go = () => { const f = n-- > 0 && H.near(e, 240, s); if (!f) return; s.add(f); H.leap(e, f.x, f.y + 4, .13, 14, () => { H.cut(f, H.P(e) * 1.9, ang(e, f)); go(); }); }; go(); } },
  mouse: { n: "피리 부는 쥐", h: "화면에 떨어진 음표를 모두 불러옵니다", u: ["홀린 발걸음", "가까운 적들도 피리 소리에 2초 동안 멈춥니다"], c: Y, cd: 34, f(e, a, H) { H.gather(); H.ring(e.x, e.y, 130, H.P(e) * .8, Y); if (a) for (const f of H.in(e.x, e.y, 170)) H.stun(f, 2); } },
  koala: { n: "나른한 하모니", h: "둘레의 적을 4초 동안 느리게 만듭니다", u: ["깊은 잠", "느려지기 전에 1.5초 동안 멈춥니다"], c: T, cd: 26, f(e, a, H) { H.peal(e.x, e.y, 230, T); for (const f of H.in(e.x, e.y, 240)) { H.slow(f, 4); H.hit(f, H.P(e) * .6); if (a) H.stun(f, 1.5); } } },
  chick: { n: "방울 소나기", h: "적의 머리 위로 방울 여섯 개를 떨어뜨립니다", u: ["장대비", "방울이 열두 개로 늘어납니다"], c: Y, cd: 22, f(e, a, H) { for (let i = 0; i < (a ? 12 : 6); i++) H.later(i * .09, () => { const f = H.any(e); if (f) H.drop(f.x, f.y, 40, H.P(e) * 1.3, Y); }); } },
  hedge: { n: "가시 세우기", h: "사방으로 가시 스무 개를 쏩니다", u: ["한 번 더 뿌뿌", "잠시 뒤 가시를 다시 쏩니다"], c: O, cd: 22, f(e, a, H) { for (let j = 0; j < (a ? 2 : 1); j++) H.later(j * .4, () => { for (let i = 0; i < 20; i++) H.dart(e.x, e.y - 12, (i + j * .5) / 20 * TAU, H.P(e) * .72, O, 3); }); } },
  duck: { n: "물웅덩이 뛰기", h: "적이 모인 곳으로 뛰어들어 물을 튀깁니다", u: ["첨벙첨벙", "세 번 연달아 뛰어듭니다"], c: B, cd: 22, f(e, a, H) { let n = a ? 3 : 1; const go = () => { if (n-- <= 0) return; const p = H.pack(e); H.leap(e, p.x, p.y, .36, 60, () => { H.boom(p.x, p.y, 72, H.P(e) * 2.6, B); for (const f of H.in(p.x, p.y, 80)) H.slow(f, 2.5); go(); }); }; go(); } },
  phoenix: { n: "불새의 길", h: "적 무리를 뚫고 날며 지나간 자리에 불길을 남깁니다", u: ["다시 타오르는 불", "한 판에 한 번, 쓰러질 때 체력 절반으로 일어납니다"], c: F, cd: 24, f(e, a, H) { const p = H.pack(e), d = ang(e, p), x = e.x, y = e.y, L = 260; H.leap(e, x + Math.cos(d) * L, y + Math.sin(d) * L, .5, 26, null); for (let i = 1; i < 6; i++) H.later(i * .09, () => { const X = x + Math.cos(d) * L * i / 5, Q = y + Math.sin(d) * L * i / 5; H.boom(X, Q, 58, H.P(e) * 1.1, F); H.area({ x: X, y: Q, r: 46, life: 3, d: H.P(e) * .3, c: F }); }); } },
  parrot: { n: "따라 하기", h: "함께 온 친구들의 공격을 한 번 더 하게 합니다", u: ["두 번 따라 하기", "친구들이 공격을 두 번 더 합니다"], c: O, cd: 18, f(e, a, H) { for (let i = 0; i < (a ? 2 : 1); i++) H.later(.12 + i * .4, () => H.again(e)); } },
  frog: { n: "긴 혀", h: "멀리 있는 적 다섯을 혀로 끌어당깁니다", u: ["꿀꺽", "끌려온 자리에서 크게 터집니다"], c: G, cd: 22, f(e, a, H) { const L = H.in(e.x, e.y, 300).sort((p, q) => H.d(e, q) - H.d(e, p)).slice(0, 5); L.forEach((f, i) => H.later(i * .07, () => { H.line(e.x, e.y - 14, ang(e, f), H.d(e, f), 5, 0, G); H.hit(f, H.P(e) * 1.9); H.pull(f, e, .8); })); if (a) H.later(.75, () => H.boom(e.x, e.y, 95, H.P(e) * 1.8, G)); } },
  corgi: { n: "신나는 북소리", h: "4초 동안 모두의 공격이 절반 더 자주 나갑니다", u: ["멈추지 않는 북", "북소리가 7초 동안 이어집니다"], c: G, cd: 30, f(e, a, H) { H.fast(a ? 7 : 4); H.ring(e.x, e.y, 100, H.P(e) * .7, G); } },
  dino: { n: "꾸벅 쿵", h: "졸다가 넘어지며 땅을 울려 적을 잠깐 멈춥니다", u: ["깊은 꾸벅", "울림이 두 배로 넓어집니다"], c: V, cd: 24, f(e, a, H) { const r = a ? 220 : 120; H.leap(e, e.x, e.y, .45, 70, () => { H.ring(e.x, e.y, r, H.P(e) * 1.5, V, 1); H.shake(.3); for (const f of H.in(e.x, e.y, r)) H.stun(f, 1.1); }); } },
  panda: { n: "탬버린 던지기", h: "탬버린 여섯 개를 사방으로 던졌다가 받습니다", u: ["큰 탬버린", "탬버린이 두 배로 커집니다"], c: G, cd: 24, f(e, a, H) { for (let i = 0; i < 6; i++) H.disc(e, i / 6 * TAU, H.P(e) * 1.1, a ? 28 : 15, G); } },
  raccoon: { n: "슬쩍하기", h: "가까운 적 여섯을 때리고 음표를 하나씩 훔칩니다", u: ["간식까지 슬쩍", "훔칠 때마다 체력도 6 회복합니다"], c: Y, cd: 24, f(e, a, H) { const L = H.in(e.x, e.y, 230).sort((p, q) => H.d(e, p) - H.d(e, q)).slice(0, 6), p = L[0]; if (!p) return; H.leap(e, p.x, p.y, .2, 20, () => { for (const f of L) { H.gem(f.x, f.y, 2); H.cut(f, H.P(e) * 1.5, ang(e, f)); } if (a) H.heal(6); }); } },
  elephant: { n: "색소폰 콧김", h: "넓은 바람을 불어 적을 멀리 날립니다", u: ["무거운 저음", "날아간 적이 3초 동안 느려집니다"], c: O, cd: 24, f(e, a, H) { const p = H.pack(e), L = H.cone(e.x, e.y - 18, ang(e, p), 240, 1, H.P(e) * 1.6, O, 520); if (a) for (const f of L) H.slow(f, 3); } },
  whale: { n: "별똥별", h: "하늘에서 별 다섯 개를 떨어뜨립니다", u: ["소원을 비는 별", "마지막에 아주 큰 별이 하나 더 떨어집니다"], c: B, cd: 24, f(e, a, H) { for (let i = 0; i < 5; i++) H.later(i * .17, () => { const p = H.pack(e); H.drop(p.x, p.y, 72, H.P(e) * 1.6, B); }); if (a) H.later(1.15, () => { const p = H.pack(e); H.drop(p.x, p.y, 150, H.P(e) * 3, Y); H.shake(.4); }); } },
  lizard: { n: "최대 음량", h: "울림을 세 번 연달아 터뜨립니다", u: ["음량 한 칸 더", "울림이 다섯 번으로 늘어납니다"], c: V, cd: 24, f(e, a, H) { for (let i = 0; i < (a ? 5 : 3); i++) H.ring(e.x, e.y, 110 + i * 28, H.P(e) * .8, V, 1, i * .22); } },
  bear: { n: "마라카스 연타", h: "적이 모인 곳에 뛰어들어 세 번 내리칩니다", u: ["신난 마무리", "마지막 한 번이 두 배로 크고 아픕니다"], c: F, cd: 24, f(e, a, H) { const p = H.pack(e); H.leap(e, p.x, p.y, .34, 40, () => { for (let i = 0; i < 3; i++) { const z = a && i === 2 ? 2 : 1; H.later(i * .2, () => { e.pop = 1; H.boom(p.x, p.y, 56 * (z > 1 ? 1.8 : 1), H.P(e) * 1.2 * z, F); }); } }, .5); } },
  sheep: { n: "정전기 털", h: "4초 동안 둘레에 정전기를 일으켜 적을 감전시킵니다", u: ["겨울 스웨터", "더 넓게 7초 동안 이어집니다"], c: B, cd: 26, f(e, a, H) { for (let i = 0; i < (a ? 14 : 8); i++) H.later(i * .5, () => { for (const f of H.in(e.x, e.y, a ? 190 : 140).slice(0, 4)) H.zap(e, f, H.P(e) * .55, B); }); } },
  cheetah: { n: "번개 질주", h: "적 무리를 번개처럼 두 번 꿰뚫고 달립니다", u: ["다리가 안 보임", "네 번 꿰뚫습니다"], c: B, cd: 22, f(e, a, H) { let n = a ? 4 : 2; const go = () => { if (n-- <= 0) return; const p = H.pack(e), d = ang(e, p), L = Math.min(300, H.d(e, p) + 90), x = e.x, y = e.y; H.line(x, y - 10, d, L, 26, H.P(e) * 1.5, B); H.leap(e, x + Math.cos(d) * L, y + Math.sin(d) * L, .17, 6, go); }; go(); } },
  robot: { n: "조준 사격", h: "가장 튼튼한 적 하나에 광선을 네 번 쏩니다", u: ["약점 분석", "맞은 적이 5초 동안 피해를 30% 더 받습니다"], c: T, cd: 22, f(e, a, H) { for (let i = 0; i < 4; i++) H.later(i * .16, () => { const f = H.strong(e); if (!f) return; if (a) f.weak = 5; H.line(e.x, e.y - 18, ang(e, f), 380, 10, H.P(e) * 1.4, T); }); } },
  unicorn: { n: "달빛 가호", h: "다음 공격 한 번을 막아 주고 체력을 6 회복합니다", u: ["보름달", "공격을 두 번 막아 줍니다"], c: V, cd: 38, f(e, a, H) { H.guard(a ? 2 : 1); H.heal(6); H.ring(e.x, e.y, 120, H.P(e) * 1.2, V); } },
  turtle: { n: "단단한 등딱지", h: "둘레의 적 총알을 지우고 적을 밀어냅니다", u: ["등딱지 빌려주기", "다음 공격 한 번도 막아 줍니다"], c: G, cd: 28, f(e, a, H) { H.wipe(260); H.ring(e.x, e.y, 150, H.P(e) * 1.4, G, 1); if (a) H.guard(1); } },
  chameleon: { n: "색 바꾸기", h: "다른 몬스터의 완성된 공격 하나를 흉내 냅니다", u: ["두 가지 색", "두 가지를 이어서 흉내 냅니다"], c: T, cd: 22, f(e, a, H) { const L = ["fan", "ring", "bolt", "beam", "bomb"].sort(() => H.R() - .5); for (let i = 0; i < (a ? 2 : 1); i++) H.later(i * .4, () => H.as(e, L[i])); } },
  dragon: { n: "황금 숨결", h: "황금빛 불을 한 바퀴 돌며 내뿜습니다", u: ["황금 폭풍", "두 바퀴를 돕니다"], c: Y, cd: 26, f(e, a, H) { const n = 12, s = ang(e, H.pack(e)); for (let i = 0; i < n * (a ? 2 : 1); i++) H.later(i * .06, () => H.line(e.x, e.y - 18, s + i / n * TAU, 230, 17, H.P(e) * .95, Y)); } },
  fox: { n: "현의 거미줄", h: "바이올린 줄 세 가닥을 쳐서 닿은 적을 묶습니다", u: ["튕기는 줄", "묶인 적이 풀릴 때 한 번 더 다칩니다"], c: T, cd: 24, f(e, a, H) { const p = H.pack(e), s = H.R() * 3; for (let i = 0; i < 3; i++) H.later(i * .1, () => { const b = s + i * 1.047; for (const f of H.line(p.x - Math.cos(b) * 150, p.y - Math.sin(b) * 150, b, 300, 15, H.P(e) * 1.5, T)) { if (f.stun <= 0 && a) H.later(1.2, () => H.hit(f, H.P(e) * 1.4)); H.stun(f, 1.2); } }); } },
  penguin: { n: "비트 떨어뜨리기", h: "숨을 고른 뒤 크게 한 번 터뜨립니다", u: ["앙코르 비트", "한 박자 뒤에 한 번 더 터뜨립니다"], c: B, cd: 24, f(e, a, H) { H.peal(e.x, e.y, 60, B); for (let i = 0; i < (a ? 2 : 1); i++) H.later(.88 * (i + 1), () => { H.shake(.35); H.boom(e.x, e.y, 150, H.P(e) * 1.8, B); }); } },
  rabbit: { n: "짝짝 박수", h: "적을 한곳으로 모은 뒤 손뼉을 칩니다", u: ["박수 갈채", "손뼉을 세 번 칩니다"], c: O, cd: 24, f(e, a, H) { const p = H.pack(e); for (const f of H.in(p.x, p.y, 150)) H.pull(f, p, .75); for (let i = 0; i < (a ? 3 : 1); i++) H.later(.42 + i * .22, () => { e.pop = 1; H.boom(p.x, p.y, 74, H.P(e) * (a ? 1.4 : 2), O); }); } },
  seal: { n: "눈물 웅덩이", h: "발밑에 눈물 웅덩이를 만들어 적을 느리게 합니다", u: ["따뜻한 눈물", "웅덩이 안에 있으면 체력이 조금씩 회복됩니다"], c: B, cd: 26, f(e, a, H) { const g = H.me(); H.area({ x: g.x, y: g.y, r: 105, life: 5, d: H.P(e) * .32, slow: 1, heal: a ? 1.2 : 0, c: B }); } },
  deer: { n: "오로라 장막", h: "적이 오는 쪽에 빛의 장막 세 개를 칩니다", u: ["긴 겨울밤", "장막이 다섯 개로 늘어납니다"], c: T, cd: 26, f(e, a, H) { const g = H.me(), p = H.pack(e), d = ang(g, p), n = a ? 5 : 3, k = [T, V, B]; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 74; H.area({ x: g.x + Math.cos(d) * 95 - Math.sin(d) * o, y: g.y + Math.sin(d) * 95 + Math.cos(d) * o, r: 44, life: 4.5, d: H.P(e) * .42, slow: 1, c: k[i % 3] }); } } },
  mammoth: { n: "빙하기", h: "화면의 적을 모두 얼려 1.6초 동안 멈춥니다", u: ["깨지는 얼음", "얼음이 풀릴 때 깨지며 크게 다칩니다"], c: B, cd: 30, f(e, a, H) { H.leap(e, e.x, e.y, .4, 34, () => { H.shake(.4); H.peal(e.x, e.y, 330, B); const L = H.in(e.x, e.y, 340); for (const f of L) { H.stun(f, 1.6); H.hit(f, H.P(e) * 1.2); } if (a) H.later(1.55, () => { for (const f of L) if (f.hp > 0) { H.spark(f.x, f.y, 26, B); H.hit(f, H.P(e) * 1.6); } }); }); } },
  wolf: { n: "달밤의 울음", h: "5초 동안 두 배로 아픈 공격이 훨씬 자주 나옵니다", u: ["초승달 이빨", "울면서 초승달 칼날 여덟 개도 던집니다"], c: Y, cd: 28, f(e, a, H) { H.keen(5); H.ring(e.x, e.y, 130, H.P(e) * 1.1, Y); if (a) for (let i = 0; i < 8; i++) H.disc(e, i / 8 * TAU, H.P(e) * .95, 17, Y); } },
  croc: { n: "아코디언 조이기", h: "양옆의 적을 한 줄로 끌어모으며 조입니다", u: ["활짝 펴기", "조인 뒤 다시 펴며 한 번 더 때립니다"], c: F, cd: 24, f(e, a, H) { const L = H.in(e.x, e.y, 200); H.line(e.x - 180, e.y - 10, 0, 360, 8, 0, F); for (const f of L) { H.pull(f, { x: e.x, y: f.y }, .8); H.hit(f, H.P(e) * 1.3); } if (a) H.later(.6, () => { H.boom(e.x, e.y, 120, H.P(e) * 1.5, F); }); } },
  octo: { n: "여덟 번 두드리기", h: "둘레 여덟 곳을 차례로 두드립니다", u: ["열여섯 번 두드리기", "바깥쪽 여덟 곳도 두드립니다"], c: V, cd: 24, f(e, a, H) { for (let i = 0; i < (a ? 16 : 8); i++) H.later(i * .08, () => { const r = i > 7 ? 160 : 88, b = i / 8 * TAU; e.pop = 1; H.boom(e.x + Math.cos(b) * r, e.y + Math.sin(b) * r * .9, 48, H.P(e) * 1.15, V); }); } },
  clam: { n: "딱 물기", h: "가장 튼튼한 적에게 뛰어가 세게 뭅니다", u: ["딱딱딱", "세 번 연달아 뭅니다"], c: F, cd: 20, f(e, a, H) { const f = H.strong(e); if (!f) return; H.leap(e, f.x, f.y + 4, .26, 30, () => { for (let i = 0; i < (a ? 3 : 1); i++) H.later(i * .16, () => { e.pop = 1; H.cut(f, H.P(e) * 4.2, i % 2 ? .6 : 2.5); }); }, .3); } },
  bird: { n: "급강하", h: "높이 올랐다가 세 번 내리꽂습니다", u: ["새 떼처럼", "여섯 번 내리꽂습니다"], c: T, cd: 22, f(e, a, H) { let n = a ? 6 : 3; const go = () => { if (n-- <= 0) return; const f = H.any(e); if (!f) return; H.leap(e, f.x, f.y, .24, 80, () => { H.boom(f.x, f.y, 44, H.P(e) * 2, T); go(); }); }; go(); } },
  cookie: { n: "부스러기 덫", h: "적이 밟으면 터지는 부스러기를 네 개 뿌립니다", u: ["한 봉지 더", "부스러기가 여덟 개로 늘어납니다"], c: O, cd: 24, f(e, a, H) { const g = H.me(), n = a ? 8 : 4, s = H.R() * TAU; for (let i = 0; i < n; i++) { const b = s + i / n * TAU, r = i % 2 ? 120 : 80; H.mine({ x: g.x + Math.cos(b) * r, y: g.y + Math.sin(b) * r, r: 62, d: H.P(e) * 1.9, c: O }); } } },
  puffer: { n: "부풀기", h: "몸을 크게 부풀렸다가 터뜨리며 가시를 쏩니다", u: ["한계까지", "두 배로 크게 부풀어 터집니다"], c: V, cd: 24, f(e, a, H) { e.puff = .7; e.puffm = a ? 1.5 : .8; H.later(.7, () => { H.boom(e.x, e.y, a ? 150 : 78, H.P(e) * 1.7, V); for (let i = 0; i < 12; i++) H.dart(e.x, e.y - 12, i / 12 * TAU, H.P(e) * .8, V, 2); }); } }
};
export const skillOf = k => SKILL[k.slice(2)], AWAKE = .85;   // 각성한 몬스터는 같은 스킬을 15% 자주 쓴다

/* ---------- 등급 ---------- */
// 일반은 스킬 하나, 희귀는 뒤에 여운이 붙고, 영웅은 마무리까지 두 단계, 전설은 그 몬스터만의 필살기로 끝난다
const around = (n, f, s = 0) => { for (let i = 0; i < n; i++) f(s + i / n * TAU, i); };
const RARE = {   // 무기마다 하나. [이름, 설명, 동작]
  note: ["따라가는 여운", "음표 네 개가 남은 적을 따라갑니다", (e, H) => around(4, b => H.seek(e, b, H.P(e) * .8))],
  fan: ["퍼지는 여운", "앞쪽으로 소리 일곱 갈래가 더 나갑니다", (e, H) => { const d = ang(e, H.pack(e)); for (let i = -3; i < 4; i++) H.dart(e.x, e.y - 12, d + i * .2, H.P(e) * .6, e.sk.c, 2); }],
  orbit: ["도는 여운", "원반 세 개가 돌다가 돌아옵니다", (e, H) => around(3, b => H.disc(e, b, H.P(e) * .7, 13, e.sk.c))],
  ring: ["번지는 여운", "작은 울림이 한 번 더 퍼집니다", (e, H) => H.ring(e.x, e.y, 105, H.P(e) * .8, e.sk.c)],
  bolt: ["튀는 여운", "번개가 가까운 적 넷에게 옮겨 붙습니다", (e, H) => H.in(e.x, e.y, 220).slice(0, 4).forEach((f, i) => H.later(i * .06, () => H.zap(e, f, H.P(e) * .9, e.sk.c)))],
  bomb: ["떨어지는 여운", "적이 모인 곳에 하나를 더 떨어뜨립니다", (e, H) => { const p = H.pack(e); H.drop(p.x, p.y, 58, H.P(e) * .9, e.sk.c); }],
  beam: ["뻗는 여운", "빛 한 줄기가 적을 꿰뚫습니다", (e, H) => H.line(e.x, e.y - 16, ang(e, H.pack(e)), 340, 13, H.P(e) * .9, e.sk.c)],
  rang: ["베는 여운", "칼날 두 개가 다녀옵니다", (e, H) => { const d = ang(e, H.pack(e)); for (const i of [-.3, .3]) H.disc(e, d + i, H.P(e) * .8, 15, e.sk.c); }]
};
const HERO = {
  note: ["대합창", "음표 열두 개가 화면의 적을 따라갑니다", (e, H) => around(12, b => H.seek(e, b, H.P(e) * .85))],
  fan: ["총주", "사방으로 소리를 두 겹 터뜨립니다", (e, H) => { for (let j = 0; j < 2; j++) H.later(j * .22, () => around(16, b => H.dart(e.x, e.y - 12, b, H.P(e) * .65, e.sk.c, 3), j * .2)); }],
  orbit: ["큰 회전", "큰 원반 여섯 개가 한 바퀴 쓸고 옵니다", (e, H) => around(6, b => H.disc(e, b, H.P(e) * .9, 24, e.sk.c))],
  ring: ["삼중 울림", "울림이 세 겹으로 넓게 퍼집니다", (e, H) => { for (let i = 0; i < 3; i++) H.ring(e.x, e.y, 120 + i * 45, H.P(e) * .75, e.sk.c, 1, i * .16); }],
  bolt: ["벼락 사슬", "번개가 적 열 명을 차례로 때립니다", (e, H) => { let a = e; H.in(e.x, e.y, 260).slice(0, 10).forEach((f, i) => H.later(i * .05, () => { H.zap(a, f, H.P(e) * 1.1, e.sk.c); a = { x: f.x, y: f.y + 6 }; })); }],
  bomb: ["큰 낙하", "아주 큰 하나를 떨어뜨립니다", (e, H) => { const p = H.pack(e); H.drop(p.x, p.y, 125, H.P(e) * 1.7, e.sk.c); }],
  beam: ["십자 광선", "빛이 네 방향으로 뻗습니다", (e, H) => around(4, b => H.line(e.x, e.y - 16, b, 330, 20, H.P(e) * 1.3, e.sk.c), ang(e, H.pack(e)))],
  rang: ["칼날 원무", "칼날 여덟 개가 사방을 베고 옵니다", (e, H) => around(8, b => H.disc(e, b, H.P(e) * .85, 17, e.sk.c))]
};
const all = (e, H, m, c, r = 300) => { for (const f of H.in(H.me().x, H.me().y, r)) { H.spark(f.x, f.y, 24, c); H.hit(f, H.P(e) * m); } };
const LEGEND = {
  dragon: ["황금 용의 강림", "용이 화면을 가로질러 날며 지나간 길을 불태웁니다", (e, H) => { const g = H.me(), y = g.y - 20; for (let j = -1; j < 2; j++) H.later((j + 1) * .22, () => H.line(g.x - 230, y + j * 95, 0, 460, 34, H.P(e) * 1.5, Y)); H.shake(.5); H.later(.3, () => { for (let i = 0; i < 5; i++) H.area({ x: g.x - 160 + i * 80, y, r: 44, life: 3, d: H.P(e) * .3, c: F }); }); }],
  phoenix: ["새벽의 불꽃", "불꽃이 세 번 피어나고 체력을 10 회복합니다", (e, H) => { const g = H.me(); H.heal(10); for (let i = 0; i < 3; i++) H.later(i * .28, () => H.boom(g.x, g.y, 95 + i * 45, H.P(e) * 1.1, F)); }],
  whale: ["은하수 해일", "별빛 물결이 화면을 쓸고 지나갑니다", (e, H) => { const g = H.me(); for (let i = 0; i < 6; i++) H.later(i * .11, () => { H.line(g.x - 170 + i * 68, g.y - 270, Math.PI / 2, 540, 30, H.P(e) * 1.6, B); }); H.later(.7, () => H.in(g.x, g.y, 300).forEach(f => H.slow(f, 3))); }],
  unicorn: ["만월", "달빛 아래 적을 1.5초 멈추고 적의 총알을 모두 지웁니다", (e, H) => { H.wipe(500); H.peal(H.me().x, H.me().y, 330, V); for (const f of H.in(H.me().x, H.me().y, 320)) H.stun(f, 1.5); all(e, H, 1.5, V); }],
  mammoth: ["눈사태", "얼음 덩어리 열 개가 쏟아집니다", (e, H) => { for (let i = 0; i < 10; i++) H.later(i * .08, () => { const f = H.any(e) || H.pack(e); H.drop(f.x, f.y, 66, H.P(e) * 1.2, B); }); H.shake(.5); }],
  sheep: ["먹구름 떼", "먹구름이 5초 동안 벼락을 떨어뜨립니다", (e, H) => { for (let i = 0; i < 15; i++) H.later(i * .33, () => { const f = H.any(e); if (f) H.zap({ x: f.x + 20, y: f.y - 230 }, f, H.P(e) * 1.6, B); }); }],
  penguin: ["전원 점프", "바닥이 네 박자 동안 크게 울립니다", (e, H) => { for (let i = 0; i < 4; i++) H.later(i * .44, () => { H.shake(.3); H.ring(H.me().x, H.me().y, 210, H.P(e) * .95, B, 1); }); }],
  corgi: ["행진곡", "6초 동안 공격이 절반 더 자주 나가고 원반 여덟 개가 뒤따릅니다", (e, H) => { H.fast(6); around(8, b => H.disc(e, b, H.P(e) * 1.1, 20, G)); }],
  seal: ["얼어붙은 파도", "파도가 밀려와 적을 멀리 밀고 느리게 합니다", (e, H) => { const g = H.me(); H.ring(g.x, g.y, 260, H.P(e) * 1.6, B, 1); H.ring(g.x, g.y, 200, H.P(e) * 1.1, B, 1, .3); for (const f of H.in(g.x, g.y, 280)) H.slow(f, 4); }],
  lizard: ["한계 음량", "소리 기둥 여덟 개가 사방으로 솟습니다", (e, H) => { H.shake(.5); around(8, b => H.line(e.x, e.y - 16, b, 300, 20, H.P(e) * 1.4, V)); }],
  cat: ["그림자 분신", "분신들이 화면의 적을 두 번씩 벱니다", (e, H) => { for (let i = 0; i < 2; i++) H.later(i * .3, () => { for (const f of H.in(H.me().x, H.me().y, 290).slice(0, 18)) H.cut(f, H.P(e) * 1.1, i ? .7 : 2.4); }); }],
  fox: ["마지막 악장", "현 여덟 줄이 화면을 가로지릅니다", (e, H) => { const g = H.me(); for (let i = 0; i < 8; i++) H.later(i * .08, () => { const b = i * .39; H.line(g.x - Math.cos(b) * 270, g.y - Math.sin(b) * 270, b, 540, 13, H.P(e) * .85, T); }); }],
  robot: ["전탄 발사", "보이는 적 모두를 한 번씩 조준해 쏩니다", (e, H) => H.in(H.me().x, H.me().y, 300).slice(0, 14).forEach((f, i) => H.later(i * .05, () => { H.line(e.x, e.y - 18, ang(e, f), H.d(e, f), 7, 0, T); H.hit(f, H.P(e) * 2); }))],
  deer: ["밤하늘 장막", "오로라가 둘레를 감싸 5초 동안 적을 막습니다", (e, H) => { const g = H.me(); around(7, b => H.area({ x: g.x + Math.cos(b) * 125, y: g.y + Math.sin(b) * 115, r: 48, life: 5, d: H.P(e) * .38, slow: 1, c: T })); }],
  chameleon: ["모든 색", "무기 네 가지를 완성된 힘으로 잇달아 씁니다", (e, H) => ["fan", "ring", "bolt", "bomb"].forEach((k, i) => H.later(i * .2, () => H.as(e, k)))],
  cheetah: ["빛의 속도", "번개가 되어 별 모양으로 다섯 번 달립니다", (e, H) => { const g = H.me(), p = i => ({ x: g.x + Math.cos(-1.57 + i * 2.513) * 170, y: g.y + Math.sin(-1.57 + i * 2.513) * 160 }); for (let i = 0; i < 5; i++) H.later(i * .11, () => { const a = p(i), b = p(i + 1); H.line(a.x, a.y, ang(a, b), H.d(a, b), 22, H.P(e) * 1.3, B); }); }]
};
// 등급에 따라 뒤에 붙는 것. 없으면 null
export const tierOf = (k, g, w) => g < 1 ? null : (g === 1 ? RARE[w] : g === 2 ? HERO[w] : LEGEND[k.slice(2)] || HERO[w]);
