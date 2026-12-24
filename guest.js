// 게스트 체험판: 서버 대신 이 기기 안에서만 답한다. 학생 명단, 순위, 기록에는 닿지 않고 24시간 뒤에 지운다
const TRIAL = 864e5;
const trialLeft = () => { const g = store.get("trial"); return g ? Math.max(0, g.t0 + TRIAL - Date.now()) : 0; };
function trialClear() { for (const k of Object.keys(localStorage)) if (k.startsWith("guest_")) localStorage.removeItem(k); }
function trialStart() {
  trialClear(); const own = Object.fromEntries(FIRST.map(k => [k, 1]));
  store.set("trial", { t0: Date.now(), song: { up: 0, main: 0, down: 0 }, wins: {}, seen: [], point: 1000, bag: { ...G0(), own }, isle: { skin: "s_a", bg: "b_base", g: { v: 2, t: 1, notes: 600, tk: -15 } } });
}
function guestCall(q) {
  const x = store.get("trial"), t = Date.now(), no = say => ({ ok: 0, say }); if (!x || !trialLeft()) return { ok: 0, out: 1, say: "체험 시간이 끝났습니다." };
  const g = x.bag, total = x.song.up + x.song.main + x.song.down, boxes = () => Math.max(0, boxesEarned(x.song.up + x.song.main + x.song.down, g.own, x.wins) + (g.xb || 0) - g.opened), more = {}, sets = setsDone(g.own);
  if (q.a === "plays") more.res = (q.plays || []).map(p => { if (!x.seen.includes(p.u) && has(x.song, p.part)) { x.seen = x.seen.concat(p.u).slice(-60); x.song[p.part]++; const k = winKey(t); x.wins[k] = (x.wins[k] || 0) + 1; x.point += RULE.perPlay * boost(t); } return [p.u, "ok"]; });
  else if (q.a === "draw") {
    const n = q.use === "box" ? Math.min(10, Math.max(1, +q.n || 1)) : q.n === 10 ? 10 : 1, got = [];
    if (q.use === "box") { if (boxes() < n) return no("상자가 모자랍니다."); g.opened += n; } else { const c = n === 10 ? GACHA.cost10 : GACHA.cost; if (x.point < c) return no("포인트가 모자랍니다."); x.point -= c; }
    for (let i = 0; i < n; i++) {
      g.pity++; let v = Math.random() * 100, k = 0; if (g.pity >= GACHA.pity) k = 3; else while (k < 3 && v >= GACHA.odds[k]) v -= GACHA.odds[k++]; if (k === 3) g.pity = 0;
      const L = pool(k), id = L[Math.floor(Math.random() * L.length)], dup = g.own[id] ? GACHA.dup[k] * boost(t) : 0; g.own[id] = (g.own[id] || 0) + 1; g.shard += dup; got.push([id, dup]);
    } more.got = got;
  }
  else if (q.a === "pick") { const it = ITEMS[q.item]; if (!it || it[2] < 0) return no("없는 아이템입니다."); if (!g.own[q.item]) { const c = GACHA.price[it[2]]; if (g.shard < c) return no("조각이 모자랍니다."); g.shard -= c; g.own[q.item] = 1; } }
  else if (q.a === "isle") { const ok = k => ITEMS[k] && (ITEMS[k][2] < 0 || g.own[k]); if (ok(q.skin)) x.isle.skin = q.skin; if (ok(q.bg)) x.isle.bg = q.bg; }
  else if (q.a === "save") { x.isle.g = q.g; store.set("trial", x); return { ok: 1, now: t }; }
  else if (!["state", "login"].includes(q.a)) return no("체험판에서는 쓸 수 없습니다.");
  g.xb = (g.xb || 0) + (setsDone(g.own) - sets) * GACHA.setBox * (boost(t) - 1);
  store.set("trial", x); const k = winKey(t), row = { id: "guest", name: "체험 손님", ...x.song, win: x.wins[k] || 0, ev: evSongs(x.wins), skin: x.isle.skin, lv: x.isle.g.lv || 1, hs: x.isle.g.hs || 0, kinds: Object.keys(g.own).length };
  return { ok: 1, now: t, all: [row], tok: "trial", notice: [{ u: "trial", t: x.t0, w: "체험판에 오신 것을 환영합니다.\n포인트 1,000점과 음표 600개, 출격 입장권 3장을 드립니다. 노래를 켜면 몬스터가 음표를 떨어뜨리고, 한 곡을 끝까지 들으면 섬이 100미터 올라갑니다.\n기록은 이 기기에만 남고 24시간 뒤에 지워집니다." }],
    me: { id: "guest", name: "체험 손님", point: x.point, g, box: boxes(), day: dayCount(x.wins, k.slice(0, 10)), isle: x.isle, news: [] }, ...more };
}
