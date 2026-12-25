const $ = id => document.getElementById(id), a = $("a"), esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const pic = k => `img/${k}.webp?v=7`, GC = g => `var(--g${g})`, fmt = n => Number(n).toLocaleString("ko-KR");
const newId = () => b64(crypto.getRandomValues(new Uint8Array(9)));
let toastT; const toast = m => { $("toast").textContent = m; $("toast").classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => $("toast").classList.remove("on"), 3200); };

/* ---------- 서버 ---------- */
const K = GUEST || new URLSearchParams(location.hash.slice(1)).get("k") || store.get("k");
let notes = [], cls, me = null, all = [], off = 0, seen = 0, ses = store.get("ses");
async function call(q, again = 2) {
  if (GUEST) return took(guestCall(q), Date.now());
  cls ||= await hex("cls" + K);
  const c = new AbortController(), t = setTimeout(() => c.abort(), 40000), t0 = Date.now(); let r;
  try { r = await (await fetch(API, { method: "POST", signal: c.signal, headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ c: cls, d: NEWEST, ...(ses || {}), ...q }) })).json(); }
  catch { if (again) { await new Promise(x => setTimeout(x, 1500)); return call(q, again - 1); } return { ok: 0, net: 1, say: "연결되지 않았습니다. 인터넷을 확인하고 다시 시도하십시오." }; } finally { clearTimeout(t); }
  if (r.busy && again) { await new Promise(x => setTimeout(x, 1500 + Math.random() * 3000)); return call(q, again - 1); }
  return took(r, t0);
}
function took(r, t0) {
  if (r.now) off = r.now - (t0 + Date.now()) / 2;
  if (r.out && ses) { ses = null; store.set("ses", null); location.reload(); }
  if (r.me && r.now > seen) { seen = r.now; me = r.me; all = r.all; notes = r.notice || []; noteDot(); paint(); news(); if (window.GAME) { GAME.Isle.refresh(); GAME.Isle.hud(); } }
  return r;
}
const now = () => Date.now() + off;
const quiet = () => boss() || !!GUEST;   // 이탈 기록과 선생님 화면에 보내지 않는 사람
const boss = () => !!ses && ses.id === "master";   // 선생님 계정: 집계와 이탈 기록에서 빠지고 PC에서도 열린다

/* ---------- 이탈 기록(선생님 실시간 화면) ---------- */
// 휴대전화 전용: 태블릿과 PC는 창을 나눠 쓰기 쉬워 받지 않는다
const PHONE = /iPhone|iPod/.test(navigator.userAgent) || /Android/.test(navigator.userAgent) && /Mobile/.test(navigator.userAgent);
// 작은 창(팝업 화면, 화면 분할)인지: 창이 전화기 화면보다 눈에 띄게 작으면 그렇다고 본다. 아이폰은 창을 나눌 수 없다
const small = () => { if (!/Android/.test(navigator.userAgent)) return false; const w = document.documentElement.clientWidth / screen.width, h = innerHeight / screen.height; return w < .85 || h < (screen.height > screen.width ? .66 : .45); };
const MIN_AWAY = 2, BLUR_WAIT = 3000;   // 2초보다 짧은 이탈은 세지 않음, 화면 분할은 3초 뒤 이탈
const fresh = () => ({ id: newId(), day: dayOf(Date.now()), name: "", first: 0, listen: 0, loops: 0, leaves: [], cuts: [], awayFrom: 0, why: "" });
let S = store.get("me"); if (!S || S.day !== dayOf(Date.now()) || !S.id) S = { ...fresh(), name: S ? S.name : "" }; S.cuts ||= [];
let mine = false, halt = 0; const stop = () => { halt++; if (!a.paused) { mine = true; a.pause(); } };   // 우리가 멈춘 것과 저절로 멈춘 것을 구별한다
let st = "ready", started = false, net = null, sealKey, ePub, blurTimer = 0, lock = null, seq = 0;
const save = () => store.set("me", S);
function swap(nm) {
  const all = (store.get("others") || []).filter(o => o.day === dayOf(Date.now()) && o.name !== S.name);
  if (S.name && S.first) all.push(S);
  S = all.find(o => o.name === nm) || fresh(); S.cuts ||= []; store.set("others", all.filter(o => o !== S));
}
async function initSeal() {
  const T = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: CFG.x, y: CFG.y }, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const e = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]);
  sealKey = await crypto.subtle.deriveKey({ name: "ECDH", public: T }, e.privateKey, { name: "AES-GCM", length: 128 }, false, ["encrypt"]);
  ePub = b64(await crypto.subtle.exportKey("raw", e.publicKey));
}
async function send() {
  if (!started || !net || !sealKey || quiet()) return;
  const my = ++seq, iv = crypto.getRandomValues(new Uint8Array(12));
  const msg = { id: S.id, name: S.name, day: S.day, t: Date.now(), st, first: S.first, listen: Math.round(S.listen), loops: S.loops, leaves: S.leaves.slice(-60), n: S.leaves.length, out: S.leaves.reduce((x, l) => x + l[1], 0), from: S.awayFrom, why: S.why, cuts: S.cuts.slice(-30), cn: S.cuts.length };
  const c = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, sealKey, new TextEncoder().encode(JSON.stringify(msg)));
  if (my !== seq) return;
  const p = JSON.stringify({ e: ePub, i: b64(iv), c: b64(c) });
  net.list.forEach(x => x.connected && x.publish(CFG.topic + "/" + S.id, p, { retain: true, qos: 0 }));
}
function leave(why) {
  if (!started || st === "done" || S.awayFrom || quiet()) return;
  S.awayFrom = Date.now(); S.why = why; st = "away"; save(); keepPos(); stop(); send();
}
function comeBack() {
  if (!S.awayFrom) return; if (small()) return checkSize();
  $("back").hidden = false;
  const from = S.awayFrom, sec = Math.round((Date.now() - from) / 1000), why = S.why; S.awayFrom = 0; S.why = ""; st = "pause";
  if (sec >= MIN_AWAY) {
    stale = true;
    S.leaves.push([from, sec, why]);
    $("ot").textContent = `${S.leaves.length}번째 이탈이 기록되었습니다`;
    $("od").textContent = `${span(sec)} 동안 연습 화면을 벗어났습니다. 선생님 화면에도 표시됩니다.`;
    $("over").hidden = false; $("back").focus();
  } else { $("over").hidden = true; play(); }
  save(); tickUI(); send();
}
let sizeT; const checkSize = () => {
  if (!started || document.hidden) return;
  if (small()) { leave("small"); $("ot").textContent = "화면 전체로 켜십시오"; $("od").textContent = "작은 창이나 화면 분할에서는 들을 수 없습니다. 벗어난 시간이 선생님 화면에 기록되고 있습니다."; $("back").hidden = true; $("over").hidden = false; }
  else if (S.awayFrom) comeBack();
};
addEventListener("resize", () => { clearTimeout(sizeT); sizeT = setTimeout(checkSize, 700); });
// 다른 영상(PIP 포함)이나 소리가 나면 휴대전화가 노래를 멈춘다. 학생이 누르지 않았는데 멈춘 것을 따로 적는다
function cut() { if (quiet()) return; S.cuts.push(Date.now()); save(); send(); toast("다른 영상이나 소리, 전화, 이어폰 때문에 노래가 멈췄습니다. 선생님 화면에 기록됩니다."); }
document.addEventListener("visibilitychange", () => { document.hidden ? leave("hide") : (comeBack(), checkVer()); if (document.hidden && me) GAME.Isle.push(); });
addEventListener("pagehide", () => leave("hide"));
addEventListener("pageshow", () => { if (started && !document.hidden) comeBack(); });
addEventListener("blur", () => { clearTimeout(blurTimer); blurTimer = setTimeout(() => { if (!document.hidden && !document.hasFocus()) leave("blur"); }, BLUR_WAIT); });
addEventListener("focus", () => { clearTimeout(blurTimer); if (S.awayFrom && started && !document.hidden) comeBack(); });
addEventListener("pointerdown", () => { if (started && S.awayFrom && !document.hidden) comeBack(); });

/* ---------- 음원과 재생 ---------- */
let sT = 0, sP = 0, sR = -1;
function songNow() { const t = a.currentTime, p = performance.now(); if (a.paused) { sR = -1; return t; } const g = sT + (p - sP) / 1000 * a.playbackRate; if (sR < 0 || Math.abs(g - t) > .12) { sT = t; sP = p; sR = t; return t; } if (t !== sR) { sR = t; sT = g + (t - g) * .12; sP = p; return sT; } return g; }
Object.assign(window, { songNow, songPos: () => lastT, playState: () => st, heardAll: () => real });
let real = 0, far = 0;   // real: 노래가 실제로 앞으로 나아간 초. 같은 자리를 되풀이한 것은 더하지 않는다
let cur = { part: "main", mode: "clear", ...(!GUEST && store.get("cur") || {}) }, ready = "", loading = 0, lastT = 0, heard = 0, words = [];
const fileOf = c => c.mode === "all" || c.mode === "inst" ? c.mode : c.mode + "_" + c.part;
const keepPos = () => store.set("pos", { f: ready, t: lastT, h: heard, d: dayOf(Date.now()) });
async function unlock(name, onPct) {
  const url = "snd/" + (!GUEST ? name : name === "words" ? "guest_words" : "guest_song") + ".bin", box = window.caches && await caches.open("chorus-snd-1").catch(() => 0); let r = box && await box.match(url), buf;
  if (r) buf = await r.arrayBuffer();
  else {
    r = await fetch(url); if (!r.ok) throw Error("net");
    const total = +r.headers.get("content-length") || 0, rd = r.body.getReader(), parts = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; if (total && onPct) onPct(Math.min(99, Math.round(n / total * 100))); }
    buf = await new Blob(parts).arrayBuffer(); if (box) box.put(url, new Response(buf)).catch(() => {});
  }
  const key = await crypto.subtle.importKey("raw", unb64(K), "AES-GCM", false, ["decrypt"]);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(0, 12) }, key, buf.slice(12));
}
let job = null, blob = null, fixing = false;
// 불러오는 중에 다시 부르면 처음부터 받지 않고 같은 것을 기다린다
function load() { const f = fileOf(cur); if (f === ready) return Promise.resolve(true); if (job && job.f === f) return job.p; const j = job = { f }; j.p = load_(f).finally(() => { if (job === j) job = null; backUI(); }); backUI(); return j.p; }
const backUI = () => { $("back").disabled = !!(job || waking); $("back").textContent = job ? "노래 불러오는 중" : waking ? "켜는 중" : fails > 1 ? "새로 고치기" : "이어 듣기"; };
async function load_(f) {
  const my = ++loading; stop(); ready = ""; lastT = heard = far = 0; $("play").disabled = true; $("play").textContent = "불러오는 중";
  try {
    const plain = await unlock(f, p => { if (my === loading) $("play").textContent = `불러오는 중 ${p}%`; }); if (my !== loading) return false;
    if (a.src) URL.revokeObjectURL(a.src); blob = new Blob([plain], { type: "audio/mpeg" }); a.src = URL.createObjectURL(blob); ready = f;
    const p = store.get("pos"); if (p && p.f === f && p.d === dayOf(Date.now()) && p.t > 3) { lastT = far = p.t; heard = p.h; a.addEventListener("loadedmetadata", () => { a.currentTime = p.t; }, { once: true }); }
    $("play").disabled = false; tickUI(); return true;
  } catch { if (my === loading) { $("play").textContent = "다시 불러오기"; $("play").disabled = false; toast("음원을 불러오지 못했습니다. 인터넷 연결을 확인하십시오."); } return false; }
}
async function keepOn() { try { if (navigator.wakeLock && (!lock || lock.released)) lock = await navigator.wakeLock.request("screen"); } catch {} }
// 휴대전화는 재생 요청을 취소하거나, 답하지 않거나, 됐다고 하고 켜지 않을 때가 있다. 답을 믿지 않고 노래가 실제로 나아가는지 본다
let stale = false, waking = null, fails = 0;   // stale: 나갔다 왔거나 저절로 멈춰서 노래를 새로 붙여야 하는 때
async function kick(anew) {
  const my = halt, t = lastT, h = heard, end = performance.now() + (anew ? 7000 : 3500); let err = null, base = -1;
  if (anew) { fixing = true; const old = a.src; a.addEventListener("loadedmetadata", () => { if (t > 0) a.currentTime = t; }, { once: true }); a.src = URL.createObjectURL(blob); if (old.startsWith("blob:")) URL.revokeObjectURL(old); }
  try {
    a.play().catch(e => { err = e || Error("play"); });
    for (;;) {
      await new Promise(r => setTimeout(r, 80)); if (halt !== my) throw Object.assign(Error("stop"), { name: "Cancel" });
      if (err) throw err; if (a.error) throw Error("media" + a.error.code);
      const c = a.currentTime; if (!a.paused) { if (base < 0 || c < base || c - base > 2) base = c; else if (c - base > .12) break; }
      if (performance.now() > end) throw Error((a.paused ? "paused" : "still") + a.readyState);
    }
    if (anew && Math.abs(a.currentTime - t) > 3) a.currentTime = t;
  } finally { if (anew) { lastT = far = t; heard = h; fixing = false; } }
}
function play() {
  if (small()) return toast("작은 창이나 화면 분할에서는 들을 수 없습니다. 화면 전체로 켜십시오."); if (waking) return waking;
  if (fails > 1) { keepPos(); S.awayFrom = 0; started = false; save(); return location.reload(); }   // 두 번 안 되면 화면을 새로 고친다. 듣던 자리는 남는다
  waking = play_().finally(() => { waking = null; backUI(); tickUI(); }); backUI(); tickUI(); return waking;
}
async function play_() {
  if (!ready && !await load()) return;
  if (!started) { started = true; S.first = S.first || Date.now(); if (!net && !quiet()) net = connectAll(() => send(), tickUI); }
  try { await kick(stale || !!a.error).catch(e => { if (e.name === "NotAllowedError" || e.name === "Cancel") throw e; return kick(true); }); stale = false; fails = 0; $("over").hidden = true; keepOn(); }
  catch (e) {
    if (e.name === "Cancel") return; stale = true; if (!a.paused) stop(); st = "pause"; send(); if (document.hidden) return; const no = e.name === "NotAllowedError"; if (!no) fails++;
    const m = no ? "이어 듣기를 한 번 더 누르십시오." : fails > 1 ? "노래가 켜지지 않습니다. 한 번 더 누르면 화면을 새로 고칩니다. 듣던 자리는 그대로입니다." : `노래가 켜지지 않았습니다. 한 번 더 누르십시오. (${e.name === "Error" ? e.message : e.name})`;
    if ($("over").hidden) toast(m); else $("od").textContent = m;
  }
}
a.addEventListener("error", () => { stale = true; });
window.isWaking = () => !!waking;
a.addEventListener("playing", () => { if (S.awayFrom || document.hidden && !quiet()) return stop(); st = "play"; GAME.Stage.resume(); tickUI(); send(); });
a.addEventListener("pause", () => {
  const own = mine; mine = false; if (!own) stale = true; if (st !== "play" || fixing) return; st = "pause"; keepPos(); tickUI(); send();
  if (!own) setTimeout(() => { if (started && a.paused && !document.hidden && !S.awayFrom) cut(); }, 1500);   // 화면을 끄거나 옮긴 것이면 이탈로만 센다
});
// 위치 옮기기는 막고, 실제로 들은 만큼만 센다
a.addEventListener("seeking", () => { if (fixing) return; const t = a.currentTime, d = a.duration || SONG; if (Math.abs(t - lastT) > 2 && !(lastT > d - 3 && t < 2)) a.currentTime = lastT; });
a.addEventListener("ratechange", () => { if (a.playbackRate !== 1 && !window.TEST) a.playbackRate = 1; });
a.addEventListener("timeupdate", () => {
  if (fixing) return; const d = a.duration || SONG, t = a.currentTime;
  if (lastT > d - 3 * a.playbackRate && t < d * .5) { if (heard + d - lastT >= RULE.minGap) finish(); lastT = heard = far = t; GAME.Stage.songEnd(); }
  else { const s = t - lastT; if (s > 0 && s < 2 * a.playbackRate) heard += s; if (s < 2 * a.playbackRate) { lastT = t; if (t > far) { if (t - far < 2 * a.playbackRate) real += t - far; far = t; } else if (t < far - 3) far = t; } }
  showTime();
});
if (navigator.mediaSession) for (const k of ["seekto", "seekforward", "seekbackward", "previoustrack", "nexttrack"]) try { navigator.mediaSession.setActionHandler(k, () => {}); } catch {}
function finish() {
  if (COUNTED.includes(cur.mode)) GAME.Isle.songDone(cur.part); if (boss()) return; S.loops++; save(); send();
  if (!COUNTED.includes(cur.mode)) return toast("전체 합창과 반주는 횟수에 넣지 않습니다.");
  const q = store.get("q") || []; q.push({ who: ses.id, u: newId(), part: cur.part, mode: cur.mode, end: now() }); store.set("q", q.slice(-60));
  setTimeout(flush, Math.random() * 5000);   // 다 같이 시작했을 때 한꺼번에 몰리지 않게 나눠 보낸다
}
let flushing = false;
async function flush() {
  const q = (store.get("q") || []).filter(p => ses && p.who === ses.id).slice(0, 20); if (!q.length || flushing) return;
  const tk0 = GAME.Stage.tickets(); flushing = true; const r = await call({ a: "plays", plays: q.map(p => ({ u: p.u, part: p.part, mode: p.mode, ago: Math.max(0, now() - p.end) })) }); flushing = false;
  if (!r.ok) return;
  const got = new Map(r.res); store.set("q", (store.get("q") || []).filter(p => !got.has(p.u)));
  const v = [...got.values()], n = v.filter(x => x === "ok").length, tk = GAME.Stage.tickets() - tk0, pts = q.reduce((s, p) => s + (got.get(p.u) === "ok" ? RULE.perPlay * boost(p.end) : 0), 0);
  toast(n ? `${n}곡 완곡, ${pts}포인트를 받았습니다. ${tk > 0 ? `출격 입장권도 ${tk}장 받았습니다.` : `다음 입장권까지 ${GAME.Stage.toGo()}곡 남았습니다.`}` : v.includes("night") ? "새벽 0시부터 6시까지는 횟수에 넣지 않습니다." : v.includes("early") ? "12월 24일부터 횟수를 셉니다." : v.includes("end") ? "연습 기간이 끝나 횟수에 넣지 않습니다." : "다른 기기에서 같은 시간에 들은 곡은 한 번만 셉니다.");
}
let ask = 0, askT;
function choose(n) {
  const c = { ...cur, ...n }; if (n.part && !COUNTED.includes(cur.mode)) c.mode = "clear";
  if (fileOf(c) === fileOf(cur)) return;
  const id = fileOf(c); if (heard > 20 && ask !== id) { ask = id; clearTimeout(askT); askT = setTimeout(() => ask = 0, 4000); return toast("지금 곡은 처음부터 다시 시작합니다. 바꾸려면 한 번 더 누르십시오."); }
  ask = 0; const was = st === "play"; cur = c; store.set("cur", c); store.set("pos", null); tickUI(); load().then(ok => ok && was && !S.awayFrom && play());
}

/* ---------- 화면 그리기 ---------- */
const mm = x => Math.floor(x / 60) + ":" + String(Math.floor(x % 60)).padStart(2, "0"), html = (id, h) => { const e = $(id); if (e._h !== h) { e._h = h; e.innerHTML = h; } };
let line = -2;
function showTime() {
  const d = a.duration || SONG, t = lastT; $("arc").style.width = t / d * 100 + "%"; $("time").textContent = mm(t) + " / " + mm(d);
  let i = -1; while (i + 1 < words.length && words[i + 1][0] <= t + .15) i++;
  if (i !== line) { line = i; const g = j => words[j] ? words[j][1] : ""; $("l0").textContent = g(i - 1); $("l1").textContent = i < 0 ? "전주" : g(i) || "간주"; $("l2").textContent = g(i + 1); }
}
const mineRow = () => all.find(x => x.id === me.id) || { up: 0, main: 0, down: 0, win: 0 }, tot = x => x.up + x.main + x.down;
function tickUI() {
  if (!me) return;
  document.body.classList.toggle("playing", st === "play");
  if (!$("play").disabled) $("play").textContent = waking ? "켜는 중" : st === "play" ? "잠시 멈추기" : lastT > 3 ? "이어 듣기" : "듣기 시작";
  $("net").textContent = TESTW ? "테스트 월드입니다. 학생 기록에는 닿지 않습니다." : GUEST ? `체험판입니다. 기록은 이 기기에만 남고 ${Math.max(1, Math.ceil(trialLeft() / 36e5))}시간 뒤에 지워집니다.` : boss() ? "선생님 계정입니다. 횟수와 순위에 넣지 않습니다." : !started ? "" : net && net.on ? "선생님 화면에 연결되어 있습니다." : "선생님 화면에 연결하는 중입니다. 노래는 그대로 들을 수 있습니다.";
  $("s3").textContent = S.leaves.length ? `오늘 이탈 ${S.leaves.length}번` : "";
  const m = mineRow(), n = now();
  html("parts", Object.entries(PARTS).map(([k, v]) => `<button data-p="${k}" class="${COUNTED.includes(cur.mode) && cur.part === k ? "on" : ""}" aria-pressed="${COUNTED.includes(cur.mode) && cur.part === k}"><b class="t num">${m[k]}</b>${v}</button>`).join(""));
  html("modes", Object.entries(MODES).map(([k, v]) => `<button data-m="${k}" class="${cur.mode === k ? "on" : ""}" aria-pressed="${cur.mode === k}">${v}</button>`).join(""));
  const left = Math.max(0, winStart(n) + 216e5 - n) / 1000, clock = [left / 3600, left / 60 % 60, left % 60].map(x => String(Math.floor(x)).padStart(2, "0")).join(":");
  const rk = ranked(all, x => x.win), my = rk.find(o => o.x.id === me.id), up = my && rk.filter(o => o.r < my.r).pop();
  html("win", n >= RULE.end ? `<b class="t">연습 기간 종료</b>모은 포인트와 상자는 계속 쓸 수 있습니다` : n < RULE.start ? `<b class="t">12월 24일 시작</b>아침 6시부터 횟수를 셉니다` : !counted(n) ? `아침 6시까지<b class="t num">${clock}</b>새벽에는 횟수를 세지 않습니다` : `이번 구간 끝나기까지<b class="t num">${clock}</b>${my ? `${my.r}위${up ? `, ${up.r}위와 ${up.n - my.n}곡 차이` : ""}` : "아직 끝까지 들은 곡이 없습니다"}`);
  $("ev").hidden = n >= EVENT.end || boss(); $("ev").textContent = burning(n) ? `${EVENT.name}: 포인트, 상자, 조각 ${EVENT.x}배, 입장권은 ${EVENT.ticket}곡에 1장 (27일 밤 11시 59분까지)` : `${EVENT.name}: 24일 저녁 6시부터 포인트, 상자, 조각 ${EVENT.x}배, 입장권은 ${EVENT.ticket}곡에 1장`;
  if (view === "rank") rankInfo(clock); if (window.GAME && view === "play") GAME.Stage.ui(); if (window.GAME && view === "duel") GAME.Duel.ui();
}
const skins = () => isl().skin, isl = () => me.isle;
let view = "", rseg = "win", bseg = "mon";
function go(v) {
  const was = view; view = v; for (const s of document.querySelectorAll("#app>section")) s.hidden = s.id !== "v-" + v;
  for (const b of $("nav").children) { const o = b.dataset.v === (v === "duel" ? "play" : v); b.classList.toggle("on", o); b.setAttribute("aria-current", o ? "page" : "false"); }
  document.body.dataset.v = v; if (was === "isle") GAME.Isle.hide(); if (was === "play") GAME.Stage.hide(); if (was === "duel") GAME.Duel.hide(); if (v === "isle") GAME.Isle.show(); if (v === "play") GAME.Stage.show(); if (v === "duel") GAME.Duel.show();
  if (v === "rank") call({ a: "state" }); paint();
}
function paint() {
  if (!me) return;
  $("hname").textContent = me.name; $("hpt").textContent = fmt(me.point);
  const g = me.g, total = tot(mineRow()), left = GACHA.every - total % GACHA.every; $("nav").children[2].classList.toggle("dot", me.box > 0);
  const sd = Object.keys(SETS).filter(s => SETS[s].every(k => g.own[k])), sk = "sets" + me.id, was = store.get(sk) || [], nw = sd.filter(s => !was.includes(s));
  if (nw.length && $("reveal").hidden) { store.set(sk, sd); toast(`${nw.join(", ")} 묶음을 완성해 상자 ${nw.length * GACHA.setBox * boost(now())}개를 받았습니다.`); }
  const need = GACHA.dayGoal - me.day, bx = boost(now()), db = dayBox(winKey(now()).slice(0, 10)) * bx, soon = need > 0 && need <= left;
  const first = !me.day && left > 1;
  $("boxt").textContent = `${me.box ? `상자 ${me.box}개 있음, ` : ""}${first ? `오늘 첫 곡을 들으면 상자 ${bx}개` : soon ? `오늘 ${GACHA.dayGoal}곡 상자${db > 1 ? " " + db + "개" : ""}까지 ${need}곡` : `다음 상자${bx > 1 ? ` ${bx}개` : ""}까지 ${left}곡`}`; $("boxb").style.width = (soon ? me.day / GACHA.dayGoal : (GACHA.every - left) / GACHA.every) * 100 + "%";
  tickUI(); if (view === "rank") paintRank(); if (view === "draw") paintDraw(); if (view === "book") paintBook();
}
function rankInfo(clock) {
  const n = now(), W = RULE.win.map(p => p * boost(n)), D = RULE.daily.map(p => p * boost(n)); $("rinfo").textContent = rseg === "win" ? (counted(n) ? `${winName(winKey(n))} 구간, ${clock} 남음. 1등 ${W[0]}, 2등 ${W[1]}, 3등 ${W[2]}, 4등과 5등 ${W[3]}포인트` : n >= RULE.end ? "연습 기간이 끝났습니다. 누적에서 최종 순위를 볼 수 있습니다." : "새벽 0시부터 6시까지는 횟수를 세지 않습니다.") : `매일 밤 12시에 1등 ${D[0]}, 2등 ${D[1]}, 3등 ${D[2]}포인트를 받습니다.`;
}
function paintRank() {
  for (const b of $("rseg").children) b.classList.toggle("on", b.dataset.r === rseg);
  const f = rseg === "win" ? x => x.win : tot, r = ranked(all, f), pay = (rseg === "win" ? RULE.win : RULE.daily).map(p => p * boost(now())), rest = all.filter(x => !f(x)).sort((x, y) => tot(y) - tot(x));
  html("rlist", [...r, ...rest.map(x => ({ x, n: 0, r: 0 }))].map(o => `<li><button data-who="${esc(o.x.id)}" class="${o.x.id === me.id ? "me" : ""}"><span class="r t">${o.r || "-"}</span><img src="${pic(ITEMS[o.x.skin] ? o.x.skin : "s_a")}" alt="" loading="lazy"><span>${esc(o.x.name)}<em>${boss() ? `${fmt(o.x.point || 0)}포인트${(o.x.ban || 0) > now() ? ", 출격 정지 중" : ""}, ` : ""}${rseg === "win" ? `누적 ${tot(o.x)}곡, 섬 레벨 ${o.x.lv || 1}${o.x.hs ? `, 출격 ${o.x.hs}단계` : ""}` : `위 ${o.x.up}, 주음 ${o.x.main}, 아래 ${o.x.down}`}</em></span><span class="c t num">${o.n}<em>${o.r && pay[o.r - 1] ? pay[o.r - 1] + "포인트" : ""}</em></span></button></li>`).join(""));
}
const cost = n => n === 10 ? GACHA.cost10 : GACHA.cost;
function paintDraw() {
  GAME.Gacha.lobby();
  const b = (use, n, t, s, ok, c = "") => `<button class="btn t ${c}" data-use="${use}" data-n="${n}" ${ok ? "" : "disabled"}>${t}<small>${s}</small></button>`;
  const two = me.box && me.g.tc ? "" : "wide ";   // 상자와 뽑기권이 함께 있으면 한 줄에 나란히 놓는다
  html("dbtn", (me.box ? (me.box > 1 ? b("box", Math.min(10, me.box), `상자 ${Math.min(10, me.box)}개 열기`, `가진 상자 ${me.box}개`, 1, two + "blue") : b("box", 1, "상자 열기", "가진 상자 1개", 1, two + "blue")) : "") + (me.g.tc ? b("ticket", 10, "뽑기권 쓰기", `10회 뽑기권 ${me.g.tc}장`, 1, two + "gift") : "") + b("point", 1, "1번 뽑기", fmt(cost(1)) + "포인트", me.point >= cost(1)) + b("point", 10, "10번 뽑기", fmt(cost(10)) + "포인트", me.point >= cost(10)));
  html("odds", GRADES.map((x, i) => `<span style="color:${GC(i)}">${x} ${GACHA.odds[i]}%</span>`).join(""));
  $("dnote").textContent = "이미 가진 것이 나오면 조각을 받고, 도감에서 원하는 것으로 바꿀 수 있습니다.";
}
const itemCard = (k, extra = "", no = false) => `<button class="it ${no ? "no" : ""}" data-k="${k}" style="--c:${GC(ITEMS[k][2])}"><img src="${pic(k)}" alt="" loading="lazy">${extra ? `<i>${extra}</i>` : ""}<span>${ITEMS[k][1]}</span></button>`;
function paintBook() {
  const g = me.g, ks = Object.keys(ITEMS).filter(k => !SOON.includes(k)), n = ks.filter(k => ITEMS[k][2] >= 0 && g.own[k]).length;
  $("shard").textContent = fmt(g.shard); $("binfo").textContent = `${ks.filter(k => ITEMS[k][2] >= 0).length}개 가운데 ${n}개를 모았습니다. 묶음 하나를 다 모으면 상자 ${GACHA.setBox * boost(now())}개를 받습니다. 몬스터는 한 종류마다 출격 공격력이 1% 오릅니다.`;
  html("bseg", [...Object.entries(KINDS), ["set", "묶음"]].map(([k, v]) => `<button data-b="${k}" class="${bseg === k ? "on" : ""}">${v}</button>`).join(""));
  $("blist").classList.toggle("sets", bseg === "set");
  if (bseg === "set") return html("blist", Object.entries(SETS).map(([s, v]) => { const c = v.filter(k => g.own[k]).length; return `<div class="card"><div class="between"><span class="t">${s}</span><b>${c === 4 ? "완성, 상자 받음" : `${c} / 4`}</b></div><div class="four">${v.map(k => itemCard(k, "", !g.own[k])).join("")}</div></div>`; }).join(""));
  html("blist", ks.filter(k => ITEMS[k][0] === bseg).sort((x, y) => isNew(y) - isNew(x) || ITEMS[x][2] - ITEMS[y][2]).map(k => { const o = ITEMS[k][2] < 0 || g.own[k]; return itemCard(k, k === skins() || k === isl().bg ? "사용 중" : g.own[k] > 1 ? g.own[k] + "번" : isNew(k) ? "신규" : "", !o); }).join(""));
}
function sheet(h) { $("sheet").innerHTML = `<div>${h}</div>`; $("sheet").hidden = false; $("sheet").querySelector("button")?.focus({ preventScroll: true }); }
const shut = () => { $("sheet").hidden = true; window.onSheet = null; };
function skillText(k) { const s = "mwz".includes(k[0]) && k[1] === "_" && window.GAME && GAME.Stage.skillOf(k); const t = s && GAME.Stage.tierText(k), l = s && GAME.Stage.elemText(k); return s ? `<div class="skl" style="--c:${s.c}"><b class="t">${s.n}</b><p>${s.h}.${k[0] === "w" ? " 각성해서 더 자주 씁니다." : k[0] === "z" ? " 반짝 몬스터라서 더 자주 씁니다." : ""}</p><b class="t" style="color:${l.c}">${l.n} 속성: ${l.s}</b><p>${l.h}.</p>${t ? `<b class="t">${GRADES[ITEMS[k][2]]} ${t[0]}: ${t[1]}</b><p>${t[2]}.</p>` : ""}<b class="t">${s.u[0]}</b><p>출격 중에 고르는 전용 증강입니다. ${s.u[1]}.</p></div>` : ""; }
function detail(k) {
  const [kd, nm, gr] = ITEMS[k], own = gr < 0 || me.g.own[k], c = GACHA.price[gr];
  sheet(`<img class="pic ${own ? "" : "no"}" src="${pic(k)}" alt=""><h2 class="t">${nm}</h2><p><span class="tag" style="--c:${GC(gr)}">${gr < 0 ? "기본" : GRADES[gr]}</span> ${KINDS[kd]}</p>${!own ? `<button class="btn t" data-pick="${k}" ${me.g.shard >= c ? "" : "disabled"}>조각 ${c}개로 받기</button><p class="small">가진 조각 ${me.g.shard}개</p>` : kd === "skin" ? (k === skins() ? `<p>지금 쓰고 있는 모습입니다.</p>` : `<button class="btn t" data-skin="${k}">이 모습으로 바꾸기</button>`) : kd === "bg" ? (k === isl().bg ? `<p>지금 쓰고 있는 배경입니다.</p>` : `<button class="btn t" data-bg="${k}">이 배경으로 바꾸기</button>`) : `<p class="small">내 섬의 꾸미기에서 놓을 수 있습니다.</p>`}<button class="quiet" data-x>닫기</button>${skillText(k)}`);
}
async function busy(b, q) { b.disabled = true; const r = await call(q); b.disabled = false; if (!r.ok) toast(r.say); return r.ok && r; }
$("sheet").onclick = async e => {
  const b = e.target.closest("button"); if (b && "x" in b.dataset) return shut(); if (window.onSheet && await window.onSheet(b)) return; if (e.target === $("sheet")) return shut(); if (!b) return; const d = b.dataset;
  if (d.pick && await busy(b, { a: "pick", item: d.pick })) detail(d.pick);
  if (d.skin && await busy(b, { a: "isle", bg: isl().bg, skin: d.skin })) { store.set("picked", 1); shut(); toast("모습을 바꾸었습니다."); if (view === "isle") GAME.Isle.show(); }
  if (d.bg && await busy(b, { a: "isle", skin: skins(), bg: d.bg })) { shut(); toast("섬 배경을 바꾸었습니다."); }
};
let newsAt = store.get("news") || 0;
function news() {
  const v = me.news.filter(n => n.t > newsAt); if (!v.length || !$("sheet").hidden || !$("reveal").hidden || !$("over").hidden || !["play", "rank", "isle"].includes(view)) return;
  newsAt = Math.max(...v.map(n => n.t)); store.set("news", newsAt);
  sheet(`<h2 class="t">${v.every(n => n.p > 0) ? "포인트 도착" : "알림"}</h2><ul class="news">${v.map(n => `<li><span>${esc(n.w)}</span>${n.p ? `<b>${n.p > 0 ? "+" : ""}${n.p}</b>` : ""}</li>`).join("")}</ul><button class="btn t" data-x>확인</button>`);
}

/* ---------- 뽑기 연출 ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
const drawBox = (use, n) => GAME.Gacha.open(use, n);

/* ---------- 누르기 ---------- */
$("nav").onclick = e => { const b = e.target.closest("button"); if (b) go(b.dataset.v); };
$("parts").onclick = e => { const b = e.target.closest("button"); if (b) choose({ part: b.dataset.p }); };
$("modes").onclick = e => { const b = e.target.closest("button"); if (b) choose({ mode: b.dataset.m }); };
$("rseg").onclick = e => { const b = e.target.closest("button"); if (b) { rseg = b.dataset.r; paintRank(); tickUI(); } };
$("bseg").onclick = e => { const b = e.target.closest("button"); if (b) { bseg = b.dataset.b; paintBook(); } };
$("blist").onclick = e => { const b = e.target.closest("button"); if (b) detail(b.dataset.k); };
$("dbtn").onclick = e => { const b = e.target.closest("button"); if (b && !b.disabled) drawBox(b.dataset.use, +b.dataset.n); };
// 공지사항: 새 공지는 한 번 저절로 뜨고, 위쪽 단추로 언제든 다시 본다
const noteNew = () => notes.length && !boss() && notes[0].t > (store.get("nt" + me.id) || 0);
// 패치노트: 학생이 알아볼 바뀐 점만 적는다. 새 판을 맨 위에 더한다. 자세한 기록은 PATCH.md. 깜짝 선물처럼 미리 알리지 않기로 한 것은 적지 않는다
const PATCH = [
  ["2.2.1", "12월 26일", ["영웅과 전설의 스킬 컷이 화면을 가리는 동안 싸움이 멈춥니다. 일반과 희귀는 잠깐 멈춥니다."]],
  ["2.2", "12월 25일", ["신규 캐릭터 10종이 나왔습니다. 전설 빙하 맘모스, 영웅 트럼본늑대와 한밤의 산타가 있습니다.", "대전이 생겼습니다. 출격 화면의 대전 단추로 들어갑니다. 몬스터 다섯을 골라 반 친구의 편성과 겨룹니다. 친구의 몬스터는 컴퓨터가 움직입니다.", "대전도 입장권 1장을 씁니다. 듣고 있는 파트의 줄이 더 강합니다.", "출격 스킬에 속성이 생겼습니다. 불, 얼음, 번개, 어둠, 빛, 바람, 독마다 효과가 다릅니다. 도감에서 볼 수 있습니다.", "출격, 섬, 뽑기, 단추 소리를 모두 새로 만들었습니다.", "스킬을 쓸 때 멈추는 시간을 줄였습니다."]],
  ["2.1", "12월 25일", ["상자를 두드릴 때마다 색이 바뀝니다. 전설이 나올 때는 화면이 금빛으로 빛납니다.", "몬스터 크기가 동물에 따라 달라집니다. 고래는 크고 쥐는 작습니다.", "효과음을 새로 만들었습니다. 위쪽 스피커 단추로 줄이거나 끌 수 있습니다.", "출격에서 몬스터마다 전용 스킬을 씁니다. 도감에서 몬스터를 누르면 설명이 나옵니다.", "스킬은 등급마다 다릅니다. 희귀는 여운, 영웅은 마무리, 전설은 필살기가 이어집니다.", "스킬을 쓸 때 몬스터가 화면에 크게 나오고, 왼쪽 아래에 다음 스킬까지 남은 시간이 보입니다.", "출격 중에 고르는 전용 증강이 생겼습니다.", "출격에서 몬스터와 캐릭터가 저마다 다른 걸음으로 움직이고, 가는 쪽을 봅니다.", "스킬이 생긴 만큼 출격 2단계부터 적의 체력이 조금 늘었습니다.", "출격에서 적의 공격이 더 잘 보입니다.", "몬스터가 눈 감은 모습을 새로 그렸습니다.", "공지사항에서 패치노트를 볼 수 있습니다."]],
  ["2.0", "12월 24일", ["크리스마스 버닝을 시작했습니다. 27일 밤 11시 59분까지 포인트와 상자가 두 배이고, 입장권은 두 곡에 1장입니다.", "뽑기에서 상자를 직접 두드려 열고 카드를 뒤집습니다. 확률은 그대로입니다.", "출격 무기 8종의 공격 모습을 새로 만들었습니다. 공격력은 그대로입니다.", "상자가 열리지 않던 오류를 고쳤습니다."]],
  ["1.9", "12월 24일", ["화면을 나갔다 온 뒤 이어 듣기가 되지 않던 오류를 고쳤습니다.", "상자를 열 때 건너뛰기 단추가 생겼습니다.", "공지사항이 생겼습니다."]],
  ["1.6", "12월 24일", ["출격에 입장권이 필요합니다. 노래를 들으면 받습니다.", "몬스터 쓰다듬기 부탁이 끝나지 않던 오류를 고쳤습니다."]],
  ["1.4", "12월 24일", ["출격이 생겼습니다. 뽑은 몬스터 셋과 함께 싸웁니다.", "한 곡을 끝까지 들을 때마다 섬이 100미터씩 올라갑니다."]]
], patchNew = () => !boss() && store.get("pt" + me.id) !== PATCH[0][0];
function noteDot() { $("bnote").classList.toggle("dot", !!noteNew() || patchNew()); }
function notice(tab) {
  const pt = tab === "patch"; if (pt) store.set("pt" + me.id, PATCH[0][0]); else if (notes.length) store.set("nt" + me.id, notes[0].t); noteDot();
  const seg = `<div class="seg ns"><button data-n="note" class="${pt ? "" : "on"}">공지</button><button data-n="patch" class="${pt ? "on" : patchNew() ? "dot" : ""}">패치노트</button></div>`;
  window.onSheet = null; if (pt) { sheet(`<h2 class="t">공지사항</h2>${seg}<ul class="nl pn">${PATCH.map(([v, d, l]) => `<li><b class="t">${v}</b><time>${d}</time><ul>${l.map(x => `<li>${x}</li>`).join("")}</ul></li>`).join("")}</ul><p class="small">효과음 일부: <a href="https://opengameart.org/content/jc-sounds-fantasy-sfx-pack-vol-1" target="_blank" rel="noopener" style="color:inherit">Fantasy SFX Pack Vol 1, JC Sounds</a> (<a href="https://creativecommons.org/licenses/by/4.0/deed.ko" target="_blank" rel="noopener" style="color:inherit">CC BY 4.0</a>, 편집함)</p><button class="btn t blue" data-x>확인</button>`); window.onSheet = b => { if (!b || b.dataset.n !== "note") return false; notice(); return true; }; return; }
  const day = t => { const d = new Date(t + 9 * 36e5); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${d.getUTCHours()}시 ${String(d.getUTCMinutes()).padStart(2, "0")}분`; };
  sheet(`<h2 class="t">공지사항</h2>${seg}${boss() ? `<div class="nw"><textarea id="nw" maxlength="500" rows="4" placeholder="모든 학생에게 보일 공지를 쓰십시오." aria-label="공지 내용"></textarea><button class="btn t" data-n="add">올리기</button></div>` : ""}<ul class="nl">${notes.map(n => `<li><time>${day(n.t)}</time><p>${esc(n.w)}</p>${boss() ? `<button class="quiet" data-n="del" data-u="${esc(n.u)}">지우기</button>` : ""}</li>`).join("") || "<li><p>아직 공지가 없습니다.</p></li>"}</ul><button class="btn t blue" data-x>${boss() ? "닫기" : "확인"}</button>`);
  if (boss()) $("nw").blur(); const u = newId();
  window.onSheet = async b => {
    if (!b || !b.dataset.n) return false; if (b.dataset.n === "patch") { notice("patch"); return true; } if (b.dataset.n === "note") return true; const add = b.dataset.n === "add";
    if (add && !$("nw").value.trim()) { toast("공지 내용을 쓰십시오."); return true; }
    if (!add && !b.dataset.ok) { b.dataset.ok = 1; b.textContent = "한 번 더 누르면 지웁니다"; return true; }
    if (await busy(b, add ? { a: "notice", w: $("nw").value, u } : { a: "notice", del: b.dataset.u })) { toast(add ? "공지를 올렸습니다." : "공지를 지웠습니다."); notice(); } return true;
  };
}
$("bnote").onclick = () => notice(!noteNew() && patchNew() ? "patch" : "");
const sndName = () => { const v = store.get("sfx") || 0; $("bsnd").dataset.v = v; $("bsnd").setAttribute("aria-label", "효과음: " + ["켬", "작게", "끔"][v]); };   // 노래가 아니라 효과음만 바꾼다
$("bsnd").onclick = () => { GAME.sound(((store.get("sfx") || 0) + 1) % 3); sndName(); toast(["효과음을 켰습니다. 노래 크기는 그대로입니다.", "효과음을 작게 했습니다. 노래 크기는 그대로입니다.", "효과음을 껐습니다. 노래 크기는 그대로입니다."][store.get("sfx")]); }; sndName();
// 다른 창이 떠 있거나 출격 중이면 끝날 때까지 기다린다
// 크리스마스 당일에 들어오면 받은 뽑기권을 한 번 알린다
const giftPop = () => {
  if (!me.g.gx || !me.g.tc || store.get("gx") === me.g.gx || $("app").hidden || !["sheet", "over", "reveal"].every(k => $(k).hidden) || document.hidden || document.body.classList.contains("hunt")) return;
  store.set("gx", me.g.gx); sheet(`<div class="xmas"><h2 class="t">메리 크리스마스</h2><img src="${pic("x_shut")}" alt=""><b class="t">10회 뽑기권 1장</b><p>오늘 들어온 사람에게 드리는 선물입니다. 오늘 쓰지 않아도 없어지지 않습니다.</p><button class="btn t" data-gift="1">지금 뽑기</button><button class="quiet" data-x>나중에</button></div>`); GAME.FX.win();
  window.onSheet = async b => { if (!b || !b.dataset.gift) return false; shut(); go("draw"); GAME.Gacha.open("ticket", 10); return true; };
};
const notePop = () => { if (noteNew() && !$("app").hidden && $("sheet").hidden && $("over").hidden && $("reveal").hidden && !document.hidden && !document.body.classList.contains("hunt")) notice(); };
// 선생님 계정: 학생을 누르면 벌점과 초기화
function manage(id) {
  const x = all.find(o => o.id === id); if (!x) return; const ban = (x.ban || 0) > now(), hold = (x.hold || 0) > now(), b = (k, n, t, c = "") => `<button data-g="${k}" data-n="${n}" class="${c}">${t}</button>`;
  sheet(`<h2 class="t">${esc(x.name)}</h2><p>누적 ${tot(x)}곡, ${fmt(x.point || 0)}포인트${ban ? ", 출격 정지 중" : ""}${hold ? `, 음표 정지 ${Math.ceil((x.hold - now()) / 6e4)}분 남음` : ""}</p>
<div class="mg"><input id="mwhy" maxlength="30" placeholder="사유 (학생에게 보임)" aria-label="사유"><b>포인트</b><div>${b("point", -50, "50 빼기")}${b("point", -100, "100 빼기")}${b("point", -300, "300 빼기")}${b("point", 100, "100 주기")}</div>
<b>곡 수</b><div>${b("song", 1, "1곡 빼기")}${b("song", 5, "5곡 빼기")}${b("song", 10, "10곡 빼기")}</div>
<b>출격</b><div>${ban ? b("ban", "off", "정지 풀기") : b("ban", "today", "오늘 정지") + b("ban", "end", "끝까지 정지")}</div>
<b>음표 획득</b><div>${hold ? b("hold", 0, "정지 풀기") : b("hold", 30, "30분 정지") + b("hold", 60, "1시간 정지")}</div>
<b>초기화</b><div>${b("pin", "", "비밀번호", "r")}${b("isle", "", "섬과 출격", "r")}${b("all", "", "전부", "r")}${b("undo", "", "되돌리기")}</div></div>
<div class="two"><button class="btn t blue" data-g="visit">섬 구경</button><button class="btn t blue" data-x>닫기</button></div>`);
  window.onSheet = async b => {
    if (!b || !b.dataset.g) return false; const { g, n } = b.dataset;
    if (g === "visit") { const r = await busy(b, { a: "visit", who: id }); if (r) { shut(); go("isle"); GAME.Isle.show(r); } return true; }
    if (!b.dataset.ok) { for (const o of $("sheet").querySelectorAll("[data-ok]")) { delete o.dataset.ok; o.textContent = o.dataset.t; } b.dataset.t = b.textContent; b.dataset.ok = 1; b.textContent = "한 번 더 누르기"; return true; }
    const r = await busy(b, { a: "manage", who: id, k: g, n: g === "ban" ? n : +n, why: $("mwhy").value, u: newId() }); if (r) { toast("반영했습니다."); manage(id); } else if (b.isConnected) { delete b.dataset.ok; b.textContent = b.dataset.t; } return true;
  };
}
$("sduel").onclick = () => go("duel"); $("duout").onclick = () => go("play");
$("rlist").onclick = async e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.who === me.id) return go("isle"); if (boss()) return manage(b.dataset.who); const r = await busy(b, { a: "visit", who: b.dataset.who }); if (r) { go("isle"); GAME.Isle.show(r); } };
$("play").onclick = () => st === "play" && !a.paused ? stop() : play(); $("spause").onclick = stop;
$("back").onclick = () => play();
$("end").onclick = () => { if (!started) return toast("아직 듣기를 시작하지 않았습니다."); st = "done"; keepPos(); stop(); save(); send(); started = false; try { lock && lock.release(); } catch {} tickUI(); toast(`연습을 마쳤습니다. 오늘 들은 시간 ${span(S.listen)}`); };

// 열어 둔 화면이 옛 판에 머물지 않게, 새 판이 나오면 노래를 듣지 않을 때 스스로 새로 고친다
const VER = +(document.currentScript.src.match(/v=(\d+)/) || [])[1]; let newer = 0;
async function checkVer() { if (TESTW) return; try { const v = +(await (await fetch("index.html?t=" + Date.now(), { cache: "no-store" })).text()).match(/app\.js\?v=(\d+)/)[1]; if (v > VER && sessionStorage.getItem("upd") !== String(v)) newer = v; } catch {} }
function update() {
  if (!newer || st === "play" || waking || job || document.hidden || document.body.classList.contains("hunt") || $("v-isle").classList.contains("edit") || !["sheet", "over", "reveal"].every(k => $(k).hidden)) return;
  sessionStorage.setItem("upd", newer); if (ready) keepPos(); save(); GAME.Isle.push(); const u = new URL(location.href); u.searchParams.set("v", newer); newer = 0; started = false; setTimeout(() => location.replace(u), 600);
}
let tick = performance.now(), beat = 0, was = -1, still = 0;
// 재생 중이라고 나오는데 노래가 5초 동안 나아가지 않으면 다시 붙인다. 그래도 안 되면 멈춘 것으로 바꾼다
function unstick() {
  if (fixing) return;
  if (st !== "play" || a.paused || document.hidden || real !== was) { was = real; still = 0; return; }
  if (++still === 5) kick(true).catch(() => {}); if (still >= 14) { still = 0; stop(); toast("노래가 나오지 않아 멈췄습니다. 이어 듣기를 누르십시오."); }
}
setInterval(() => {
  const n = performance.now(), dt = Math.min(2, (n - tick) / 1000); tick = n; if (!me) return;
  if (S.day !== dayOf(Date.now())) S = { ...fresh(), name: S.name, first: started ? Date.now() : 0 };
  unstick(); if (st === "play" && !a.paused) { if (!still) S.listen += dt; } else if (st === "play") { st = "pause"; keepPos(); send(); }   // 멈춤 신호 없이 꺼진 경우
  tickUI(); notePop(); giftPop(); update(); beat++; if (beat % 300 === 20) checkVer(); if (started && beat % 8 === 0) { save(); send(); keepPos(); }
  if (beat % 20 === 0) flush(); if (beat % 90 === 0 && !document.hidden) call({ a: "state" });
}, 1000);

/* ---------- 들어오기 ---------- */
let names = [];
const fail = m => { $("err").textContent = m || ""; $("err").hidden = !m; };
function inside(r) {
  if (S.name && S.name !== me.name) swap(me.name); S.name = me.name; save();
  $("enter").hidden = true; $("app").hidden = false; GAME.Isle.boot(); go("isle"); load(); flush(); if (S.awayFrom) { started = true; net = connectAll(() => send(), tickUI); comeBack(); }
  if (me.isle.skin === "s_a" && !store.get("picked")) sheet(`<h2 class="t">내 모습 고르기</h2><p>섬과 랭킹에 보일 모습입니다. 다른 모습은 뽑기에서 나옵니다.</p><div class="three">${["s_a", "s_b", "s_c"].map(k => `<button data-skin="${k}"><img src="${pic(k)}" alt=""><br>${ITEMS[k][1]}</button>`).join("")}</div>`);
}
$("nm").onchange = () => { const t = $("nm").value === "master"; $("pin").maxLength = t ? 40 : 4; $("pin").inputMode = t ? "text" : "numeric"; const x = names.find(n => n[0] === $("nm").value), first = x && !x[2]; $("pin2w").hidden = !first; $("pinl").textContent = t ? "선생님 비밀번호" : first ? "앞으로 쓸 비밀번호 숫자 4자리" : "비밀번호 숫자 4자리"; $("pin").value = $("pin2").value = ""; fail(); };
$("f").onsubmit = async e => {
  e.preventDefault(); const id = $("nm").value, pin = $("pin").value;
  if (!id) return fail("이름을 고르십시오."); if (id !== "master" && !/^\d{4}$/.test(pin)) return fail("비밀번호는 숫자 4자리입니다."); if (!$("pin2w").hidden && pin !== $("pin2").value) return fail("두 비밀번호가 다릅니다.");
  fail(); $("go").disabled = true; $("go").textContent = "들어가는 중"; const r = await call({ a: "login", id, pin }); $("go").disabled = false; $("go").textContent = "들어가기";
  if (!r.ok) return fail(r.say); ses = { id, tok: r.tok }; store.set("ses", ses); inside(r);
};
(async () => {
  if (GUEST) {
    document.body.classList.add("trial"); if (TESTW) { $("trial").querySelector("b").textContent = "테스트 월드"; $("trial").querySelectorAll("p")[1].textContent = "올리기 전의 판을 먼저 해 보는 곳입니다. 학생 기록에는 닿지 않습니다."; $("tgo").textContent = "들어가기"; $("bnote").textContent = "도구"; $("bnote").onclick = testBox; } $("f").hidden = true; $("trial").hidden = false;
    try { words = JSON.parse(new TextDecoder().decode(await unlock("words"))); showTime(); } catch (e) { $("tgo").disabled = true; return toast(e.message === "net" ? "불러오지 못했습니다. 화면을 새로 고치십시오." : "체험판 주소가 올바르지 않습니다."); }
    const enter = () => { ses = { id: "guest", tok: "trial" }; store.set("ses", ses); const r = guestCall({ a: "state" }); took(r, Date.now()); inside(r); };
    if (trialLeft()) return enter(); if (store.get("trial")) $("tend").hidden = false; $("tgo").onclick = () => { trialStart(); S = fresh(); enter(); }; return;
  }
  if (!PHONE) { $("only").hidden = false; if (ses && !boss()) { ses = null; store.set("ses", null); } }
  if (!K) return fail("QR 코드를 다시 찍어 들어오십시오.");
  initSeal().then(send);
  try { words = JSON.parse(new TextDecoder().decode(await unlock("words"))); store.set("k", K); showTime(); } catch (e) { return fail(e.message === "net" ? "불러오지 못했습니다. 화면을 새로 고치십시오." : "주소가 올바르지 않습니다. QR 코드를 다시 찍으십시오."); }
  if (ses) { const r = await call({ a: "state" }); if (r.ok) return inside(r); if (r.net || r.busy) fail(r.say); }
  const r = await call({ a: "names" }); if (!r.ok) return fail(r.say);
  names = PHONE ? r.names : []; $("nm").innerHTML = `<option value="">이름 고르기</option>` + names.map(n => `<option value="${esc(n[0])}">${esc(n[1])}</option>`).join("") + `<option value="master">선생님</option>`; $("go").disabled = false; if (!PHONE) { $("nm").value = "master"; $("nm").onchange(); }
})();
