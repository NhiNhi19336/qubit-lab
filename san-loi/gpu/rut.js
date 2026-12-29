// node rut.js <hạt> <máy> [máy gốc]: rút gọn cây tới khi máy vẫn sai cùng loại, máy gốc vẫn đúng
"use strict";
const S = require("./sinh.js"), { soBo, mau } = require("./so.js");
const [h, may, goc = "dawn-vk"] = process.argv.slice(2), ban = x => structuredClone(x), n_ = t => +t[1];
// clone giữ chung biến theo id nên đủ; hàm gọi bằng f.ten
function* cat(B) { // mỗi lần trả một cây nhỏ hơn
  const duong = [], di = (o, p) => { if (!o || typeof o !== "object") return; duong.push([p, o]); for (const k of Object.keys(o)) if (k !== "v" && k !== "f" && k !== "ts") di(o[k], [...p, k]); };
  di(B, []); const lay = (R, p) => p.reduce((x, k) => x[k], R), dat = (p, v) => { const R = ban(B); lay(R, p.slice(0, -1))[p[p.length - 1]] = v; return R; };
  for (const [p, o] of duong) if (p.length && Array.isArray(o) && o.length && o[0] && o[0].k && ["a", "b", "md"].includes(p[p.length - 1])) { // khối lệnh
    for (let s = o.length; s >= 1; s >>= 1) for (let i = 0; i < o.length; i += s) yield dat(p, [...o.slice(0, i), ...o.slice(i + s)]);
    for (let i = 0; i < o.length; i++) for (const k of ["a", "b", "md"]) if (Array.isArray(o[i][k])) yield dat(p, [...o.slice(0, i), ...o[i][k], ...o.slice(i + 1)]);
  }
  for (const [p, o] of duong) if (p[p.length - 1] === "ca") for (let i = 0; i < o.length; i++) yield dat(p, o.filter((_, j) => j !== i));
  for (let i = 0; i < B.hams.length; i++) yield dat(["hams"], B.hams.filter((_, j) => j !== i));
  for (const [p, o] of duong) if (o.t && o.k && !["khai"].includes(o.k) && p.length) { // biểu thức
    if (o.k === "lit") { if (o.v !== 0 && o.v !== 1) { yield dat(p, { ...o, v: 1 }); yield dat(p, { ...o, v: 0 }); } continue; }
    const con = []; const g = x => { if (x && x.c) for (const y of x.c) { if (y.t === o.t) con.push(y); else g(y); } }; g(o);
    for (const y of con.slice(0, 6)) yield dat(p, y);
    if (n_(o.t) === 1) { yield dat(p, { k: "lit", t: o.t, v: 0 }); yield dat(p, { k: "lit", t: o.t, v: 1 }); if (o.k !== "in" && o.t === "u1") yield dat(p, { k: "in", t: "u1", i: 0 }); if (o.t === "i1" && !(o.k === "cast" && o.c[0].k === "in")) yield dat(p, { k: "cast", t: "i1", c: [{ k: "in", t: "u1", i: 0 }] }); }
    else if (o.k !== "splat" || o.c[0].k !== "lit") { yield dat(p, { k: "splat", t: o.t, c: [{ k: "lit", t: o.t[0] + "1", v: 0 }] }); yield dat(p, { k: "splat", t: o.t, c: [{ k: "lit", t: o.t[0] + "1", v: 1 }] }); }
  }
}
const co = B => S.wgsl(B).length;
(async () => {
  let B = S.sinh(+h); const dir = (process.env.SAN || "/tmp/san") + "/gpu/rut-" + h + "-" + may, thu = async L => soBo(L.map((x, i) => [String(i).padStart(4, "0"), x]), [goc, may], dir);
  const k0 = await thu([B]), loai0 = (k0.find(x => x[1] === may) || [])[2]; if (!loai0 || k0.some(x => x[1] !== may)) { console.log("// không tái hiện", k0); return; }
  const giong = l => l && (loai0 === "SAI-SO" ? l === loai0 : l.slice(0, 30) === loai0.slice(0, 30)); let vong = 0, het = false, bo = 0;
  while (!het && vong < 160) {
    het = true; const it = cat(B); let L = [], vt = 0; for (; vt < bo; vt++) if (it.next().done) break; const tuDau = bo === 0;
    const xet = async () => { vong++; const kq = await thu(L), xau = new Map(); for (const [t, m, l] of kq) { const a = xau.get(+t) || {}; a[m] = l; xau.set(+t, a); } let nho = null; L.forEach((x, i) => { const a = xau.get(i); if (a && !a[goc] && !a.mau && giong(a[may]) && (!nho || co(x) < co(nho))) nho = x; }); L = []; return nho; };
    for (;;) { const { value, done } = it.next(); vt++; if (value && co(value) <= co(B)) { const s = S.wgsl(value); if (s !== S.wgsl(B)) L.push(value); } if (L.length >= (+process.env.LO || 48) || (done && L.length)) { const x = await xet(); if (x && co(x) < co(B)) { B = x; het = false; bo = Math.max(0, vt - 60); require('fs').writeFileSync('/tmp/rut-' + h, S.wgsl(B)); process.stderr.write(vong + ':' + co(B) + ' '); break; } } if (done) { if (!tuDau && het) { het = false; bo = 0; } break; } }
  }
  const v = S.vao(), kq = mau(B, v).split(" "); require("fs").rmSync(dir, { recursive: true, force: true });
  console.log(`// hạt ${h}, ${may}, ${loai0.slice(0, 80)}; ${vong} lượt\n${S.wgsl(B)}// mẫu (hàng 0..15): ${Array.from({ length: 16 }, (_, i) => kq.slice(i * 8, i * 8 + 8).join(",")).join(" | ")}`);
})();
