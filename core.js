// 학생 화면과 교사 화면이 함께 쓰는 통신·암호 부분
const BROKERS = ["wss://broker.hivemq.com:8884/mqtt", "wss://broker.emqx.io:8084/mqtt"];
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const dayOf = t => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const span = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h}시간 ${m}분` : m ? `${m}분 ${s % 60}초` : `${s}초`; };
// 체험판 링크(#g=)는 저장 칸도 따로 쓴다
const GUEST = window.TESTWORLD || new URLSearchParams(location.hash.slice(1)).get("g"), TESTW = !!window.TESTWORLD, PRE = TESTW ? "test_" : GUEST ? "guest_" : "chorus_";   // TESTW: 올리기 전의 판을 선생님이 먼저 해 보는 테스트 월드(server/stage.mjs). 서버로 보내지 않는다
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(PRE + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(PRE + k, JSON.stringify(v)); } catch {} }
};
function connectAll(onConnect, onChange) {
  const list = BROKERS.map(url => {
    const c = mqtt.connect(url, { clean: true, reconnectPeriod: 3000, connectTimeout: 8000, keepalive: 30 });
    c.on("connect", () => { onConnect(c); onChange && onChange(); });
    c.on("close", () => onChange && onChange());
    c.on("error", () => {});
    return c;
  });
  return { list, get on() { return list.some(c => c.connected); } };
}
// 내 컴퓨터에서 시험할 때는 가짜 서버와 따로 둔 통로를 쓴다
const DEV = location.hostname === "localhost", API = DEV ? "/api" : CFG.api; if (DEV) CFG.topic += "-dev";
const hex = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
