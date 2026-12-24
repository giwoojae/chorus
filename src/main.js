import * as Isle from "./isle.js"; import * as Stage from "./hunt.js"; import * as D from "./data.js"; import { FX, setLevel } from "./sfx.js"; import * as Gacha from "./gacha.js";
window.GAME = { Isle, Stage, D, FX, Gacha, sound: setLevel };
// 앙코르 상자는 출격 화면에서도 연다
document.querySelector("#v-play .encb").onclick = () => Isle.encore();
