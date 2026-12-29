// Rút gọn: node rut.js <hạt> <máy> [--khong-simd] [--ra tệp]. Giữ đúng loại lệch, mẫu là V8 (hai bậc) và wazero diễn giải.
// Lượt 1 cắt trên cây biểu thức, lượt 2 cắt từng cụm lệnh trên chữ @_x. Chương trình hỏng kiểu thì V8 loại ngay.
"use strict";
const fs = require("fs"), { gen, print, co } = require("./sinh.js"), { chay } = require("./may.js"), { loai } = require("./so.js");
const ATX = process.env.ATX || "/tmp/neutral-assembly", { assemble } = require(ATX + "/src/ghep.js");
const [hat, may] = process.argv.slice(2), opt = co(process.argv), G = process.env.SAN || "/tmp/san", raI = process.argv.indexOf("--ra");
const MAU = ["v8-liftoff", "v8-turbofan", "wazero-interp"].filter(m => m !== may), dir = `${G}/rut-${may}-${hat}`;
const ghep = t => { try { const b = Buffer.from(assemble(t).bytes); return WebAssembly.validate(b) ? b : null; } catch { return null; } };
let dich = null, lan = 0;
async function thu(texts) {                                     // chỉ số bản đầu tiên còn lệch đúng loại, hoặc -1
  const B = texts.map(ghep); if (!B.some(Boolean)) return -1;
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); lan++;
  B.forEach((b, i) => b && fs.writeFileSync(`${dir}/${String(i).padStart(4, "0")}.wasm`, b));
  const R = await Promise.all([...MAU, may].map(m => chay(m, dir, /chicory|graal|endive|qemu|arm|rv|s390/.test(m) ? 40000 : 1500, 1)));
  for (let i = 0; i < B.length; i++) if (B[i]) { const k = String(i).padStart(4, "0"), r = R.map(x => x.get(k)), x = r.pop(); if (r.some(y => y !== r[0] || /^(LOI|TREO|CHET)/.test(y))) continue; const l = loai(r[0], x); if (l && (!dich || l === dich)) { dich = l; return i; } }
  return -1;
}
// thử tuần tự các biến đổi theo lô; nhận được cái nào thì tạo lại danh sách từ chỗ đó
async function giam(cur, cands, show) {
  for (let i = 0; ;) { const C = cands(cur); if (i >= C.length) return cur; const lo = C.slice(i, i + 48), j = await thu(lo.map(f => show(f))); if (j < 0) i += lo.length; else { cur = lo[j]; i += j; } }
}
function* nut(M) { const go = function* (L) { for (let i = 0; i < L.length; i++) { yield [L, i]; const e = L[i]; yield* go(e.k); if (e.b) for (const [B, E] of e.b) { yield* go(B); yield* go(E); } } }; for (const c of M.calls) yield* go(c.a); for (const F of M.fns) { yield* go(F.b); yield* go(F.e); } }
const K0 = { i: ["i32.const", ["0"]], l: ["i64.const", ["0"]], f: ["f32.const", ["0x0"]], d: ["f64.const", ["0x0"]], v: ["v128.const", Array(16).fill(0)], vf: ["v128.const", Array(16).fill(0)], vd: ["v128.const", Array(16).fill(0)] };
function cayCands(M) {
  const S = JSON.stringify(M), out = [], ban = f => { const c = JSON.parse(S); if (f(c) !== false) out.push(c); };
  if (M.calls.length > 1) for (let i = 0; i < M.calls.length; i++) ban(c => { c.calls = [c.calls[i]]; });
  const n = [...nut(M)].length;
  for (let i = 0; i < n; i++) {
    const [L, j] = [...nut(M)][i], e = L[j], at = c => { let q = 0; for (const x of nut(c)) if (q++ === i) return x; };
    if (e.t === null) { ban(c => { const [l, q] = at(c); l.splice(q, 1); }); continue; }
    if (/\.const$/.test(e.n)) continue;
    if (K0[e.t]) ban(c => { const [l, q] = at(c); l[q] = { n: K0[e.t][0], t: e.t, k: [], a: K0[e.t][1] }; });
    e.k.forEach((x, h) => { if (x.t === e.t) ban(c => { const [l, q] = at(c); l[q] = l[q].k[h]; }); });
    if (e.b && e.t) e.b.forEach(([, E], h) => ban(c => { const [l, q] = at(c); l[q] = l[q].b[h][1][0]; }));
  }
  return out;
}
// cụm đếm xăng và cụm chuẩn hóa NaN là một khối, chỉ bỏ nguyên khối: cắt dở thì lặp vô hạn hoặc lộ bit NaN
const KHOI = /@35 xang @65 1 @107 @36 xang @35 xang @69 @4 @0 @11|@65 \d+ @36 xang|@34 (\d+) (?:@67|@68|@253:12) [^@]* @32 \1 @32 \1 @(?:91|97|253:65|253:71) @(?:27|253:82)/g;
const tach = t => t.split("\n").flatMap(l => /^@0:/.test(l) ? [l] : l.replace(KHOI, s => s.replace(/ @/g, "~@")).split(/ (?=@)/).map(x => x.replace(/~/g, " "))).filter(Boolean);
(async () => {
  const M = gen(+hat, opt); if (await thu([print(M)]) < 0) return console.log("không lệch");
  const N = await giam(M, cayCands, print); let T = tach(print(N)); const a = T.length;
  for (let truoc = 0; truoc !== T.length;) { truoc = T.length; for (const w of [24, 8, 4, 3, 2, 1]) T = await giam(T, c => Array.from({ length: Math.max(0, c.length - w + 1) }, (_, i) => [...c.slice(0, i), ...c.slice(i + w)]), x => x.join("\n")); }
  // khung: bỏ bớt dữ liệu, thu hằng số về 0
  T = await giam(T, c => c.flatMap((l, i) => { const p = l.split(" "); return p.length < 2 || /^@0:[17]/.test(l) || / @/.test(l) ? [] : /^@0:(11|9|2)/.test(l) ? p.slice(1).map((_, j) => [...c.slice(0, i), [...p.slice(0, j + 1), ...p.slice(j + 2)].join(" "), ...c.slice(i + 1)]) : p.slice(1).flatMap((x, j) => x === "0" ? [] : [[...c.slice(0, i), [...p.slice(0, j + 1), "0", ...p.slice(j + 2)].join(" "), ...c.slice(i + 1)]]); }), x => x.join("\n"));
  const r = []; await thu([T.join("\n")]); for (const m of [...MAU, may]) r.push(`# ${m}: ${[...(await chay(m, dir)).values()][0]}`);
  const ra = [`# hạt ${hat}, ${may}, ${dich}; ${a} -> ${T.length} cụm, ${lan} lượt`, ...r, ...T].join("\n") + "\n";
  if (raI > 0) fs.writeFileSync(process.argv[raI + 1], ra); console.log(ra); fs.rmSync(dir, { recursive: true, force: true });
})();
