// 게임 묶기: node src/build.mjs (esbuild는 C:/dev/chorus-art/three에 있다)
import { createRequire } from "node:module"; const r = createRequire("file:///C:/dev/chorus-art/three/package.json"), es = r("esbuild");
const o = await es.build({ entryPoints: [new URL("main.js", import.meta.url).pathname.slice(1)], bundle: true, minify: true, format: "iife", target: "es2020", outfile: new URL("../game.js", import.meta.url).pathname.slice(1), alias: { three: "C:/dev/chorus-art/three/package/build/three.module.js" }, metafile: true, logLevel: "warning", legalComments: "none", charset: "utf8" });
console.log("game.js", Math.round(Object.values(o.metafile.outputs)[0].bytes / 1024) + "KB");
