// 구글 시트를 흉내 내어 서버 코드를 그대로 돌린다(시험용)
import fs from "node:fs"; import vm from "node:vm"; import crypto from "node:crypto";
const dir = new URL("..", import.meta.url);
export const source = () => fs.readFileSync(new URL("rules.js", dir), "utf8") + "\n" + fs.readFileSync(new URL("server/server.gs", dir), "utf8");
export function boot(clock = { now: () => Date.now() }) {
  const props = {}, books = {};
  class Sheet { constructor(n) { this.n = n; this.d = []; } setName(n) { this.n = n; } setFrozenRows() {}
    getLastRow() { let i = this.d.length; while (i && !(this.d[i - 1] || []).some(v => v !== "" && v != null)) i--; return i; }
    getDataRange() { const w = Math.max(1, ...this.d.map(r => (r || []).length)); return this.getRange(1, 1, Math.max(1, this.getLastRow()), w); }
    getRange(r, c, h = 1, w = 1) { const S = this, me = {
      getValues: () => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => S.d[r - 1 + i]?.[c - 1 + j] ?? "")),
      setValues(v) { if (v.length !== h || v.some(x => x.length !== w)) throw Error("크기가 다름"); v.forEach((x, i) => { const row = S.d[r - 1 + i] ||= []; x.forEach((y, j) => row[c - 1 + j] = y); }); return me; },
      clearContent() { for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) if (S.d[r - 1 + i]) S.d[r - 1 + i][c - 1 + j] = ""; return me; }, setNumberFormat: () => me, setFontWeight: () => me }; return me; } }
  class Book { constructor(id) { this.id = id; this.s = [new Sheet("시트1")]; } getId() { return this.id; } getUrl() { return "https://example.test/" + this.id; } getSheets() { return this.s; } getSheetByName(n) { return this.s.find(x => x.n === n); } insertSheet(n) { const x = new Sheet(n); this.s.push(x); return x; } }
  class D extends Date { constructor(...a) { super(...(a.length ? a : [clock.now()])); } static now() { return clock.now(); } }
  const ctx = vm.createContext({ console, Date: D,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }, setProperties: o => Object.assign(props, o) }) },
    SpreadsheetApp: { create: () => { const b = new Book("b1"); books.b1 = b; return b; }, openById: i => books[i], flush() {} },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, s) => [...new Int8Array(crypto.createHash("sha256").update(s).digest())], getUuid: () => crypto.randomUUID() },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ t, setMimeType() { return this; } }) } });
  vm.runInContext(source() + "\n;globalThis.__x={setup:처음설정,post:s=>doPost({postData:{contents:s}}).t,ITEMS,RULE}", ctx);
  ctx.__x.setup();
  return { call: q => JSON.parse(ctx.__x.post(JSON.stringify(q))), book: books.b1, props, ITEMS: ctx.__x.ITEMS };
}
