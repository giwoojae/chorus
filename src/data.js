// 섬 게임의 규칙과 자료. 화면을 모르는 순수 계산만 둔다(node로 시험한다)
export const N = 20;                                   // 칸 수(가로세로)
export const RAD = [3.7, 4.6, 5.5, 6.5, 7.6, 8.8];     // 땅 크기 단계별 반지름(칸)
export const GROW = [150, 400, 900, 2500, 6000];       // 넓힐 때 드는 음표. 다른 조건은 없다
export const LEVEL = [0, 45, 100, 180, 290, 440, 640, 900, 1250, 1700];
export const edge = (a, s) => RAD[s] * (1 + .07 * Math.sin(3 * a + 1) + .045 * Math.sin(5 * a + 2.2) + .02 * Math.sin(9 * a));
export const pos = i => i - N / 2 + .5, cellOf = x => Math.floor(x + N / 2);
export const inLand = (i, j, s) => { const x = pos(i), z = pos(j); return i >= 0 && j >= 0 && i < N && j < N && Math.hypot(x, z) < edge(Math.atan2(z, x), s) - .55; };

// 땅 종류: 값, 필요한 섬 레벨
export const LAND = {
  g: { n: "잔디", cost: 0, lv: 1 }, p: { n: "돌길", cost: 2, lv: 1 }, f: { n: "꽃밭", cost: 4, lv: 1 },
  w: { n: "물", cost: 5, lv: 2 }, s: { n: "모래", cost: 2, lv: 2 }, d: { n: "나무 마루", cost: 6, lv: 3 }, i: { n: "눈밭", cost: 4, lv: 4 }
};
export const TAG = { nat: "자연", wat: "물가", lit: "불빛", mus: "음악", coz: "포근", swt: "달콤", win: "겨울", roy: "왕실", ply: "놀이" };
export const TAGS = {
  h_cottage: "nat coz", h_cabin: "coz nat", h_igloo: "win", h_boombox: "mus ply", h_stage: "mus lit", h_castle: "roy mus", h_brick: "coz", h_tree: "nat ply", h_mill: "mus nat", h_light: "wat lit", h_lodge: "win coz", h_cloud: "roy swt",
  d_apple: "nat swt", d_palm: "nat wat", d_flower: "nat", d_pond: "wat nat", d_bench: "coz mus", d_fountain: "wat roy", d_gramo: "mus coz", d_drum: "mus", d_piano: "mus roy", d_lamp: "lit", d_tent: "coz ply", d_statue: "mus roy",
  d_pine: "nat win", d_sun: "nat lit", d_shroom: "nat", d_fence: "coz", d_post: "coz", d_path: "nat", d_swing: "ply nat", d_picnic: "swt coz", d_snowman: "win ply", d_fire: "lit coz", d_cherry: "nat swt", d_hammock: "coz ply",
  d_xylo: "mus wat", d_xmas: "win lit", d_speaker: "mus lit", d_balloon: "ply", d_carousel: "ply lit", d_rainbow: "wat roy"
};
export const tagsOf = k => (TAGS[k] || "").split(" ").filter(Boolean);
// 가로세로 두 칸을 쓰는 것
const TWO = new Set(["d_pond", "d_fountain", "d_carousel", "d_balloon", "d_rainbow", "d_cherry", "d_hammock", "d_picnic", "d_speaker", "d_drum", "d_piano", "d_xylo"]);
export const size = k => k[0] === "h" || TWO.has(k) ? 2 : 1;
export const cells = (k, i, j) => size(k) === 2 ? [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]] : [[i, j]];
export const center = (k, i, j) => size(k) === 2 ? [pos(i) + .5, pos(j) + .5] : [pos(i), pos(j)];
export const canWet = k => k === "d_xylo";

// 몬스터가 좋아하는 것 둘
export const LIKES = {
  lizard: "mus lit", sheep: "lit coz", penguin: "win wat", cat: "lit mus", bear: "nat swt", dragon: "roy lit", hamster: "swt coz", duck: "wat ply", seal: "wat win", hedge: "nat mus", fox: "mus nat", corgi: "ply coz", dino: "nat coz", turtle: "wat nat", frog: "wat mus",
  robot: "lit ply", phoenix: "roy win", whale: "wat roy", rabbit: "nat ply", chick: "swt ply", mouse: "coz mus", panda: "nat swt", elephant: "wat ply", parrot: "nat mus", raccoon: "swt ply", koala: "coz nat", deer: "win nat", chameleon: "mus ply", cheetah: "lit ply", unicorn: "roy swt",
  mammoth: "win roy", wolf: "win mus", croc: "wat mus", octo: "wat ply", clam: "wat coz", bird: "nat win", cookie: "swt win", puffer: "wat swt"
};
export const likes = k => (LIKES[k.slice(2)] || "nat coz").split(" ");
export const SWIM = new Set(["duck", "seal", "penguin", "turtle", "frog", "whale", "elephant", "croc", "octo", "clam", "puffer"]);
export const swims = k => SWIM.has(k.slice(2));

// 명당: need는 아이템, near는 땅 종류(가까이 몇 칸), any는 종류 머리글자
export const SCENES = [
  { id: "camp", n: "캠핑장", need: ["d_tent", "d_fire"], h: "텐트 옆에 불이 필요합니다." },
  { id: "picnic", n: "사과나무 소풍", need: ["d_apple", "d_picnic"], h: "사과나무 밑에 앉을 자리를 놓습니다." },
  { id: "seat", n: "물가 벤치", need: ["d_bench"], near: { w: 2 }, h: "기타 벤치를 물 가까이에 둡니다." },
  { id: "flowerlane", n: "꽃길 가로등", need: ["d_lamp"], near: { f: 2, p: 2 }, h: "가로등 둘레에 꽃밭과 돌길을 깝니다." },
  { id: "hedge", n: "꽃 울타리", need: ["d_fence", "d_flower"], h: "울타리 옆에 꽃을 심습니다." },
  { id: "mail", n: "집 앞 우체통", need: ["d_post"], any: "h", near: { p: 2 }, h: "집 앞에 우체통을 세우고 돌길을 깝니다." },
  { id: "swing", n: "벚꽃 그네", need: ["d_cherry", "d_swing"], h: "벚꽃나무 옆에 탈것을 놓습니다." },
  { id: "stars", n: "해먹 쉼터", need: ["d_hammock", "d_lamp"], h: "해먹 옆에 가로등을 세웁니다." },
  { id: "shroom", n: "버섯 마을", need: ["h_cottage", "d_shroom"], h: "버섯지붕 집 옆에 같은 모양을 놓습니다." },
  { id: "forest", n: "숲속 축음기", need: ["d_gramo"], any2: ["d_pine", "d_apple", "d_cherry", "d_shroom"], h: "축음기 옆에 나무가 필요합니다." },
  { id: "bridge", n: "실로폰 다리", need: ["d_xylo"], near: { w: 3 }, h: "실로폰 다리는 물 위에 놓습니다." },
  { id: "beach", n: "야자수 해변", need: ["d_palm"], near: { w: 2, s: 2 }, h: "야자나무 둘레에 모래와 물을 깝니다." },
  { id: "light", n: "바닷가 등대", need: ["h_light"], near: { s: 2, w: 2 }, h: "등대집 둘레에 모래와 물을 깝니다." },
  { id: "sunny", n: "해바라기 마당", need: ["d_sun"], any: "h", h: "집 옆에 해바라기를 심습니다." },
  { id: "mill", n: "풍차 언덕", need: ["h_mill", "d_sun"], h: "풍차집 옆에 노란 꽃밭이 필요합니다." },
  { id: "snow", n: "눈사람 마을", need: ["h_igloo", "d_snowman"], h: "이글루 옆에 눈으로 만든 것을 놓습니다." },
  { id: "eve", n: "크리스마스 마당", need: ["h_lodge", "d_xmas"], h: "크리스마스 산장 앞에 트리를 세웁니다." },
  { id: "pines", n: "눈밭 소나무", need: ["d_pine"], near: { i: 3 }, h: "소나무 둘레에 눈밭을 깝니다." },
  { id: "cabin", n: "통나무집 모닥불", need: ["h_cabin", "d_fire"], h: "통나무집 앞에 불을 피웁니다." },
  { id: "band", n: "밴드 연습실", need: ["d_drum", "d_gramo"], h: "드럼 옆에 옛날 음악 기계를 놓습니다." },
  { id: "recital", n: "피아노 무대", need: ["d_piano"], near: { d: 3 }, h: "피아노 둘레에 나무 마루를 깝니다." },
  { id: "fest", n: "야외 콘서트", need: ["h_stage", "d_speaker"], h: "공연장 옆에 큰 스피커를 놓습니다." },
  { id: "park", n: "놀이공원", need: ["d_carousel", "d_balloon"], h: "회전목마 옆에 하늘을 나는 것을 놓습니다." },
  { id: "plaza", n: "분수 광장", need: ["d_fountain"], near: { p: 4 }, h: "분수 둘레에 돌길을 깝니다." },
  { id: "royal", n: "성 앞 분수", need: ["h_castle", "d_fountain"], h: "황금 성 앞에 분수를 놓습니다." },
  { id: "hall", n: "황금 연주회장", need: ["d_statue", "d_piano"], h: "황금 음표상 옆에 피아노를 놓습니다." },
  { id: "sky", n: "구름 폭포", need: ["h_cloud", "d_rainbow"], h: "구름 궁전 옆에 무지개가 필요합니다." },
  { id: "tree", n: "나무 놀이터", need: ["h_tree", "d_swing"], h: "트리하우스 옆에 탈것을 놓습니다." },
  { id: "lily", n: "연못 벤치", need: ["d_pond", "d_bench"], h: "연못 옆에 앉을 곳을 놓습니다." },
  { id: "boom", n: "길거리 공연", need: ["h_boombox", "d_drum"], h: "붐박스 하우스 옆에 두드리는 악기를 놓습니다." }
];

export const START = () => ({
  v: 2, t: 0, s: 0, land: [["p", 9, 12], ["p", 10, 11], ["p", 10, 10], ["f", 7, 11], ["f", 8, 11], ["f", 12, 9]], put: [["h_cottage", 9, 7, 0], ["d_apple", 12, 8, 0]],
  live: ["m_hamster"], notes: 150, all: 0, lv: 1, scenes: [], fr: {}, req: [], done: 0, best: {}, spot: {}, tut: 0, extra: {}
});
const key = (i, j) => i + "," + j;
export function landMap(st) { const m = new Map(); for (const [t, i, j] of st.land) m.set(key(i, j), t); return { get: (i, j) => m.get(key(i, j)) || "g", m }; }
export function occupied(st, skip = -1) { const m = new Map(); st.put.forEach((p, n) => { if (n !== skip) for (const [a, b] of cells(p[0], p[1], p[2])) m.set(key(a, b), n); }); return m; }
export function canPut(st, k, i, j, skip = -1, land = landMap(st), occ = occupied(st, skip)) {
  return cells(k, i, j).every(([a, b]) => inLand(a, b, st.s) && !occ.has(key(a, b)) && (land.get(a, b) !== "w" || canWet(k)));
}
export const NEAR = 3.3;
const dist = (a, b) => { const [x, z] = center(a[0], a[1], a[2]), [u, w] = center(b[0], b[1], b[2]); return Math.hypot(x - u, z - w); };
export function around(land, k, i, j) {   // 둘레 두 칸 안의 땅 종류별 칸 수
  const c = {}, e = size(k) - 1; for (let a = i - 2; a <= i + e + 2; a++) for (let b = j - 2; b <= j + e + 2; b++) { const t = land.get(a, b); c[t] = (c[t] || 0) + 1; } return c;
}
// 이 자리에 놓았을 때의 점수와 까닭. pairs는 화면에서 이웃 위에 띄운다
export function worth(st, p, n = -1, gradeOf = () => 0, land = landMap(st)) {
  const k = p[0], T = tagsOf(k), base = [3, 5, 8, 12][Math.max(0, gradeOf(k))], pairs = []; let sum = base;
  st.put.forEach((q, m) => {
    if (m === n || dist(p, q) > NEAR) return; const c = tagsOf(q[0]).filter(t => T.includes(t)).length;
    const v = q[0] === k ? (k === "d_fence" || k === "d_flower" ? 1 : -3) : c * 2 + (c && (k[0] === "h") !== (q[0][0] === "h") ? 1 : 0);
    if (v) { pairs.push([m, v]); sum += v; }
  });
  const g = around(land, k, p[1], p[2]), soil = [];
  const add = (t, v, need = 1) => { if ((g[t] || 0) >= need) { soil.push([t, v]); sum += v; } };
  if (k[0] === "h") add("p", 4); if (T.includes("wat")) add("w", 4, 2); if (T.includes("nat")) add("f", 2); if (T.includes("win")) add("i", 4, 2); if (T.includes("mus")) add("d", 3, 2); if (T.includes("swt")) add("f", 2); if (T.includes("roy")) add("p", 2, 3); if (T.includes("ply")) add("s", 2, 2); if (T.includes("coz")) add("p", 1);
  return { sum: Math.max(-6, Math.min(40, sum)), base, pairs, soil };
}
export function vibe(st, gradeOf) {
  const land = landMap(st); let v = 0; st.put.forEach((p, n) => { v += worth(st, p, n, gradeOf, land).sum; });
  const kinds = new Set(st.land.map(x => x[0])).size; return Math.max(0, Math.round(v + kinds * 5 + st.scenes.length * 12));
}
export function sceneAt(st, land = landMap(st)) {   // 지금 이루어진 명당과 자리
  const r = []; for (const s of SCENES) for (const p of st.put) {
    if (p[0] !== s.need[0]) continue;
    const by = f => st.put.find(q => q !== p && f(q[0]) && dist(p, q) <= NEAR), rest = s.need.slice(1).map(k => by(x => x === k)); if (rest.some(x => !x)) continue;
    let o = null; if (s.any && !(o = by(x => x[0] === s.any))) continue; if (s.any2 && !(o = by(x => s.any2.includes(x)))) continue;
    if (s.near) { const g = around(land, p[0], p[1], p[2]); if (!Object.entries(s.near).every(([t, n]) => (g[t] || 0) >= n)) continue; }
    const all = [p, ...rest, ...(o ? [o] : [])].map(q => center(q[0], q[1], q[2])); r.push({ id: s.id, x: all.reduce((a, c) => a + c[0], 0) / all.length, z: all.reduce((a, c) => a + c[1], 0) / all.length }); break;
  } return r;
}
export const levelOf = v => { let l = 1; while (l < LEVEL.length && v >= LEVEL[l]) l++; return l; };
export const room = (st, gradeOf) => 3 + st.put.reduce((n, p) => n + (p[0][0] === "h" ? 1 + (gradeOf(p[0]) >= 2 ? 1 : 0) : 0), 0);
// 두 번째부터의 값: 등급별 값에 가진 수만큼 붙는다
export const copyCost = (g, have) => Math.round([25, 60, 160, 400][Math.max(0, g)] * (1 + .35 * Math.max(0, have - 1)) / 5) * 5;
export const mood = (st, k) => { const L = likes(k); let n = 0; const seen = new Set(); for (const p of st.put) if (!seen.has(p[0]) && tagsOf(p[0]).some(t => L.includes(t))) { seen.add(p[0]); n++; } return Math.min(100, 35 + n * 13); };
export const hearts = xp => { let l = 1; while (l < 10 && xp >= 12 * l * (l + 1) / 2) l++; return l; };
export const heartNeed = l => 12 * l * (l + 1) / 2;
export const yieldOf = (st, k) => 1 + Math.floor(hearts((st.fr[k] || {}).x || 0) / 3) + (mood(st, k) >= 80 ? 1 : 0);

// 부탁: 지금 할 수 있는 것만 낸다. o = { own, gradeOf, name, rnd }
export function makeReq(st, o) {
  const R = o.rnd || Math.random, pick = a => a[Math.floor(R() * a.length)], who = pick(st.live.length ? st.live : ["m_hamster"]), has = new Set(st.req.map(r => r.k + (r.a || ""))), L = [], W = st.rw || {};   // rw: 이미 보상을 준 것. 놓았다 치우는 것으로 다시 받지 못한다
  const decos = Object.keys(o.own).filter(k => k[0] === "d" || k[0] === "h"), unput = decos.filter(k => !st.put.some(p => p[0] === k));
  for (const k of unput) if (!W["put" + k]) L.push({ k: "put", a: k, t: `${o.name(k)} 놓기`, w: 3 });
  const open = SCENES.filter(s => !st.scenes.includes(s.id) && s.need.every(k => o.own[k]) && Object.keys(s.near || {}).every(t => LAND[t].lv <= st.lv)); for (const s of open) L.push({ k: "scene", a: s.id, t: `명당 만들기: ${s.h}`, w: 5, r: 120 });
  for (const t of Object.keys(LAND)) if (t !== "g" && LAND[t].lv <= st.lv) { const n = st.land.filter(x => x[0] === t).length; if (n < 24) L.push({ k: "land", a: t, n: Math.max(n, W["land" + t] || 0) + 4 + Math.floor(R() * 4), t: "", w: 1 }); }
  if (st.live.some(k => (st.fr[k] || {}).d !== o.day)) L.push({ k: "pet", n: Math.max(1, Math.min(5, st.live.length)), c: 0, t: "", w: 2 });   // 이번 구간에 모두 쓰다듬었으면 내지 않는다
  L.push({ k: "note", n: 40 + 20 * st.lv, c: 0, t: "", w: 2 }, { k: "kill", n: 60 + 20 * Math.floor(R() * 5), c: 0, t: "", w: 1 }, { k: "song", n: 1, c: 0, t: "", w: 2 }, { k: "vibe", n: Math.ceil((Math.max(o.vibe, W.vibe || 0) + 15) / 5) * 5, t: "", w: 1 });
  const v = L.filter(r => !has.has(r.k + (r.a || ""))); if (!v.length) return null; let x = R() * v.reduce((n, r) => n + r.w, 0), r = v[0]; for (const q of v) { x -= q.w; if (x <= 0) { r = q; break; } }
  delete r.w; r.t ||= { land: () => `${LAND[r.a].n} ${r.n}칸 만들기`, pet: () => `몬스터 ${r.n}마리 쓰다듬기`, note: () => `음표 ${r.n}개 줍기`, kill: () => `출격해서 적 ${r.n}마리 잡기`, song: () => "노래 한 곡 끝까지 듣기", vibe: () => `꾸미기 점수 ${r.n}점 넘기기` }[r.k]();
  r.who = who; r.r ||= { put: 60, land: 50, pet: 40, note: 60, kill: 90, song: 100, vibe: 80 }[r.k]; return r;
}
export function reqDone(st, r, v) {
  if (r.k === "put") return st.put.some(p => p[0] === r.a); if (r.k === "scene") return st.scenes.includes(r.a); if (r.k === "land") return st.land.filter(x => x[0] === r.a).length >= r.n;
  if (r.k === "vibe") return v >= r.n; return (r.c || 0) >= r.n;
}
// 저장된 것을 읽을 때 가진 것과 범위를 확인한다
export function clean(st, own) {
  const s = Object.assign(START(), st && st.v === 2 ? st : {}); s.s = Math.max(0, Math.min(5, s.s | 0)); s.land = s.land.filter(x => LAND[x[0]] && inLand(x[1], x[2], s.s));
  s.req = (s.req || []).filter(r => r.k !== "combo"); const put = s.put; s.put = []; for (const p of put) if (own[p[0]] && canPut(s, p[0], p[1], p[2])) s.put.push(p); s.live = [...new Set(s.live)].filter(k => own[k]); return s;
}
// 몬스터의 키. 진짜 동물의 크기 순서를 따른다. 각성과 반짝은 원래 몬스터와 같고, 사람 캐릭터는 모두 1.5
export const BODY = { whale: 1.85, mammoth: 1.75, elephant: 1.7, dragon: 1.7, dino: 1.6, phoenix: 1.5, unicorn: 1.5, deer: 1.5, bear: 1.5, croc: 1.42, panda: 1.4, wolf: 1.35, cheetah: 1.32, robot: 1.28, sheep: 1.25, seal: 1.25, penguin: 1.2, octo: 1.2, corgi: 1.12, fox: 1.12, koala: 1.1, raccoon: 1.1, turtle: 1.08, cookie: 1.08, cat: 1.02, rabbit: 1, duck: 1, parrot: 1, clam: 0.98, lizard: 0.95, chameleon: 0.95, frog: 0.9, puffer: 0.9, hedge: 0.88, hamster: 0.84, chick: 0.8, bird: 0.8, mouse: 0.76 };
export const EVEN = Date.UTC(2026, 11, 24, 15);   // 새 크기를 쓰기 시작하는 때: 12월 25일 0시
export const bodyOf = k => k[0] === "s" ? 1.5 : BODY[k.slice(2)] || 1.25;
