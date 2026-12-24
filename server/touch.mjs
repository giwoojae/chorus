// 패치 점검: 휴대전화 크기 화면을 실제 손가락 누름으로 눌러 본다. 사용: node server/touch.mjs <주소 파일> [시각을 옮길 시간(h)]. PART=main(화면, 뽑기, 게스트) 또는 song(노래, 출격)이면 그것만
// 가짜 학생과 가짜 시트만 쓴다. 하나라도 걸리면 끝낼 때 1을 돌려준다
import { spawn } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const [, , file, h = "0"] = process.argv, PORT = +process.env.PORT || 4617, PART = process.env.PART || "", here = import.meta.dirname, res = {}, snap = {}, tmp = fs.mkdtempSync(path.join(os.tmpdir(), "chorus-")), w = s => new Promise(r => setTimeout(r, s * 1000));
const exe = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"].find(f => fs.existsSync(f));
const up = await fetch(`http://localhost:${PORT}/`).then(() => true, () => false); if (up) { console.log(PORT + " 포트를 이미 쓰고 있습니다. 켜 둔 시험용 사이트를 끄고 다시 하십시오."); process.exit(1); }
const sv = spawn(process.execPath, [path.join(here, "dev.mjs"), file, h], { stdio: ["ignore", "pipe", "inherit"] }); await new Promise((r, j) => { sv.stdout.on("data", d => /준비됨/.test(d) && r()); sv.on("exit", () => j(Error("시험용 서버가 켜지지 않음"))); });
const ch = spawn(exe, ["--headless=new", "--remote-debugging-port=" + (PORT + 5000), "--user-data-dir=" + tmp, "--mute-audio", "--window-size=360,640", "--no-first-run", "about:blank"], { stdio: "ignore" });
let tg; for (let i = 0; i < 40 && !tg; i++) { await w(.25); try { tg = (await (await fetch(`http://127.0.0.1:${PORT + 5000}/json`)).json()).find(x => x.type === "page"); } catch {} }
const ws = new WebSocket(tg.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let n = 0, bad = 0; const wait = {}, errs = [];
const cmd = (method, params = {}) => new Promise(r => { wait[++n] = r; ws.send(JSON.stringify({ id: n, method, params })); });
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) wait[m.id]?.(m.result || {}); else if (m.method === "Network.responseReceived" && m.params.response.status >= 400 && !/favicon/.test(m.params.response.url)) errs.push("없는 파일 " + m.params.response.url.slice(0, 120)); else if (m.method === "Runtime.exceptionThrown") errs.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 200)); };
const js = async t => { const r = await cmd("Runtime.evaluate", { expression: `(async()=>{${t}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description?.slice(0, 200)); return r.result?.value; };
const ok = (name, v, more = "") => { if (!v) bad++; res[name] = !!v; console.log(v ? "통과" : "걸림", name, more); return v; };
const touch = async (x, y) => { await cmd("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await w(.05); await cmd("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
const at = sel => js(`const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.getBoundingClientRect().width);if(!e)return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]`);
const tap = async (sel, s = .8) => { const p = await at(sel); if (!p) return false; await touch(...p); await w(s); return true; };
const until = async (t, s = 6) => { for (let i = 0; i < s * 5; i++) { if (await js("return !!(" + t + ")")) return true; await w(.2); } return false; };
// 보이는 단추마다 한가운데를 눌렀을 때 그 단추가 받는지 본다. 목록은 굴려서 확인한다
const open = "!$('reveal').hidden";
const cover = async where => {
  snap[where] = await js(`const o={};for(const e of document.querySelectorAll('#app [id],#app button')){if(e.closest('#ireq,#ilab,#ifx,#dshow,#rlist li,#blist')||!e.checkVisibility({visibilityProperty:true}))continue;const r=e.getBoundingClientRect();if(!r.width||r.top>innerHeight)continue;const p=e.parentElement;o[e.id||(p.id||p.className)+'>'+[...p.children].indexOf(e)]=[r.x,r.y,r.width,r.height].map(Math.round)}return o`);
  const r = await js(`const bad=[];let n=0;for(const b of document.querySelectorAll('button')){if(!b.checkVisibility({visibilityProperty:true}))continue;let r=b.getBoundingClientRect();if(!r.width)continue;if(r.top<0||r.bottom>innerHeight-60){b.scrollIntoView({block:'center',behavior:'instant'});r=b.getBoundingClientRect()}const x=r.x+r.width/2,y=r.y+r.height/2;if(x<0||y<0||x>innerWidth||y>innerHeight)continue;n++;const e=document.elementFromPoint(x,y);if(!e||!b.contains(e))bad.push((b.id||b.textContent.trim().slice(0,14))+' 위에 '+(e&&(e.id||e.className||e.tagName)))}scrollTo(0,0);return [n,bad]`); ok(where + " 단추 가림", !r[1].length, `${r[0]}개 ${r[1].join(", ")}`); };
try {
  await cmd("Page.enable"); await cmd("Runtime.enable"); await cmd("Network.enable"); await cmd("Emulation.setDeviceMetricsOverride", { width: 360, height: 640, deviceScaleFactor: 2, mobile: true }); await cmd("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await cmd("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36", platform: "Linux armv81" });
  await cmd("Page.navigate", { url: `http://localhost:${PORT}/dev` }); await w(2.5);
  ok("이름 목록", await until("typeof $==='function'&&$('nm').options.length>20")); await js(`$('nm').value='9004';$('nm').onchange();$('pin').value='1234'`); await js(`$('go').scrollIntoView({block:'center'})`); await tap("#go", 1);
  if (!ok("로그인", await until("!$('app').hidden&&me", 10))) throw Error("로그인이 안 되어 더 볼 수 없음"); await w(1.5); await js(`$('toast').style.pointerEvents='none'`);
  // 들어오자마자 뜨는 안내 창(공지, 선물)은 단추로 닫힌다
  for (let i = 0, calm = 0; i < 30 && calm < 8; i++) { if (await js("return !$('sheet').hidden")) { calm = 0; await tap("#sheet [data-x]", .3); } else calm++; await w(.7); } ok("첫 안내 창 닫기", await js("return $('sheet').hidden"));
  if (PART !== "song") {
  await tap("#bnote"); ok("공지 열기", await js("return !$('sheet').hidden")); await tap("#sheet [data-x]"); ok("공지 닫기", await js("return $('sheet').hidden"));
  for (const [v, nm] of [["isle", "섬"], ["play", "출격"], ["draw", "뽑기"], ["book", "도감"], ["rank", "랭킹"]]) { await tap(`#nav [data-v=${v}]`, 1.2); if (await js("return !$('sheet').hidden")) { await tap("#sheet [data-x]") || await js("$('sheet').hidden=true;window.onSheet=null"); await tap(`#nav [data-v=${v}]`, 1.2); } ok(nm + " 화면", await js(`return view==='${v}'&&!$('v-${v}').hidden`)); await cover(nm); }
  await tap("#nav [data-v=isle]", 1); await tap("#bedit", 1); ok("꾸미기 열기", await js("return !$('ied').hidden")); await cover("꾸미기"); await tap("#idone", 1); ok("꾸미기 닫기", await js("return $('ied').hidden"));
  // 뽑기: 상자와 포인트가 정한 만큼만 줄어야 한다
  await tap("#nav [data-v=draw]", 1); const see = () => js("return [me.box,me.point]");
  const shut = async () => { for (let i = 0; i < 9 && await js("return " + open); i++) await tap("#reveal .sum .btn", .5) || await tap("#reveal .skip", .5) || (await touch(180, 590), await w(.5)); return js("return $('reveal').hidden"); };
  const a = await see(); await tap("#dbtn [data-use=box]"); ok("상자 열기", await until(open)); ok("상자 닫기", await shut()); const b = await see(); ok("상자가 줄고 포인트는 그대로", b[0] < a[0] && b[1] === a[1], `${a} → ${b}`);
  if (await js("return !!me.g.tc")) { await tap("#dbtn [data-use=ticket]"); ok("뽑기권으로 뽑기", await until(open)); await shut(); ok("뽑기권만 한 장 줄어듦", await js(`return !me.g.tc&&me.point===${b[1]}`)); }
  await tap('#dbtn [data-use=point][data-n="1"]'); ok("1번 뽑기", await until(open)); await shut(); const c = await see(); ok("100포인트 씀", c[1] === b[1] - 100, `${b} → ${c}`);
  await tap('#dbtn [data-use=point][data-n="10"]'); ok("10번 뽑기", await until(open)); await shut(); const d = await see(); ok("900포인트 씀", d[1] === c[1] - 900, `${c} → ${d}`);
  await tap("#nav [data-v=book]", 1); await tap("#bseg [data-b=deco]"); await js("document.querySelector('#blist .no')?.scrollIntoView({block:'center'})"); const s0 = await js("return me.g.shard"); await tap("#blist .no"); await tap("#sheet [data-pick]", 1); ok("조각 교환", await js(`return me.g.shard<${s0}`), `조각 ${s0} → ${await js("return me.g.shard")}`); await tap("#sheet [data-x]");
  await tap("#nav [data-v=rank]", 1); await js("document.querySelector('#rlist button:not(.me)').scrollIntoView({block:'center',behavior:'instant'})"); await w(.4); await tap("#rlist button:not(.me)", .3); ok("친구 섬 구경", await until("view==='isle'&&!$('v-isle').hidden"), await js("return view+' '+$('toast').textContent"));
  }
  // 노래: 켜기, 멈추기, 화면을 나갔다 온 뒤 이어 듣기
  if (PART !== "main") { await tap("#nav [data-v=play]", 1); await tap("#play"); if (ok("노래 켜기", await until("playState()==='play'&&songPos()>.5", 15))) {
    await tap("#play"); ok("멈추기", await until("playState()!=='play'")); await tap("#play"); ok("이어 듣기", await until("playState()==='play'"));
    await js("$('a').pause()"); await w(.5); await tap(await js("return !$('over').hidden") ? "#back" : "#play", 1); const p0 = await js("return songPos()"); await w(1.5); ok("끊긴 뒤 이어 듣기", await js(`return playState()==='play'&&songPos()>${p0}`));
    const hide = v => js(`Object.defineProperty(document,'hidden',{configurable:true,get:()=>${v}});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'${v ? "hidden" : "visible"}'});document.dispatchEvent(new Event('visibilitychange'))`);
    await hide(true); await w(.8); ok("화면을 나가면 멈춤", await js("return $('a').paused")); await hide(false); ok("잠깐 나갔다 오면 저절로 이어짐", await until("playState()==='play'&&!$('a').paused"));
    const p1 = await js("return songPos()"); await hide(true); await w(3); await hide(false); ok("오래 나갔다 오면 이어 듣기 단추가 나옴", await until("!$('over').hidden&&!$('back').disabled")); await tap("#back", 1); ok("나갔다 온 뒤 이어 듣기", await until("playState()==='play'&&!$('a').paused")); const p2 = await js("return songPos()"); await w(1.2); ok("듣던 자리에서 이어짐", await js(`return songPos()>${p2}&&${p2}>${p1}-3`), `${p1} → ${p2}`);
    const t0 = await js("return GAME.Stage.tickets()"); await tap("#sgo", 1.5); ok("출격 시작", await js("return document.body.classList.contains('hunt')||$('v-play').classList.contains('run')"), `입장권 ${t0}장`);
    await tap("#spause"); ok("출격 멈추기", await until("!$('shold').hidden", 3)); await tap("#squit", 1.5); ok("그만하고 음표 받기", await until("!$('sres').hidden", 4)); ok("입장권 한 장 씀", await js(`return GAME.Stage.tickets()===${t0}-1`)); await tap("#sres [data-r=x]"); ok("결과 닫기", await js("return $('sres').hidden"));
  }
  }
  const gk = PART !== "song" && fs.readFileSync(file, "utf8").match(/#g=([\w-]+)/)?.[1];
  if (gk) { await cmd("Page.navigate", { url: `http://localhost:${PORT}/?guest=1#g=${gk}` }); await w(2.5); await js("$('tgo').scrollIntoView({block:'center'})"); await tap("#tgo", 2); ok("게스트 들어가기", await until("!$('app').hidden&&me&&me.id==='guest'")); await w(1.5); for (let i = 0; i < 3 && await js("return !$('sheet').hidden"); i++) await tap("#sheet [data-skin]", 1.2) || await tap("#sheet [data-x]"); ok("게스트 첫 창 닫기", await js("return $('sheet').hidden")); await tap("#nav [data-v=draw]", 1.2); await tap("#dbtn [data-use=box]"); ok("게스트 상자 열기", await until(open)); }
  ok("화면 오류 없음", !errs.length, errs.join(" | "));
} catch (e) { bad++; console.log("걸림", e.message, errs.join(" | ")); }
ws.close(); ch.kill(); sv.removeAllListeners("exit"); sv.kill(); await w(.6); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
if (process.env.SNAP) fs.writeFileSync(process.env.SNAP, JSON.stringify({ res, snap }));
console.log(bad ? `걸린 것 ${bad}개. 올리지 않는다` : "모두 통과"); process.exit(bad ? 1 : 0);
