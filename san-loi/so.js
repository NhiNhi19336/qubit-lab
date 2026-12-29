// So chéo: node so.js <hạt đầu> <số tệp> <máy,máy,...> [--khong-simd]. Ghi chỗ lệch vào lech.jsonl (SAN/ket).
"use strict";
const fs = require("fs"), { gen, build, co } = require("./sinh.js"), { chay } = require("./may.js");
const chung = L => { const c = {}, ok = L.filter(x => !/^(LOI|CHET|TREO)/.test(x)); (ok.length ? ok : L).forEach(x => c[x] = (c[x] || 0) + 1); return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; };
// loại lệch của một dòng so với dòng mẫu: "" là khớp
function loai(mau, x) {
  if (mau === x) return ""; if (/^LOI/.test(x)) return "LOI " + x.slice(4, 90).replace(/[0-9a-fx]*\d[0-9a-fx]*/g, "N"); if (/^(CHET|TREO)/.test(x)) return x;
  const a = mau.split(" "), b = x.split(" "), i = a.findIndex((v, j) => v !== b[j] && b[j] !== "?"); if (i < 0) return "";
  return a[i] === "T" ? "KHONG-BAY" : b[i] === "T" ? "BAY-SAI" : "SAI-SO";
}
async function dot(from, n, mays, opt, dir) {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  for (let s = from; s < from + n; s++) fs.writeFileSync(`${dir}/${String(s).padStart(8, "0")}.wasm`, build(gen(s, opt)).bytes);
  const K = {}; let i = 0; const ds = [...mays];
  await Promise.all([0, 1, 2, 3].map(async () => { while (i < ds.length) { const m = ds[i++]; K[m] = await chay(m, dir); } }));
  const lech = [];
  for (const f of K[mays[0]].keys()) { const mau = chung(mays.map(m => K[m].get(f))); for (const m of mays) { const l = loai(mau, K[m].get(f)); if (l) lech.push({ seed: +f, may: m, loai: l, mau, ra: K[m].get(f) }); } }
  return lech;
}
module.exports = { loai, dot, chung };
if (require.main === module) (async () => {
  const [a, n, ms] = process.argv.slice(2), opt = co(process.argv), G = process.env.SAN || "/tmp/san", mays = ms.split(","), t0 = Date.now(), c = {};
  fs.mkdirSync(G + "/ket", { recursive: true });
  for (let s = +a; s < +a + +n; s += 500) for (const l of await dot(s, Math.min(500, +a + +n - s), mays, opt, G + "/dot-" + a)) { const k = l.may + " | " + l.loai; (c[k] ||= []).push(l.seed); fs.appendFileSync(G + "/ket/lech.jsonl", JSON.stringify({ ...l, ...opt }) + "\n"); }
  console.log(`${n} chương trình x ${mays.length} máy, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  for (const [k, v] of Object.entries(c).sort()) console.log(v.length, k, v.slice(0, 6).join(","));
})();
