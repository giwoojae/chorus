/* 코러스 연습 집계 서버. 구글 시트가 저장소이고, 선생님은 시트에서 바로 보고 고칠 수 있다.
   비밀번호를 잊은 학생은 '학생' 탭의 비밀번호 칸을 지우면 다음에 새로 정한다. */
const HEAD = ["학번", "이름", "비밀번호", "위 화음", "주음", "아래 화음", "합계", "포인트", "수집", "섬", "구간별 횟수", "마지막 완곡", "최근 재생", "로그인 실패", "소식"];
const PCOL = { up: 3, main: 4, down: 5 };
const P_ = () => PropertiesService.getScriptProperties();
const sha_ = s => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(b => ((b + 256) % 256).toString(16).padStart(2, "0")).join("");
const J_ = (s, d) => { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } };
// 선생님 계정: 이름 목록, 순위, 집계에서 빠지고 모든 아이템을 가진다. 뽑기는 연습이라 저장하지 않는다
const boss_ = x => x.r[0] === "master";
const no_ = m => { throw { say: m }; };

function 처음설정() {
  if (P_().getProperty("SHEET")) return;
  const ss = SpreadsheetApp.create("코러스 연습 기록");
  const s = ss.getSheets()[0]; s.setName("학생");
  s.getRange(1, 1, 500, HEAD.length).setNumberFormat("@"); s.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight("bold"); s.setFrozenRows(1);
  [["포인트 내역", ["시각", "학번", "이름", "내용", "포인트", "잔액"]], ["재생 기록", ["끝난 시각", "학번", "이름", "파트", "모드"]], ["순위 기록", ["구간", "등수", "학번", "이름", "횟수", "받은 포인트"]]].forEach(([n, h]) => {
    const t = ss.insertSheet(n); t.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight("bold"); t.setFrozenRows(1);
  });
  P_().setProperties({ SHEET: ss.getId(), KEY: Utilities.getUuid() + Utilities.getUuid(), SETTLED: String(Date.now()) });
}

function open_() {
  const ss = SpreadsheetApp.openById(P_().getProperty("SHEET")), s = ss.getSheetByName("학생");
  const v = s.getDataRange().getValues().slice(1), dirty = {};
  const rows = v.map((r, i) => ({ i, r: r.map(String) })).filter(x => x.r[0]);
  const d = { ss, s, rows, kids: rows.filter(x => !boss_(x)), log: { "포인트 내역": [], "재생 기록": [], "순위 기록": [] } };
  d.find = id => rows.find(x => x.r[0] === String(id));
  d.touch = x => { dirty[x.i] = x; };
  d.clean = () => !Object.keys(dirty).length;
  d.forget = () => Object.keys(dirty).forEach(i => delete dirty[i]);
  d.flush = () => {
    Object.values(dirty).forEach(x => { x.r[6] = String(total_(x)); s.getRange(x.i + 2, 1, 1, HEAD.length).setValues([x.r]); });
    Object.keys(d.log).forEach(n => { const a = d.log[n]; if (a.length) { const t = ss.getSheetByName(n); t.getRange(t.getLastRow() + 1, 1, a.length, a[0].length).setValues(a); } });
    SpreadsheetApp.flush();
  };
  return d;
}
const total_ = x => (+x.r[3] || 0) + (+x.r[4] || 0) + (+x.r[5] || 0);
const wins_ = x => J_(x.r[10], {});
// 그 구간이 끝난 때의 누적. 밤 12시 뒤에 들은 곡이 전날 순위에 섞이지 않게 뺀다
const totalAt_ = (x, k) => { const w = wins_(x); return total_(x) - Object.keys(w).reduce((n, j) => n + (j > k ? w[j] : 0), 0); };
const stamp_ = t => kd(t).toISOString().slice(0, 19).replace("T", " ");
function pay_(d, x, p, why, now, news) {
  x.r[7] = String((+x.r[7] || 0) + p);
  if (news) x.r[14] = JSON.stringify(J_(x.r[14], []).concat({ t: now, w: why, p }).slice(-8));
  d.log["포인트 내역"].push([stamp_(now), x.r[0], x.r[1], why, p, +x.r[7]]); d.touch(x);
}

// 끝난 구간의 순위 포인트를 준다. 누가 들어올 때마다 확인하므로 따로 켜 둘 것이 없다
function settle_(d, now) {
  const last = +P_().getProperty("SETTLED"); let done = last;
  for (let b = winStart(last) + 216e5; b <= now - RULE.grace; b += 216e5) {
    const t = b - 1; done = b;
    if (b > last && counted(t)) {
      const k = winKey(t);
      ranked(d.kids, x => wins_(x)[k] || 0).forEach(o => { const p = (RULE.win[o.r - 1] || 0) * boost(t); if (p) pay_(d, o.x, p, `${winName(k)} ${o.r}등`, now, true); d.log["순위 기록"].push([winName(k), o.r, o.x.r[0], o.x.r[1], o.n, p]); });
      if (block(t) === 3) {
        const day = `${kd(t).getUTCMonth() + 1}월 ${kd(t).getUTCDate()}일 누적`;
        ranked(d.kids, x => totalAt_(x, k)).forEach(o => { const p = (RULE.daily[o.r - 1] || 0) * boost(t); if (p) pay_(d, o.x, p, `${day} ${o.r}등`, now, true); d.log["순위 기록"].push([b >= RULE.end ? "최종 순위" : day, o.r, o.x.r[0], o.x.r[1], o.n, p]); });
      }
    }
  }
  return done === last ? 0 : done;
}

function view_(d, me, now) {
  const k = winKey(now);
  const all = d.kids.map(x => ({ id: x.r[0], name: x.r[1], up: +x.r[3] || 0, main: +x.r[4] || 0, down: +x.r[5] || 0, win: wins_(x)[k] || 0, ev: evSongs(wins_(x)), skin: isle_(x).skin, lv: (isle_(x).g || {}).lv || 1, hs: (isle_(x).g || {}).hs || 0, kinds: Object.keys(bag_(x).own).length, on: !!x.r[2] }));
  const o = { ok: 1, now, all, notice: notices_() };
  if (me && boss_(me)) all.forEach(a => { const y = d.find(a.id); a.point = +y.r[7] || 0; a.ban = isle_(y).ban || 0; a.hold = isle_(y).hold || 0; });
  if (me) o.me = { id: me.r[0], name: me.r[1], point: +me.r[7] || 0, g: bag_(me), box: boxes_(me), day: dayCount(wins_(me), k.slice(0, 10)), isle: isle_(me), news: J_(me.r[14], []) };
  return o;
}
const bag_ = x => boss_(x) ? Object.assign(G0(), { own: Object.fromEntries([0, 1, 2, 3].flatMap(pool).map(k => [k, 1])) }) : own0_(Object.assign(G0(), J_(x.r[8], {})));
// 처음부터 가진 장식과 친구
const own0_ = g => { FIRST.forEach(k => { if (!g.own[k]) g.own[k] = 1; }); return g; };
const boxes_ = x => { if (boss_(x)) return 10; const g = bag_(x); return Math.max(0, boxesEarned(total_(x), g.own, wins_(x)) + (g.xb || 0) - g.opened); };
// 이벤트 동안 완성한 묶음은 상자를 두 배로 준다
const setBonus_ = (g, was, now) => { const n = (setsDone(g.own) - was) * GACHA.setBox * (boost(now) - 1); if (n > 0) g.xb = (g.xb || 0) + n; };
const gift_ = (d, x, now) => { if (boss_(x)) return; const g = bag_(x); if (giveGift(g, now)) { x.r[8] = JSON.stringify(g); d.touch(x); } };
const isle_ = x => { const v = J_(x.r[9], {}); const o = { skin: v.skin || "s_a", bg: v.bg || "b_base", g: v.g || null }; if (v.rs) o.rs = v.rs; if (v.ban) o.ban = v.ban; if (v.hold) o.hold = v.hold; return o; };   // rs: 섬을 초기화한 때, ban: 출격을 막은 끝 시각
// 공지사항: 선생님만 쓰고 지운다. 새것이 앞에 온다
const notices_ = () => J_(P_().getProperty("NOTICE"), []);
function notice_(q, now) {
  const L = notices_(), u = String(q.u || "").slice(0, 24), w = String(q.w || "").trim().slice(0, 500);
  if (q.del) { P_().setProperty("NOTICE", JSON.stringify(L.filter(n => n.u !== String(q.del)))); return; }
  if (!w || !u) no_("공지 내용을 쓰십시오."); if (L.some(n => n.u === u)) return;
  const N = [{ u, t: now, w }].concat(L).slice(0, 10); while (JSON.stringify(N).length > 2800) N.pop(); P_().setProperty("NOTICE", JSON.stringify(N));
}
const token_ = x => sha_(P_().getProperty("KEY") + x.r[0] + x.r[2]);
const pin_ = (x, pin) => sha_(P_().getProperty("KEY") + "pin" + x.r[0] + pin).slice(0, 24);

const DO = {
  login(d, q, now) {
    const x = d.find(q.id); if (!x) no_("명단에 없는 학생입니다.");
    if (boss_(x)) { if (!x.r[2] || x.r[2] !== pin_(x, String(q.pin))) no_("비밀번호가 다릅니다."); return Object.assign(view_(d, x, now), { tok: token_(x) }); }
    if (!/^\d{4}$/.test(q.pin || "")) no_("비밀번호는 숫자 4자리입니다.");
    const f = J_(x.r[13], { n: 0, t: 0 });
    if (f.n >= 5 && now - f.t < 6e5) no_("비밀번호를 5번 틀렸습니다. 10분 뒤에 다시 시도하십시오.");
    if (!x.r[2]) { x.r[2] = pin_(x, q.pin); x.r[13] = ""; d.touch(x); }
    else if (x.r[2] !== pin_(x, q.pin)) { x.r[13] = JSON.stringify({ n: now - f.t < 6e5 ? f.n + 1 : 1, t: now }); d.touch(x); return { ok: 0, say: "비밀번호가 다릅니다. 잊었으면 선생님께 초기화를 요청하십시오." }; }
    else if (x.r[13]) { x.r[13] = ""; d.touch(x); }
    gift_(d, x, now); return Object.assign(view_(d, x, now), { tok: token_(x) });
  },
  state(d, q, now, x) { return view_(d, x, now); },
  // plays: [{u: 고유번호, part, mode, ago: 끝난 뒤 지난 ms}]
  plays(d, q, now, x) {
    if (boss_(x)) return Object.assign(view_(d, x, now), { res: (q.plays || []).map(p => [p.u, "bad"]) });
    const res = [], seen = J_(x.r[12], []), w = wins_(x); let last = +x.r[11] || 0;
    (q.plays || []).slice(0, 20).map(p => ({ u: String(p.u).slice(0, 24), part: p.part, mode: p.mode, t: now - Math.min(Math.max(+p.ago || 0, 0), 216e5) })).sort((a, b) => a.t - b.t).forEach(p => {
      if (seen.includes(p.u)) return res.push([p.u, "ok"]);
      if (!has(PCOL, p.part) || !COUNTED.includes(p.mode)) return res.push([p.u, "bad"]);
      if (!counted(p.t)) return res.push([p.u, p.t >= RULE.end ? "end" : p.t < RULE.start ? "early" : "night"]);
      if (p.t - last < RULE.minGap * 1000) return res.push([p.u, "dup"]);
      last = p.t; seen.push(p.u); const c = PCOL[p.part], k = winKey(p.t);
      x.r[c] = String((+x.r[c] || 0) + 1); w[k] = (w[k] || 0) + 1;
      pay_(d, x, RULE.perPlay * boost(p.t), `${PARTS[p.part]} 완곡${burning(p.t) ? ` (${EVENT.name} ${EVENT.x}배)` : ""}`, now, false);
      d.log["재생 기록"].push([stamp_(p.t), x.r[0], x.r[1], PARTS[p.part], MODES[p.mode]]); res.push([p.u, "ok"]);
    });
    if (res.some(r => r[1] === "ok")) {
      x.r[11] = String(last); x.r[12] = JSON.stringify(seen.slice(-80));
      const keys = Object.keys(w).sort().slice(-30); x.r[10] = JSON.stringify(Object.fromEntries(keys.map(k => [k, w[k]]))); d.touch(x);
    }
    return Object.assign(view_(d, x, now), { res });
  },
  // use: "box"는 모은 상자, "point"는 포인트. 같은 u로 다시 오면 같은 결과를 돌려준다
  draw(d, q, now, x) {
    const g = bag_(x), n = q.use === "box" ? Math.min(10, Math.max(1, Math.floor(+q.n) || 1)) : q.n === 10 || q.use === "ticket" ? 10 : 1, u = String(q.u || "").slice(0, 24); if (!u) no_("잘못된 요청입니다.");
    const past = [g.last, ...(g.past || [])].find(p => p && p.u === u); if (!boss_(x) && past) return Object.assign(view_(d, x, now), { got: past.got });   // 응답을 못 받아 다시 물으면, 그사이 다른 기기에서 뽑았어도 같은 결과를 돌려준다
    if (boss_(x)); else if (q.use === "box") { if (boxes_(x) < n) no_("상자가 모자랍니다."); g.opened += n; }
    else if (q.use === "ticket") { if (!(g.tc > 0)) no_("뽑기권이 없습니다."); g.tc--; }
    else { const c = n === 10 ? GACHA.cost10 : GACHA.cost; if ((+x.r[7] || 0) < c) no_("포인트가 모자랍니다."); pay_(d, x, -c, `뽑기 ${n}번`, now, false); }
    const got = [], sets = setsDone(g.own);
    for (let i = 0; i < n; i++) {
      g.pity++; let v = Math.random() * 100, k = 0;
      if (g.pity >= GACHA.pity) k = 3; else while (k < 3 && v >= GACHA.odds[k]) v -= GACHA.odds[k++];
      if (k === 3) g.pity = 0;
      const all = pool(k).filter(z => knows(z, q.d)), gift = q.use === "box" && g.opened - n + i < GACHA.gift && !boss_(x), p = gift && all.some(z => !g.own[z]) ? all.filter(z => !g.own[z]) : all, id = p[Math.floor(Math.random() * p.length)], dup = g.own[id] && !boss_(x) ? GACHA.dup[k] * boost(now) : 0;
      g.own[id] = (g.own[id] || 0) + 1; g.shard += dup; got.push([id, dup]);
    }
    if (boss_(x)) return Object.assign(view_(d, x, now), { got });
    setBonus_(g, sets, now); if (g.last) g.past = [g.last, ...(g.past || [])].slice(0, 4); g.last = { u, got }; x.r[8] = JSON.stringify(g); d.touch(x);
    return Object.assign(view_(d, x, now), { got });
  },
  // 조각으로 원하는 것을 골라 산다
  pick(d, q, now, x) {
    const it = itemOf(q.item), g = bag_(x); if (!it || it[2] < 0) no_("없는 아이템입니다.");
    if (!g.own[q.item]) { const c = GACHA.price[it[2]]; if (g.shard < c) no_("조각이 모자랍니다."); const sets = setsDone(g.own); g.shard -= c; g.own[q.item] = 1; setBonus_(g, sets, now); x.r[8] = JSON.stringify(g); d.touch(x); }
    return view_(d, x, now);
  },
  isle(d, q, now, x) {
    const g = bag_(x), mine = k => { const t = itemOf(k); return t && (t[2] < 0 || g.own[k]); }, old = isle_(x);
    if (mine(q.skin) && ITEMS[q.skin][0] === "skin") old.skin = q.skin; if (mine(q.bg) && ITEMS[q.bg][0] === "bg") old.bg = q.bg;
    x.r[9] = JSON.stringify(old); d.touch(x); return view_(d, x, now);
  },
  // 섬 놀이 저장. 음표와 레벨은 섬 안에서만 쓰이고 포인트와 순위에는 영향이 없다. 가진 것만 남긴다
  save(d, q, now, x) {
    const g = q.g, own = bag_(x).own, n = v => Math.max(0, Math.min(19, Math.floor(+v) || 0)), old = isle_(x); if (!g || typeof g !== "object" || g.v !== 2) no_("잘못된 요청입니다.");
    if ((+old.rs || 0) !== (+g.rs || 0)) return { ok: 1, now, old: 1 };   // 초기화 전의 섬이 다시 올라오지 못하게
    if (old.g && +old.g.t > +g.t) return { ok: 1, now, old: 1 };
    const c = v => Math.max(0, Math.min(1e9, Math.floor(+v) || 0));
    g.put = (Array.isArray(g.put) ? g.put : []).filter(p => Array.isArray(p) && itemOf(p[0]) && own[p[0]] && ["house", "deco"].includes(ITEMS[p[0]][0])).slice(0, 200).map(p => [p[0], n(p[1]), n(p[2]), p[3] ? 1 : 0]);
    g.land = (Array.isArray(g.land) ? g.land : []).filter(p => Array.isArray(p) && /^[a-z]$/.test(p[0])).slice(0, 400).map(p => [p[0], n(p[1]), n(p[2])]);
    g.live = (Array.isArray(g.live) ? g.live : []).filter(k => itemOf(k) && own[k] && ["mon", "rare"].includes(ITEMS[k][0])).slice(0, 40); if (old.g) ["dk", "du"].forEach(k => { if (!(k in g) && k in old.g) g[k] = old.g[k]; }); if (g.dk !== undefined) g.dk = [...new Set(Array.isArray(g.dk) ? g.dk : [])].filter(k => itemOf(k) && own[k] && ["mon", "rare"].includes(ITEMS[k][0])).slice(0, 5); g.t = Math.min(Math.max(0, Math.floor(+g.t) || 0), now + 6e4); g.t = +q.g.t > 0 ? g.t : now;
    ["lv", "s", "notes", "all", "done", "tut", "alt", "enc", "hs", "seen"].forEach(k => { if (k in g) g[k] = c(g[k]); }); old.g = g; const s = JSON.stringify(old); if (s.length > 30000) no_("섬이 너무 커서 저장하지 못했습니다.");
    x.r[9] = s; d.touch(x); return { ok: 1, now };
  },
  // 선생님 계정만: 벌점과 초기화. 같은 u로 다시 오면 한 번만 한다
  manage(d, q, now, x) {
    if (!boss_(x)) no_("선생님 계정만 할 수 있습니다.");
    const y = d.find(q.who), u = String(q.u || "").slice(0, 24), seen = J_(x.r[12], []); if (!y || boss_(y) || !u) no_("명단에 없는 학생입니다.");
    if (seen.includes(u)) return view_(d, x, now);
    const f = has(MANAGE, q.k) && MANAGE[q.k]; if (!f) no_("잘못된 요청입니다.");
    f(d, y, q, now, String(q.why || "").trim().slice(0, 30)); x.r[12] = JSON.stringify(seen.concat(u).slice(-40)); d.touch(y); d.touch(x); return view_(d, x, now);
  },
  notice(d, q, now, x) { if (!boss_(x)) no_("선생님 계정만 할 수 있습니다."); notice_(q, now); return view_(d, x, now); },
  visit(d, q, now, x) { const y = d.find(q.who); if (!y || boss_(y) && y !== x) no_("명단에 없는 학생입니다."); const v = isle_(y), g = v.g; return { ok: 1, name: y.r[1], isle: { skin: v.skin, bg: v.bg, g: g && { v: 2, t: g.t, s: g.s, land: g.land, put: g.put, live: g.live, dk: g.dk, lv: g.lv } } }; }
};
const note_ = (d, y, t, now) => { y.r[14] = JSON.stringify(J_(y.r[14], []).concat({ t: now, w: t, p: 0 }).slice(-8)); d.log["포인트 내역"].push([stamp_(now), y.r[0], y.r[1], t, 0, +y.r[7] || 0]); };
const sum_ = (a, b) => { const o = Object.assign({}, a); Object.keys(b).forEach(k => { o[k] = (o[k] || 0) + b[k]; }); return o; };
const VAULT = "초기화 보관";
function vault_(d, y, k, now) {   // 지우기 전 줄을 그대로 남긴다
  const t = d.ss.getSheetByName(VAULT) || d.ss.insertSheet(VAULT); if (!t.getLastRow()) t.getRange(1, 1, 1, HEAD.length + 2).setValues([["시각", "종류"].concat(HEAD)]);
  t.getRange(t.getLastRow() + 1, 1, 1, HEAD.length + 2).setNumberFormat("@").setValues([[stamp_(now), k].concat(y.r)]);
}
const MANAGE = {
  point(d, y, q, now, why) { const p = Math.round(+q.n); if (!p || Math.abs(p) > 5000) no_("포인트를 확인하십시오."); const v = Math.max(p, -(+y.r[7] || 0)); if (!v) no_("뺄 포인트가 없습니다."); pay_(d, y, v, (p < 0 ? "벌점" : "선생님이 준 포인트") + (why ? ": " + why : ""), now, true); },
  // 곡 수는 가장 많은 파트와 가장 최근 구간부터 뺀다
  song(d, y, q, now, why) {
    const n = Math.min(Math.floor(+q.n) || 0, total_(y)), w = wins_(y); if (n < 1) no_("뺄 곡이 없습니다.");
    for (let i = 0; i < n; i++) { const c = [3, 4, 5].sort((a, b) => (+y.r[b] || 0) - (+y.r[a] || 0))[0], k = Object.keys(w).filter(j => w[j] > 0).sort().pop(); y.r[c] = String(+y.r[c] - 1); if (k) w[k]--; }
    y.r[10] = JSON.stringify(w); note_(d, y, `벌점으로 ${n}곡을 뺌` + (why ? ": " + why : ""), now);
  },
  ban(d, y, q, now, why) { const v = isle_(y), t = q.n === "today" ? Math.floor((now + KST) / DAY) * DAY + DAY - KST : q.n === "end" ? RULE.end : 0; if (t) v.ban = t; else delete v.ban; y.r[9] = JSON.stringify(v); note_(d, y, (!t ? "출격 정지가 풀림" : q.n === "end" ? "연습 기간 끝까지 출격 정지" : "오늘 하루 출격 정지") + (why ? ": " + why : ""), now); },
  hold(d, y, q, now, why) { const v = isle_(y), m = Math.min(Math.max(0, Math.floor(+q.n) || 0), 1440); if (m) v.hold = now + m * 6e4; else delete v.hold; y.r[9] = JSON.stringify(v); note_(d, y, (m ? `${m}분 동안 음표 획득 정지` : "음표 획득 정지가 풀림") + (why ? ": " + why : ""), now); },
  pin(d, y, q, now) { y.r[2] = ""; y.r[13] = ""; d.log["포인트 내역"].push([stamp_(now), y.r[0], y.r[1], "비밀번호 초기화", 0, +y.r[7] || 0]); },
  isle(d, y, q, now) { vault_(d, y, "isle", now); const v = isle_(y); v.g = null; v.rs = now; y.r[9] = JSON.stringify(v); note_(d, y, "섬과 출격 기록이 초기화됨", now); },
  // 이름과 비밀번호, 이미 센 곡의 번호는 남긴다
  // 선물 뽑기권은 받은 기록과 남은 장수를 남긴다(초기화로 두 번 받지 않게)
  all(d, y, q, now) { vault_(d, y, "all", now); const b = isle_(y).ban, g = J_(y.r[8], {}); [3, 4, 5, 7].forEach(i => { y.r[i] = "0"; }); y.r[10] = y.r[14] = ""; y.r[8] = g.gx || g.last ? JSON.stringify({ ...(g.gx ? { gx: g.gx, tc: g.tc || 0 } : {}), last: g.last, past: g.past }) : ""; y.r[9] = JSON.stringify(b ? { rs: now, ban: b } : { rs: now }); note_(d, y, "모든 기록이 초기화됨", now); },
  // 마지막 초기화를 되돌린다. 초기화한 뒤에 새로 얻은 것은 더한다
  undo(d, y, q, now) {
    const t = d.ss.getSheetByName(VAULT), v = t ? t.getDataRange().getValues().map(r => r.map(String)) : []; let i = v.length - 1; while (i > 0 && !(v[i][2] === y.r[0] && (v[i][1] === "isle" || v[i][1] === "all"))) i--;
    if (i < 1) no_("되돌릴 초기화가 없습니다."); const o = v[i].slice(2), s = J_(o[9], {}), b = isle_(y).ban; s.rs = now; if (b) s.ban = b; else delete s.ban;
    if (v[i][1] === "all") {
      [3, 4, 5, 7].forEach(c => { y.r[c] = String((+o[c] || 0) + (+y.r[c] || 0)); }); y.r[10] = JSON.stringify(sum_(J_(o[10], {}), wins_(y)));
      const p = Object.assign(G0(), J_(o[8], {})), n = Object.assign(G0(), J_(y.r[8], {})); y.r[8] = JSON.stringify(Object.assign({}, p, { own: sum_(p.own, n.own), shard: p.shard + n.shard, opened: p.opened + n.opened, xb: (p.xb || 0) + (n.xb || 0), ...(n.gx ? { gx: n.gx, tc: n.tc || 0 } : {}), last: n.last || p.last, past: [n.last ? 0 : p.last, ...(n.past || []), n.last ? p.last : 0, ...(p.past || [])].filter((e, i, l) => e && e.u !== (n.last || p.last).u && l.findIndex(z => z && z.u === e.u) === i).slice(0, 4) }));
    }
    y.r[9] = JSON.stringify(s); t.getRange(i + 1, 2).setValues([["되돌림"]]); note_(d, y, "초기화를 되돌림", now);
  }
};
const ADMIN = {
  manage(d, q, now) { const y = d.find(q.id), f = has(MANAGE, q.k) && MANAGE[q.k]; if (!y || boss_(y) || !f) no_("학생과 할 일을 확인하십시오."); f(d, y, q, now, String(q.why || "").trim().slice(0, 30)); d.touch(y); return { ok: 1, isle: { hold: isle_(y).hold || 0, ban: isle_(y).ban || 0 } }; },
  // 오류로 오른 훈련만 낮춘다. 섬과 음표는 그대로 두고, 바꾸기 전 줄은 보관한다(되돌리기 가능)
  train(d, q, now) {
    const y = d.find(q.id), m = Math.floor(+q.max); if (!y || boss_(y) || !(m >= 0 && m <= 30)) no_("학생과 단계를 확인하십시오."); const v = isle_(y), g = v.g; if (!g || !g.tr) no_("훈련 기록이 없습니다.");
    const was = Object.assign({}, g.tr); if (Object.values(was).every(l => l <= m)) return { ok: 1, was, tr: g.tr, same: 1 };
    vault_(d, y, "isle", now); Object.keys(g.tr).forEach(k => { g.tr[k] = Math.min(+g.tr[k] || 0, m); }); v.rs = g.rs = now; y.r[9] = JSON.stringify(v); note_(d, y, String(q.why || "").slice(0, 120) || `훈련을 ${m}단계로 정정`, now); d.touch(y);
    return { ok: 1, was, tr: g.tr, notes: g.notes, s: g.s, put: (g.put || []).length };
  },
  notice(d, q, now) { notice_(q, now); return { ok: 1, notice: notices_() }; },
  view(d, q, now) { const v = view_(d, null, now); v.all.forEach(a => { a.point = +d.find(a.id).r[7] || 0; }); v.sheet = d.ss.getUrl(); return v; },
  resetpin(d, q, now) { const x = d.find(q.id); if (!x) no_("명단에 없는 학생입니다."); x.r[2] = ""; x.r[13] = ""; d.touch(x); return ADMIN.view(d, q, now); },
  give(d, q, now) { const x = d.find(q.id), p = Math.round(+q.point); if (!x || !p || Math.abs(p) > 5000) no_("학생과 포인트를 확인하십시오."); pay_(d, x, Math.max(p, -(+x.r[7] || 0)), "선생님이 조정", now, true); return ADMIN.view(d, q, now); },
  // 선생님 계정을 만들거나 비밀번호를 바꾼다
  master(d, q) {
    if (!/^[\w-]{8,40}$/.test(q.pw || "")) no_("비밀번호는 8자 이상이어야 합니다.");
    let x = d.find("master"); if (!x) { x = { i: Math.max(0, d.s.getLastRow() - 1), r: HEAD.map(() => "") }; x.r[0] = "master"; x.r[1] = "선생님"; x.r[7] = "999999"; d.rows.push(x); }
    x.r[2] = pin_(x, q.pw); d.touch(x); return { ok: 1 };
  },
  // 명단에 없는 줄은 지우고 새 학생은 더한다. 남는 학생의 기록은 그대로 둔다
  roster(d, q) {
    const keep = {}; d.rows.forEach(x => { keep[x.r[0]] = x.r; });
    const rows = q.list.map(([id, name]) => { const r = keep[id] || HEAD.map(() => ""); r[0] = String(id); r[1] = String(name); return r; });
    if (keep.master) rows.push(keep.master);
    if (d.s.getLastRow() > 1) d.s.getRange(2, 1, d.s.getLastRow() - 1, HEAD.length).clearContent();
    d.s.getRange(2, 1, rows.length, HEAD.length).setValues(rows); d.forget(); SpreadsheetApp.flush(); return { ok: 1, count: q.list.length };
  }
};

function handle_(q) {
  const pr = P_(), now = Date.now();
  if (q.a === "setup") {   // 처음 한 번만 받는다
    if (pr.getProperty("ADMIN") || !/^[0-9a-f]{64}$/.test(q.admin || "") || !/^[0-9a-f]{64}$/.test(q.cls || "")) no_("이미 설정되어 있습니다.");
    pr.setProperties({ ADMIN: sha_(q.admin), CLS: sha_(q.cls) }); return { ok: 1 };
  }
  const adm = q.a && q.a.indexOf("t_") === 0;
  if (adm ? sha_(String(q.admin)) !== pr.getProperty("ADMIN") : sha_(String(q.c)) !== pr.getProperty("CLS")) no_("QR 코드를 다시 찍어 들어오십시오.");
  // 읽기만 하는 요청은 줄을 서지 않는다. 쓸 것이 생기면(첫 로그인 등) 아래에서 처음부터 다시 한다
  const due = winStart(+pr.getProperty("SETTLED")) + 216e5 <= now - RULE.grace;
  if (!due && ["names", "login", "state", "visit", "t_view"].includes(q.a)) { const d = open_(), r = run_(d, q, now, adm); if (d.clean()) return r; }
  const lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return { ok: 0, busy: 1, say: "접속이 몰렸습니다. 잠시 뒤 다시 시도하십시오." };
  try {
    const d = open_(), done = settle_(d, now), r = run_(d, q, now, adm);
    d.flush(); if (done) pr.setProperty("SETTLED", String(done));
    return r;
  } finally { lock.releaseLock(); }
}
function run_(d, q, now, adm) {
  if (adm) { const f = has(ADMIN, q.a.slice(2)) && ADMIN[q.a.slice(2)]; if (!f) no_("잘못된 요청입니다."); return f(d, q, now); }
  if (q.a === "names") return { ok: 1, now, names: d.kids.map(x => [x.r[0], x.r[1], !!x.r[2]]) };
  if (q.a === "login") return DO.login(d, q, now);
  const x = d.find(q.id), f = has(DO, q.a) && DO[q.a];
  if (!f) no_("잘못된 요청입니다.");
  if (!x || !x.r[2] || token_(x) !== q.tok) return { ok: 0, out: 1, say: "다시 로그인하십시오." };
  gift_(d, x, now); return f(d, q, now, x);
}
function doPost(e) {
  let r; try { r = handle_(JSON.parse(e.postData.contents)); } catch (x) { r = { ok: 0, say: x && x.say || "처리하지 못했습니다. 잠시 뒤 다시 시도하십시오." }; if (!(x && x.say)) console.error(x && x.stack || x); }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput("동작 중입니다."); }
